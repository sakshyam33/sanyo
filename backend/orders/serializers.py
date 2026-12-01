from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    image_url = serializers.CharField(read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_slug",
            "product_name",
            "sku",
            "image_url",
            "unit_price",
            "quantity",
            "line_total",
        ]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = [
            "id",
            "status",
            "status_label",
            "note",
            "changed_by_name",
            "created_at",
        ]

    def get_changed_by_name(self, obj):
        if not obj.changed_by:
            return "PaperNest"
        return obj.changed_by.display_name


class ShippingAddressSerializer(serializers.Serializer):
    full_name = serializers.CharField(source="shipping_name")
    line1 = serializers.CharField(source="shipping_line1")
    line2 = serializers.CharField(source="shipping_line2")
    city = serializers.CharField(source="shipping_city")
    state = serializers.CharField(source="shipping_state")
    postal_code = serializers.CharField(source="shipping_postal_code")
    country = serializers.CharField(source="shipping_country")
    phone = serializers.CharField()


class OrderListSerializer(serializers.ModelSerializer):
    item_count = serializers.IntegerField(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "status",
            "status_label",
            "payment_status",
            "payment_method",
            "total",
            "item_count",
            "can_cancel",
            "created_at",
        ]


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    shipping_address = ShippingAddressSerializer(source="*", read_only=True)
    item_count = serializers.IntegerField(read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    can_cancel = serializers.BooleanField(read_only=True)
    customer_name = serializers.SerializerMethodField()
    customer_email = serializers.EmailField(source="email", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "status",
            "status_label",
            "payment_status",
            "payment_method",
            "subtotal",
            "shipping_fee",
            "tax",
            "total",
            "item_count",
            "items",
            "shipping_address",
            "customer_name",
            "customer_email",
            "phone",
            "notes",
            "can_cancel",
            "status_history",
            "created_at",
            "updated_at",
            "status_changed_at",
        ]

    def get_customer_name(self, obj):
        return obj.shipping_name


class CreateOrderSerializer(serializers.Serializer):
    shipping_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30)
    shipping_line1 = serializers.CharField(max_length=255)
    shipping_line2 = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )
    shipping_city = serializers.CharField(max_length=100)
    shipping_state = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default=""
    )
    shipping_postal_code = serializers.CharField(max_length=20)
    shipping_country = serializers.CharField(max_length=100, default="Nepal")
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethod.choices)
    notes = serializers.CharField(
        required=False, allow_blank=True, max_length=1000, default=""
    )
    save_address = serializers.BooleanField(default=False)

    def validate_phone(self, value):
        cleaned = value.strip()
        if len(cleaned) < 7:
            raise serializers.ValidationError("Enter a valid phone number.")
        return cleaned

    def validate_shipping_name(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Enter the recipient's full name.")
        return value.strip()

    def validate_shipping_postal_code(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Enter a valid postal code.")
        return value.strip()


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(
        required=False, allow_blank=True, max_length=255, default=""
    )


class AdminOrderListSerializer(OrderListSerializer):
    customer_name = serializers.CharField(source="shipping_name", read_only=True)
    customer_email = serializers.EmailField(source="email", read_only=True)

    class Meta(OrderListSerializer.Meta):
        fields = OrderListSerializer.Meta.fields + [
            "customer_name",
            "customer_email",
        ]


class AdminOrderDetailSerializer(OrderDetailSerializer):
    user_id = serializers.IntegerField(
        source="user.id", read_only=True, allow_null=True
    )
    user_email = serializers.EmailField(
        source="user.email", read_only=True, allow_null=True
    )
    stock_deducted = serializers.BooleanField(read_only=True)
    stock_restored = serializers.BooleanField(read_only=True)

    class Meta(OrderDetailSerializer.Meta):
        fields = OrderDetailSerializer.Meta.fields + [
            "user_id",
            "user_email",
            "stock_deducted",
            "stock_restored",
        ]
