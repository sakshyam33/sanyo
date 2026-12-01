from datetime import date, datetime, timedelta
from decimal import Decimal

from django.db.models import Count, F, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from catalog.models import Category, Product
from catalog.serializers import AdminInventorySerializer, ProductSummarySerializer
from config.permissions import IsAdminRole
from orders.models import Order, OrderItem
from orders.serializers import AdminOrderListSerializer

ZERO = Decimal("0.00")


def money(value):
    return str((value or ZERO).quantize(Decimal("0.01")))


def percent_change(current, previous):
    if previous in (None, 0, ZERO):
        return None
    return round(float((current - previous) / previous * 100), 1)


def parse_date(value, fallback):
    if not value:
        return fallback
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return None


def sales_series(orders, start, end, period):
    """Group order totals into continuous day/week/month buckets."""
    revenue = {}
    counts = {}
    for order in orders:
        local = timezone.localtime(order.created_at).date()
        if period == "week":
            bucket = local - timedelta(days=local.weekday())
        elif period == "month":
            bucket = local.replace(day=1)
        else:
            bucket = local
        revenue[bucket] = revenue.get(bucket, ZERO) + order.total
        counts[bucket] = counts.get(bucket, 0) + 1

    buckets = []
    if period == "month":
        cursor = start.replace(day=1)
        while cursor <= end:
            buckets.append(cursor)
            cursor = (cursor.replace(day=28) + timedelta(days=4)).replace(day=1)
    elif period == "week":
        cursor = start - timedelta(days=start.weekday())
        while cursor <= end:
            buckets.append(cursor)
            cursor += timedelta(days=7)
    else:
        cursor = start
        while cursor <= end:
            buckets.append(cursor)
            cursor += timedelta(days=1)

    return [
        {
            "date": bucket.isoformat(),
            "label": (
                bucket.strftime("%b %Y")
                if period == "month"
                else bucket.strftime("%b %d")
            ),
            "revenue": money(revenue.get(bucket, ZERO)),
            "orders": counts.get(bucket, 0),
        }
        for bucket in buckets
    ]


class AdminDashboardView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        today = timezone.localdate()
        products = Product.objects.all()
        total_products = products.count()
        inventory_quantity = (
            products.aggregate(total=Coalesce(Sum("stock_quantity"), 0))["total"]
        )
        low_stock_qs = products.filter(
            stock_quantity__gt=0, stock_quantity__lte=F("min_stock_level")
        )
        out_of_stock_qs = products.filter(stock_quantity=0)
        orders = Order.objects.all()
        total_sales = orders.exclude(status=Order.Status.CANCELLED).aggregate(
            total=Coalesce(Sum("total"), ZERO)
        )["total"]

        start = today - timedelta(days=13)
        recent_sales_orders = list(
            orders.exclude(status=Order.Status.CANCELLED)
            .filter(created_at__date__range=(start, today))
            .only("id", "total", "created_at")
        )

        recent_orders = (
            orders.select_related("user")
            .prefetch_related("items")
            .order_by("-created_at")[:6]
        )
        best_sellers = (
            products.filter(sold_count__gt=0)
            .select_related("category")
            .prefetch_related("images")
            .order_by("-sold_count")[:5]
        )
        low_stock_items = (
            low_stock_qs.select_related("category")
            .prefetch_related("images")
            .order_by("stock_quantity")[:6]
        )
        inventory_by_category = list(
            Category.objects.annotate(
                units=Coalesce(Sum("products__stock_quantity"), 0),
                product_count=Count("products"),
            )
            .values("name", "units", "product_count")
            .order_by("-units")
        )
        status_breakdown = list(
            orders.values("status").annotate(count=Count("id")).order_by("status")
        )

        return Response(
            {
                "stats": {
                    "total_products": total_products,
                    "inventory_quantity": inventory_quantity,
                    "low_stock_count": low_stock_qs.count(),
                    "out_of_stock_count": out_of_stock_qs.count(),
                    "total_orders": orders.count(),
                    "pending_orders": orders.filter(
                        status=Order.Status.PENDING
                    ).count(),
                    "total_sales": money(total_sales),
                    "average_order_value": money(
                        total_sales
                        / max(
                            orders.exclude(
                                status=Order.Status.CANCELLED
                            ).count(),
                            1,
                        )
                    ),
                    "new_customers": User.objects.filter(
                        role=User.Role.CUSTOMER,
                        date_joined__date__gte=today - timedelta(days=30),
                    ).count(),
                },
                "recent_orders": AdminOrderListSerializer(
                    recent_orders, many=True, context={"request": request}
                ).data,
                "best_sellers": ProductSummarySerializer(
                    best_sellers, many=True, context={"request": request}
                ).data,
                "low_stock_items": AdminInventorySerializer(
                    low_stock_items, many=True, context={"request": request}
                ).data,
                "inventory_by_category": inventory_by_category,
                "sales_series": sales_series(
                    recent_sales_orders, start, today, "day"
                ),
                "status_breakdown": status_breakdown,
            }
        )


class AdminSalesAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        today = timezone.localdate()
        period = request.query_params.get("period", "day")
        if period not in {"day", "week", "month"}:
            return Response(
                {"detail": "Period must be day, week or month."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        end = parse_date(request.query_params.get("end"), today)
        start = parse_date(
            request.query_params.get("start"), end - timedelta(days=29)
        )
        if not start or not end or start > end:
            return Response(
                {"detail": "Provide a valid date range."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if (end - start).days > 366:
            return Response(
                {"detail": "Date range cannot exceed 366 days."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        span = (end - start).days + 1
        prev_end = start - timedelta(days=1)
        prev_start = prev_end - timedelta(days=span - 1)

        range_orders = list(
            Order.objects.filter(created_at__date__range=(start, end)).only(
                "id",
                "total",
                "created_at",
                "status",
                "payment_method",
                "payment_status",
            )
        )
        valid_orders = [
            order
            for order in range_orders
            if order.status != Order.Status.CANCELLED
        ]
        valid_ids = [order.id for order in valid_orders]
        items = list(
            OrderItem.objects.filter(order_id__in=valid_ids).select_related(
                "product__category"
            )
        )

        revenue = sum((order.total for order in valid_orders), ZERO)
        previous_revenue = (
            Order.objects.filter(
                created_at__date__range=(prev_start, prev_end)
            )
            .exclude(status=Order.Status.CANCELLED)
            .aggregate(total=Coalesce(Sum("total"), ZERO))["total"]
        )
        units_sold = sum(item.quantity for item in items)

        top_map = {}
        category_map = {}
        for item in items:
            key = item.sku
            row = top_map.setdefault(
                key,
                {
                    "product_id": item.product_id,
                    "name": item.product_name,
                    "sku": item.sku,
                    "units": 0,
                    "revenue": ZERO,
                },
            )
            row["units"] += item.quantity
            row["revenue"] += item.line_total
            category_name = (
                item.product.category.name
                if item.product and item.product.category
                else "Other"
            )
            category_map[category_name] = (
                category_map.get(category_name, ZERO) + item.line_total
            )

        top_products = sorted(
            top_map.values(), key=lambda row: row["units"], reverse=True
        )[:8]
        for row in top_products:
            row["revenue"] = money(row["revenue"])

        payment_breakdown = {}
        status_breakdown = {}
        for order in range_orders:
            payment_breakdown[order.payment_method] = (
                payment_breakdown.get(order.payment_method, 0) + 1
            )
            status_breakdown[order.status] = (
                status_breakdown.get(order.status, 0) + 1
            )

        return Response(
            {
                "period": period,
                "start": start.isoformat(),
                "end": end.isoformat(),
                "summary": {
                    "total_revenue": money(revenue),
                    "total_orders": len(valid_orders),
                    "cancelled_orders": len(range_orders) - len(valid_orders),
                    "units_sold": units_sold,
                    "average_order_value": money(
                        revenue / len(valid_orders) if valid_orders else ZERO
                    ),
                    "previous_revenue": money(previous_revenue),
                    "revenue_change_percent": percent_change(
                        revenue, previous_revenue
                    ),
                },
                "series": sales_series(valid_orders, start, end, period),
                "top_products": top_products,
                "by_category": sorted(
                    [
                        {"name": name, "revenue": money(value)}
                        for name, value in category_map.items()
                    ],
                    key=lambda row: Decimal(row["revenue"]),
                    reverse=True,
                ),
                "status_breakdown": [
                    {"status": key, "count": value}
                    for key, value in sorted(status_breakdown.items())
                ],
                "payment_breakdown": [
                    {"method": key, "count": value}
                    for key, value in sorted(payment_breakdown.items())
                ],
            }
        )
