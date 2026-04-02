from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import IndicatorViewSet, macro_economic_currency_view

router = DefaultRouter()
router.register('indicator', IndicatorViewSet, basename='indicator')

urlpatterns = [
    path('', include(router.urls)),
    path("macroeconomiccurrency/", macro_economic_currency_view, name="CurrenciesViewSet"),
]