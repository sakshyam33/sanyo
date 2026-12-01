from decimal import Decimal

from django.contrib.auth import authenticate, get_user_model
from django.db.models import Count, Q, Sum
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework_simplejwt.tokens import RefreshToken

from config.pagination import AdminPagination
from config.permissions import IsAdminRole

from .models import Address
from .serializers import (
    AddressSerializer,
    AdminCustomerSerializer,
    ChangePasswordSerializer,
    MeUpdateSerializer,
    NewsletterSerializer,
    RegisterSerializer,
    UserSerializer,
    tokens_for_user,
)

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        payload = tokens_for_user(user)
        payload["user"] = UserSerializer(user, context={"request": request}).data
        return Response(payload, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = request.data.get("password", "")
        if not email or not password:
            return Response(
                {"detail": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = authenticate(request=request, username=email, password=password)
        if not user or not user.is_active:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        payload = tokens_for_user(user)
        payload["user"] = UserSerializer(user, context={"request": request}).data
        return Response(payload)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if refresh:
            try:
                RefreshToken(refresh).blacklist()
            except Exception:
                pass
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            UserSerializer(request.user, context={"request": request}).data
        )

    def patch(self, request):
        serializer = MeUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        request.user.refresh_from_db()
        return Response(
            UserSerializer(request.user, context={"request": request}).data
        )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class AddressViewSet(ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NewsletterSubscribeView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = NewsletterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "You're on the list. Welcome to the nest!"},
            status=status.HTTP_201_CREATED,
        )


class AdminCustomerListView(APIView):
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination

    def get(self, request):
        queryset = (
            User.objects.filter(role=User.Role.CUSTOMER)
            .annotate(
                order_count=Count("orders", distinct=True),
                total_spent=Sum(
                    "orders__total",
                    filter=~Q(orders__status="cancelled"),
                    default=Decimal("0.00"),
                ),
            )
            .order_by("-date_joined")
        )
        search = request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(email__icontains=search)
                | Q(full_name__icontains=search)
                | Q(phone__icontains=search)
            )
        paginator = AdminPagination()
        page = paginator.paginate_queryset(queryset, request)
        serializer = AdminCustomerSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)
