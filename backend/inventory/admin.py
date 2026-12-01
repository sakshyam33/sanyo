from django.contrib import admin

from .models import InventoryTransaction


@admin.register(InventoryTransaction)
class InventoryTransactionAdmin(admin.ModelAdmin):
    list_display = (
        "created_at",
        "product_name",
        "sku",
        "adjustment_type",
        "previous_quantity",
        "adjustment_quantity",
        "new_quantity",
        "performed_by",
    )
    list_filter = ("adjustment_type", "created_at")
    search_fields = ("product_name", "sku", "reason", "order__order_number")
    readonly_fields = [field.name for field in InventoryTransaction._meta.fields]
    date_hierarchy = "created_at"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
