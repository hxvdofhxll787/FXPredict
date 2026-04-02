import math
from rest_framework import serializers
from .models import Currencies, TechnicalIndicator

class CurrenciesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Currencies
        fields = ['id', 'num_code', 'char_code', 'name']

class TechnicalIndicatorSerializer(serializers.ModelSerializer):
    timestamp = serializers.DateTimeField(source='candle.timestamp')
    currency_pair = serializers.SerializerMethodField()
    sma_10 = serializers.SerializerMethodField()
    ema_10 = serializers.SerializerMethodField()
    macd = serializers.SerializerMethodField()
    macd_signal = serializers.SerializerMethodField()
    rsi = serializers.SerializerMethodField()
    bb_upper = serializers.SerializerMethodField()
    bb_middle = serializers.SerializerMethodField()
    bb_lower = serializers.SerializerMethodField()
    stochastic_k = serializers.SerializerMethodField()
    stochastic_d = serializers.SerializerMethodField()
    adx = serializers.SerializerMethodField()
    plus_di = serializers.SerializerMethodField()
    minus_di = serializers.SerializerMethodField()
    atr = serializers.SerializerMethodField()

    class Meta:
        model = TechnicalIndicator
        fields = [
            'timestamp', 'currency_pair', 'sma_10', 'ema_10', 'macd', 'macd_signal',
            'rsi', 'bb_upper', 'bb_middle', 'bb_lower', 'stochastic_k', 'stochastic_d',
            'adx', 'plus_di', 'minus_di', 'atr'
        ]

    def get_currency_pair(self, obj):
        return obj.candle.currency_pair.name.replace('/', '')

    def get_float_field(self, obj, field_name):
        value = getattr(obj, field_name)
        return None if value is None or math.isnan(value) else value

    def get_sma_10(self, obj):
        return self.get_float_field(obj, 'sma_10')

    def get_ema_10(self, obj):
        return self.get_float_field(obj, 'ema_10')

    def get_macd(self, obj):
        return self.get_float_field(obj, 'macd')

    def get_macd_signal(self, obj):
        return self.get_float_field(obj, 'macd_signal')

    def get_rsi(self, obj):
        return self.get_float_field(obj, 'rsi')

    def get_bb_upper(self, obj):
        return self.get_float_field(obj, 'bb_upper')

    def get_bb_middle(self, obj):
        return self.get_float_field(obj, 'bb_middle')

    def get_bb_lower(self, obj):
        return self.get_float_field(obj, 'bb_lower')

    def get_stochastic_k(self, obj):
        return self.get_float_field(obj, 'stochastic_k')

    def get_stochastic_d(self, obj):
        return self.get_float_field(obj, 'stochastic_d')

    def get_adx(self, obj):
        return self.get_float_field(obj, 'adx')

    def get_plus_di(self, obj):
        return self.get_float_field(obj, 'plus_di')

    def get_minus_di(self, obj):
        return self.get_float_field(obj, 'minus_di')

    def get_atr(self, obj):
        return self.get_float_field(obj, 'atr')