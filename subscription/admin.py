from django.contrib import admin
from .models import Subscription, UserSubscription

@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ['plan', 'price', 'description']

@admin.register(UserSubscription)
class UserSubscriptionAdmin(admin.ModelAdmin):
    list_display = ['id_user', 'id_subscription', 'start_date', 'end_date', 'status']