from typing import Any
from utils import STORE
from core.models import BdayaUser
from django_bolt import JWTAuthentication

class JWTCookiesAuthentication(JWTAuthentication):
    async def get_user(self, user_id: str | None, auth_context: dict[str, Any]) -> BdayaUser:
        return await (
            BdayaUser.objects
            .defer(
                "joined_at",
                "last_login",
                "member__joined_at",
                "member__status",
            )
            .select_related("member")
            .aget(id=user_id)
        )

    def get_user_sync(self, user_id: str | None) -> Any | None:
        return (
            BdayaUser.objects.defer(
                "joined_at",
                "last_login",
                "member__joined_at",
                "member__status",
            )
            .select_related("member")
            .get(id=user_id)
        )

JWT_COOKIES_AUTH = JWTCookiesAuthentication(
    cookie="access_token",
    require_jti=True,
    revocation_store=STORE
)
