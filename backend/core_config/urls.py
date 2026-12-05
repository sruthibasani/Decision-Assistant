from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('decisions.urls')),
    path('api/ai/', include('ai_assistant.urls')),
]

