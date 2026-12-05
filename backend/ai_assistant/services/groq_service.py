import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

class GroqService:
    @staticmethod
    def get_ai_config():
        """
        Retrieves the centralized AI configuration from Django settings.
        """
        api_key = getattr(settings, 'GROQ_API_KEY', '')
        ai_config = getattr(settings, 'AI_CONFIG', {})
        
        model = ai_config.get('model', getattr(settings, 'AI_MODEL', 'openai/gpt-oss-120b'))
        max_tokens = ai_config.get('max_output_tokens', getattr(settings, 'AI_MAX_OUTPUT_TOKENS', 65536))
        temperature = ai_config.get('temperature', getattr(settings, 'AI_TEMPERATURE', 0.7))
        provider = ai_config.get('provider', getattr(settings, 'AI_PROVIDER', 'groq'))
        reasoning_effort = ai_config.get('reasoning_effort', getattr(settings, 'AI_REASONING_EFFORT', 'medium'))
        
        return {
            'api_key': api_key,
            'model': model,
            'max_output_tokens': max_tokens,
            'temperature': temperature,
            'provider': provider,
            'reasoning_effort': reasoning_effort
        }

    @classmethod
    def query_assistant(cls, system_prompt, user_query, conversation_history=None):
        """
        Sends the query, context history, and system instructions to Groq using centralized settings.
        """
        config = cls.get_ai_config()
        api_key = config['api_key']

        if not api_key:
            logger.warning("[GroqService] GROQ_API_KEY is not configured in Django settings.")
            return "Groq API key is missing on the server. Please configure GROQ_API_KEY in your backend .env file."

        # Build messages payload
        messages = [
            {"role": "system", "content": system_prompt}
        ]

        if conversation_history:
            for msg in conversation_history[-6:]:  # Keep controlled recent window of 6 messages
                messages.append({
                    "role": "user" if msg.get("role") == "user" else "assistant",
                    "content": msg.get("content", "")
                })

        messages.append({"role": "user", "content": user_query})

        # Try using the official Groq SDK if installed
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            completion = client.chat.completions.create(
                model=config['model'],
                messages=messages,
                temperature=config['temperature'],
                max_completion_tokens=config['max_output_tokens'],
                reasoning_effort=config['reasoning_effort'],
            )
            content = completion.choices[0].message.content
            return content if content else "The AI returned an empty response. Please try again."
        except ImportError:
            # Fallback to direct HTTP REST API call using centralized settings
            pass
        except Exception as sdk_err:
            logger.warning(f"[GroqService] Groq SDK call failed, trying HTTPS REST endpoint: {sdk_err}")

        # Direct REST API call with centralized configuration
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": config['model'],
            "messages": messages,
            "temperature": config['temperature'],
            "max_completion_tokens": config['max_output_tokens'],
            "reasoning_effort": config['reasoning_effort']
        }

        try:
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                return result['choices'][0]['message']['content']
            else:
                try:
                    error_msg = response.json().get('error', {}).get('message', 'Unknown API Error')
                except Exception:
                    error_msg = f"HTTP {response.status_code}"
                logger.error(f"[GroqService] API Error: {error_msg}")
                return f"Groq Error ({config['model']}): {error_msg}"
                
        except requests.exceptions.Timeout:
            return "The AI request timed out. Please try again."
        except Exception as e:
            logger.error(f"[GroqService] Connection exception: {e}")
            return f"Unable to connect to AI service ({config['model']}): {str(e)}"
