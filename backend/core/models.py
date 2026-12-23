from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from phonenumber_field.modelfields import PhoneNumberField
from django.core.exceptions import ValidationError
from imagekit.models import ProcessedImageField
from django.utils.text import slugify
from django.db import models


def generate_track_slug(name: str) -> str:
    normalized = name.replace("#", "-sharp").replace("++", "-pp")
    return slugify(normalized)

# Create your models here.
class BdayaUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        if not extra_fields.get("phone_number"):
            raise ValueError('The Email field must be set')
        
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)


class UserRole(models.TextChoices):
    MEMBER = "member"
    TECHNICAL = "technical"
    ORGANIZER = "organizer"
    

class Track(models.Model):
    name = models.CharField(max_length=40, unique=True)
    slug = models.SlugField(max_length=50, unique=True, blank=True)
    prefix = models.CharField(max_length=3, unique=True)
    en_description = models.TextField()
    ar_description = models.TextField()
    image = ProcessedImageField(upload_to="public/tracks", format="webP") # type: ignore
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = generate_track_slug(self.name)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.name

def generate_task_material_path(instance: TrackMaterial, filename: str) -> str:
    return f"protected/materials/{instance.track.slug}/{filename}"

class TrackMaterial(models.Model):
    track = models.ForeignKey(Track, on_delete=models.CASCADE, related_name="materials")
    file = models.FileField(upload_to=generate_task_material_path)
    file_name = models.CharField(max_length=255, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        if not self.file_name:
            self.file_name = slugify(self.file.name.replace(".", "-"))
        return super().save(*args, **kwargs)

class TrackCounter(models.Model):
    track = models.OneToOneField(Track, on_delete=models.CASCADE)
    current_value = models.PositiveIntegerField(default=0)

class BdayaUser(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True)
    username = models.CharField(max_length=50)
    phone_number = PhoneNumberField(region="EG", unique=True) # type: ignore
    role = models.CharField(max_length=15, choices=UserRole, default=UserRole.MEMBER)
    track = models.ForeignKey(Track, on_delete=models.SET_NULL, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)

    objects = BdayaUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ["username", "phone_number", "role"]
    
    @property
    def is_technical(self) -> bool:
        return self.role == UserRole.TECHNICAL
    
    @property
    def is_organizer(self) -> bool:
        return self.role == UserRole.ORGANIZER
    
    @property
    def is_member(self) -> bool:
        return self.role == UserRole.MEMBER
    
    def clean(self) -> None:
        if (self.is_technical or self.is_member) and self.track is None:
            raise ValidationError(f"Track is required for {self.role} role")
        elif self.is_organizer and self.track:
            raise ValidationError(f"an {self.role} cannot have a track")
        return super().clean()

    def __str__(self) -> str:
        return self.username
