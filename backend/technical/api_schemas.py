from django_bolt.serializers import HttpsURL, PositiveInt, Serializer, field_validator
from django_bolt import UploadFile
from django.utils import timezone
from datetime import datetime
from . import models
import msgspec

class TaskCreateRequestMSG(Serializer):
    task_number: PositiveInt
    expires_at: datetime
    description: str
    links: list[HttpsURL] = []
    images: list[UploadFile] = []
    can_recive_tasks_after_expiration: bool = False
    
    @field_validator("expires_at", 'after') # type: ignore
    def validate_expires(cls, v) -> None:
        if v <= timezone.now():
            raise ValueError("expires_at cannot be in the past")

class TaskSignRequestMSG(msgspec.Struct, gc=False):
    degree: int
    technical_notes: str

class TechnicalMembersTasksUpdateRequestMSG(msgspec.Struct, gc=False):
    task_id: PositiveInt
    code: str
    value: int | str
    field: models.MemberTechEditType

class TrackExtensionsRequestMSG(msgspec.Struct):
    extensions: list[str] = []

class TrackMaterialCreateMSG(msgspec.Struct, gc=False):
    file: UploadFile
    file_name: str | None = None

class TrackMaterialUpdateMSG(msgspec.Struct, gc=False):
    file: UploadFile | None = None
    file_name: str | None = None
