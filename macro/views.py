from django.db.models import OuterRef, Subquery, F
from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import api_view
from .models import Indicator, MacroEconomicCurrency
from django_filters.rest_framework import DjangoFilterBackend
from .serializers import IndicatorSerializer, MacroEconomicCurrencySerializer
from rest_framework.pagination import PageNumberPagination
from .filters import MacroEconomicCurrencyFilter

class IndicatorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Indicator.objects.all()
    serializer_class = IndicatorSerializer

class CustomPageNumberPagination(PageNumberPagination):
    page_size_query_param = 'limit'

@api_view(['GET'])
def macro_economic_currency_view(request):
    # Получаем параметр limit из запроса
    try:
        limit = int(request.GET.get('limit', 10))  # Значение по умолчанию 10
    except ValueError:
        return Response(
            {"error": "Limit parameter must be an integer"},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Применяем фильтрацию
    queryset = MacroEconomicCurrency.objects.all()
    filterset = MacroEconomicCurrencyFilter(request.GET, queryset=queryset)
    queryset = filterset.qs

    # Получаем только последние записи для каждой комбинации currency/indicator/month
    latest_dates = MacroEconomicCurrency.objects.filter(
        currency=OuterRef('currency'),
        indicator=OuterRef('indicator'),
        date__year=OuterRef('date__year'),
        date__month=OuterRef('date__month')
    ).order_by('-date').values('date')[:1]

    queryset = queryset.annotate(
        is_latest=Subquery(latest_dates)
    ).filter(
        date=F('is_latest')
    ).order_by('-date')

    # Применяем limit
    limited_queryset = queryset[:limit]

    # Сериализуем данные
    serializer = MacroEconomicCurrencySerializer(limited_queryset, many=True)

    return Response({
        'count': queryset.count(),  # Общее количество записей без лимита
        'results': serializer.data
    })