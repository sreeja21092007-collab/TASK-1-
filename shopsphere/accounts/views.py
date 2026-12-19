from django.contrib.auth import login, logout
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import UserProfile
from .serializers import LoginSerializer, ProfileUpdateSerializer, RegisterSerializer, UserSerializer


class RegisterView(APIView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        request.session.set_expiry(60 * 60 * 24 * 30)
        return Response({"message": "Account created successfully.", "user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        login(request, user)
        if serializer.validated_data.get("remember"):
            request.session.set_expiry(60 * 60 * 24 * 30)
        else:
            request.session.set_expiry(0)
        return Response({"message": "Signed in successfully.", "user": UserSerializer(user).data})


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response({"message": "Signed out successfully."})


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        UserProfile.objects.get_or_create(user=request.user)
        return Response({"user": UserSerializer(request.user).data})

    def patch(self, request):
        serializer = ProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        parts = data["full_name"].strip().split(None, 1)
        request.user.first_name = parts[0]
        request.user.last_name = parts[1] if len(parts) > 1 else ""
        request.user.save(update_fields=["first_name", "last_name"])

        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        profile.phone = data.get("phone", profile.phone).strip()
        profile.address = data.get("address", profile.address).strip()
        profile.city = data.get("city", profile.city).strip()
        profile.state = data.get("state", profile.state).strip()
        profile.postal_code = data.get("postal_code", profile.postal_code).strip()
        profile.save()

        return Response({"message": "Profile updated successfully.", "user": UserSerializer(request.user).data})
