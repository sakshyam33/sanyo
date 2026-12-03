from django.db import migrations


def forwards(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    for order in Order.objects.filter(order_number__startswith="PN-").iterator():
        order.order_number = "SY-" + order.order_number[3:]
        order.save(update_fields=["order_number"])

    OrderItem = apps.get_model("orders", "OrderItem")
    for item in OrderItem.objects.filter(sku__startswith="PN-").iterator():
        item.sku = "SY-" + item.sku[3:]
        item.save(update_fields=["sku"])


def backwards(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    for order in Order.objects.filter(order_number__startswith="SY-").iterator():
        order.order_number = "PN-" + order.order_number[3:]
        order.save(update_fields=["order_number"])

    OrderItem = apps.get_model("orders", "OrderItem")
    for item in OrderItem.objects.filter(sku__startswith="SY-").iterator():
        item.sku = "PN-" + item.sku[3:]
        item.save(update_fields=["sku"])


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
