from django.db import connection
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from accounts.views import (
    AddressViewSet,
    AdminCustomerListView,
    ChangePasswordView,
    LoginView,
    LogoutView,
    MeView,
    NewsletterSubscribeView,
    RegisterView,
)
from adminpanel.views import AdminDashboardView, AdminSalesAnalyticsView
from cart.views import (
    CartItemCreateView,
    CartItemDetailView,
    CartMergeView,
    CartView,
)
from catalog.views import (
    AdminCategoryViewSet,
    AdminProductViewSet,
    CategoryDetailView,
    CategoryListView,
    ProductDetailView,
    ProductListView,
    WishlistItemView,
    WishlistView,
)
from inventory.views import (
    AdminInventoryAdjustView,
    AdminInventoryListView,
    AdminInventorySummaryView,
    AdminInventoryTransactionListView,
)
from orders.views import (
    AdminOrderDetailView,
    AdminOrderListView,
    AdminOrderStatusView,
    OrderCancelView,
    OrderDetailView,
    OrderListCreateView,
)


class HealthView(APIView):
    permission_classes = []
    authentication_classes = []

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            database = "ok"
        except Exception:
            database = "unavailable"
        return Response({"status": "ok", "database": database})


router = DefaultRouter()
router.register("auth/addresses", AddressViewSet, basename="address")
router.register("admin/products", AdminProductViewSet, basename="admin-product")
router.register("admin/categories", AdminCategoryViewSet, basename="admin-category")

urlpatterns = [
    path("health/", HealthView.as_view(), name="health"),
    # Authentication
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="change-password"),
    path("newsletter/", NewsletterSubscribeView.as_view(), name="newsletter"),
    # Catalog
    path("products/", ProductListView.as_view(), name="product-list"),
    path("products/<slug:slug>/", ProductDetailView.as_view(), name="product-detail"),
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path(
        "categories/<slug:slug>/",
        CategoryDetailView.as_view(),
        name="category-detail",
    ),
    path("wishlist/", WishlistView.as_view(), name="wishlist"),
    path(
        "wishlist/<int:product_id>/",
        WishlistItemView.as_view(),
        name="wishlist-item",
    ),
    # Cart
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemCreateView.as_view(), name="cart-add"),
    path(
        "cart/items/<int:item_id>/",
        CartItemDetailView.as_view(),
        name="cart-item",
    ),
    path("cart/merge/", CartMergeView.as_view(), name="cart-merge"),
    # Customer orders
    path("orders/", OrderListCreateView.as_view(), name="order-list"),
    path(
        "orders/<str:order_number>/",
        OrderDetailView.as_view(),
        name="order-detail",
    ),
    path(
        "orders/<str:order_number>/cancel/",
        OrderCancelView.as_view(),
        name="order-cancel",
    ),
    # Admin
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("admin/sales/", AdminSalesAnalyticsView.as_view(), name="admin-sales"),
    path(
        "admin/customers/",
        AdminCustomerListView.as_view(),
        name="admin-customers",
    ),
    path(
        "admin/inventory/",
        AdminInventoryListView.as_view(),
        name="admin-inventory",
    ),
    path(
        "admin/inventory/summary/",
        AdminInventorySummaryView.as_view(),
        name="admin-inventory-summary",
    ),
    path(
        "admin/inventory/transactions/",
        AdminInventoryTransactionListView.as_view(),
        name="admin-inventory-transactions",
    ),
    path(
        "admin/inventory/<int:product_id>/adjust/",
        AdminInventoryAdjustView.as_view(),
        name="admin-inventory-adjust",
    ),
    path("admin/orders/", AdminOrderListView.as_view(), name="admin-orders"),
    path(
        "admin/orders/<str:order_number>/",
        AdminOrderDetailView.as_view(),
        name="admin-order-detail",
    ),
    path(
        "admin/orders/<str:order_number>/status/",
        AdminOrderStatusView.as_view(),
        name="admin-order-status",
    ),
    path("", include(router.urls)),
]
