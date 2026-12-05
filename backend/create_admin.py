import os
import django

# Configure Django settings
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core_config.settings')
django.setup()

from django.contrib.auth import get_user_model

def create_or_update_admin():
    User = get_user_model()
    email = 'admin@gmail.com'
    password = 'admin'
    
    # Update if user exists, otherwise create
    user, created = User.objects.get_or_create(
        email=email,
        defaults={
            'username': 'admin',
            'full_name': 'Administrator',
            'role': 'admin',
            'is_superuser': True,
            'is_staff': True
        }
    )
    
    user.set_password(password)
    user.role = 'admin'
    user.is_superuser = True
    user.is_staff = True
    user.save()
    
    print(f"Admin user '{email}' successfully {'created' if created else 'updated'} with password '{password}'.")

if __name__ == '__main__':
    create_or_update_admin()
