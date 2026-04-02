from .models import Predictions
from currencies.models import CurrencyPair
from django.http import JsonResponse

def predictions_view_set(request, pair_id):
    pair = CurrencyPair.objects.get(id=pair_id)

    predictions = Predictions.objects.filter(
        currency_pair=pair
    ).order_by("date").values(
        "currency_pair", "date", "value"
    )

    return JsonResponse(list(predictions), safe=False)