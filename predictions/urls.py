from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()

urlpatterns = [
    path('', include(router.urls)),
    path("predictions/<int:pair_id>/", views.predictions_view_set, name="predictions_view_set"),
]