"""End-to-end API tests for the PaperNest backend.

Run with:
    venv/bin/python backend/manage.py test tests -v 2

The suite covers authentication, permissions, catalog filtering, guest and
customer carts, checkout/stock deduction, cancellation/restoration, the
inventory ledger, admin CRUD and sales analytics.
"""

from datetime import timedelta
from decimal import Decimal

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import Address, NewsletterSubscriber, User
from cart.models import Cart, CartItem
from catalog.models import Category, Product, WishlistItem
from inventory.models import InventoryTransaction
from orders.models import Order, OrderItem, OrderStatusHistory


@override_settings(
    PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"]
)
class BaseAPITestCase(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.category = Category.objects.create(
            name="Writing Instruments",
            slug="writing-instruments",
            description="Pens and pencils",
            sort_order=1,
        )
        self.product = self.make_product(
            name="Test Fountain Pen",
            slug="test-fountain-pen",
            sku="PN-T-001",
            price="10.00",
            stock_quantity=10,
            min_stock_level=3,
        )
        self.customer = User.objects.create_user(
            email="customer@test.com",
            password="Customer@12345",
            full_name="Test Customer",
            role=User.Role.CUSTOMER,
        )
        self.other_customer = User.objects.create_user(
            email="other@test.com",
            password="Customer@12345",
            full_name="Other Customer",
            role=User.Role.CUSTOMER,
        )
        self.admin = User.objects.create_user(
            email="admin@test.com",
            password="Admin@12345",
            full_name="Test Admin",
            role=User.Role.ADMIN,
            is_staff=True,
        )

    def make_product(self, **overrides):
        values = {
            "name": "Test Product",
            "slug": "test-product",
            "sku": "PN-T-999",
            "category": self.category,
            "short_description": "A test product",
            "description": "A product used by the automated test suite.",
            "price": Decimal("10.00"),
            "cost_price": Decimal("4.00"),
            "stock_quantity": 10,
            "min_stock_level": 3,
            "status": Product.Status.ACTIVE,
            "specifications": {"Material": "Paper"},
        }
        values.update(overrides)
        return Product.objects.create(**values)

    def auth(self, user=None):
        self.client.force_authenticate(user=user or self.customer)
        self.client.credentials()

    def guest(self, token="guest-token-123456"):
        self.client.force_authenticate(user=None)
        self.client.credentials(HTTP_X_CART_TOKEN=token)

    def checkout_payload(self, **overrides):
        payload = {
            "shipping_name": "Test Customer",
            "email": "customer@test.com",
            "phone": "+977 9800000000",
            "shipping_line1": "12 Test Lane",
            "shipping_line2": "Apt 2",
            "shipping_city": "Kathmandu",
            "shipping_state": "Bagmati",
            "shipping_postal_code": "44600",
            "shipping_country": "Nepal",
            "payment_method": "card",
            "notes": "Please leave with the concierge.",
            "save_address": False,
        }
        payload.update(overrides)
        return payload

    def add_to_cart(self, product=None, quantity=1):
        product = product or self.product
        return self.client.post(
            "/api/cart/items/",
            {"product_id": product.id, "quantity": quantity},
            format="json",
        )

    def create_order(
        self,
        user=None,
        product=None,
        quantity=1,
        status=Order.Status.PENDING,
        payment_method=Order.PaymentMethod.CARD,
        total=None,
        created_at=None,
        suffix="1",
    ):
        user = user or self.customer
        product = product or self.product
        unit_price = Decimal(str(product.price))
        subtotal = unit_price * quantity
        shipping = Decimal("0.00") if subtotal >= Decimal("75.00") else Decimal("6.95")
        order = Order.objects.create(
            user=user,
            order_number=f"PN-TEST-{suffix}",
            email=user.email,
            phone="+977 9800000000",
            shipping_name=user.full_name,
            shipping_line1="12 Test Lane",
            shipping_city="Kathmandu",
            shipping_state="Bagmati",
            shipping_postal_code="44600",
            shipping_country="Nepal",
            status=status,
            payment_method=payment_method,
            payment_status=(
                Order.PaymentStatus.PAID
                if payment_method == Order.PaymentMethod.CARD
                else Order.PaymentStatus.PENDING
            ),
            subtotal=subtotal,
            shipping_fee=shipping,
            total=total if total is not None else subtotal + shipping,
            stock_deducted=True,
        )
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=product.name,
            sku=product.sku,
            unit_price=unit_price,
            quantity=quantity,
            line_total=subtotal,
        )
        OrderStatusHistory.objects.create(
            order=order,
            status=Order.Status.PENDING,
            note="Order placed",
            changed_by=user,
        )
        if created_at:
            Order.objects.filter(pk=order.pk).update(created_at=created_at)
            order.refresh_from_db()
        return order


class AuthTests(BaseAPITestCase):
    def test_register_creates_customer_with_hashed_password(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "New Reader",
                "email": "New.Reader@Example.com",
                "phone": "+977 9811111111",
                "password": "NewReader@123",
                "password_confirm": "NewReader@123",
                "newsletter_opt_in": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertFalse(response.data["user"]["is_admin"])
        user = User.objects.get(email="new.reader@example.com")
        self.assertTrue(user.check_password("NewReader@123"))
        self.assertFalse(user.password.startswith("NewReader"))
        self.assertEqual(user.role, User.Role.CUSTOMER)
        self.assertTrue(user.profile.newsletter_opt_in)

    def test_register_rejects_password_mismatch(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "New Reader",
                "email": "new@example.com",
                "password": "NewReader@123",
                "password_confirm": "Different@123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password_confirm", response.data)

    def test_register_rejects_duplicate_email_case_insensitively(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "Duplicate",
                "email": "CUSTOMER@TEST.COM",
                "password": "Another@12345",
                "password_confirm": "Another@12345",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_register_rejects_weak_password(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "full_name": "Weak Password",
                "email": "weak@example.com",
                "password": "12345678",
                "password_confirm": "12345678",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_login_returns_jwt_and_user(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "CUSTOMER@TEST.COM", "password": "Customer@12345"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "customer@test.com")
        self.assertFalse(response.data["user"]["is_admin"])

    def test_login_rejects_invalid_credentials(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "customer@test.com", "password": "wrong-password"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Invalid email or password.")

    def test_me_requires_authentication_and_updates_profile(self):
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        self.auth()
        response = self.client.patch(
            "/api/auth/me/",
            {
                "full_name": "Updated Name",
                "phone": "+977 9822222222",
                "date_of_birth": "1994-04-12",
                "newsletter_opt_in": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["full_name"], "Updated Name")
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.full_name, "Updated Name")
        self.assertTrue(self.customer.profile.newsletter_opt_in)

    def test_change_password_validates_current_password_and_persists(self):
        self.auth()
        bad = self.client.post(
            "/api/auth/change-password/",
            {
                "current_password": "not-my-password",
                "new_password": "BrandNew@123",
                "confirm_password": "BrandNew@123",
            },
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        good = self.client.post(
            "/api/auth/change-password/",
            {
                "current_password": "Customer@12345",
                "new_password": "BrandNew@123",
                "confirm_password": "BrandNew@123",
            },
            format="json",
        )
        self.assertEqual(good.status_code, 200, good.data)
        self.customer.refresh_from_db()
        self.assertTrue(self.customer.check_password("BrandNew@123"))
        self.client.force_authenticate(user=None)
        login = self.client.post(
            "/api/auth/login/",
            {"email": "customer@test.com", "password": "BrandNew@123"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_logout_blacklists_refresh_token(self):
        login = self.client.post(
            "/api/auth/login/",
            {"email": "customer@test.com", "password": "Customer@12345"},
            format="json",
        )
        refresh = login.data["refresh"]
        access = login.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        logout = self.client.post(
            "/api/auth/logout/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(logout.status_code, 205)
        self.client.credentials()
        refresh_response = self.client.post(
            "/api/auth/refresh/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(refresh_response.status_code, 401)

    def test_addresses_are_scoped_and_only_one_default(self):
        self.auth()
        first = self.client.post(
            "/api/auth/addresses/",
            {
                "label": "Home",
                "full_name": "Test Customer",
                "phone": "+977 9800000000",
                "line1": "12 Test Lane",
                "line2": "",
                "city": "Kathmandu",
                "state": "Bagmati",
                "postal_code": "44600",
                "country": "Nepal",
                "is_default": True,
            },
            format="json",
        )
        self.assertEqual(first.status_code, 201, first.data)
        second = self.client.post(
            "/api/auth/addresses/",
            {
                "label": "Work",
                "full_name": "Test Customer",
                "phone": "+977 9800000000",
                "line1": "99 Office Road",
                "line2": "",
                "city": "Lalitpur",
                "state": "Bagmati",
                "postal_code": "44700",
                "country": "Nepal",
                "is_default": True,
            },
            format="json",
        )
        self.assertEqual(second.status_code, 201, second.data)
        self.assertFalse(Address.objects.get(pk=first.data["id"]).is_default)
        self.assertTrue(Address.objects.get(pk=second.data["id"]).is_default)
        Address.objects.create(
            user=self.other_customer,
            label="Other",
            full_name="Other",
            phone="+977 9800000001",
            line1="1 Other Street",
            city="Pokhara",
            postal_code="33700",
        )
        listed = self.client.get("/api/auth/addresses/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(len(listed.data), 2)
        self.assertTrue(all(row["full_name"] == "Test Customer" for row in listed.data))

    def test_newsletter_is_idempotent(self):
        first = self.client.post(
            "/api/newsletter/", {"email": "Reader@Example.com"}, format="json"
        )
        second = self.client.post(
            "/api/newsletter/", {"email": "reader@example.com"}, format="json"
        )
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(NewsletterSubscriber.objects.count(), 1)
        self.assertTrue(NewsletterSubscriber.objects.get().is_active)


class PermissionTests(BaseAPITestCase):
    def test_anonymous_cannot_access_protected_endpoints(self):
        for url in [
            "/api/auth/me/",
            "/api/cart/merge/",
            "/api/orders/",
            "/api/wishlist/",
            "/api/admin/dashboard/",
            "/api/admin/products/",
            "/api/admin/inventory/",
            "/api/admin/orders/",
            "/api/admin/sales/",
        ]:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 401)

    def test_customer_cannot_access_admin_endpoints(self):
        self.auth(self.customer)
        for url in [
            "/api/admin/dashboard/",
            "/api/admin/products/",
            "/api/admin/categories/",
            "/api/admin/inventory/",
            "/api/admin/inventory/summary/",
            "/api/admin/inventory/transactions/",
            "/api/admin/orders/",
            "/api/admin/sales/",
            "/api/admin/customers/",
        ]:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 403)

    def test_customer_cannot_adjust_stock(self):
        self.auth(self.customer)
        response = self.client.post(
            f"/api/admin/inventory/{self.product.id}/adjust/",
            {
                "adjustment_type": "stock_received",
                "quantity_change": 5,
                "reason": "Attempted by customer",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)

    def test_admin_can_access_admin_endpoints(self):
        self.auth(self.admin)
        for url in [
            "/api/admin/dashboard/",
            "/api/admin/products/",
            "/api/admin/categories/",
            "/api/admin/inventory/",
            "/api/admin/inventory/summary/",
            "/api/admin/inventory/transactions/",
            "/api/admin/orders/",
            "/api/admin/sales/",
            "/api/admin/customers/",
        ]:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)


class CatalogTests(BaseAPITestCase):
    def setUp(self):
        super().setUp()
        self.draft = self.make_product(
            name="Draft Notebook",
            slug="draft-notebook",
            sku="PN-T-002",
            status=Product.Status.DRAFT,
        )
        self.archived = self.make_product(
            name="Archived Notebook",
            slug="archived-notebook",
            sku="PN-T-003",
            status=Product.Status.ARCHIVED,
        )
        self.out_of_stock = self.make_product(
            name="Out of Stock Marker",
            slug="out-of-stock-marker",
            sku="PN-T-004",
            price="4.00",
            stock_quantity=0,
        )
        self.low_stock = self.make_product(
            name="Low Stock Pencil",
            slug="low-stock-pencil",
            sku="PN-T-005",
            price="2.00",
            stock_quantity=2,
            min_stock_level=5,
        )

    def test_public_list_only_returns_active_products(self):
        response = self.client.get("/api/products/?page_size=100")
        self.assertEqual(response.status_code, 200)
        slugs = {row["slug"] for row in response.data["results"]}
        self.assertIn("test-fountain-pen", slugs)
        self.assertIn("out-of-stock-marker", slugs)
        self.assertNotIn("draft-notebook", slugs)
        self.assertNotIn("archived-notebook", slugs)

    def test_search_category_price_featured_and_stock_filters(self):
        featured = self.make_product(
            name="Featured Journal",
            slug="featured-journal",
            sku="PN-T-006",
            price="25.00",
            is_featured=True,
            brand="PaperNest Atelier",
        )
        response = self.client.get("/api/products/?search=atelier")
        self.assertEqual([row["slug"] for row in response.data["results"]], ["featured-journal"])
        response = self.client.get("/api/products/?category=writing-instruments")
        self.assertGreaterEqual(response.data["count"], 4)
        response = self.client.get("/api/products/?min_price=5&max_price=15")
        prices = [Decimal(row["price"]) for row in response.data["results"]]
        self.assertTrue(all(Decimal("5") <= price <= Decimal("15") for price in prices))
        response = self.client.get("/api/products/?featured=1")
        self.assertEqual([row["slug"] for row in response.data["results"]], ["featured-journal"])
        response = self.client.get("/api/products/?stock_status=out_of_stock")
        self.assertEqual([row["slug"] for row in response.data["results"]], ["out-of-stock-marker"])
        response = self.client.get("/api/products/?stock_status=low_stock")
        self.assertEqual([row["slug"] for row in response.data["results"]], ["low-stock-pencil"])
        self.assertEqual(featured.stock_status, Product.StockStatus.IN_STOCK)

    def test_product_detail_hides_drafts_and_returns_related_products(self):
        response = self.client.get(f"/api/products/{self.product.slug}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["slug"], "test-fountain-pen")
        self.assertIn("related_products", response.data)
        self.assertEqual(
            self.client.get(f"/api/products/{self.draft.slug}/").status_code, 404
        )

    def test_category_counts_only_active_products(self):
        response = self.client.get("/api/categories/")
        self.assertEqual(response.status_code, 200)
        row = next(item for item in response.data if item["slug"] == "writing-instruments")
        self.assertEqual(row["product_count"], 3)

    def test_wishlist_add_list_mark_and_remove(self):
        self.assertEqual(self.client.get("/api/wishlist/").status_code, 401)
        self.auth()
        first = self.client.post(
            "/api/wishlist/", {"product_id": self.product.id}, format="json"
        )
        self.assertEqual(first.status_code, 201, first.data)
        second = self.client.post(
            "/api/wishlist/", {"product_id": self.product.id}, format="json"
        )
        self.assertEqual(second.status_code, 200)
        self.assertEqual(WishlistItem.objects.count(), 1)
        listed = self.client.get("/api/wishlist/")
        self.assertEqual(listed.data["count"], 1)
        products = self.client.get("/api/products/?search=fountain")
        self.assertTrue(products.data["results"][0]["is_wishlisted"])
        removed = self.client.delete(f"/api/wishlist/{self.product.id}/")
        self.assertEqual(removed.status_code, 204)
        self.assertEqual(
            self.client.delete(f"/api/wishlist/{self.product.id}/").status_code, 404
        )


class CartTests(BaseAPITestCase):
    def test_guest_requires_valid_cart_token(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/api/cart/").status_code, 400)
        self.client.credentials(HTTP_X_CART_TOKEN="bad token!")
        self.assertEqual(self.client.get("/api/cart/").status_code, 400)

    def test_guest_cart_add_update_and_remove(self):
        self.guest()
        empty = self.client.get("/api/cart/")
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.data["item_count"], 0)
        added = self.add_to_cart(quantity=2)
        self.assertEqual(added.status_code, 201, added.data)
        self.assertEqual(added.data["item_count"], 2)
        self.assertEqual(added.data["subtotal"], "20.00")
        self.assertEqual(added.data["shipping_fee"], "6.95")
        self.assertEqual(added.data["total"], "26.95")
        item_id = added.data["items"][0]["id"]
        incremented = self.add_to_cart(quantity=3)
        self.assertEqual(incremented.status_code, 201)
        self.assertEqual(incremented.data["item_count"], 5)
        over = self.client.patch(
            f"/api/cart/items/{item_id}/", {"quantity": 11}, format="json"
        )
        self.assertEqual(over.status_code, 400)
        updated = self.client.patch(
            f"/api/cart/items/{item_id}/", {"quantity": 4}, format="json"
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["item_count"], 4)
        removed = self.client.delete(f"/api/cart/items/{item_id}/")
        self.assertEqual(removed.status_code, 200)
        self.assertEqual(removed.data["item_count"], 0)
        self.assertEqual(Cart.objects.filter(guest_token="guest-token-123456").count(), 1)

    def test_cart_rejects_unavailable_and_insufficient_stock(self):
        self.guest()
        self.assertEqual(self.add_to_cart(quantity=11).status_code, 400)
        self.out_of_stock = self.make_product(
            name="Sold Out",
            slug="sold-out",
            sku="PN-T-010",
            stock_quantity=0,
        )
        self.assertEqual(self.add_to_cart(self.out_of_stock).status_code, 400)
        self.draft = self.make_product(
            name="Draft Item",
            slug="draft-item",
            sku="PN-T-011",
            status=Product.Status.DRAFT,
        )
        self.assertEqual(self.add_to_cart(self.draft).status_code, 400)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_free_shipping_threshold(self):
        expensive = self.make_product(
            name="Large Desk Mat",
            slug="large-desk-mat",
            sku="PN-T-012",
            price="70.00",
            stock_quantity=5,
        )
        self.guest()
        added = self.add_to_cart(expensive, quantity=1)
        self.assertEqual(added.status_code, 201)
        self.assertEqual(added.data["shipping_fee"], "6.95")
        self.assertEqual(added.data["free_shipping_remaining"], "5.00")
        item_id = added.data["items"][0]["id"]
        updated = self.client.patch(
            f"/api/cart/items/{item_id}/", {"quantity": 2}, format="json"
        )
        self.assertEqual(updated.data["shipping_fee"], "0.00")
        self.assertEqual(updated.data["free_shipping_remaining"], "0.00")
        self.assertEqual(updated.data["total"], "140.00")

    def test_authenticated_cart_is_separate_from_guest_cart(self):
        self.guest()
        self.add_to_cart(quantity=2)
        self.auth()
        mine = self.add_to_cart(quantity=1)
        self.assertEqual(mine.status_code, 201)
        self.assertEqual(mine.data["item_count"], 1)
        self.assertEqual(Cart.objects.get(user=self.customer).items.count(), 1)
        self.assertEqual(
            Cart.objects.get(guest_token="guest-token-123456").items.first().quantity, 2
        )

    def test_merge_guest_cart_into_customer_cart(self):
        self.guest()
        self.add_to_cart(quantity=2)
        self.auth()
        self.add_to_cart(quantity=1)
        merged = self.client.post(
            "/api/cart/merge/",
            {"guest_token": "guest-token-123456"},
            format="json",
        )
        self.assertEqual(merged.status_code, 200, merged.data)
        self.assertEqual(merged.data["item_count"], 3)
        self.assertFalse(
            Cart.objects.filter(guest_token="guest-token-123456").exists()
        )
        self.assertEqual(CartItem.objects.get(cart__user=self.customer).quantity, 3)

    def test_merge_caps_quantity_at_available_stock(self):
        limited = self.make_product(
            name="Limited Edition",
            slug="limited-edition",
            sku="PN-T-013",
            stock_quantity=3,
        )
        self.guest()
        self.add_to_cart(limited, quantity=2)
        self.auth()
        self.add_to_cart(limited, quantity=2)
        merged = self.client.post(
            "/api/cart/merge/",
            {"guest_token": "guest-token-123456"},
            format="json",
        )
        self.assertEqual(merged.status_code, 200)
        self.assertEqual(merged.data["item_count"], 3)

    def test_merge_requires_authentication(self):
        self.guest()
        self.add_to_cart()
        self.client.force_authenticate(user=None)
        response = self.client.post(
            "/api/cart/merge/",
            {"guest_token": "guest-token-123456"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_guest_cannot_modify_another_guests_cart_item(self):
        self.guest("guest-token-aaaaaa")
        added = self.add_to_cart()
        item_id = added.data["items"][0]["id"]
        self.guest("guest-token-bbbbbb")
        response = self.client.patch(
            f"/api/cart/items/{item_id}/", {"quantity": 2}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_clear_cart(self):
        self.auth()
        self.add_to_cart(quantity=2)
        response = self.client.delete("/api/cart/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["item_count"], 0)
        self.assertFalse(CartItem.objects.filter(cart__user=self.customer).exists())


class OrderTests(BaseAPITestCase):
    def test_checkout_creates_order_deducts_stock_and_clears_cart(self):
        self.auth()
        self.add_to_cart(quantity=2)
        response = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(response.data["payment_status"], "paid")
        self.assertEqual(response.data["subtotal"], "20.00")
        self.assertEqual(response.data["shipping_fee"], "6.95")
        self.assertEqual(response.data["total"], "26.95")
        self.assertEqual(response.data["item_count"], 2)
        self.assertEqual(len(response.data["items"]), 1)
        self.assertEqual(response.data["items"][0]["quantity"], 2)
        self.assertEqual(response.data["status_history"][0]["status"], "pending")
        order = Order.objects.get(order_number=response.data["order_number"])
        self.assertEqual(order.user, self.customer)
        self.assertTrue(order.stock_deducted)
        self.assertFalse(order.stock_restored)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)
        self.assertEqual(self.product.sold_count, 2)
        ledger = InventoryTransaction.objects.get(order=order)
        self.assertEqual(ledger.adjustment_type, InventoryTransaction.Type.STOCK_SOLD)
        self.assertEqual(ledger.previous_quantity, 10)
        self.assertEqual(ledger.adjustment_quantity, -2)
        self.assertEqual(ledger.new_quantity, 8)
        self.assertEqual(CartItem.objects.filter(cart__user=self.customer).count(), 0)

    def test_cod_checkout_starts_pending_payment(self):
        self.auth()
        self.add_to_cart()
        response = self.client.post(
            "/api/orders/",
            self.checkout_payload(payment_method="cod"),
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["payment_status"], "pending")

    def test_checkout_rejects_empty_cart(self):
        self.auth()
        response = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_checkout_rejects_insufficient_stock_without_creating_order(self):
        self.auth()
        self.add_to_cart(quantity=2)
        Product.objects.filter(pk=self.product.pk).update(stock_quantity=1)
        response = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 1)
        self.assertEqual(CartItem.objects.filter(cart__user=self.customer).count(), 1)

    def test_order_list_and_detail_are_scoped_to_customer(self):
        self.auth()
        self.add_to_cart()
        created = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        order_number = created.data["order_number"]
        mine = self.client.get("/api/orders/")
        self.assertEqual(len(mine.data), 1)
        self.assertEqual(mine.data[0]["order_number"], order_number)
        self.assertEqual(
            self.client.get(f"/api/orders/{order_number}/").status_code, 200
        )
        self.auth(self.other_customer)
        self.assertEqual(len(self.client.get("/api/orders/").data), 0)
        self.assertEqual(
            self.client.get(f"/api/orders/{order_number}/").status_code, 404
        )

    def test_cancel_restores_stock_once_and_reverses_sold_count(self):
        self.auth()
        self.add_to_cart(quantity=2)
        created = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        order_number = created.data["order_number"]
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)
        self.assertEqual(self.product.sold_count, 2)
        cancelled = self.client.post(f"/api/orders/{order_number}/cancel/")
        self.assertEqual(cancelled.status_code, 200, cancelled.data)
        self.assertEqual(cancelled.data["status"], "cancelled")
        self.assertEqual(cancelled.data["payment_status"], "refunded")
        self.assertTrue(cancelled.data["can_cancel"] is False)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)
        self.assertEqual(self.product.sold_count, 0)
        order = Order.objects.get(order_number=order_number)
        self.assertTrue(order.stock_restored)
        self.assertEqual(
            InventoryTransaction.objects.filter(
                order=order, adjustment_type=InventoryTransaction.Type.RETURNED
            ).count(),
            1,
        )
        second = self.client.post(f"/api/orders/{order_number}/cancel/")
        self.assertEqual(second.status_code, 400)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)
        self.assertEqual(self.product.sold_count, 0)

    def test_cannot_cancel_delivered_order(self):
        order = self.create_order(status=Order.Status.DELIVERED)
        self.auth()
        response = self.client.post(f"/api/orders/{order.order_number}/cancel/")
        self.assertEqual(response.status_code, 400)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.DELIVERED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)

    def test_checkout_can_save_address(self):
        self.auth()
        self.add_to_cart()
        response = self.client.post(
            "/api/orders/",
            self.checkout_payload(save_address=True),
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.customer.addresses.count(), 1)
        address = self.customer.addresses.get()
        self.assertTrue(address.is_default)
        self.assertEqual(address.line1, "12 Test Lane")

    def test_admin_status_flow_and_cod_payment(self):
        order = self.create_order(
            payment_method=Order.PaymentMethod.COD,
            suffix="FLOW",
        )
        self.auth(self.admin)
        for new_status in ["confirmed", "processing", "shipped", "delivered"]:
            response = self.client.patch(
                f"/api/admin/orders/{order.order_number}/status/",
                {"status": new_status, "note": f"Moved to {new_status}"},
                format="json",
            )
            self.assertEqual(response.status_code, 200, response.data)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.DELIVERED)
        self.assertEqual(order.payment_status, Order.PaymentStatus.PAID)
        self.assertEqual(order.status_history.count(), 5)
        invalid = self.client.patch(
            f"/api/admin/orders/{order.order_number}/status/",
            {"status": "processing"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

    def test_admin_cannot_cancel_shipped_order(self):
        order = self.create_order(status=Order.Status.SHIPPED, suffix="SHIP")
        self.auth(self.admin)
        response = self.client.patch(
            f"/api/admin/orders/{order.order_number}/status/",
            {"status": "cancelled"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.SHIPPED)

    def test_admin_can_cancel_processing_order_and_restore_stock(self):
        self.auth()
        self.add_to_cart(quantity=2)
        created = self.client.post(
            "/api/orders/", self.checkout_payload(), format="json"
        )
        order = Order.objects.get(order_number=created.data["order_number"])
        self.auth(self.admin)
        self.assertEqual(
            self.client.patch(
                f"/api/admin/orders/{order.order_number}/status/",
                {"status": "confirmed"},
                format="json",
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/admin/orders/{order.order_number}/status/",
                {"status": "processing"},
                format="json",
            ).status_code,
            200,
        )
        cancelled = self.client.patch(
            f"/api/admin/orders/{order.order_number}/status/",
            {"status": "cancelled", "note": "Customer called"},
            format="json",
        )
        self.assertEqual(cancelled.status_code, 200, cancelled.data)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)
        self.assertEqual(self.product.sold_count, 0)

    def test_admin_order_list_search_and_filter(self):
        self.create_order(status=Order.Status.PENDING, suffix="SEARCH")
        self.auth(self.admin)
        response = self.client.get("/api/admin/orders/?search=TEST-SEARCH")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        response = self.client.get("/api/admin/orders/?status=delivered")
        self.assertEqual(response.data["count"], 0)


class InventoryTests(BaseAPITestCase):
    def test_adjustment_increases_stock_and_writes_ledger(self):
        self.auth(self.admin)
        response = self.client.post(
            f"/api/admin/inventory/{self.product.id}/adjust/",
            {
                "adjustment_type": "stock_received",
                "quantity_change": 5,
                "reason": "Restock from supplier",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["product"]["stock_quantity"], 15)
        transaction = response.data["transaction"]
        self.assertEqual(transaction["previous_quantity"], 10)
        self.assertEqual(transaction["adjustment_quantity"], 5)
        self.assertEqual(transaction["new_quantity"], 15)
        self.assertEqual(transaction["adjustment_type"], "stock_received")
        self.assertEqual(transaction["reason"], "Restock from supplier")
        self.assertEqual(transaction["performed_by"], self.admin.id)
        self.assertEqual(transaction["performed_by_name"], "Test Admin")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 15)

    def test_adjustment_decreases_stock_and_writes_ledger(self):
        self.auth(self.admin)
        response = self.client.post(
            f"/api/admin/inventory/{self.product.id}/adjust/",
            {
                "adjustment_type": "damaged",
                "quantity_change": -4,
                "reason": "Water damage",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["product"]["stock_quantity"], 6)
        transaction = response.data["transaction"]
        self.assertEqual(transaction["previous_quantity"], 10)
        self.assertEqual(transaction["adjustment_quantity"], -4)
        self.assertEqual(transaction["new_quantity"], 6)

    def test_adjustment_cannot_make_stock_negative(self):
        self.auth(self.admin)
        response = self.client.post(
            f"/api/admin/inventory/{self.product.id}/adjust/",
            {
                "adjustment_type": "damaged",
                "quantity_change": -11,
                "reason": "Too much damage",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 10)
        self.assertEqual(InventoryTransaction.objects.count(), 0)

    def test_adjustment_validation(self):
        self.auth(self.admin)
        cases = [
            {"adjustment_type": "stock_received", "quantity_change": 0, "reason": "Zero"},
            {"adjustment_type": "stock_received", "quantity_change": 5, "reason": "x"},
            {"adjustment_type": "nonsense", "quantity_change": 5, "reason": "Bad type"},
        ]
        for payload in cases:
            with self.subTest(payload=payload):
                response = self.client.post(
                    f"/api/admin/inventory/{self.product.id}/adjust/",
                    payload,
                    format="json",
                )
                self.assertEqual(response.status_code, 400)
        self.assertEqual(InventoryTransaction.objects.count(), 0)

    def test_inventory_summary_and_transaction_filters(self):
        self.auth(self.admin)
        self.client.post(
            f"/api/admin/inventory/{self.product.id}/adjust/",
            {
                "adjustment_type": "stock_received",
                "quantity_change": 5,
                "reason": "Supplier delivery",
            },
            format="json",
        )
        summary = self.client.get("/api/admin/inventory/summary/")
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(summary.data["total_products"], 1)
        self.assertEqual(summary.data["total_units"], 15)
        self.assertEqual(summary.data["low_stock"], 0)
        self.assertEqual(summary.data["out_of_stock"], 0)
        self.assertEqual(summary.data["inventory_value"], "60.00")
        transactions = self.client.get("/api/admin/inventory/transactions/")
        self.assertEqual(transactions.data["count"], 1)
        filtered = self.client.get(
            f"/api/admin/inventory/transactions/?product={self.product.id}"
        )
        self.assertEqual(filtered.data["count"], 1)
        searched = self.client.get(
            "/api/admin/inventory/transactions/?search=supplier"
        )
        self.assertEqual(searched.data["count"], 1)

    def test_low_stock_inventory_filter(self):
        low = self.make_product(
            name="Low Stock Item",
            slug="low-stock-item",
            sku="PN-T-LOW",
            stock_quantity=2,
            min_stock_level=5,
        )
        self.auth(self.admin)
        response = self.client.get("/api/admin/inventory/?stock_status=low_stock")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([row["id"] for row in response.data["results"]], [low.id])

    def test_admin_product_create_uses_initial_stock_ledger(self):
        self.auth(self.admin)
        response = self.client.post(
            "/api/admin/products/",
            {
                "name": "New Notebook",
                "sku": "PN-T-NEW",
                "category_id": self.category.id,
                "brand": "PaperNest",
                "short_description": "Fresh notebook",
                "description": "A brand new notebook for the catalog.",
                "price": "18.00",
                "cost_price": "7.00",
                "min_stock_level": 5,
                "status": "active",
                "initial_stock": 7,
                "specifications": {"Pages": "160"},
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        product = Product.objects.get(sku="PN-T-NEW")
        self.assertEqual(product.stock_quantity, 7)
        ledger = InventoryTransaction.objects.get(product=product)
        self.assertEqual(ledger.adjustment_type, InventoryTransaction.Type.STOCK_RECEIVED)
        self.assertEqual(ledger.previous_quantity, 0)
        self.assertEqual(ledger.new_quantity, 7)
        self.assertEqual(ledger.performed_by, self.admin)

    def test_admin_product_rejects_duplicate_sku_and_bad_compare_price(self):
        self.auth(self.admin)
        duplicate = self.client.post(
            "/api/admin/products/",
            {
                "name": "Duplicate SKU",
                "sku": "pn-t-001",
                "category_id": self.category.id,
                "description": "Should fail.",
                "price": "10.00",
            },
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)
        self.assertIn("sku", duplicate.data)
        bad_compare = self.client.post(
            "/api/admin/products/",
            {
                "name": "Bad Compare",
                "sku": "PN-T-BAD",
                "category_id": self.category.id,
                "description": "Compare price too low.",
                "price": "20.00",
                "compare_at_price": "15.00",
            },
            format="json",
        )
        self.assertEqual(bad_compare.status_code, 400)
        self.assertIn("compare_at_price", bad_compare.data)

    def test_admin_product_update_never_silently_changes_stock(self):
        self.auth(self.admin)
        response = self.client.patch(
            f"/api/admin/products/{self.product.id}/",
            {
                "name": "Renamed Pen",
                "stock_quantity": 99,
                "initial_stock": 50,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.product.refresh_from_db()
        self.assertEqual(self.product.name, "Renamed Pen")
        self.assertEqual(self.product.stock_quantity, 10)
        self.assertEqual(InventoryTransaction.objects.count(), 0)

    def test_admin_category_delete_is_protected(self):
        self.auth(self.admin)
        response = self.client.delete(f"/api/admin/categories/{self.category.id}/")
        self.assertEqual(response.status_code, 400)
        self.assertTrue(Category.objects.filter(pk=self.category.id).exists())
        empty = Category.objects.create(name="Empty", slug="empty")
        deleted = self.client.delete(f"/api/admin/categories/{empty.id}/")
        self.assertEqual(deleted.status_code, 204)


class AnalyticsTests(BaseAPITestCase):
    def setUp(self):
        super().setUp()
        now = timezone.now()
        self.valid_order = self.create_order(
            quantity=2,
            total=Decimal("50.00"),
            created_at=now - timedelta(days=2),
            suffix="VALID",
        )
        self.cancelled_order = self.create_order(
            quantity=1,
            total=Decimal("30.00"),
            status=Order.Status.CANCELLED,
            created_at=now - timedelta(days=3),
            suffix="CANCELLED",
        )
        self.out_of_stock = self.make_product(
            name="Empty Item",
            slug="empty-item",
            sku="PN-T-EMPTY",
            stock_quantity=0,
        )
        self.low_stock = self.make_product(
            name="Almost Empty",
            slug="almost-empty",
            sku="PN-T-ALMOST",
            stock_quantity=1,
            min_stock_level=3,
        )
        Product.objects.filter(pk=self.product.pk).update(sold_count=3)

    def test_dashboard_stats_and_series(self):
        self.auth(self.admin)
        response = self.client.get("/api/admin/dashboard/")
        self.assertEqual(response.status_code, 200, response.data)
        stats = response.data["stats"]
        self.assertEqual(stats["total_products"], 3)
        self.assertEqual(stats["low_stock_count"], 1)
        self.assertEqual(stats["out_of_stock_count"], 1)
        self.assertEqual(stats["total_orders"], 2)
        self.assertEqual(stats["pending_orders"], 1)
        self.assertEqual(stats["total_sales"], "50.00")
        self.assertEqual(stats["average_order_value"], "50.00")
        self.assertEqual(len(response.data["sales_series"]), 14)
        self.assertEqual(len(response.data["recent_orders"]), 2)
        self.assertEqual(len(response.data["low_stock_items"]), 1)
        self.assertTrue(response.data["best_sellers"])

    def test_sales_analytics_excludes_cancelled_and_breaks_down(self):
        self.auth(self.admin)
        start = (timezone.localdate() - timedelta(days=6)).isoformat()
        end = timezone.localdate().isoformat()
        response = self.client.get(
            f"/api/admin/sales/?period=day&start={start}&end={end}"
        )
        self.assertEqual(response.status_code, 200, response.data)
        summary = response.data["summary"]
        self.assertEqual(summary["total_revenue"], "50.00")
        self.assertEqual(summary["total_orders"], 1)
        self.assertEqual(summary["cancelled_orders"], 1)
        self.assertEqual(summary["units_sold"], 2)
        self.assertEqual(summary["average_order_value"], "50.00")
        self.assertEqual(len(response.data["series"]), 7)
        self.assertEqual(response.data["top_products"][0]["sku"], self.product.sku)
        self.assertEqual(response.data["by_category"][0]["name"], self.category.name)
        self.assertEqual(
            response.data["status_breakdown"],
            [{"status": "cancelled", "count": 1}, {"status": "pending", "count": 1}],
        )
        self.assertEqual(
            response.data["payment_breakdown"], [{"method": "card", "count": 2}]
        )

    def test_sales_analytics_validation(self):
        self.auth(self.admin)
        self.assertEqual(
            self.client.get("/api/admin/sales/?period=year").status_code, 400
        )
        self.assertEqual(
            self.client.get(
                "/api/admin/sales/?start=2026-02-01&end=2026-01-01"
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.get(
                "/api/admin/sales/?start=2024-01-01&end=2026-01-01"
            ).status_code,
            400,
        )

    def test_sales_analytics_is_admin_only(self):
        self.auth(self.customer)
        self.assertEqual(self.client.get("/api/admin/sales/").status_code, 403)
