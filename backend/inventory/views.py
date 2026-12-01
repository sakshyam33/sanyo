from decimal import Decimal

from django.db.models import DecimalField, F, Q, Sum
from django.db.models.functions import Coalesce
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product
from catalog.serializers import (
    AdminInventorySerializer,
    InventoryAdjustmentSerializer,
    InventoryTransactionSerializer,
)
from config.pagination import AdminPagination
from config.permissions import IsAdminRole

from .models import InventoryTransaction
from .services import apply_stock_adjustment


class AdminInventoryListView(ListAPIView):
    serializer_class = AdminInventorySerializer
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = Product.objects.select_related("category").prefetch_related(
            "images"
        )
        params = self.request.query_params
        search = params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(sku__icontains=search)
                | Q(brand__icontains=search)
            )
        category = params.get("category", "").strip()
        if category:
            queryset = (
                queryset.filter(category_id=category)
                if category.isdigit()
                else queryset.filter(category__slug=category)
            )
        stock_status = params.get("stock_status", "").strip()
        if stock_status == Product.StockStatus.IN_STOCK:
            queryset = queryset.filter(stock_quantity__gt=F("min_stock_level"))
        elif stock_status == Product.StockStatus.LOW_STOCK:
            queryset = queryset.filter(
                stock_quantity__gt=0, stock_quantity__lte=F("min_stock_level")
            )
        elif stock_status == Product.StockStatus.OUT_OF_STOCK:
            queryset = queryset.filter(stock_quantity=0)
        status_filter = params.get("status", "").strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        ordering = params.get("ordering", "stock_quantity")
        allowed = {
            "stock_quantity",
            "-stock_quantity",
            "name",
            "-name",
            "updated_at",
            "-updated_at",
            "price",
            "-price",
        }
        if ordering in allowed:
            queryset = queryset.order_by(ordering, "name")
        else:
            queryset = queryset.order_by("stock_quantity", "name")
        return queryset


class AdminInventoryAdjustView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, product_id):
        try:
            product = Product.objects.get(pk=product_id)
        except Product.DoesNotExist:
            return Response(
                {"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = InventoryAdjustmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ledger = apply_stock_adjustment(
            product,
            serializer.validated_data["quantity_change"],
            serializer.validated_data["adjustment_type"],
            serializer.validated_data["reason"],
            performed_by=request.user,
        )
        product.refresh_from_db()
        return Response(
            {
                "product": AdminInventorySerializer(
                    product, context={"request": request}
                ).data,
                "transaction": InventoryTransactionSerializer(
                    ledger, context={"request": request}
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminInventoryTransactionListView(ListAPIView):
    serializer_class = InventoryTransactionSerializer
    permission_classes = [IsAdminRole]
    pagination_class = AdminPagination

    def get_queryset(self):
        queryset = InventoryTransaction.objects.select_related(
            "performed_by", "order"
        )
        params = self.request.query_params
        product_id = params.get("product", "").strip()
        if product_id.isdigit():
            queryset = queryset.filter(product_id=product_id)
        adjustment_type = params.get("adjustment_type", "").strip()
        if adjustment_type:
            queryset = queryset.filter(adjustment_type=adjustment_type)
        search = params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(product_name__icontains=search)
                | Q(sku__icontains=search)
                | Q(reason__icontains=search)
                | Q(order__order_number__icontains=search)
            )
        start = params.get("start", "").strip()
        end = params.get("end", "").strip()
        if start:
            queryset = queryset.filter(created_at__date__gte=start)
        if end:
            queryset = queryset.filter(created_at__date__lte=end)
        return queryset


class AdminInventorySummaryView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        products = Product.objects.all()
        total_units = products.aggregate(
            total=Coalesce(Sum("stock_quantity"), 0)
        )["total"]
        inventory_value = products.aggregate(
            total=Coalesce(
                Sum(
                    F("cost_price") * F("stock_quantity"),
                    output_field=DecimalField(max_digits=14, decimal_places=2),
                ),
                Decimal("0.00"),
            )
        )["total"]
        return Response(
            {
                "total_products": products.count(),
                "total_units": total_units,
                "low_stock": products.filter(
                    stock_quantity__gt=0,
                    stock_quantity__lte=F("min_stock_level"),
                ).count(),
                "out_of_stock": products.filter(stock_quantity=0).count(),
                "inventory_value": str(inventory_value),
            }
        )
