from decimal import Decimal, InvalidOperation

from django.db.models import Count, Exists, F, OuterRef, Q
from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from config.pagination import AdminPagination, StandardPagination
from config.permissions import IsAdminRole

from .models import Category, Product, WishlistItem
from .serializers import (
    AdminCategorySerializer,
    AdminProductSerializer,
    CategorySerializer,
    ProductDetailSerializer,
    ProductSummarySerializer,
    WishlistItemSerializer,
)

PUBLIC_PRODUCT_ORDERING = {
    "newest": "-created_at",
    "-newest": "created_at",
    "price": "price",
    "-price": "-price",
    "popular": "-sold_count",
    "-popular": "sold_count",
    "name": "name",
    "-name": "-name",
}


def public_product_queryset(request):
    queryset = (
        Product.objects.filter(status=Product.Status.ACTIVE)
        .select_related("category")
        .prefetch_related("images")
    )
    if request.user and request.user.is_authenticated:
        queryset = queryset.annotate(
            is_wishlisted=Exists(
                WishlistItem.objects.filter(
                    user=request.user, product=OuterRef("pk")
                )
            )
        )
    return queryset


def filter_public_products(request, queryset):
    params = request.query_params
    search = params.get("search", "").strip()
    if search:
        queryset = queryset.filter(
            Q(name__icontains=search)
            | Q(brand__icontains=search)
            | Q(sku__icontains=search)
            | Q(short_description__icontains=search)
            | Q(description__icontains=search)
            | Q(category__name__icontains=search)
        )

    category = params.get("category", "").strip()
    if category:
        if category.isdigit():
            queryset = queryset.filter(category_id=category)
        else:
            queryset = queryset.filter(category__slug=category)

    for key, lookup in (("min_price", "price__gte"), ("max_price", "price__lte")):
        raw = params.get(key)
        if raw not in (None, ""):
            try:
                value = Decimal(raw)
            except (InvalidOperation, TypeError):
                continue
            queryset = queryset.filter(**{lookup: value})

    in_stock = params.get("in_stock")
    if in_stock is not None and in_stock.lower() in {"1", "true", "yes"}:
        queryset = queryset.filter(stock_quantity__gt=0)

    stock_status = params.get("stock_status", "").strip()
    if stock_status == Product.StockStatus.IN_STOCK:
        queryset = queryset.filter(stock_quantity__gt=0)
    elif stock_status == Product.StockStatus.LOW_STOCK:
        queryset = queryset.filter(
            stock_quantity__gt=0, stock_quantity__lte=F("min_stock_level")
        )
    elif stock_status == Product.StockStatus.OUT_OF_STOCK:
        queryset = queryset.filter(stock_quantity=0)

    featured = params.get("featured")
    if featured is not None and featured.lower() in {"1", "true", "yes"}:
        queryset = queryset.filter(is_featured=True)

    ordering = params.get("ordering") or params.get("sort") or "newest"
    queryset = queryset.order_by(
        PUBLIC_PRODUCT_ORDERING.get(ordering, "-created_at"), "-id"
    )
    return queryset


class CategoryListView(ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        return (
            Category.objects.filter(is_active=True)
            .annotate(
                active_product_count=Count(
                    "products", filter=Q(products__status=Product.Status.ACTIVE)
                )
            )
            .order_by("sort_order", "name")
        )


class CategoryDetailView(RetrieveAPIView):
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    queryset = Category.objects.filter(is_active=True)


class ProductListView(ListAPIView):
    serializer_class = ProductSummarySerializer
    permission_classes = [AllowAny]
    pagination_class = StandardPagination

    def get_queryset(self):
        return filter_public_products(self.request, public_product_queryset(self.request))


class ProductDetailView(RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"

    def get_queryset(self):
        return public_product_queryset(self.request)


class WishlistView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = (
            WishlistItem.objects.filter(user=request.user)
            .select_related("product__category")
            .prefetch_related("product__images")
        )
        return Response(
            {
                "count": items.count(),
                "results": WishlistItemSerializer(
                    items, many=True, context={"request": request}
                ).data,
            }
        )

    def post(self, request):
        product_id = request.data.get("product_id")
        try:
            product = Product.objects.get(
                pk=product_id, status=Product.Status.ACTIVE
            )
        except (Product.DoesNotExist, ValueError, TypeError):
            return Response(
                {"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND
            )
        item, created = WishlistItem.objects.get_or_create(
            user=request.user, product=product
        )
        return Response(
            WishlistItemSerializer(item, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class WishlistItemView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, product_id):
        deleted, _ = WishlistItem.objects.filter(
            user=request.user, product_id=product_id
        ).delete()
        if not deleted:
            return Response(
                {"detail": "Item is not in your wishlist."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminCategoryViewSet(ModelViewSet):
    serializer_class = AdminCategorySerializer
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination
    search_fields = ["name", "description"]
    ordering_fields = ["name", "sort_order", "created_at"]

    def get_queryset(self):
        return Category.objects.annotate(product_count=Count("products")).order_by(
            "sort_order", "name"
        )

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "This category still contains products. Move or delete "
                        "those products first."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class AdminProductViewSet(ModelViewSet):
    serializer_class = AdminProductSerializer
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination
    search_fields = ["name", "sku", "brand", "category__name"]
    ordering_fields = ["name", "price", "stock_quantity", "created_at", "sold_count"]

    def get_queryset(self):
        queryset = (
            Product.objects.select_related("category")
            .prefetch_related("images")
            .order_by("-created_at")
        )
        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(brand__icontains=search)
                | Q(category__name__icontains=search)
            )
        category = params.get("category", "").strip()
        if category:
            queryset = queryset.filter(category_id=category) if category.isdigit() else queryset.filter(category__slug=category)
        status_filter = params.get("status", "").strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        stock_status = params.get("stock_status", "").strip()
        if stock_status == Product.StockStatus.IN_STOCK:
            queryset = queryset.filter(stock_quantity__gt=0)
        elif stock_status == Product.StockStatus.LOW_STOCK:
            queryset = queryset.filter(
                stock_quantity__gt=0, stock_quantity__lte=F("min_stock_level")
            )
        elif stock_status == Product.StockStatus.OUT_OF_STOCK:
            queryset = queryset.filter(stock_quantity=0)
        featured = params.get("featured")
        if featured is not None and featured.lower() in {"1", "true", "yes"}:
            queryset = queryset.filter(is_featured=True)
        ordering = params.get("ordering", "-created_at")
        allowed = {
            "name",
            "-name",
            "price",
            "-price",
            "stock_quantity",
            "-stock_quantity",
            "created_at",
            "-created_at",
            "sold_count",
            "-sold_count",
        }
        if ordering in allowed:
            queryset = queryset.order_by(ordering)
        return queryset
