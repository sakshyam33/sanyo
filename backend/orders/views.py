from django.db.models import Q
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Address
from cart.serializers import CartSerializer
from cart.services import get_cart_for_request
from config.pagination import AdminPagination
from config.permissions import IsAdminRole

from .models import Order
from .serializers import (
    AdminOrderDetailSerializer,
    AdminOrderListSerializer,
    CreateOrderSerializer,
    OrderDetailSerializer,
    OrderListSerializer,
    OrderStatusUpdateSerializer,
)
from .services import cancel_order, place_order, update_order_status


def order_queryset():
    return Order.objects.select_related("user").prefetch_related(
        "items__product__images",
        "items__product__category",
        "status_history__changed_by",
    )


class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = order_queryset().filter(user=request.user)
        status_filter = request.query_params.get("status", "").strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return Response(
            OrderListSerializer(queryset, many=True, context={"request": request}).data
        )

    def post(self, request):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = get_cart_for_request(request)
        cart = (
            cart.__class__.objects.prefetch_related(
                "items__product__category", "items__product__images"
            )
            .get(pk=cart.pk)
        )
        if not cart.items.exists():
            return Response(
                {"detail": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if cart.has_unavailable_items:
            return Response(
                {
                    "detail": (
                        "Some items in your cart are no longer available in the "
                        "requested quantity. Please review your cart."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = place_order(cart, serializer.validated_data, user=request.user)

        if serializer.validated_data.get("save_address"):
            Address.objects.create(
                user=request.user,
                label="Checkout",
                full_name=order.shipping_name,
                phone=order.phone,
                line1=order.shipping_line1,
                line2=order.shipping_line2,
                city=order.shipping_city,
                state=order.shipping_state,
                postal_code=order.shipping_postal_code,
                country=order.shipping_country,
                is_default=not request.user.addresses.exists(),
            )

        order = order_queryset().get(pk=order.pk)
        return Response(
            OrderDetailSerializer(order, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        try:
            order = order_queryset().get(
                order_number=order_number, user=request.user
            )
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND
            )
        return Response(
            OrderDetailSerializer(order, context={"request": request}).data
        )


class OrderCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, order_number):
        try:
            order = order_queryset().get(
                order_number=order_number, user=request.user
            )
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND
            )
        if not order.can_cancel:
            return Response(
                {
                    "detail": (
                        "This order can no longer be cancelled online. "
                        "Please contact support."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        order = cancel_order(order, changed_by=request.user, note="Cancelled by customer")
        order = order_queryset().get(pk=order.pk)
        return Response(
            OrderDetailSerializer(order, context={"request": request}).data
        )


class AdminOrderListView(ListAPIView):
    serializer_class = AdminOrderListSerializer
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = order_queryset()
        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search)
                | Q(email__icontains=search)
                | Q(shipping_name__icontains=search)
                | Q(phone__icontains=search)
            )
        status_filter = params.get("status", "").strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        payment_status = params.get("payment_status", "").strip()
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)
        start = params.get("start", "").strip()
        end = params.get("end", "").strip()
        if start:
            queryset = queryset.filter(created_at__date__gte=start)
        if end:
            queryset = queryset.filter(created_at__date__lte=end)
        return queryset


class AdminOrderDetailView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request, order_number):
        try:
            order = order_queryset().get(order_number=order_number)
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND
            )
        return Response(
            AdminOrderDetailSerializer(order, context={"request": request}).data
        )


class AdminOrderStatusView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, order_number):
        try:
            order = Order.objects.get(order_number=order_number)
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        note = serializer.validated_data.get("note", "")

        if new_status == Order.Status.CANCELLED and not order.can_be_cancelled_by_admin:
            return Response(
                {
                    "detail": (
                        "Shipped or delivered orders cannot be cancelled. "
                        "Restock the items manually if they are returned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = update_order_status(
            order, new_status, changed_by=request.user, note=note
        )
        order = order_queryset().get(pk=order.pk)
        return Response(
            AdminOrderDetailSerializer(order, context={"request": request}).data
        )
