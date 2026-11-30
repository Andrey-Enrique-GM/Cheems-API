from django.db import models


class Novel(models.Model):
    title = models.CharField(max_length=70)
    description = models.CharField(max_length=100)
    editorial = models.CharField(max_length=60)

    class Meta:
        db_table = "novel"
        app_label = "hello_api"