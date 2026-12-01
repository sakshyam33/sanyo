from decimal import Decimal

from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers

from inventory.models import InventoryTransaction
from inventory.services import apply_stock_adjustment

from .models import Category, Product, ProductImage, WishlistItem


def file_url(image_field):
    if not image_field:
        return None
    try:
        return image_field.url
    except (ValueError, AttributeError):
        return None


class CategorySummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image_url",
            "is_active",
            "sort_order",
            "product_count",
        ]

    def get_product_count(self, obj):
        annotated = getattr(obj, "active_product_count", None)
        if annotated is not None:
            return annotated
        return obj.products.filter(status=Product.Status.ACTIVE).count()

    def get_image_url(self, obj):
        return file_url(obj.image)


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "url", "alt_text", "is_primary", "sort_order"]

    def get_url(self, obj):
        return file_url(obj.image)


class ProductSummarySerializer(serializers.ModelSerializer):
    category = CategorySummarySerializer(read_only=True)
    primary_image = serializers.SerializerMethodField()
    discount_percent = serializers.IntegerField(read_only=True)
    stock_status = serializers.CharField(read_only=True)
    stock_status_label = serializers.CharField(read_only=True)
    is_available = serializers.BooleanField(read_only=True)
    is_wishlisted = serializers.BooleanField(read_only=True, default=False)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "brand",
            "category",
            "short_description",
            "price",
            "compare_at_price",
            "discount_percent",
            "primary_image",
            "stock_quantity",
            "min_stock_level",
            "stock_status",
            "stock_status_label",
            "is_available",
            "is_featured",
            "sold_count",
            "is_wishlisted",
            "created_at",
        ]

    def get_primary_image(self, obj):
        image = obj.primary_image
        return file_url(image.image) if image else None


class ProductDetailSerializer(ProductSummarySerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    related_products = serializers.SerializerMethodField()

    class Meta(ProductSummarySerializer.Meta):
        fields = ProductSummarySerializer.Meta.fields + [
            "description",
            "specifications",
            "images",
            "related_products",
            "updated_at",
        ]

    def get_related_products(self, obj):
        related = (
            Product.objects.filter(
                category=obj.category, status=Product.Status.ACTIVE
            )
            .exclude(pk=obj.pk)
            .order_by("-sold_count", "-created_at")[:4]
        )
        return ProductSummarySerializer(
            related, many=True, context=self.context
        ).data


class WishlistItemSerializer(serializers.ModelSerializer):
    product = ProductSummarySerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "created_at"]


class AdminCategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    image_upload = serializers.ImageField(write_only=True, required=False)

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image_url",
            "image_upload",
            "is_active",
            "sort_order",
            "product_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_product_count(self, obj):
        annotated = getattr(obj, "product_count", None)
        if annotated is not None:
            return annotated
        return obj.products.count()

    def get_image_url(self, obj):
        return file_url(obj.image)

    def validate_name(self, value):
        qs = Category.objects.filter(name__iexact=value.strip())
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A category with this name already exists.")
        return value.strip()

    def create(self, validated_data):
        image = validated_data.pop("image_upload", None)
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        category = Category.objects.create(**validated_data)
        if image:
            category.image = image
            category.save(update_fields=["image"])
        return category

    def update(self, instance, validated_data):
        image = validated_data.pop("image_upload", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if image:
            instance.image = image
        instance.save()
        return instance


class AdminProductSerializer(serializers.ModelSerializer):
    category_id = serializers.PrimaryKeyRelatedField(
        source="category", queryset=Category.objects.all(), write_only=True
    )
    category = CategorySummarySerializer(read_only=True)
    primary_image = serializers.SerializerMethodField()
    image_upload = serializers.ImageField(write_only=True, required=False)
    initial_stock = serializers.IntegerField(
        write_only=True, required=False, min_value=0, default=0
    )
    stock_status = serializers.CharField(read_only=True)
    stock_status_label = serializers.CharField(read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "brand",
            "category",
            "category_id",
            "short_description",
            "description",
            "price",
            "compare_at_price",
            "cost_price",
            "stock_quantity",
            "min_stock_level",
            "status",
            "is_featured",
            "specifications",
            "sold_count",
            "primary_image",
            "image_upload",
            "initial_stock",
            "stock_status",
            "stock_status_label",
            "discount_percent",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "slug",
            "stock_quantity",
            "sold_count",
            "created_at",
            "updated_at",
        ]

    def get_primary_image(self, obj):
        image = obj.primary_image
        return file_url(image.image) if image else None

    def validate_sku(self, value):
        value = value.strip().upper()
        qs = Product.objects.filter(sku__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This SKU is already in use.")
        return value

    def validate_name(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError("Product name is too short.")
        return value

    def validate(self, attrs):
        price = attrs.get("price", getattr(self.instance, "price", None))
        compare_at = attrs.get(
            "compare_at_price", getattr(self.instance, "compare_at_price", None)
        )
        if compare_at is not None and price is not None and compare_at <= price:
            raise serializers.ValidationError(
                {"compare_at_price": "Compare-at price must be greater than the price."}
            )
        return attrs

    def create(self, validated_data):
        image = validated_data.pop("image_upload", None)
        initial_stock = validated_data.pop("initial_stock", 0)
        validated_data["stock_quantity"] = 0
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        product = Product.objects.create(**validated_data)
        if image:
            ProductImage.objects.create(
                product=product,
                image=image,
                alt_text=product.name,
                is_primary=True,
            )
        if initial_stock:
            request = self.context.get("request")
            apply_stock_adjustment(
                product,
                initial_stock,
                InventoryTransaction.Type.STOCK_RECEIVED,
                "Initial stock on product creation",
                performed_by=request.user if request else None,
            )
            product.refresh_from_db()
        return product

    def update(self, instance, validated_data):
        image = validated_data.pop("image_upload", None)
        validated_data.pop("initial_stock", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if image:
            primary = instance.images.filter(is_primary=True).first()
            if primary:
                primary.image.delete(save=False)
                primary.image = image
                primary.alt_text = instance.name
                primary.save()
            else:
                ProductImage.objects.create(
                    product=instance,
                    image=image,
                    alt_text=instance.name,
                    is_primary=True,
                )
        return instance


class AdminInventorySerializer(serializers.ModelSerializer):
    category = CategorySummarySerializer(read_only=True)
    stock_status = serializers.CharField(read_only=True)
    stock_status_label = serializers.CharField(read_only=True)
    primary_image = serializers.SerializerMethodField()
    inventory_value = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "sku",
            "category",
            "price",
            "cost_price",
            "stock_quantity",
            "min_stock_level",
            "stock_status",
            "stock_status_label",
            "primary_image",
            "inventory_value",
            "status",
            "updated_at",
        ]

    def get_primary_image(self, obj):
        image = obj.primary_image
        return file_url(image.image) if image else None

    def get_inventory_value(self, obj):
        return str((obj.cost_price or Decimal("0.00")) * obj.stock_quantity)


class InventoryTransactionSerializer(serializers.ModelSerializer):
    performed_by_name = serializers.SerializerMethodField()
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    adjustment_type_label = serializers.CharField(
        source="get_adjustment_type_display", read_only=True
    )

    class Meta:
        model = InventoryTransaction
        fields = [
            "id",
            "product",
            "product_name",
            "sku",
            "previous_quantity",
            "adjustment_quantity",
            "new_quantity",
            "adjustment_type",
            "adjustment_type_label",
            "reason",
            "performed_by",
            "performed_by_name",
            "order",
            "order_number",
            "created_at",
        ]

    def get_performed_by_name(self, obj):
        if not obj.performed_by:
            return "System"
        return obj.performed_by.display_name


class InventoryAdjustmentSerializer(serializers.Serializer):
    adjustment_type = serializers.ChoiceField(
        choices=InventoryTransaction.Type.choices
    )
    quantity_change = serializers.IntegerField()
    reason = serializers.CharField(max_length=255)

    def validate_quantity_change(self, value):
        if value == 0:
            raise serializers.ValidationError("Quantity change cannot be zero.")
        return value

    def validate_reason(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Provide a reason for this adjustment.")
        return value.strip()
