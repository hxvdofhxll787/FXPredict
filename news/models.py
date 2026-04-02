from django.db import models

class News(models.Model):
    title = models.CharField(max_length=255)
    content = models.TextField(blank=True)
    source = models.CharField(max_length=255, blank=True)
    url = models.URLField(blank=True)
    image_url = models.URLField(blank=True, null=True)
    published_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    category = models.CharField(max_length=100, default='economy')

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-published_at']
        verbose_name_plural = "News"