from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import Q

from .constants import (
    FREE_SHIPPING_THRESHOLD,
    STANDARD_SHIPPING_FEE,
)


class Cart(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="cart",
        null=True,
        blank=True,
    )
    guest_token = models.CharField(
        max_length=64, unique=True, null=True, blank=True, db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(user__isnull=False) | Q(guest_token__isnull=False),
                name="cart_has_owner",
            )
        ]

    def __str__(self):
        return f"Cart #{self.pk} ({self.user or self.guest_token})"

    @property
    def subtotal(self):
        return sum(
            (item.line_total for item in self.items.all()),
            Decimal("0.00"),
        )

    @property
    def item_count(self):
        return sum(item.quantity for item in self.items.all())

    @property
    def shipping_fee(self):
        subtotal = self.subtotal
        if subtotal <= 0 or subtotal >= FREE_SHIPPING_THRESHOLD:
            return Decimal("0.00")
        return STANDARD_SHIPPING_FEE

    @property
    def total(self):
        return self.subtotal + self.shipping_fee

    @property
    def free_shipping_remaining(self):
        remaining = FREE_SHIPPING_THRESHOLD - self.subtotal
        return max(remaining, Decimal("0.00"))

    @property
    def has_unavailable_items(self):
        return any(
            not item.product.is_available or item.quantity > item.product.stock_quantity
            for item in self.items.all()
        )


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(
        "catalog.Product", on_delete=models.CASCADE, related_name="cart_items"
    )
    quantity = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["cart", "product"], name="unique_cart_product"
            ),
            models.CheckConstraint(
                condition=Q(quantity__gt=0), name="cart_item_quantity_positive"
            ),
        ]

    def __str__(self):
        return f"{self.quantity} × {self.product.name}"

    @property
    def line_total(self):
        return self.product.price * self.quantity

    @property
    def is_available(self):
        return (
            self.product.is_available and self.quantity <= self.product.stock_quantity
        )

    @property
    def max_quantity(self):
        return self.product.stock_quantity
