from django.contrib import admin
from .models import Indicator, MacroEconomicCurrency

@admin.register(Indicator)
class IndicatorAdmin(admin.ModelAdmin):
    list_display = ['name']

@admin.register(MacroEconomicCurrency)
class MacroEconomicCurrencyAdmin(admin.ModelAdmin):
    list_display = ['currency', 'indicator', 'value', 'date', 'source', 'created_at']
    list_filter = ['currency', 'indicator', 'source']
