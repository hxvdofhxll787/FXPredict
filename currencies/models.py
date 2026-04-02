from django.db import models

class Currencies(models.Model):
    num_code = models.CharField(max_length=3, unique=True)
    char_code = models.CharField(max_length=3, unique=True)
    name = models.CharField(max_length=100)

    class Meta:
        verbose_name = "Currency"
        verbose_name_plural = "Currencies"

    def __str__(self):
        return self.char_code

class CurrencyPair(models.Model):
    base_currency = models.ForeignKey(Currencies, on_delete=models.CASCADE, related_name='base_pairs')
    quote_currency = models.ForeignKey(Currencies, on_delete=models.CASCADE, related_name='quote_pairs')
    name = models.CharField(max_length=50, blank=True)

    class Meta:
        db_table = 'currency_pairs'
        unique_together = ('base_currency', 'quote_currency')
        indexes = [
            models.Index(fields=['base_currency']),
            models.Index(fields=['quote_currency']),
        ]

    def save(self, *args, **kwargs):
        if not self.name:
            self.name = f"{self.base_currency.char_code}/{self.quote_currency.char_code}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

class Candle(models.Model):
    currency_pair = models.ForeignKey(CurrencyPair, on_delete=models.CASCADE, related_name='candles')
    timestamp = models.DateTimeField(db_index=True)
    open = models.FloatField()
    high = models.FloatField()
    low = models.FloatField()
    close = models.FloatField()
    change_value = models.FloatField(null=True, blank=True)  # close - open
    change_percent = models.FloatField(null=True, blank=True)  # ((close - open) / open) * 100
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('currency_pair', 'timestamp')
        indexes = [
            models.Index(fields=['currency_pair', 'timestamp']),
        ]

    def __str__(self):
        return f"{self.currency_pair.name} at {self.timestamp}"

class TechnicalIndicator(models.Model):
    candle = models.ForeignKey(Candle, on_delete=models.CASCADE)
    sma_10 = models.FloatField(null=True)
    ema_10 = models.FloatField(null=True)
    macd = models.FloatField(null=True)
    macd_signal = models.FloatField(null=True)
    rsi = models.FloatField(null=True)
    bb_upper = models.FloatField(null=True)
    bb_middle = models.FloatField(null=True)
    bb_lower = models.FloatField(null=True)
    stochastic_k = models.FloatField(null=True)
    stochastic_d = models.FloatField(null=True)
    adx = models.FloatField(null=True)
    plus_di = models.FloatField(null=True)
    minus_di = models.FloatField(null=True)
    atr = models.FloatField(null=True)

    class Meta:
        indexes = [
            models.Index(fields=['candle']),
        ]

    def __str__(self):
        return f"Indicators for {self.candle}"