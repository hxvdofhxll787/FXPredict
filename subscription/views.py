from rest_framework import viewsets, generics, permissions
from django.utils import timezone
from .models import Subscription, UserSubscription
from .serializers import SubscriptionSerializer, SubscriptionsUserSerializer, UserSubscriptionSerializer, UserSubscriptionOffSerializer
from django_filters.rest_framework import DjangoFilterBackend

class SubscriptionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Subscription.objects.all()
    serializer_class = SubscriptionSerializer

class SubscriptionsUserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = UserSubscription.objects.order_by('start_date')
    serializer_class = SubscriptionsUserSerializer
    filter_backends = (DjangoFilterBackend,)
    filterset_fields = ['id_user', 'status']

class CreateUserSubscription(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSubscriptionSerializer

    def perform_create(self, serializer):
        subscription = serializer.validated_data['id_subscription']
        serializer.save(
            id_user=self.request.user,
            start_date=timezone.now(),
            status='active'
        )

class UpdateUserSubscription(generics.UpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSubscriptionOffSerializer
    queryset = UserSubscription.objects.all()

    def perform_update(self, serializer):
        serializer.save(status='inactive')
