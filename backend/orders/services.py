"""Order domain services.

Order placement is the only place where stock is deducted for a sale, and
cancellation is the only place where it is restored. Both run in database
transactions with row locks so concurrent requests cannot oversell stock or
deduct/restore twice.
"""

from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from cart.constants import FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE
from inventory.models import InventoryTransaction

from .models import Order, OrderItem, OrderStatusHistory


def calculate_shipping(subtotal: Decimal) -> Decimal:
    if subtotal <= 0 or subtotal >= FREE_SHIPPING_THRESHOLD:
        return Decimal("0.00")
    return STANDARD_SHIPPING_FEE


@transaction.atomic
def place_order(cart, data, user=None):
    """Convert a cart into an order, deducting stock exactly once.

    ``data`` is a mapping of validated shipping/contact/payment fields.
    """
    from catalog.models import Product

    cart = (
        type(cart)
        .objects.select_for_update()
        .prefetch_related("items__product")
        .get(pk=cart.pk)
    )
    cart_items = list(cart.items.all())
    if not cart_items:
        raise ValidationError({"cart": "Your cart is empty."})

    product_ids = [item.product_id for item in cart_items]
    locked_products = {
        product.pk: product
        for product in Product.objects.select_for_update().filter(pk__in=product_ids)
    }

    problems = []
    for item in cart_items:
        product = locked_products.get(item.product_id)
        if not product or product.status != Product.Status.ACTIVE:
            problems.append(f"{item.product.name} is no longer available.")
        elif product.stock_quantity < item.quantity:
            problems.append(
                f"Only {product.stock_quantity} × {product.name} remain in stock."
            )
    if problems:
        raise ValidationError({"stock": problems})

    subtotal = sum(
        (locked_products[item.product_id].price * item.quantity for item in cart_items),
        Decimal("0.00"),
    )
    shipping_fee = calculate_shipping(subtotal)
    total = subtotal + shipping_fee

    order = Order.objects.create(
        user=user if user and user.is_authenticated else None,
        email=data["email"],
        phone=data["phone"],
        shipping_name=data["shipping_name"],
        shipping_line1=data["shipping_line1"],
        shipping_line2=data.get("shipping_line2", ""),
        shipping_city=data["shipping_city"],
        shipping_state=data.get("shipping_state", ""),
        shipping_postal_code=data["shipping_postal_code"],
        shipping_country=data.get("shipping_country", "Nepal"),
        status=Order.Status.PENDING,
        payment_method=data["payment_method"],
        payment_status=(
            Order.PaymentStatus.PAID
            if data["payment_method"] == Order.PaymentMethod.CARD
            else Order.PaymentStatus.PENDING
        ),
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        tax=Decimal("0.00"),
        total=total,
        notes=data.get("notes", ""),
        stock_deducted=True,
    )

    for item in cart_items:
        product = locked_products[item.product_id]
        previous = product.stock_quantity
        new_quantity = previous - item.quantity
        product.stock_quantity = new_quantity
        product.sold_count += item.quantity
        product.save(
            update_fields=["stock_quantity", "sold_count", "updated_at"]
        )
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=product.name,
            sku=product.sku,
            unit_price=product.price,
            quantity=item.quantity,
            line_total=product.price * item.quantity,
        )
        InventoryTransaction.objects.create(
            product=product,
            product_name=product.name,
            sku=product.sku,
            previous_quantity=previous,
            adjustment_quantity=-item.quantity,
            new_quantity=new_quantity,
            adjustment_type=InventoryTransaction.Type.STOCK_SOLD,
            reason=f"Order {order.order_number} placed",
            order=order,
        )

    OrderStatusHistory.objects.create(
        order=order,
        status=Order.Status.PENDING,
        note="Order placed",
        changed_by=user if user and user.is_authenticated else None,
    )

    cart.items.all().delete()
    return order


@transaction.atomic
def cancel_order(order, changed_by=None, note="Order cancelled"):
    """Cancel an order and restore its stock, guarding against double restore."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status == Order.Status.CANCELLED:
        raise ValidationError({"status": "This order is already cancelled."})

    if order.stock_deducted and not order.stock_restored:
        for item in order.items.select_related("product"):
            product = item.product
            if not product:
                continue
            product = product.__class__.objects.select_for_update().get(pk=product.pk)
            previous = product.stock_quantity
            new_quantity = previous + item.quantity
            product.stock_quantity = new_quantity
            product.sold_count = max(product.sold_count - item.quantity, 0)
            product.save(
                update_fields=["stock_quantity", "sold_count", "updated_at"]
            )
            InventoryTransaction.objects.create(
                product=product,
                product_name=item.product_name,
                sku=item.sku,
                previous_quantity=previous,
                adjustment_quantity=item.quantity,
                new_quantity=new_quantity,
                adjustment_type=InventoryTransaction.Type.RETURNED,
                reason=f"Stock restored from cancelled order {order.order_number}",
                performed_by=changed_by,
                order=order,
            )
        order.stock_restored = True

    order.status = Order.Status.CANCELLED
    order.status_changed_at = timezone.now()
    if order.payment_status == Order.PaymentStatus.PAID:
        order.payment_status = Order.PaymentStatus.REFUNDED
    order.save(
        update_fields=[
            "status",
            "status_changed_at",
            "payment_status",
            "stock_restored",
            "updated_at",
        ]
    )
    OrderStatusHistory.objects.create(
        order=order,
        status=Order.Status.CANCELLED,
        note=note or "Order cancelled",
        changed_by=changed_by,
    )
    return order


@transaction.atomic
def update_order_status(order, new_status, changed_by=None, note=""):
    order = Order.objects.select_for_update().get(pk=order.pk)

    if new_status == Order.Status.CANCELLED:
        return cancel_order(order, changed_by=changed_by, note=note or "Order cancelled")

    if new_status == order.status:
        raise ValidationError({"status": "The order is already in this status."})
    if not order.can_transition_to(new_status):
        raise ValidationError(
            {
                "status": (
                    f"Cannot move an order from {order.get_status_display()} to "
                    f"{Order.Status(new_status).label}."
                )
            }
        )

    order.status = new_status
    order.status_changed_at = timezone.now()
    if new_status == Order.Status.DELIVERED and order.payment_method == Order.PaymentMethod.COD:
        order.payment_status = Order.PaymentStatus.PAID
    order.save(
        update_fields=["status", "status_changed_at", "payment_status", "updated_at"]
    )
    OrderStatusHistory.objects.create(
        order=order,
        status=new_status,
        note=note or f"Status changed to {order.get_status_display()}",
        changed_by=changed_by,
    )
    return order
