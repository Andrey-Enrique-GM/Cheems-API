from django.db import models    

class Manga(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(max_length=100, blank=True)
    editorial = models.CharField(max_length=60, blank=True)

    class Meta:
        db_table = "manga"
        app_label = "hello_api"

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "editorial": self.editorial,
        }