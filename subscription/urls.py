from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SubscriptionViewSet, SubscriptionsUserViewSet, CreateUserSubscription, UpdateUserSubscription

router = DefaultRouter()
router.register('subscription', SubscriptionViewSet, basename='subscription')
router.register('subscriptionsuser', SubscriptionsUserViewSet, basename='subscriptionsuser')

urlpatterns = [
    path('', include(router.urls)),
    path('user-subscriptions/', CreateUserSubscription.as_view(), name='create-user-subscription'),
    path('user-subscriptions/<int:pk>/', UpdateUserSubscription.as_view(), name='update-user-subscription'),
]