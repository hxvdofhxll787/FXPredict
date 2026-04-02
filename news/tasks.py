from datetime import datetime
import requests
from celery import shared_task
from django.utils import timezone
from .models import News
import time
from bs4 import BeautifulSoup

@shared_task
def fetch_rbc_crypto_news():
    try:
        url = "https://www.rbc.ru/crypto/"

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(url, headers=headers, timeout=10)

        if response.status_code != 200:
            print(f"Ошибка загрузки страницы РБК Крипто: {response.status_code}")
            return

        soup = BeautifulSoup(response.content, "html.parser")
        articles = soup.find_all("div", class_="item__wrap l-col-center")
        print(f"Найдено статей: {len(articles)}")

        saved_count = 0

        for article in articles[:40]:
            try:
                print(f"\nОбработка статьи")
                title_elem = article.find("span", class_="normal-wrap")
                title = title_elem.text.strip() if title_elem else "No title"

                link_elem = article.find("a", class_="item__link")
                url = link_elem["href"] if link_elem else ""

                img_elem = article.find("img", class_="smart-image__img")
                img_url = img_elem["src"] if img_elem else ""

                article_response = requests.get(url, headers=headers, timeout=10)
                if article_response.status_code != 200:
                    print(f"Ошибка загрузки статьи: {url}")
                    continue
                article_soup = BeautifulSoup(article_response.content, "html.parser")

                date_elem = article_soup.find("time", class_="article__header__date")
                date_text = date_elem['datetime'] if date_elem else ""

                description_elem = article_soup.find("div", class_="article__text")
                description = ""
                if description_elem:
                    allowed_tags = ['p', 'h2', 'h3', 'ul', 'li', 'a', 'strong', 'em']
                    allowed_attributes = {'a': ['href', 'target']}
                    html_parts = []

                    for child in description_elem.children:
                        if child.name and child.name != 'div' and child.name in allowed_tags:
                            child_copy = BeautifulSoup(str(child), 'html.parser').find()

                            if child_copy:
                                for div in child_copy.find_all('div'):
                                    div.decompose()

                                if child_copy.name == 'a':
                                    attrs = child_copy.attrs
                                    child_copy.attrs = {
                                        k: v for k, v in attrs.items()
                                        if k in allowed_attributes.get('a', [])
                                    }
                                elif child_copy.attrs:
                                    child_copy.attrs = {}

                                def filter_tags(element):
                                    for sub_child in element.find_all(recursive=True):
                                        if sub_child.name not in allowed_tags:
                                            sub_child.unwrap()
                                        elif sub_child.name == 'a':
                                            attrs = sub_child.attrs
                                            sub_child.attrs = {
                                                k: v for k, v in attrs.items()
                                                if k in allowed_attributes.get('a', [])
                                            }
                                        elif sub_child.attrs:
                                            sub_child.attrs = {}

                                filter_tags(child_copy)
                                cleaned_html = str(child_copy)
                                if cleaned_html.strip():
                                    html_parts.append(cleaned_html)
                    description = ''.join(html_parts)

                try:
                    news, created = News.objects.get_or_create(
                        title=title,
                        defaults={
                            "content": description,
                            "source": "РБК Крипто",
                            "url": url,
                            "image_url": img_url,
                            "published_at": date_text,
                            "category": "crypto",
                        }
                    )

                    if created:
                        saved_count += 1
                        print(f"Сохранена новость: {title}")
                    else:
                        print(f"Новость уже существует: {title}")

                except Exception as e:
                    print(f"Ошибка при сохранении статьи '{title}': {str(e)}")

                time.sleep(1)

            except Exception as e:
                print(f"Ошибка обработки статьи: {str(e)}")
                continue

    except Exception as e:
        print(f"Ошибка в задаче fetch_rbc_crypto_news: {str(e)}")
        raise

@shared_task
def fetch_rbc_investments_news():
    try:
        url = "https://quote.rbc.ru/"

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(url, headers=headers, timeout=10)

        if response.status_code != 200:
            print(f"Ошибка загрузки страницы РБК Инвестиции: {response.status_code}")
            return

        soup = BeautifulSoup(response.content, "html.parser")
        articles = soup.find_all("div", class_="q-item__wrap l-col-center-590")

        saved_count = 0

        for article in articles[:40]:
            try:
                title_elem = article.find("span", class_="q-item__title js-rm-central-column-item-text")
                title = title_elem.text.strip() if title_elem else "No title"

                link_elem = article.find("a", class_="q-item__link")
                url = link_elem["href"] if link_elem else ""

                img_elem = article.find("img", class_="g-image q-item__image js-rm-central-column-item-image")
                img_url = img_elem["src"] if img_elem else ""

                article_response = requests.get(url, headers=headers, timeout=10)
                if article_response.status_code != 200:
                    print(f"Ошибка загрузки статьи: {url}")
                    continue
                article_soup = BeautifulSoup(article_response.content, "html.parser")

                date_elem = article_soup.find("time", class_="article__header__date")
                date_text = date_elem['datetime'] if date_elem else ""

                description_elem = article_soup.find("div", class_="article__text")
                description = ""
                if description_elem:
                    allowed_tags = ['p', 'h2', 'h3', 'ul', 'li', 'a', 'strong', 'em']
                    allowed_attributes = {'a': ['href', 'target']}
                    html_parts = []

                    for child in description_elem.children:
                        if child.name and child.name != 'div' and child.name in allowed_tags:
                            child_copy = BeautifulSoup(str(child), 'html.parser').find()

                            if child_copy:
                                for div in child_copy.find_all('div'):
                                    div.decompose()

                                if child_copy.name == 'a':
                                    attrs = child_copy.attrs
                                    child_copy.attrs = {
                                        k: v for k, v in attrs.items()
                                        if k in allowed_attributes.get('a', [])
                                    }
                                elif child_copy.attrs:
                                    child_copy.attrs = {}

                                def filter_tags(element):
                                    for sub_child in element.find_all(recursive=True):
                                        if sub_child.name not in allowed_tags:
                                            sub_child.unwrap()
                                        elif sub_child.name == 'a':
                                            attrs = sub_child.attrs
                                            sub_child.attrs = {
                                                k: v for k, v in attrs.items()
                                                if k in allowed_attributes.get('a', [])
                                            }
                                        elif sub_child.attrs:
                                            sub_child.attrs = {}

                                filter_tags(child_copy)
                                cleaned_html = str(child_copy)
                                if cleaned_html.strip():
                                    html_parts.append(cleaned_html)
                    description = ''.join(html_parts)

                try:
                    news, created = News.objects.get_or_create(
                        title=title,
                        defaults={
                            "content": description,
                            "source": "РБК Инвестиции",
                            "url": url,
                            "image_url": img_url,
                            "published_at": date_text,
                            "category": "currency",
                        }
                    )

                    if created:
                        saved_count += 1

                except Exception as e:
                    print(f"Ошибка при сохранении статьи '{title}': {str(e)} DATA: {date_text}")

                time.sleep(1)

            except Exception as e:
                print(f"Ошибка обработки статьи: {str(e)}")
                continue

    except Exception as e:
        print(f"Ошибка в задаче fetch_rbc_investments_news: {str(e)}")
        raise

@shared_task
def fetch_tass_news():
    MONTHS_RU = {
        'января': '01', 'февраля': '02', 'марта': '03',
        'апреля': '04', 'мая': '05', 'июня': '06',
        'июля': '07', 'августа': '08', 'сентября': '09',
        'октября': '10', 'ноября': '11', 'декабря': '12'
    }

    try:
        url = "https://tass.ru/rynki"

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(url, headers=headers, timeout=10)

        if response.status_code != 200:
            print(f"Ошибка загрузки страницы Финам компании: {response.status_code}")
            return

        soup = BeautifulSoup(response.content, "html.parser")
        articles = soup.find_all("a", class_="tass_pkg_link-v5WdK")
        print(len(articles))

        saved_count = 0

        for article in articles[:20]:
            try:
                title_elem = article.find("span", class_="tass_pkg_title-xVUT1")
                title = title_elem.text.strip() if title_elem else "No title"
                print(title)

                url = "https://tass.ru" + article["href"]

                article_response = requests.get(url, headers=headers, timeout=10)
                if article_response.status_code != 200:
                    print(f"Ошибка загрузки статьи: {url}")
                    continue
                article_soup = BeautifulSoup(article_response.content, "html.parser")

                img_elem = article_soup.find("img", class_="ImageSSR_image__cMhn0")
                img_url = img_elem["src"] if img_elem else ""

                date_elem = article_soup.find("div", class_="PublishedMark_date__LG42P")
                date_text = date_elem.text.strip(", ") if date_elem else ""

                for ru_month, num_month in MONTHS_RU.items():
                    if ru_month in date_text:
                        date_str = date_text.replace(ru_month, num_month)
                        break

                dt = datetime.strptime(date_str, "%d %m, %H:%M")

                dt = dt.replace(year=datetime.now().year)

                dt = timezone.make_aware(dt)

                description_elem = article_soup.find("article", class_="Content_wrapper__DiAVL")
                description = ""
                if description_elem:
                    allowed_tags = ['p', 'h2', 'h3', 'ul', 'li', 'a', 'strong', 'em']
                    allowed_attributes = {'a': ['href', 'target']}
                    html_parts = []

                    for child in description_elem.children:
                        if child.name and child.name != 'div' and child.name in allowed_tags:
                            child_copy = BeautifulSoup(str(child), 'html.parser').find()

                            if child_copy:
                                for div in child_copy.find_all('div'):
                                    div.decompose()

                                if child_copy.name == 'a':
                                    attrs = child_copy.attrs
                                    child_copy.attrs = {
                                        k: v for k, v in attrs.items()
                                        if k in allowed_attributes.get('a', [])
                                    }
                                elif child_copy.attrs:
                                    child_copy.attrs = {}

                                def filter_tags(element):
                                    for sub_child in element.find_all(recursive=True):
                                        if sub_child.name not in allowed_tags:
                                            sub_child.unwrap()
                                        elif sub_child.name == 'a':
                                            attrs = sub_child.attrs
                                            sub_child.attrs = {
                                                k: v for k, v in attrs.items()
                                                if k in allowed_attributes.get('a', [])
                                            }
                                        elif sub_child.attrs:
                                            sub_child.attrs = {}

                                filter_tags(child_copy)
                                cleaned_html = str(child_copy)
                                if cleaned_html.strip():
                                    html_parts.append(cleaned_html)
                    description = ''.join(html_parts)

                try:
                    news, created = News.objects.get_or_create(
                        title=title,
                        defaults={
                            "content": description,
                            "source": "ТАСС",
                            "url": url,
                            "image_url": img_url,
                            "published_at": dt,
                            "category": "currency",
                        }
                    )

                    print(f"Успешно: DT: {dt}")

                    if created:
                        saved_count += 1

                except Exception as e:
                    print(f"Ошибка при сохранении статьи '{title}': {str(e)} DATA: {dt}")

                time.sleep(1)

            except Exception as e:
                print(f"Ошибка обработки статьи: {str(e)} DateText: {date_text} DT: {dt}")
                continue

    except Exception as e:
        print(f"Ошибка в задаче fetch_rbc_investments_news: {str(e)}")
        raise

@shared_task
def fetch_lenta_news():
    month_map = {
        'января': 1, 'февраля': 2, 'марта': 3, 'апреля': 4,
        'мая': 5, 'июня': 6, 'июля': 7, 'августа': 8,
        'сентября': 9, 'октября': 10, 'ноября': 11, 'декабря': 12
    }

    try:
        url = "https://lenta.ru/rubrics/economics/markets/"

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        response = requests.get(url, headers=headers, timeout=10)

        if response.status_code != 200:
            print(f"Ошибка загрузки страницы Финам компании: {response.status_code}")
            return

        soup = BeautifulSoup(response.content, "html.parser")
        articles = soup.find_all("li", class_="rubric-page__item _news")
        print(len(articles))

        saved_count = 0

        for article in articles[:20]:
            try:
                title_elem = article.find("h3", class_="card-full-news__title")
                title = title_elem.text.strip() if title_elem else "No title"
                print(title)

                url_elem = article.find("a", class_="card-full-news _subrubric")
                url = "https://lenta.ru" + url_elem["href"]

                article_response = requests.get(url, headers=headers, timeout=10)
                if article_response.status_code != 200:
                    print(f"Ошибка загрузки статьи: {url}")
                    continue
                article_soup = BeautifulSoup(article_response.content, "html.parser")

                img_elem = article_soup.find("img", class_="picture__image")
                img_url = img_elem["src"] if img_elem else ""

                date_elem = article_soup.find("a", class_="topic-header__item")
                date_text = date_elem.text.strip() if date_elem else ""

                for ru_month, num_month in month_map.items():
                    if ru_month in date_text:
                        date_text = date_text.replace(ru_month, str(num_month))
                        break

                dt = datetime.strptime(date_text, "%H:%M, %d %m %Y")

                description_elem = article_soup.find("div", class_="topic-body__content")
                description = ""
                if description_elem:
                    allowed_tags = ['p', 'h2', 'h3', 'ul', 'li', 'a', 'strong', 'em']
                    allowed_attributes = {'a': ['href', 'target']}
                    html_parts = []

                    for child in description_elem.children:
                        if child.name and child.name != 'div' and child.name in allowed_tags:
                            child_copy = BeautifulSoup(str(child), 'html.parser').find()

                            if child_copy:
                                for div in child_copy.find_all('div'):
                                    div.decompose()

                                if child_copy.name == 'a':
                                    attrs = child_copy.attrs
                                    child_copy.attrs = {
                                        k: v for k, v in attrs.items()
                                        if k in allowed_attributes.get('a', [])
                                    }
                                elif child_copy.attrs:
                                    child_copy.attrs = {}

                                def filter_tags(element):
                                    for sub_child in element.find_all(recursive=True):
                                        if sub_child.name not in allowed_tags:
                                            sub_child.unwrap()
                                        elif sub_child.name == 'a':
                                            attrs = sub_child.attrs
                                            sub_child.attrs = {
                                                k: v for k, v in attrs.items()
                                                if k in allowed_attributes.get('a', [])
                                            }
                                        elif sub_child.attrs:
                                            sub_child.attrs = {}

                                filter_tags(child_copy)
                                cleaned_html = str(child_copy)
                                if cleaned_html.strip():
                                    html_parts.append(cleaned_html)
                    description = ''.join(html_parts)

                try:
                    news, created = News.objects.get_or_create(
                        title=title,
                        defaults={
                            "content": description,
                            "source": "Lenta",
                            "url": url,
                            "image_url": img_url,
                            "published_at": dt,
                            "category": "economy",
                        }
                    )

                    print(f"Успешно: DT: {date_text}")

                    if created:
                        saved_count += 1

                except Exception as e:
                    print(f"Ошибка при сохранении статьи '{title}': {str(e)} DATA: {dt}")

                time.sleep(1)

            except Exception as e:
                print(f"Ошибка обработки статьи: {str(e)} DateText: {date_text} DT: {dt}")
                continue

    except Exception as e:
        print(f"Ошибка в задаче fetch_rbc_investments_news: {str(e)}")
        raise