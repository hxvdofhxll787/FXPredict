from django.db import models
from currencies.models import Currencies

class Indicator(models.Model):
    name = models.CharField(max_length=100)

    def __str__(self):
        return self.name

class MacroEconomicCurrency(models.Model):
    currency = models.ForeignKey(Currencies, on_delete=models.CASCADE)
    indicator = models.ForeignKey(Indicator, on_delete=models.CASCADE)
    value = models.FloatField()
    date = models.DateField()
    source = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('currency', 'indicator', 'date')
        indexes = [
            models.Index(fields=['currency', 'indicator', 'date']),
        ]

    def __str__(self):
        return f"{self.currency} - {self.indicator} - {self.date}: {self.value}"