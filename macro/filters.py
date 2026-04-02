from django_filters import rest_framework as filters
from .models import MacroEconomicCurrency


class MacroEconomicCurrencyFilter(filters.FilterSet):
    indicator = filters.CharFilter(field_name='indicator__name', lookup_expr='iexact')
    currency = filters.CharFilter(field_name='currency__char_code', lookup_expr='iexact')

    class Meta:
        model = MacroEconomicCurrency
        fields = ['currency', 'indicator']