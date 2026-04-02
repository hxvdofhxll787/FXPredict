import csv
import pandas as pd
from ta.trend import SMAIndicator, EMAIndicator, MACD, ADXIndicator
from ta.momentum import RSIIndicator, StochasticOscillator
from ta.volatility import BollingerBands, AverageTrueRange
from celery import shared_task
from django.utils import timezone
from macro.tasks import logger
from .models import Candle, CurrencyPair, TechnicalIndicator, Currencies
from macro.models import Indicator, MacroEconomicCurrency
from django.core.cache import cache
import json
import asyncio
from channels.layers import get_channel_layer
from datetime import datetime, timedelta
import requests
from FXPredign.settings import TWELVEDATAAPI_KEY


@shared_task(bind=True, max_retries=3)
def fetch_historical_data(self):
    # Маппинг CSV-файлов к символам
    csv_files = {
        "USD/RUB": "data/USD_RUB.csv",
        "EUR/RUB": "data/EUR_RUB.csv",
        "EUR/USD": "data/EUR_USD.csv",
    }

    for symbol, csv_path in csv_files.items():
        try:
            pair = CurrencyPair.objects.get(name=symbol)
            # Пробуем разные кодировки
            for encoding in ['utf-8', 'utf-8-sig', 'windows-1251']:
                try:
                    with open(csv_path, newline='', encoding=encoding) as csvfile:
                        reader = csv.reader(csvfile)
                        headers = next(reader)  # Читаем заголовки
                        print(f"Headers for {symbol} ({csv_path}): {headers}")

                        # Проверяем наличие ожидаемых заголовков
                        expected_headers = ["Дата", "Цена", "Откр.", "Макс.", "Мин.", "Объём", "Изм. %"]
                        if not all(h in headers for h in ["Дата", "Цена", "Откр.", "Макс.", "Мин."]):
                            print(f"Invalid headers in {csv_path}: {headers}")
                            continue

                        # Используем DictReader с найденными заголовками
                        csvfile.seek(0)  # Возвращаемся в начало файла
                        reader = csv.DictReader(csvfile, fieldnames=headers)
                        next(reader)  # Пропускаем заголовки

                        for row in reader:
                            try:
                                # Парсинг даты (DD.MM.YYYY)
                                date = datetime.strptime(row["Дата"].strip(), "%d.%m.%Y")
                                timestamp = timezone.make_aware(date.replace(hour=0, minute=0, second=0, microsecond=0))

                                # Парсинг чисел с запятой
                                open_price = float(row["Откр."].replace(",", ".").strip())
                                high_price = float(row["Макс."].replace(",", ".").strip())
                                low_price = float(row["Мин."].replace(",", ".").strip())
                                close_price = float(row["Цена"].replace(",", ".").strip())

                                # Вычисление изменения
                                change_value = close_price - open_price
                                change_percent = (change_value / open_price * 100) if open_price != 0 else 0

                                Candle.objects.update_or_create(
                                    currency_pair=pair,
                                    timestamp=timestamp,
                                    defaults={
                                        "open": open_price,
                                        "high": high_price,
                                        "low": low_price,
                                        "close": close_price,
                                        "change_value": change_value,
                                        "change_percent": change_percent,
                                    }
                                )
                            except (ValueError, KeyError) as row_error:
                                print(f"Error processing row in {csv_path}: {row} - {row_error}")
                                continue
                        print(f"Saved historical data for {symbol}")
                        # Вызываем расчёт индикаторов для всех свечей валютной пары
                        calculate_technical_indicators.delay(pair.id)
                        break
                except UnicodeDecodeError:
                    print(f"Failed to decode {csv_path} with {encoding}, trying next encoding")
                    continue
                except FileNotFoundError:
                    print(f"File not found: {csv_path}")
                    raise
        except Exception as e:
            print(f"Error processing CSV for {symbol}: {e}")
            self.retry(countdown=60, exc=e)


@shared_task(bind=True, max_retries=3)
def fetch_currency_data(self, interval="1min"):
    api_key = TWELVEDATAAPI_KEY
    pairs = CurrencyPair.objects.all()
    symbols = ",".join([pair.name for pair in pairs])
    if not symbols:
        print("No currency pairs found")
        return None

    url = f"https://api.twelvedata.com/time_series?symbol={symbols}&interval={interval}&outputsize=1&apikey={api_key}"

    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()

        channel_layer = get_channel_layer()
        if channel_layer is None:
            print("Channel layer is not available")
            return data

        for symbol, symbol_data in data.items():
            if symbol_data.get("status") == "ok" and symbol_data.get("values"):
                pair = CurrencyPair.objects.get(name=symbol)
                latest_candle = symbol_data["values"][0]
                timestamp = timezone.datetime.fromisoformat(latest_candle["datetime"].replace("Z", "+00:00"))
                day_timestamp = timestamp.replace(hour=0, minute=0, second=0, microsecond=0)

                current_candle = Candle.objects.filter(
                    currency_pair=pair,
                    timestamp=day_timestamp
                ).first()

                open_price = float(latest_candle["open"]) if not current_candle else current_candle.open
                high_price = max(float(latest_candle["high"]),
                                 current_candle.high if current_candle else float(latest_candle["high"]))
                low_price = min(float(latest_candle["low"]),
                                current_candle.low if current_candle else float(latest_candle["low"]))
                close_price = float(latest_candle["close"])

                # Вычисление изменения
                change_value = close_price - open_price
                change_percent = (change_value / open_price * 100) if open_price != 0 else 0

                candle_data = {
                    "timestamp": day_timestamp.isoformat(),
                    "open": open_price,
                    "high": high_price,
                    "low": low_price,
                    "close": close_price,
                    "change_value": change_value,
                    "change_percent": change_percent,
                    "symbol": symbol
                }

                cache.set(f"candle_{symbol}", json.dumps(candle_data), timeout=3600)

                Candle.objects.update_or_create(
                    currency_pair=pair,
                    timestamp=day_timestamp,
                    defaults={
                        "open": candle_data["open"],
                        "high": candle_data["high"],
                        "low": candle_data["low"],
                        "close": candle_data["close"],
                        "change_value": candle_data["change_value"],
                        "change_percent": candle_data["change_percent"],
                    }
                )

                # Вызываем пересчёт индикаторов
                calculate_technical_indicators.delay(pair.id)

                loop = asyncio.get_event_loop()
                try:
                    loop.run_until_complete(channel_layer.group_send(
                        "currency_group",
                        {
                            "type": "candle_update",
                            "message": candle_data
                        }
                    ))
                except Exception as e:
                    print(f"Error sending to WebSocket: {e}")
                print(f"Updated daily candle for {symbol}: {candle_data}")
        return data
    except Exception as e:
        print(f"Error fetching data: {e}")
        self.retry(countdown=60, exc=e)
        return None


@shared_task
def calculate_technical_indicators(currency_pair_id):
    # Получаем валютную пару
    try:
        currency_pair = CurrencyPair.objects.get(id=currency_pair_id)
    except CurrencyPair.DoesNotExist:
        print(f"Currency pair {currency_pair_id} not found")
        return

    # Получаем все свечи для валютной пары
    candles = Candle.objects.filter(currency_pair=currency_pair).order_by('timestamp')
    if not candles.exists():
        print(f"No candles for {currency_pair.name}")
        return

    # Преобразуем в DataFrame
    df = pd.DataFrame.from_records(candles.values(
        'timestamp', 'open', 'high', 'low', 'close', 'change_value', 'change_percent'
    ))
    df['timestamp'] = pd.to_datetime(df['timestamp'])

    # Рассчитываем индикаторы
    df['sma_10'] = SMAIndicator(close=df['close'], window=10).sma_indicator()
    df['ema_10'] = EMAIndicator(close=df['close'], window=10).ema_indicator()

    macd = MACD(close=df['close'], window_slow=26, window_fast=12, window_sign=9)
    df['macd'] = macd.macd()
    df['macd_signal'] = macd.macd_signal()

    df['rsi'] = RSIIndicator(close=df['close'], window=14).rsi()

    bb = BollingerBands(close=df['close'], window=20, window_dev=2)
    df['bb_upper'] = bb.bollinger_hband()
    df['bb_middle'] = bb.bollinger_mavg()
    df['bb_lower'] = bb.bollinger_lband()

    stochastic = StochasticOscillator(
        high=df['high'], low=df['low'], close=df['close'], window=14, smooth_window=3
    )
    df['stochastic_k'] = stochastic.stoch()
    df['stochastic_d'] = stochastic.stoch_signal()

    adx = ADXIndicator(high=df['high'], low=df['low'], close=df['close'], window=14)
    df['adx'] = adx.adx()
    df['plus_di'] = adx.adx_pos()  # +DI
    df['minus_di'] = adx.adx_neg()  # -DI

    df['atr'] = AverageTrueRange(high=df['high'], low=df['low'], close=df['close'], window=14).average_true_range()

    # Сохраняем индикаторы в базу
    for index, row in df.iterrows():
        if pd.isna(row['sma_10']):  # Пропускаем, если индикаторы не рассчитаны (недостаточно данных)
            continue
        candle = candles.get(timestamp=row['timestamp'])
        TechnicalIndicator.objects.update_or_create(
            candle=candle,
            defaults={
                'sma_10': row['sma_10'],
                'ema_10': row['ema_10'],
                'macd': row['macd'],
                'macd_signal': row['macd_signal'],
                'rsi': row['rsi'],
                'bb_upper': row['bb_upper'],
                'bb_middle': row['bb_middle'],
                'bb_lower': row['bb_lower'],
                'stochastic_k': row['stochastic_k'],
                'stochastic_d': row['stochastic_d'],
                'adx': row['adx'],
                'plus_di': row['plus_di'],
                'minus_di': row['minus_di'],
                'atr': row['atr'],
            }
        )
    print(f"Calculated indicators for {currency_pair.name}")



@shared_task
def export_to_csv(start_date_str='2014-01-01', end_date_str='2025-05-25'):
    """
    Export data from Candle, TechnicalIndicator, and MacroEconomicCurrency to CSV for ML.
    Args:
        start_date_str (str): Start date in 'YYYY-MM-DD' format (default: '2014-01-01')
        end_date_str (str): End date in 'YYYY-MM-DD' format (default: '2025-05-25')
    Returns:
        str: Path to the generated CSV file
    """
    try:
        # Парсим даты
        start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        date_range = [start_date + timedelta(days=x) for x in range((end_date - start_date).days + 1)]

        # Валютные пары
        currency_pairs = CurrencyPair.objects.all()

        # Подготовка макроэкономических данных
        currencies = Currencies.objects.filter(char_code__in=['USD', 'EUR', 'RUB'])
        macro_indicators = {
            'interest_rate': {'USD': 'USINTR', 'EUR': 'EUINTR', 'RUB': 'RUINTR'},
            'unemployment': {'USD': 'USUR', 'EUR': 'EUUR', 'RUB': 'RUUR'},
            'gdp_growth': {'USD': 'USFYGDPG', 'EUR': 'EUFYGDPG', 'RUB': 'RUFYGDPG'},
            'inflation': {'USD': 'USIRYY', 'EUR': 'EUIRYY', 'RUB': 'RUIRYY'},
        }

        # Кэш макроэкономических данных
        macro_cache = {}
        for currency in currencies:
            macro_cache[currency.char_code] = {}
            for indicator_type, indicator_map in macro_indicators.items():
                indicator_name = indicator_map[currency.char_code]
                try:
                    indicator = Indicator.objects.get(name=indicator_name)
                except Indicator.DoesNotExist:
                    logger.warning(f'Indicator {indicator_name} not found for {currency.char_code}')
                    macro_cache[currency.char_code][indicator_name] = {'dates': [], 'values': []}
                    continue
                records = MacroEconomicCurrency.objects.filter(
                    currency=currency,
                    indicator=indicator,
                    date__lte=end_date
                ).order_by('date')
                macro_cache[currency.char_code][indicator_name] = {
                    'dates': [r.date for r in records],
                    'values': [r.value for r in records]
                }

        def get_macro_value(char_code, indicator_name, target_date):
            cache = macro_cache[char_code][indicator_name]
            dates = cache['dates']
            values = cache['values']
            for d, v in zip(dates[::-1], values[::-1]):
                if d <= target_date:
                    return v
            return None

        # Подготовка данных
        data = []
        for date in date_range:
            for pair in currency_pairs:
                candle = Candle.objects.filter(
                    currency_pair=pair,
                    timestamp__date=date
                ).first()

                if not candle:
                    continue

                tech = TechnicalIndicator.objects.filter(candle=candle).first()

                base_currency = pair.base_currency.char_code
                quote_currency = pair.quote_currency.char_code

                row = {
                    'date': date,
                    'currency_pair': pair.name,
                    'open': candle.open if candle else None,
                    'high': candle.high if candle else None,
                    'low': candle.low if candle else None,
                    'close': candle.close if candle else None,
                    'SMA_10': tech.sma_10 if tech else None,
                    'EMA_10': tech.ema_10 if tech else None,
                    'MACD': tech.macd if tech else None,
                    'MACD_signal': tech.macd_signal if tech else None,
                    'RSI': tech.rsi if tech else None,
                    'ADX': tech.adx if tech else None,
                    'plus_di': tech.plus_di if tech else None,
                    'minus_di': tech.minus_di if tech else None,
                    'ATR': tech.atr if tech else None,
                    'BB_upper': tech.bb_upper if tech else None,
                    'BB_middle': tech.bb_middle if tech else None,
                    'BB_lower': tech.bb_lower if tech else None,
                    'Stochastic_K': tech.stochastic_k if tech else None,
                    'Stochastic_D': tech.stochastic_d if tech else None,
                    'base_interest_rate': get_macro_value(base_currency, macro_indicators['interest_rate'][base_currency], date),
                    'quote_interest_rate': get_macro_value(quote_currency, macro_indicators['interest_rate'][quote_currency], date),
                    'base_unemployment': get_macro_value(base_currency, macro_indicators['unemployment'][base_currency], date),
                    'quote_unemployment': get_macro_value(quote_currency, macro_indicators['unemployment'][quote_currency], date),
                    'base_gdp_growth': get_macro_value(base_currency, macro_indicators['gdp_growth'][base_currency], date),
                    'quote_gdp_growth': get_macro_value(quote_currency, macro_indicators['gdp_growth'][quote_currency], date),
                    'base_inflation': get_macro_value(base_currency, macro_indicators['inflation'][base_currency], date),
                    'quote_inflation': get_macro_value(quote_currency, macro_indicators['inflation'][quote_currency], date),
                }
                data.append(row)

        # Создаём DataFrame
        df = pd.DataFrame(data)

        # Сохраняем в CSV
        output_path = f'data_for_ml_{start_date_str}_{end_date_str}.csv'
        df.to_csv(output_path, index=False, float_format='%.6f')
        logger.info(f'CSV saved to {output_path}')
        return output_path

    except Exception as e:
        logger.error(f'Error in export_to_csv: {str(e)}')
        raise