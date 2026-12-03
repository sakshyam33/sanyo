from django.db import migrations


def forwards(apps, schema_editor):
    InventoryTransaction = apps.get_model("inventory", "InventoryTransaction")
    for transaction in InventoryTransaction.objects.filter(
        reason__icontains="PN-"
    ).iterator():
        transaction.reason = transaction.reason.replace("PN-", "SY-")
        transaction.save(update_fields=["reason"])


def backwards(apps, schema_editor):
    InventoryTransaction = apps.get_model("inventory", "InventoryTransaction")
    for transaction in InventoryTransaction.objects.filter(
        reason__icontains="SY-"
    ).iterator():
        transaction.reason = transaction.reason.replace("SY-", "PN-")
        transaction.save(update_fields=["reason"])


class Migration(migrations.Migration):

    dependencies = [
        ("inventory", "0002_rename_sku_prefix"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
