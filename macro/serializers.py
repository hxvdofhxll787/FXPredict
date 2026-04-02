from rest_framework import serializers
from .models import Indicator, MacroEconomicCurrency

class IndicatorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Indicator
        fields = ['id', 'name']

class MacroEconomicCurrencySerializer(serializers.ModelSerializer):
    currency = serializers.StringRelatedField()
    indicator = serializers.StringRelatedField()

    class Meta:
        model = MacroEconomicCurrency
        fields = ['id', 'currency', 'indicator', 'value', 'date', 'source', 'created_at']