from django.contrib import admin
from .models import News

@admin.register(News)
class NewsAdmin(admin.ModelAdmin):
    list_display = ['title', 'source', 'published_at', 'category']
    list_filter = ['category', 'source']
    search_fields = ['title', 'content']