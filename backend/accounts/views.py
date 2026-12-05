from rest_framework import status, generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth import get_user_model
from django.db.models import Count
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import (
    RegisterSerializer, UserSerializer, CustomTokenObtainPairSerializer,
    ChangePasswordSerializer, AdminUserSerializer
)

User = get_user_model()

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            email = request.data.get('email')
            try:
                user = User.objects.get(email=email)
                user_data = UserSerializer(user).data
                response.data['user'] = user_data
            except User.DoesNotExist:
                pass
        return response

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Automatically generate JWT tokens on registration
        refresh = RefreshToken.for_user(user)
        user_data = UserSerializer(user).data
        
        return Response({
            'user': user_data,
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        }, status=status.HTTP_201_CREATED)

class UserProfileView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def put(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        user = request.user
        user.delete()
        return Response({"message": "Account successfully deleted"}, status=status.HTTP_204_NO_CONTENT)

class ChangePasswordView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.data.get("old_password")):
                return Response({"old_password": ["Wrong password."]}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(serializer.data.get("new_password"))
            user.save()
            return Response({"message": "Password updated successfully"}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AdminUserListView(APIView):
    """
    GET  /api/auth/admin/users/  — List all users with decision counts (admin only).
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        if request.user.role != 'admin':
            return Response({"error": "Admin access required"}, status=status.HTTP_403_FORBIDDEN)

        # Annotate each user with their decision count using correct related_name 'decisions'
        users = User.objects.annotate(
            decision_count=Count('decisions', distinct=True)
        ).order_by('-date_joined')

        serializer = AdminUserSerializer(users, many=True)

        # Compute summary statistics
        total = users.count()
        active_count = users.filter(is_active=True).count()
        inactive_count = users.filter(is_active=False).count()
        admin_count = users.filter(role='admin').count()
        regular_count = users.filter(role='user').count()

        return Response({
            "users": serializer.data,
            "summary": {
                "total": total,
                "active": active_count,
                "inactive": inactive_count,
                "admins": admin_count,
                "regular_users": regular_count,
            }
        })


class AdminUserDetailView(APIView):
    """
    PATCH  /api/auth/admin/users/<pk>/  — Update role or active status (admin only).
    DELETE /api/auth/admin/users/<pk>/  — Delete a user (admin only).
    """
    permission_classes = (permissions.IsAuthenticated,)

    def _get_user(self, pk):
        try:
            return User.objects.get(pk=pk)
        except User.DoesNotExist:
            return None

    def patch(self, request, pk):
        if request.user.role != 'admin':
            return Response({"error": "Admin access required"}, status=status.HTTP_403_FORBIDDEN)

        target_user = self._get_user(pk)
        if not target_user:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)

        # Allow updating role and/or is_active
        role = request.data.get('role')
        is_active = request.data.get('is_active')
        status_val = request.data.get('status')  # Accept "Active"/"Inactive" string too

        if role in ('admin', 'user'):
            target_user.role = role
        if is_active is not None:
            target_user.is_active = bool(is_active)
        if status_val == 'Active':
            target_user.is_active = True
        elif status_val == 'Inactive':
            target_user.is_active = False

        target_user.save()
        serializer = AdminUserSerializer(target_user)
        return Response(serializer.data)

    def delete(self, request, pk):
        if request.user.role != 'admin':
            return Response({"error": "Admin access required"}, status=status.HTTP_403_FORBIDDEN)

        target_user = self._get_user(pk)
        if not target_user:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)

        # Prevent self-deletion
        if target_user.id == request.user.id:
            return Response({"error": "Cannot delete your own account from admin panel"}, status=status.HTTP_400_BAD_REQUEST)

        target_user.delete()
        return Response({"message": "User deleted successfully"}, status=status.HTTP_204_NO_CONTENT)
