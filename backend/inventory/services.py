"""Inventory domain services.

All stock mutations must go through this module so that every change is
recorded in the inventory ledger and quantities never become negative.
"""

from django.db import transaction
from rest_framework.exceptions import ValidationError

from .models import InventoryTransaction


@transaction.atomic
def apply_stock_adjustment(
    product,
    quantity_change: int,
    adjustment_type: str,
    reason: str,
    performed_by=None,
    order=None,
):
    """Lock a product row, apply a signed stock change and write a ledger row.

    Raises ``ValidationError`` when the resulting quantity would be negative.
    """
    from catalog.models import Product

    if not isinstance(quantity_change, int) or quantity_change == 0:
        raise ValidationError({"quantity_change": "Enter a non-zero whole number."})

    if adjustment_type not in InventoryTransaction.Type.values:
        raise ValidationError({"adjustment_type": "Invalid adjustment type."})

    reason = (reason or "").strip()
    if len(reason) < 3:
        raise ValidationError({"reason": "Provide a reason for this adjustment."})

    locked = Product.objects.select_for_update().get(pk=product.pk)
    previous = locked.stock_quantity
    new_quantity = previous + quantity_change
    if new_quantity < 0:
        raise ValidationError(
            {
                "quantity_change": (
                    f"Cannot reduce stock by {abs(quantity_change)}; only "
                    f"{previous} units are available."
                )
            }
        )

    locked.stock_quantity = new_quantity
    locked.save(update_fields=["stock_quantity", "updated_at"])

    ledger = InventoryTransaction.objects.create(
        product=locked,
        product_name=locked.name,
        sku=locked.sku,
        previous_quantity=previous,
        adjustment_quantity=quantity_change,
        new_quantity=new_quantity,
        adjustment_type=adjustment_type,
        reason=reason,
        performed_by=performed_by,
        order=order,
    )

    product.stock_quantity = new_quantity
    return ledger
