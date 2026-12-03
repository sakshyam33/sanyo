from django.db import migrations

OLD_DOMAIN = "@papernest.com"
NEW_DOMAIN = "@sanyo.com"


def forwards(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    for order in Order.objects.filter(email__iendswith=OLD_DOMAIN).iterator():
        order.email = order.email[: -len(OLD_DOMAIN)] + NEW_DOMAIN
        order.save(update_fields=["email"])


def backwards(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    for order in Order.objects.filter(email__iendswith=NEW_DOMAIN).iterator():
        order.email = order.email[: -len(NEW_DOMAIN)] + OLD_DOMAIN
        order.save(update_fields=["email"])


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0002_rename_order_references"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
