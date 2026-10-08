from typing import Any, Literal, TypedDict
from django_bolt import UploadFile
from datetime import date

from django_bolt.serializers import Serializer
from . import models
import msgspec

class DayRequestMSG(msgspec.Struct, gc=False):
    day: date

class DayUpdateRequestMSG(msgspec.Struct, gc=False):
    oldDay: date
    newDay: date

class MemberEditGridRequestMSG(msgspec.Struct, gc=False):
    type: models.MemberEditType
    code: str
    field: str
    value: str | int
    excuse: str | None = None
    
class SettingsImagesResponseMSG(msgspec.Struct, gc=False):
    site_image: str | None = None
    hero_image: str | None = None

class UpdateSettingsRequestMSG(Serializer):
    is_register_enabled: bool = False
    organizer_can_edit: list[str] = []
    site_image: UploadFile | None = None
    hero_image: UploadFile | None = None

class OrganizerBroudCastData(TypedDict):
    by: str
    code: str
    changedKey: str
    changedValue: Any
    
class OrganizerBroudCast(TypedDict):
    type: Literal["edit"]
    data: OrganizerBroudCastData
