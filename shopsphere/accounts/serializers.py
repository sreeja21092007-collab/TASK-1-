import re
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import serializers
from .models import UserProfile


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    phone = serializers.CharField(source="profile.phone", read_only=True, default="")
    address = serializers.CharField(source="profile.address", read_only=True, default="")
    city = serializers.CharField(source="profile.city", read_only=True, default="")
    state = serializers.CharField(source="profile.state", read_only=True, default="")
    postal_code = serializers.CharField(source="profile.postal_code", read_only=True, default="")

    class Meta:
        model = User
        fields = ["id", "full_name", "email", "phone", "address", "city", "state", "postal_code"]

    def get_full_name(self, obj: User) -> str:
        return (obj.get_full_name() or obj.username).strip()


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=32)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email address already exists.")
        return normalized

    def validate_phone(self, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if len(digits) < 7:
            raise serializers.ValidationError("Please enter a valid phone number.")
        return value.strip()

    def validate(self, attrs):
        pw = attrs.get("password", "")
        if not re.search(r"[A-Za-z]", pw) or not re.search(r"\d", pw):
            raise serializers.ValidationError({"password": "Password must include letters and numbers."})
        if pw != attrs.get("confirm_password"):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        full_name = validated_data["full_name"].strip()
        parts = full_name.split(None, 1)
        first_name = parts[0]
        last_name = parts[1] if len(parts) > 1 else ""
        email = validated_data["email"]
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data["password"],
            first_name=first_name,
            last_name=last_name,
        )
        UserProfile.objects.create(user=user, phone=validated_data["phone"])
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    password = serializers.CharField(write_only=True)
    remember = serializers.BooleanField(default=False, required=False)

    def validate(self, attrs):
        identifier = attrs["email"].strip()
        password = attrs["password"]
        user = User.objects.filter(email__iexact=identifier).first()
        username = user.username if user else identifier
        authenticated = authenticate(username=username, password=password)
        if not authenticated:
            raise serializers.ValidationError("Invalid email address or password.")
        attrs["user"] = authenticated
        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=32, allow_blank=True, required=False)
    address = serializers.CharField(allow_blank=True, required=False)
    city = serializers.CharField(max_length=120, allow_blank=True, required=False)
    state = serializers.CharField(max_length=120, allow_blank=True, required=False)
    postal_code = serializers.CharField(max_length=32, allow_blank=True, required=False)
