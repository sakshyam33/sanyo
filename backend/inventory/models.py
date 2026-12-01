from django.conf import settings
from django.db import models


class InventoryTransaction(models.Model):
    class Type(models.TextChoices):
        STOCK_RECEIVED = "stock_received", "Stock received"
        STOCK_SOLD = "stock_sold", "Stock sold"
        DAMAGED = "damaged", "Damaged stock"
        RETURNED = "returned", "Returned stock"
        MANUAL_CORRECTION = "manual_correction", "Manual correction"

    product = models.ForeignKey(
        "catalog.Product",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inventory_transactions",
    )
    product_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=64)
    previous_quantity = models.PositiveIntegerField()
    adjustment_quantity = models.IntegerField()
    new_quantity = models.PositiveIntegerField()
    adjustment_type = models.CharField(
        max_length=30, choices=Type.choices, db_index=True
    )
    reason = models.CharField(max_length=255)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inventory_adjustments",
    )
    order = models.ForeignKey(
        "orders.Order",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inventory_transactions",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["product", "-created_at"]),
            models.Index(fields=["adjustment_type", "-created_at"]),
        ]

    def __str__(self):
        return (
            f"{self.product_name}: {self.previous_quantity} "
            f"{self.adjustment_quantity:+d} = {self.new_quantity}"
        )
