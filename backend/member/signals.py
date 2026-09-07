from django.dispatch import receiver
from django.db.models import signals
from contextlib import suppress
from pathlib import Path
from . import models

@receiver(signals.post_delete, sender=models.ReciviedTaskFile)
def delete_tasks_files(sender, instance: models.ReciviedTaskFile, **kwargs):
    with suppress(FileNotFoundError):
        Path(instance.file.path).unlink()

