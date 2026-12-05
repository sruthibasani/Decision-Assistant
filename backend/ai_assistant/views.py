import time
from rest_framework import status, permissions, viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta

from .models import ChatConversation, ChatMessage, AILatencyLog
from .serializers import ChatConversationSerializer, ChatMessageSerializer
from .services.intent_service import IntentService
from .services.knowledge_service import KnowledgeService
from .services.decision_context_service import DecisionContextService
from .services.groq_service import GroqService

class ChatConversationViewSet(viewsets.ModelViewSet):
    serializer_class = ChatConversationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChatConversation.objects.filter(user=self.request.user).order_by('-updated_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class AIChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        message_text = request.data.get('message', '').strip()
        decision_id = request.data.get('decision_id')
        conversation_id = request.data.get('conversation_id')

        if not message_text:
            return Response({"error": "Message is required"}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Simple Database Rate Limiting (Limit to 60 requests per hour per user)
        one_hour_ago = timezone.now() - timedelta(hours=1)
        request_count = ChatMessage.objects.filter(
            conversation__user=user, 
            role='user', 
            created_at__gte=one_hour_ago
        ).count()

        if request_count >= 60:
            return Response(
                {"error": "Too many requests. Rate limit is 60 messages per hour. Please wait and try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        start_time = time.time()

        # 2. Intent & Keyword Classification
        intents, keywords = IntentService.detect_intents(message_text)
        primary_intent = intents[0] if intents else "UNKNOWN"

        # 3. Retrieve relevant project documentation context
        doc_context = KnowledgeService.get_context(intents)

        # 4. Retrieve decision context if provided and owned by user
        decision_context = ""
        if decision_id:
            decision_context = DecisionContextService.get_decision_context(decision_id, user)

        # 5. Fetch or create conversation
        if conversation_id:
            conversation = get_object_or_404(ChatConversation, id=conversation_id, user=user)
        else:
            # Create a default conversation titled with the first few words of the user query
            title = message_text[:40] + ("..." if len(message_text) > 40 else "")
            conversation = ChatConversation.objects.create(user=user, title=title)

        # 6. Build Conversation history
        recent_messages = ChatMessage.objects.filter(conversation=conversation).order_by('created_at')
        conversation_history = []
        for msg in recent_messages:
            conversation_history.append({
                "role": msg.role,
                "content": msg.message
            })

        # Save user message to database
        ChatMessage.objects.create(
            conversation=conversation,
            role='user',
            message=message_text,
            intent=primary_intent
        )

        # 7. Construct prompt
        system_prompt = (
            "You are Decision Assistant AI.\n"
            "You are the official AI assistant for the Decision Assistant project.\n"
            "Your responsibility is to answer questions about this project using only the supplied project context.\n\n"
            "Follow these rules:\n"
            "1. Answer only what the user asks.\n"
            "2. Identify the relevant project topic before answering.\n"
            "3. Do not provide unrelated project information.\n"
            "4. Do not dump the complete project description unless explicitly requested.\n"
            "5. Use only the supplied project knowledge base context.\n"
            "6. Never invent or hallucinate project features.\n"
            "7. If the information is unavailable, say: 'I don't have that information in the Decision Assistant project knowledge base.'\n"
            "8. For questions about a specific user decision, use only the authorized current user's decision data provided in the Decision Context section.\n"
            "9. Never expose passwords, API keys, credentials, secrets, or other users' private information.\n"
            "10. Explain calculations clearly when asked.\n"
            "11. Keep responses concise unless the user requests detailed information.\n"
            "12. If multiple topics are explicitly requested, answer only those topics.\n"
            "13. If the user asks about an unrelated topic (e.g. weather, general trivia), strictly reply: 'I'm the Decision Assistant project assistant. I can answer questions about the Decision Assistant project, its features, modules, workflow, technology, decision analysis, and implementation.'\n\n"
            "=== Project Context ===\n"
            f"{doc_context}\n\n"
        )

        if decision_context:
            system_prompt += (
                "=== Active Decision Context ===\n"
                f"{decision_context}\n\n"
            )

        # 8. Query Groq
        response_text = GroqService.query_assistant(system_prompt, message_text, conversation_history)

        # Save assistant message to database
        ChatMessage.objects.create(
            conversation=conversation,
            role='assistant',
            message=response_text,
            intent=primary_intent
        )

        # Update conversation updated timestamp
        conversation.save()

        # 9. Compute latency and log query metadata
        latency = time.time() - start_time
        is_error = (
            response_text.startswith("Groq Error")
            or response_text.startswith("Groq API key is missing")
            or response_text.startswith("Unable to connect")
            or response_text.startswith("The AI request timed out")
        )
        response_status = "error" if is_error else "success"
        
        AILatencyLog.objects.create(
            user_id=user.id,
            intent=primary_intent,
            response_status=response_status,
            latency=latency
        )

        return Response({
            "success": not is_error,
            "intent": primary_intent,
            "response": response_text,
            "conversation_id": conversation.id
        })
