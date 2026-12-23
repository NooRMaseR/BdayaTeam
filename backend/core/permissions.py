from .models import UserRole
from django_bolt.serializers import Slug
from django_bolt import Requires, Request
lazy from django_bolt.exceptions import Forbidden


IsSuperUser = Requires('is_superuser', True)
IsOrganizer = Requires('role', UserRole.ORGANIZER, message="Only Organizers Are Allowed")
IsTechnical = Requires('role', UserRole.TECHNICAL, message="Only Technicals Are Allowed")
IsMember = Requires('role', UserRole.MEMBER, message="Only Members Are Allowed")
IsTechnicalOrOrganizer = Requires('role', UserRole.TECHNICAL, UserRole.ORGANIZER, message="Only Technicals or Organizers Are Allowed")
IsTechnicalOrMember = Requires('role', UserRole.TECHNICAL, UserRole.MEMBER, message="Only Technicals or Members Are Allowed")

def check_same_track(request: Request, track_name: Slug) -> str:
    "a `Dependency` that checks if the user is `technical` or `member` and if it's his track, otherwise it raises `forbidden` error"
    
    claims = request.context['auth_claims']
    track_slug: str = claims.get("track_slug")
    role: str = claims.get("role")
    
    if track_slug != track_name and (role == UserRole.TECHNICAL or role == UserRole.MEMBER):
        raise Forbidden(detail="Not Your Track")
    return track_name
