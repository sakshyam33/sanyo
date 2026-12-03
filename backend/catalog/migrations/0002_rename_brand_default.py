from django.db import migrations, models


BRAND_MAP = {
    "PaperNest": "Sanyo",
    "PaperNest Studio": "Sanyo Studio",
    "PaperNest Atelier": "Sanyo Atelier",
}


def forwards(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    for old, new in BRAND_MAP.items():
        Product.objects.filter(brand=old).update(brand=new)
    for product in Product.objects.filter(sku__startswith="PN-").iterator():
        product.sku = "SY-" + product.sku[3:]
        product.save(update_fields=["sku"])


def backwards(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    for old, new in BRAND_MAP.items():
        Product.objects.filter(brand=new).update(brand=old)
    for product in Product.objects.filter(sku__startswith="SY-").iterator():
        product.sku = "PN-" + product.sku[3:]
        product.save(update_fields=["sku"])


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0001_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="product",
            name="brand",
            field=models.CharField(default="Sanyo", max_length=120),
        ),
        migrations.RunPython(forwards, backwards),
    ]
