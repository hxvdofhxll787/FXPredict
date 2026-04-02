from rest_framework import serializers
from .models import Subscription, UserSubscription

class SubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subscription
        fields = ['id', 'plan', 'price', 'description']

class SubscriptionsUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSubscription
        fields = ['id', 'id_user', 'id_subscription', 'start_date', 'end_date', 'status']

class UserSubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSubscription
        fields = ['id_subscription']

class UserSubscriptionOffSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSubscription
        fields = ['id', 'status']
        read_only_fields = ['id_user', 'id_subscription', 'start_date', 'end_date']