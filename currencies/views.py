from rest_framework import viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Currencies
from .serializers import CurrenciesSerializer, TechnicalIndicatorSerializer
from django.http import JsonResponse
from django.core.cache import cache
from .models import Candle, CurrencyPair, TechnicalIndicator
import json

def currencies_view_set(requests):
    currency = Currencies.objects.all().values('id', 'num_code', 'char_code', 'name')
    return JsonResponse(list(currency), safe=False)

def get_latest_candles(request):
    pairs = CurrencyPair.objects.all()
    result = {}
    for pair in pairs:
        candle_data = cache.get(f"candle_{pair.name}")
        if candle_data:
            result[pair.name] = json.loads(candle_data)
    return JsonResponse(result)

def get_historical_candles(request, pair_id):
    try:
        pair = CurrencyPair.objects.get(id=pair_id)

        limit = request.GET.get('limit')

        candles = Candle.objects.filter(
            currency_pair=pair
        ).order_by("timestamp").values(
            "timestamp", "open", "high", "low", "close", "change_value", "change_percent", "currency_pair"
        )

        if limit is not None:
            try:
                limit = int(limit)
                if limit <= 0:
                    return JsonResponse({"error": "Limit must be positive integer"}, status=400)

                total = candles.count()
                start = max(0, total - limit)
                candles = candles[start:]
            except ValueError:
                return JsonResponse({"error": "Limit must be an integer"}, status=400)

        return JsonResponse(list(candles), safe=False)
    except CurrencyPair.DoesNotExist:
        return JsonResponse({"error": "Currency pair not found"}, status=404)
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=400)

def get_currency_pairs(request):
    pairs = CurrencyPair.objects.all().values("id", "name")
    return JsonResponse(list(pairs), safe=False)


class TechnicalIndicatorView(APIView):
    def get(self, request, currency_pair):
        try:
            pair_name = f"{currency_pair[:3]}/{currency_pair[3:]}"
            pair = CurrencyPair.objects.get(name=pair_name)

            limit = request.GET.get('limit')
            try:
                limit = int(limit) if limit else None
                if limit is not None and limit <= 0:
                    return Response({'error': 'Limit must be a positive integer'}, status=400)
            except ValueError:
                return Response({'error': 'Limit must be an integer'}, status=400)

            indicators = TechnicalIndicator.objects.filter(
                candle__currency_pair=pair
            ).order_by('-candle__timestamp')

            if limit is not None:
                indicators = indicators[:limit]

            serializer = TechnicalIndicatorSerializer(indicators, many=True)
            return Response(serializer.data)
        except CurrencyPair.DoesNotExist:
            return Response({'error': 'Currency pair not found'}, status=404)