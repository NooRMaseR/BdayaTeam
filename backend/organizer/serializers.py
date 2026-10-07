from datetime import date
from .models import AttendanceStatus
from core.serializers import ExtraSerialization
from django_bolt.serializers import Serializer, field_validator

class AttendanceDayMSGSerializer(Serializer, ExtraSerialization):
    id: int
    day: date

class AttendanceMSGBy(Serializer, ExtraSerialization):
    id: int
    username: str
    
class AttendanceMSGSerializer(Serializer, ExtraSerialization):
    date: AttendanceDayMSGSerializer
    status: AttendanceStatus
    by: AttendanceMSGBy
    excuse_reason: str | None = None

    
class SiteSettingsImagesMSGSerializer(Serializer, ExtraSerialization):
    site_image: str | None = None
    hero_image: str | None = None
    
    @field_validator('site_image', 'before')
    @classmethod
    def transform_site_image(cls, v):
        return getattr(v, "url")
    
    @field_validator('hero_image', 'before')
    @classmethod
    def transform_hero_image(cls, v):
        return getattr(v, "url")

    
class SiteSettingsMSGSerializer(SiteSettingsImagesMSGSerializer):
    is_register_enabled: bool = False
    organizer_can_edit: list[str] = []

    