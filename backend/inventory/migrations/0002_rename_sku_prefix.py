from django.db import migrations


def forwards(apps, schema_editor):
    InventoryTransaction = apps.get_model("inventory", "InventoryTransaction")
    for transaction in InventoryTransaction.objects.filter(
        sku__startswith="PN-"
    ).iterator():
        transaction.sku = "SY-" + transaction.sku[3:]
        transaction.save(update_fields=["sku"])


def backwards(apps, schema_editor):
    InventoryTransaction = apps.get_model("inventory", "InventoryTransaction")
    for transaction in InventoryTransaction.objects.filter(
        sku__startswith="SY-"
    ).iterator():
        transaction.sku = "PN-" + transaction.sku[3:]
        transaction.save(update_fields=["sku"])


class Migration(migrations.Migration):

    dependencies = [
        ("inventory", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
