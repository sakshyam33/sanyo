from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from config.api_urls import HealthView

admin.site.site_header = "Sanyo Administration"
admin.site.site_title = "Sanyo Admin"
admin.site.index_title = "Store administration"

urlpatterns = [
    path("health/", HealthView.as_view(), name="health-root"),
    path("django-admin/", admin.site.urls),
    path("api/", include("config.api_urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
