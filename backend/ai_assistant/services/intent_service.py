import os
import json
from pathlib import Path

class IntentService:
    @staticmethod
    def detect_intents(question):
        """
        Classifies user query intent using keyword matching rules.
        Returns a list of matching intents (strings) and a list of detected keywords.
        """
        question = question.strip().lower()
        kb_path = Path(__file__).resolve().parent.parent / 'knowledge' / 'keywords.json'
        
        try:
            with open(kb_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                mappings = data.get('mappings', [])
        except Exception:
            mappings = []

        detected_intents = []
        matched_keywords = []

        for item in mappings:
            intent = item.get('intent')
            keywords = item.get('keywords', [])
            for kw in keywords:
                # Use word-boundary or substring check
                if kw in question:
                    if intent not in detected_intents:
                        detected_intents.append(intent)
                    matched_keywords.append(kw)

        # Handle fallback classification
        if not detected_intents:
            # Check for unrelated topics like weather, math, general programming questions
            unrelated_indicators = [
                'weather', 'temperature', 'news', 'joke', 'capital of', 
                'president', 'recipe', 'javascript tutorial', 'how to code'
            ]
            is_unrelated = any(ind in question for ind in unrelated_indicators)
            
            if is_unrelated:
                detected_intents = ['UNRELATED']
            else:
                # Default general project overview if it looks like they are asking about the app
                project_indicators = ['project', 'app', 'tool', 'system', 'software', 'website', 'helper', 'assistant', 'program']
                if any(ind in question for ind in project_indicators) or len(question.split()) < 4:
                    detected_intents = ['PROJECT_OVERVIEW']
                else:
                    detected_intents = ['UNKNOWN']

        return detected_intents, matched_keywords
