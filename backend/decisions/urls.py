from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DecisionViewSet, DecisionTemplateViewSet, InsightsView, AdminDashboardView, AIResponseView

router = DefaultRouter()
router.register(r'decisions', DecisionViewSet, basename='decision')
router.register(r'templates', DecisionTemplateViewSet, basename='template')

urlpatterns = [
    path('', include(router.urls)),
    path('insights/', InsightsView.as_view(), name='insights'),
    path('admin-dashboard/', AdminDashboardView.as_view(), name='admin_dashboard'),
    path('ai-chat/', AIResponseView.as_view(), name='ai_chat'),
]
