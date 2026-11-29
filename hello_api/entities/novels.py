from django.db import models


class Novel(models.Model):
    title = models.CharField(max_length=70)
    description = models.CharField(max_length=100)
    editorial = models.CharField(max_length=60)

    class Meta:
        db_table = "novel"
        app_label = "hello_api"

    def __str__(self):
        return self.title

    # ---------- Business ----------

    @staticmethod
    def validate_data(data):
        errors = []
        limits = {"title": 70, "description": 100, "editorial": 60}
        for field, max_length in limits.items():
            value = data.get(field)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{field} es obligatorio y debe ser texto")
            elif len(value.strip()) > max_length:
                errors.append(f"{field} no puede tener más de {max_length} caracteres")
        return errors

    # ---------- Persistence ----------

    @classmethod
    def create_novel(cls, data):
        errors = cls.validate_data(data)
        if errors:
            return None, errors
        novel = cls.objects.create(
            title=data["title"].strip(),
            description=data["description"].strip(),
            editorial=data["editorial"].strip(),
        )
        return novel, []

    @classmethod
    def get_all(cls):
        return cls.objects.all()

    @classmethod
    def get_by_id(cls, id):
        return cls.objects.filter(id=id).first()

    def update_novel(self, data):
        errors = self.validate_data(data)
        if errors:
            return None, errors
        self.title = data["title"].strip()
        self.description = data["description"].strip()
        self.editorial = data["editorial"].strip()
        self.save()
        return self, []

    def delete_novel(self):
        self.delete()