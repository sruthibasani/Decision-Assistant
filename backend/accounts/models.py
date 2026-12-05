from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    # Use email as the primary login field
    username = models.CharField(max_length=150, unique=False, blank=True, null=True)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=255)
    
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('user', 'User'),
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='user')
    
    # Preferred categories stored as comma-separated string or simple JSON
    preferred_categories = models.TextField(blank=True, default='')
    
    # Notification settings
    email_notifications = models.BooleanField(default=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    def __str__(self):
        return self.email
