from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Add custom claims
        token['email'] = user.email
        token['full_name'] = user.full_name
        token['role'] = user.role
        return token

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'full_name', 'role', 'preferred_categories', 'email_notifications', 'date_joined')
        read_only_fields = ('id', 'role', 'date_joined')

class AdminUserSerializer(serializers.ModelSerializer):
    """Extended serializer for admin user management with decision count and activity info."""
    decision_count = serializers.IntegerField(read_only=True, default=0)
    last_login_display = serializers.SerializerMethodField()
    date_joined_display = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'full_name', 'role', 'is_active',
            'date_joined', 'date_joined_display',
            'last_login', 'last_login_display',
            'preferred_categories', 'email_notifications',
            'decision_count', 'status'
        )
        read_only_fields = ('id', 'date_joined', 'last_login', 'decision_count')

    def get_last_login_display(self, obj):
        if obj.last_login:
            return obj.last_login.strftime('%b %d, %Y %H:%M')
        return 'Never'

    def get_date_joined_display(self, obj):
        if obj.date_joined:
            return obj.date_joined.strftime('%b %d, %Y')
        return '—'

    def get_status(self, obj):
        return 'Active' if obj.is_active else 'Inactive'

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('email', 'full_name', 'password', 'confirm_password')

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({"password": "Passwords must match."})
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        user = User.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            full_name=validated_data['full_name'],
            password=validated_data['password']
        )
        return user

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)
