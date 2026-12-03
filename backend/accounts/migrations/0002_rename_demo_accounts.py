from django.db import migrations


EMAIL_MAP = {
    "admin@papernest.com": "admin@sanyo.com",
    "customer@papernest.com": "customer@sanyo.com",
}


def forwards(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    for old, new in EMAIL_MAP.items():
        if (
            User.objects.filter(email__iexact=old).exists()
            and not User.objects.filter(email__iexact=new).exists()
        ):
            User.objects.filter(email__iexact=old).update(email=new)


def backwards(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    for old, new in EMAIL_MAP.items():
        if (
            User.objects.filter(email__iexact=new).exists()
            and not User.objects.filter(email__iexact=old).exists()
        ):
            User.objects.filter(email__iexact=new).update(email=old)


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
