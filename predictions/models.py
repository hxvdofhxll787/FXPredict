from django.db import models
from currencies.models import CurrencyPair

class Predictions(models.Model):
    currency_pair = models.ForeignKey(CurrencyPair, on_delete=models.CASCADE)
    date = models.DateField()
    value = models.FloatField(null=True)

    def __str__(self):
        return f"Predict for {self.currency_pair}"
