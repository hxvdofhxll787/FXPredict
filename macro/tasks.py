import json
import zeep
import requests
from bs4 import BeautifulSoup
from zeep import Client
from django.utils import timezone
from celery import shared_task
from FXPredign.settings import FREDAPI_KEY, BEAAPI_KEY
from .models import MacroEconomicCurrency, Indicator
from currencies.models import Currencies
import logging
from datetime import datetime, timedelta
from zeep.helpers import serialize_object
from xml.etree import ElementTree as ET

logger = logging.getLogger(__name__)
FREDAPI_KEY = FREDAPI_KEY

@shared_task
def fetch_rub_data():
    # Ключевая ставка RUB
    logger.info("Запуск задачи загрузки ключевой ставки ЦБ РФ")
    wsdl_url = "http://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx?WSDL"

    try:
        client = Client(wsdl_url)
        logger.debug("SOAP-клиент инициализирован")

        to_date = timezone.now().date()
        from_date = datetime(2014, 1, 1).date()
        logger.debug(f"Запрос данных за период {from_date} - {to_date}")

        response = client.service.KeyRate(
            fromDate=from_date.strftime('%Y-%m-%d'),
            ToDate=to_date.strftime('%Y-%m-%d')
        )

        response_dict = serialize_object(response, dict)
        logger.debug(f"Получен ответ SOAP: {response_dict}")

        if not response_dict or '_value_1' not in response_dict:
            logger.warning(f"Ответ SOAP пустой или не содержит _value_1: {response_dict}")
            return

        value_data = response_dict['_value_1']
        if not value_data or '_value_1' not in value_data:
            logger.warning(f"_value_1 не содержит данных: {value_data}")
            return

        key_rate_data = value_data['_value_1']
        if not key_rate_data:
            logger.warning(f"Нет данных о ключевой ставке за период {from_date} - {to_date}")
            return

        # Словарь для хранения последних записей за каждый месяц
        monthly_data = {}

        for entry in key_rate_data:
            try:
                kr = entry.get('KR')
                if not kr:
                    logger.warning(f"Запись не содержит KR: {entry}")
                    continue

                date = kr['DT'].date()
                rate = float(kr['Rate'])

                # Формируем ключ как YYYY-MM
                month_key = date.strftime('%Y-%m')

                # Сохраняем запись, если она новее или это первая запись за месяц
                if month_key not in monthly_data or date > monthly_data[month_key]['date']:
                    monthly_data[month_key] = {'date': date, 'rate': rate}

            except (KeyError, ValueError, AttributeError) as e:
                logger.error(f"Ошибка обработки записи {entry}: {e}")
                continue

        # Сохраняем отфильтрованные данные в базу
        for month_key, data in monthly_data.items():
            try:
                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='RUB'),
                    indicator=Indicator.objects.get(name='RUINTR'),
                    date=data['date'],
                    defaults={
                        'value': data['rate'],
                        'source': 'Банк России'
                    }
                )
                logger.info(f"Сохранена ставка RUB: {data['date']} - {data['rate']}%")
            except Exception as e:
                logger.error(f"Ошибка сохранения данных за {month_key}: {e}")
                continue

        logger.info(f"Успешно загружены ключевые ставки за {from_date} - {to_date}")

    except zeep.exceptions.Fault as e:
        logger.error(f"SOAP Fault: {e.message}")
    except zeep.exceptions.TransportError as e:
        logger.error(f"Ошибка соединения с SOAP-сервисом: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка загрузки ключевой ставки: {type(e).__name__}: {str(e)}")

@shared_task
def fetch_usd_data():
    # Ключевая ставка USD
    logger.info("Запуск задачи загрузки ключевой ставки ФРС США")

    series_id = "FEDFUNDS"
    endpoint = "https://api.stlouisfed.org/fred/series/observations"

    params = {
        "series_id": series_id,
        "api_key": FREDAPI_KEY,
        "file_type": "json",
        "observation_start": "2014-01-01"
    }

    try:
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()

        if "observations" not in data:
            logger.warning("Ответ не содержит наблюдений")
            return

        for obs in data["observations"]:
            try:
                date = datetime.strptime(obs["date"], "%Y-%m-%d").date()
                value = obs["value"]

                if value == ".":
                    continue

                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='USD'),
                    indicator=Indicator.objects.get(name='USINTR'),
                    date=date,
                    defaults={
                        "value": float(value),
                        "source": "FEDERAL RESERVE BANK"
                    }
                )
                logger.info(f"Сохранена ставка США: {date} - {value}%")
            except Exception as e:
                logger.error(f"Ошибка обработки записи {obs}: {e}")
                continue

        logger.info("Данные о ключевой ставке ФРС США успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API FRED: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

    # Инфляция (г/г) USD
    logger.info("Запуск задачи загрузки инфляции (г/г) ФРС США")

    series_id = "CPIAUCSL"
    endpoint = "https://api.stlouisfed.org/fred/series/observations"

    params = {
        "series_id": series_id,
        "api_key": FREDAPI_KEY,
        "file_type": "json",
        "observation_start": "2014-01-01",
        "units": "pc1"
    }

    try:
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()

        if "observations" not in data:
            logger.warning("Ответ не содержит наблюдений")
            return

        for obs in data["observations"]:
            try:
                date = datetime.strptime(obs["date"], "%Y-%m-%d").date()
                value = obs["value"]

                if value == ".":
                    continue

                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='USD'),
                    indicator=Indicator.objects.get(name='USIRYY'),
                    date=date,
                    defaults={
                        "value": round(float(value), 2),
                        "source": "FEDERAL RESERVE BANK"
                    }
                )
                logger.info(f"Сохранена инфляция USD: {date} - {value}%")
            except Exception as e:
                logger.error(f"Ошибка обработки записи {obs}: {e}")
                continue

        logger.info("Данные об инфляции ФРС США успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API FRED: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

    # Безработица USD
    logger.info("Запуск задачи загрузки уровня безработицы ФРС США")

    series_id = "UNRATE"
    endpoint = "https://api.stlouisfed.org/fred/series/observations"

    params = {
        "series_id": series_id,
        "api_key": FREDAPI_KEY,
        "file_type": "json",
        "observation_start": "2014-01-01"
    }

    try:
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()

        if "observations" not in data:
            logger.warning("Ответ не содержит наблюдений")
            return

        monthly_data = {}

        for obs in data["observations"]:
            try:
                date = datetime.strptime(obs["date"], "%Y-%m-%d").date()
                value = obs["value"]

                if value == ".":
                    continue

                month_key = date.strftime('%Y-%m')

                if month_key not in monthly_data or date > monthly_data[month_key]['date']:
                    monthly_data[month_key] = {'date': date, 'value': float(value)}

            except Exception as e:
                logger.error(f"Ошибка обработки записи {obs}: {e}")
                continue

        for month_key, data in monthly_data.items():
            try:
                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='USD'),
                    indicator=Indicator.objects.get(name='USUR'),
                    date=data['date'],
                    defaults={
                        "value": data['value'],
                        "source": "FEDERAL RESERVE BANK"
                    }
                )
                logger.info(f"Сохранен уровень безработицы США: {data['date']} - {data['value']}%")
            except Exception as e:
                logger.error(f"Ошибка сохранения данных за {month_key}: {e}")
                continue

        logger.info("Данные об уровне безработицы ФРС США успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API FRED: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

@shared_task
def fetch_eur_data():
    # Ключевая ставка EUR
    logger.info("Запуск задачи загрузки ключевой ставки ЕЦБ")
    url = "https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.MRR_FR.LEV"
    params = {
        "format": "sdmx-json",
        "startPeriod": "2014-01-01",
        "endPeriod": timezone.now().date().strftime("%Y-%m-%d")
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/vnd.sdmx.data+json"
    }

    try:
        response = requests.get(url, params=params, headers=headers)
        response.raise_for_status()
        logger.debug(f"Полный ответ сервера: {response.text}")

        try:
            data = response.json()
        except ValueError as e:
            logger.error(f"Не удалось разобрать JSON: {e}. Ответ: {response.text}")
            return

        logger.debug(f"Структура ответа: {json.dumps(data, indent=2)[:2000]}")

        data_sets = data.get('dataSets', [])
        if not data_sets:
            logger.warning("Ответ не содержит dataSets")
            return

        observations = data_sets[0].get('series', {})
        if not observations:
            logger.warning("Ответ не содержит series")
            return

        try:
            date_values = data['structure']['dimensions']['observation'][0]['values']
        except (KeyError, TypeError) as e:
            logger.error(f"Ошибка получения дат: {e}")
            return

        monthly_data = {}

        for series_key, series_data in observations.items():
            for obs_index, obs_value in series_data.get('observations', {}).items():
                try:
                    date_str = date_values[int(obs_index)]['name']
                    date = datetime.strptime(date_str, "%Y-%m-%d").date()
                    value = float(obs_value[0])

                    month_key = date.strftime('%Y-%m')

                    if month_key not in monthly_data or date > monthly_data[month_key]['date']:
                        monthly_data[month_key] = {'date': date, 'value': value}

                except (KeyError, ValueError, TypeError) as e:
                    logger.error(f"Ошибка обработки записи {obs_index}: {e}")
                    continue

        for month_key, data in monthly_data.items():
            try:
                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='EUR'),
                    indicator=Indicator.objects.get(name='EUINTR'),
                    date=data['date'],
                    defaults={
                        "value": data['value'],
                        "source": "European Central Bank"
                    }
                )
                logger.info(f"Сохранена ставка ЕЦБ: {data['date']} - {data['value']}%")
            except Exception as e:
                logger.error(f"Ошибка сохранения данных за {month_key}: {e}")
                continue

        logger.info("Данные о ключевой ставке ЕЦБ успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API ЕЦБ: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

    # Инфляция (г/г) EUR
    logger.info("Запуск задачи загрузки инфляции (г/г) ЕЦБ")
    url = "https://data-api.ecb.europa.eu/service/data/ICP/M.U2.N.000000.4.ANR"

    params = {
        "format": "sdmx-json",
        "startPeriod": "2014-01-01",
        "endPeriod": timezone.now().date().strftime("%Y-%m-%d")
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/vnd.sdmx.data+json"
    }

    try:
        response = requests.get(url, params=params, headers=headers)
        response.raise_for_status()
        logger.debug(f"Полный ответ сервера: {response.text[:500]}")

        data = response.json()

        data_sets = data.get('dataSets', [])
        if not data_sets:
            logger.warning("Ответ не содержит dataSets")
            return

        observations = data_sets[0].get('series', {})
        if not observations:
            logger.warning("Ответ не содержит series")
            return

        try:
            date_values = data['structure']['dimensions']['observation'][0]['values']
        except (KeyError, TypeError) as e:
            logger.error(f"Ошибка получения дат: {e}")
            return

        for series_key, series_data in observations.items():
            for obs_index, obs_value in series_data.get('observations', {}).items():
                try:
                    date_str = date_values[int(obs_index)]['name']
                    date = datetime.strptime(date_str, "%Y-%m").date().replace(
                        day=1)  # Monthly data, set to first of month
                    value = float(obs_value[0])

                    MacroEconomicCurrency.objects.update_or_create(
                        currency=Currencies.objects.get(char_code='EUR'),
                        indicator=Indicator.objects.get(name='EUIRYY'),
                        date=date,
                        defaults={
                            "value": value,
                            "source": "European Central Bank"
                        }
                    )
                    logger.info(f"Сохранена инфляция EUR: {date} - {value}%")
                except (KeyError, ValueError, TypeError) as e:
                    logger.error(f"Ошибка обработки записи {obs_index}: {e}")
                    continue

        logger.info("Данные об инфляции ЕЦБ успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API ЕЦБ: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

    # Уровень безработицы EUR
    logger.info("Запуск задачи загрузки уровня безработицы Еврозоны (Eurostat)")

    url = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m"

    params = {
        "format": "json",
        "geo": "EA20",
        "s_adj": "SA",
        "age": "TOTAL",
        "unit": "PC_ACT",
        "sex": "T",
        "startPeriod": "2014-01",
        "endPeriod": timezone.now().date().strftime("%Y-%m"),
        "lang": "en"
    }

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json"
    }

    try:
        logger.debug(f"Отправка запроса с параметрами: {params}")
        response = requests.get(url, params=params, headers=headers)
        response.raise_for_status()
        logger.debug(f"Код ответа: {response.status_code}")
        logger.debug(f"Полный ответ сервера: {response.text[:1000]}")

        try:
            data = response.json()
        except ValueError as e:
            logger.error(f"Ошибка декодирования JSON: {e}")
            raise

        logger.debug(f"Структура ответа: {json.dumps(data, indent=2)[:2000]}")

        values = data.get("value", {})
        time_dimension = data.get("dimension", {}).get("time", {}).get("category", {}).get("index", {})

        if not values or not time_dimension:
            logger.warning(
                f"Ответ не содержит данных или временной шкалы. Values: {bool(values)}, Time dimension: {bool(time_dimension)}")
            logger.debug(f"Полный ответ: {json.dumps(data, indent=2)}")
            raise ValueError("Нет данных или временной шкалы в ответе")

        for time_idx, value in values.items():
            try:
                date_str = list(time_dimension.keys())[int(time_idx)]
                date = datetime.strptime(date_str, "%Y-%m").date().replace(day=1)
                unemployment_rate = float(value)

                MacroEconomicCurrency.objects.update_or_create(
                    currency=Currencies.objects.get(char_code='EUR'),
                    indicator=Indicator.objects.get(name='EUUR'),
                    date=date,
                    defaults={
                        "value": unemployment_rate,
                        "source": "Eurostat"
                    }
                )
                logger.info(f"Сохранен уровень безработицы EUR: {date} - {unemployment_rate}%")
            except (KeyError, ValueError, TypeError) as e:
                logger.error(f"Ошибка обработки записи {time_idx}: {e}")
                continue

        logger.info("Данные об уровне безработицы Еврозоны успешно загружены.")

    except requests.RequestException as e:
        logger.error(f"Ошибка при запросе к API Eurostat: {e}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

import csv
import os

@shared_task
def fetch_rub_inflation_data():
    # Инфляция (г/г) RUB
    logger.info("Запуск задачи загрузки инфляции (г/г) для России из CSV")

    csv_file_path = "keyrates.csv"

    try:
        if not os.path.exists(csv_file_path):
            logger.error(f"CSV-файл не найден: {csv_file_path}")
            return

        with open(csv_file_path, mode='r', encoding='utf-8') as file:
            reader = csv.DictReader(file)
            if 'Date' not in reader.fieldnames or 'Value' not in reader.fieldnames:
                logger.error("CSV-файл не содержит колонок 'Date' или 'Value'")
                return

            for row in reader:
                try:
                    date_str = row['Date'].strip()
                    value_str = row['Value'].strip()

                    try:
                        month, year = map(int, date_str.split('.'))
                        date = datetime(year, month, 1).date()
                    except (ValueError, TypeError) as e:
                        logger.error(f"Ошибка парсинга даты {date_str}: {e}")
                        continue

                    if date.year < 2014:
                        continue

                    try:
                        value = float(value_str.replace(',', '.'))
                    except ValueError as e:
                        logger.error(f"Ошибка парсинга значения {value_str}: {e}")
                        continue

                    MacroEconomicCurrency.objects.update_or_create(
                        currency=Currencies.objects.get(char_code='RUB'),
                        indicator=Indicator.objects.get(name='RUIRYY'),
                        date=date,
                        defaults={
                            "value": value,
                            "source": "Росстат"
                        }
                    )
                    logger.info(f"Сохранена инфляция RUB (YoY): {date} - {value}%")
                except (KeyError, AttributeError) as e:
                    logger.error(f"Ошибка обработки строки {row}: {e}")
                    continue

        logger.info("Данные об инфляции (г/г) для России из CSV успешно загружены.")

    except FileNotFoundError:
        logger.error(f"CSV-файл не найден: {csv_file_path}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

@shared_task
def rub_unemployee():
    # Уровень безработицы RUB
    logger.info("Запуск задачи загрузки инфляции (г/г) для России из CSV")

    csv_file_path = "unempl.csv"

    try:
        if not os.path.exists(csv_file_path):
            logger.error(f"CSV-файл не найден: {csv_file_path}")
            return

        with open(csv_file_path, mode='r', encoding='utf-8') as file:
            reader = csv.DictReader(file)
            if 'Date' not in reader.fieldnames or 'Value' not in reader.fieldnames:
                logger.error("CSV-файл не содержит колонок 'Date' или 'Value'")
                return

            for row in reader:
                try:
                    date_str = row['Date'].strip()
                    value_str = row['Value'].strip()

                    try:
                        month, year = map(int, date_str.split('.'))
                        date = datetime(year, month, 1).date()
                    except (ValueError, TypeError) as e:
                        logger.error(f"Ошибка парсинга даты {date_str}: {e}")
                        continue

                    if date.year < 2014:
                        continue

                    try:
                        value = float(value_str.replace(',', '.'))
                    except ValueError as e:
                        logger.error(f"Ошибка парсинга значения {value_str}: {e}")
                        continue

                    MacroEconomicCurrency.objects.update_or_create(
                        currency=Currencies.objects.get(char_code='RUB'),
                        indicator=Indicator.objects.get(name='RUUR'),
                        date=date,
                        defaults={
                            "value": value,
                            "source": "Росстат"
                        }
                    )
                    logger.info(f"Сохранена инфляция RUB (YoY): {date} - {value}%")
                except (KeyError, AttributeError) as e:
                    logger.error(f"Ошибка обработки строки {row}: {e}")
                    continue

        logger.info("Данные об инфляции (г/г) для России из CSV успешно загружены.")

    except FileNotFoundError:
        logger.error(f"CSV-файл не найден: {csv_file_path}")
    except Exception as e:
        logger.error(f"Общая ошибка задачи: {type(e).__name__}: {str(e)}")

@shared_task
def fetch_real_gdp_growth():
    logger.info("Запуск задачи загрузки реального роста ВВП (%) для Еврозоны и США")

    # Обработка Еврозоны (Eurostat)
    def fetch_eurozone_gdp():
        logger.info("Загрузка данных о ВВП Еврозоны через Eurostat")
        url = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nama_10_gdp"

        params = {
            "format": "json",
            "geo": "EA20",          # Еврозона (20 стран)
            "na_item": "B1G",       # Валовая добавленная стоимость
            "unit": "PC_CHGP_A",    # Годовой процентный рост
            "freq": "A",            # Годовая частота
            "startPeriod": "2014",  # Начало периода
            "endPeriod": str(timezone.now().year),  # Текущий год
            "lang": "en"
        }

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json"
        }

        try:
            logger.debug(f"Отправка запроса к Eurostat: {url} с параметрами {params}")
            response = requests.get(url, params=params, headers=headers)
            response.raise_for_status()
            logger.debug(f"Код ответа Eurostat: {response.status_code}")
            logger.debug(f"Ответ Eurostat (первые 1000 символов): {response.text[:1000]}")

            data = response.json()

            # Извлечение данных
            values = data.get("value", {})
            time_dimension = data.get("dimension", {}).get("time", {}).get("category", {}).get("index", {})
            if not values or not time_dimension:
                logger.warning("Ответ Eurostat не содержит данных или временной шкалы")
                logger.debug(f"Полный ответ: {json.dumps(data, indent=2)[:2000]}")
                return

            for time_idx, growth_rate in values.items():
                try:
                    year_str = list(time_dimension.keys())[int(time_idx)]
                    date = datetime.strptime(year_str, "%Y").date().replace(day=1, month=1)
                    if date > timezone.now().date():
                        logger.debug(f"Пропущена дата из будущего: {date}")
                        continue

                    # Сохранение в базу данных
                    MacroEconomicCurrency.objects.update_or_create(
                        currency=Currencies.objects.get(char_code='EUR'),
                        indicator=Indicator.objects.get(name='EUFYGDPG'),
                        date=date,
                        defaults={
                            "value": float(growth_rate),
                            "source": "Eurostat"
                        }
                    )
                    logger.info(f"Сохранен реальный рост ВВП EUR: {date} - {growth_rate}%")
                except (KeyError, ValueError, TypeError) as e:
                    logger.error(f"Ошибка обработки записи Eurostat {time_idx}: {e}")
                    continue
                except (Currencies.DoesNotExist, Indicator.DoesNotExist) as e:
                    logger.error(f"Ошибка модели для EUR: {e}")
                    raise

            logger.info("Данные о реальном росте ВВП Еврозоны успешно загружены.")

        except requests.RequestException as e:
            logger.error(f"Ошибка при запросе к Eurostat API: {e}")
            raise
        except Exception as e:
            logger.error(f"Общая ошибка Eurostat: {type(e).__name__}: {str(e)}")
            raise

    # Обработка США (BEA)
    def fetch_usa_gdp():
        logger.info("Загрузка данных о ВВП США через BEA")
        url = "https://apps.bea.gov/api/data"

        params = {
            "UserID": BEAAPI_KEY,  # Замените на ваш ключ API
            "method": "GetData",
            "datasetname": "NIPA",
            "TableName": "T10101",  # Реальный рост ВВП (%)
            "Frequency": "A",       # Годовая частота
            "Year": ",".join(str(y) for y in range(2014, timezone.now().year + 1)),  # 2014–текущий год
            "ResultFormat": "JSON"
        }

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json"
        }

        try:
            logger.debug(f"Отправка запроса к BEA: {url} с параметрами {params}")
            response = requests.get(url, params=params, headers=headers)
            response.raise_for_status()
            logger.debug(f"Код ответа BEA: {response.status_code}")
            logger.debug(f"Ответ BEA (первые 1000 символов): {response.text[:1000]}")

            data = response.json()

            # Извлечение данных
            results = data.get("BEAAPI", {}).get("Results", {}).get("Data", [])
            if not results:
                logger.warning("Ответ BEA не содержит данных")
                logger.debug(f"Полный ответ: {json.dumps(data, indent=2)[:2000]}")
                return

            for entry in results:
                try:
                    year = int(entry["TimePeriod"])
                    growth_rate = float(entry["DataValue"])
                    date = datetime(year, 1, 1).date()

                    if date > timezone.now().date():
                        logger.debug(f"Пропущена дата из будущего: {date}")
                        continue

                    # Сохранение в базу данных
                    MacroEconomicCurrency.objects.update_or_create(
                        currency=Currencies.objects.get(char_code='USD'),
                        indicator=Indicator.objects.get(name='USFYGDPG'),
                        date=date,
                        defaults={
                            "value": growth_rate,
                            "source": "BEA"
                        }
                    )
                    logger.info(f"Сохранен реальный рост ВВП USD: {date} - {growth_rate}%")
                except (KeyError, ValueError, TypeError) as e:
                    logger.error(f"Ошибка обработки записи BEA {entry}: {e}")
                    continue
                except (Currencies.DoesNotExist, Indicator.DoesNotExist) as e:
                    logger.error(f"Ошибка модели для USD: {e}")
                    raise

            logger.info("Данные о реальном росте ВВП США успешно загружены.")

        except requests.RequestException as e:
            logger.error(f"Ошибка при запросе к BEA API: {e}")
            raise
        except Exception as e:
            logger.error(f"Общая ошибка BEA: {type(e).__name__}: {str(e)}")
            raise

    # Выполнение загрузки для обоих регионов
    try:
        fetch_eurozone_gdp()
        fetch_usa_gdp()
        logger.info("Задача загрузки данных о реальном росте ВВП завершена.")
    except Exception as e:
        logger.error(f"Ошибка выполнения задачи: {type(e).__name__}: {str(e)}")
        raise