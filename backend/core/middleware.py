from django.utils.translation import gettext_lazy as _
from django_bolt import Middleware, Request, Response
from django.contrib.auth.models import AnonymousUser
from channels.middleware import BaseMiddleware
from asgiref.sync import async_to_sync
from django.http import SimpleCookie
from django.conf import settings
from .models import BdayaUser
from utils import STORE
import tracemalloc
import time
import jwt
import logging

logger = logging.getLogger('middleware')

async def get_user_from_token(raw_token: str) -> BdayaUser | AnonymousUser:
    if not raw_token:
        return AnonymousUser()
        
    try:
        payload = jwt.decode(
            raw_token, 
            settings.SECRET_KEY, 
            algorithms=['HS256'],
        )
        
        if payload.get("typ") == "refresh":
            return AnonymousUser()
        
        jti = payload.get("jti")
        if jti and await STORE.is_revoked(jti):
            return AnonymousUser()

        user_id = payload.get('sub')
        if not user_id:
            return AnonymousUser()

        user = await (
            BdayaUser.objects
            .defer("track__prefix", "is_staff", "joined_at", "last_login", "track__en_description", "track__ar_description", "track__image","member__joined_at", "member__status")
            .select_related("track", 'member')
            .aget(id=user_id)
        )

        if not user.is_active:
            return AnonymousUser()

        return user

    except (jwt.PyJWTError, BdayaUser.DoesNotExist):
        return AnonymousUser()


class GraphQLAuthMiddleware:

    def resolve(self, next, root, info, **kwargs):
        request = info.context
        if request.user.is_authenticated:
            return next(root, info, **kwargs)
        
        raw_token = request.COOKIES.get("access_token")
        if not raw_token:
            auth_header = request.META.get('HTTP_AUTHORIZATION', '')
            if auth_header.startswith('Bearer '):
                raw_token = auth_header.split(' ')[1]
        
        if raw_token:
            user = async_to_sync(get_user_from_token)(raw_token)
            info.context.user = user
        else:
            info.context.user = AnonymousUser()
        
        return next(root, info, **kwargs)


class JWTSocketMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send): # type: ignore
        headers = dict(scope.get('headers', []))
        scope['user'] = AnonymousUser()  # type: ignore
        logger.info("called...")
        
        if cookies:= (headers.get(b'cookie') or headers.get(b'Cookie')):
            logger.info("decoding...")
            cookie_str = cookies.decode()
            cookie_parser = SimpleCookie(cookie_str)
            
            logger.info("getting access token...")
            token = cookie_parser.get('access_token')
            if token:
                logger.info("access token found")
                scope['user'] = await get_user_from_token(token.value) # type: ignore
                logger.info("user authed")
        
        if scope['user'].is_anonymous:
            logger.info("user is anonymous")
            await send({
                "type": "websocket.close",
                "code": 4001
            }) # type: ignore
            return
        
        return await super().__call__(scope, receive, send)

class TrackMemoryMiddleware(Middleware):
    async def process_request(self, request: Request) -> Response:
        tracemalloc.start()
        pre_snap = tracemalloc.take_snapshot()
        response = await self.get_response(request)
        after_snap = tracemalloc.take_snapshot()
        
        top_status = after_snap.compare_to(pre_snap, key_type='lineno')
        tracemalloc.stop()
        
        print("\nMemory > 1MB")
        for status in top_status[:5]:
            if status.size_diff > 1024 * 1024:
                print(status)
        print()
        return response

class TrackTimeMiddleware(Middleware):
    async def process_request(self, request: Request) -> Response:
        start = time.perf_counter()
        response = await self.get_response(request)
        total = round(time.perf_counter() - start, 4)
        print(f"\nAsync Finished at {total}\n")
        response.headers['X-Time'] = f"{total}ms"
        return response