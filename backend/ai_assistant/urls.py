from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ChatConversationViewSet, AIChatView

router = DefaultRouter()
router.register(r'conversations', ChatConversationViewSet, basename='conversation')

urlpatterns = [
    path('', include(router.urls)),
    path('chat/', AIChatView.as_view(), name='ai_assistant_chat'),
]
