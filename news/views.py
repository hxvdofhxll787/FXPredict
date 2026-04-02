from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets
from rest_framework.pagination import PageNumberPagination
from .models import News
from .serializers import NewsSerializer

# class NewsViewSet(viewsets.ReadOnlyModelViewSet):
#     queryset = News.objects.order_by('-published_at')
#     serializer_class = NewsSerializer
#     pagination_class = PageNumberPagination
#     filter_backends = (DjangoFilterBackend,)
#     filterset_fields = ['id', 'source']

class CustomPageNumberPagination(PageNumberPagination):
    page_size_query_param = 'limit'
    max_page_size = 100

class NewsViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = News.objects.order_by('-published_at')
    serializer_class = NewsSerializer
    pagination_class = CustomPageNumberPagination
    filter_backends = (DjangoFilterBackend,)
    filterset_fields = ['id', 'source']

    def get_queryset(self):
        queryset = super().get_queryset()
        has_image = self.request.query_params.get('hasImage', None)
        if has_image and has_image.lower() == 'true':
            queryset = queryset.filter(image_url__isnull=False).exclude(image_url='')
        return queryset