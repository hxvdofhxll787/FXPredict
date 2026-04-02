from django.contrib import admin
from .models import Currencies, CurrencyPair, Candle, TechnicalIndicator


@admin.register(Currencies)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = ['num_code', 'char_code', 'name']

@admin.register(CurrencyPair)
class CurrencyPairAdmin(admin.ModelAdmin):
    list_display = ['base_currency', 'quote_currency', 'name']

@admin.register(Candle)
class CandleAdmin(admin.ModelAdmin):
    list_display = ['currency_pair', 'timestamp', 'open', 'high', 'low', 'close', 'change_percent', 'change_value', 'created_at']
    list_filter = ['currency_pair', 'timestamp']

@admin.register(TechnicalIndicator)
class TechnicalIndicatorAdmin(admin.ModelAdmin):
    list_display = ['candle', 'sma_10', 'ema_10', 'macd', 'macd_signal', 'rsi', 'bb_upper', 'bb_middle', 'bb_lower', 'stochastic_k', 'stochastic_d', 'adx', 'plus_di', 'minus_di', 'atr']