from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TechnicalIndicatorView
from . import views

router = DefaultRouter()

urlpatterns = [
    path('', include(router.urls)),
    path("candles/", views.get_latest_candles, name="get_latest_candles"),
    path("currencies/", views.currencies_view_set, name="CurrenciesViewSet"),
    path("historical/<int:pair_id>/", views.get_historical_candles, name="get_historical_candles"),
    path("currency-pairs/", views.get_currency_pairs, name="get_currency_pairs"),
    path('indicators/<str:currency_pair>/', TechnicalIndicatorView.as_view(), name='indicators'),
]