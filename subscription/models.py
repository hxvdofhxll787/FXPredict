from django.db import models
from users.models import User
from datetime import timedelta

class Subscription(models.Model):
    PLAN_CHOICES = (
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
    )
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES)
    price = models.DecimalField(decimal_places=2, max_digits=10)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.plan

class UserSubscription(models.Model):
    id_user = models.ForeignKey(User, on_delete=models.CASCADE)
    id_subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE)
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    def save(self, *args, **kwargs):
        if not self.end_date:
            if self.id_subscription.plan == 'monthly':
                self.end_date = self.start_date + timedelta(days=30)
            elif self.id_subscription.plan == 'yearly':
                self.end_date = self.start_date + timedelta(days=365)
        super().save(*args, **kwargs)

    def is_active(self):
        from django.utils import timezone
        return self.status == 'active' and self.end_date >= timezone.now()

    def __str__(self):
        return f"{self.id_user.email} - {self.id_subscription.plan}"