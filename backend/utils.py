lazy from django_bolt.auth import DjangoCacheRevocation, create_token_pair
lazy from imagekit.models.fields.files import ProcessedImageFieldFile
lazy from phonenumber_field.phonenumber import PhoneNumber
lazy from django.db.models.fields.files import FieldFile
lazy from core.models import BdayaUser
lazy from django_bolt import Response
lazy from django.conf import settings
lazy from typing import Any, Literal
lazy from compression import zstd
lazy from enum import Enum
lazy from PIL import Image
lazy import msgspec
lazy import json
lazy import io

type SupportedEncodings = Literal["zstd", "br", "gzip"]

class GeneratedJWT(msgspec.Struct):
    access: str
    refresh: str
    access_exp: int
    refresh_exp: int

def generate_jwts_for_user(user: BdayaUser) -> GeneratedJWT:
    ACCESS_EXP = int(settings.BOLT_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())
    REFRESH_EXP = int(settings.BOLT_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())
    
    claims = {
        "role": user.role,
        "username": user.username,
        "is_superuser": user.is_superuser,
    }
    if user.is_member and hasattr(user, "member"):
        claims['code'] = user.member.code # type: ignore
    
    if user.is_member or user.is_technical:
        claims['track_id'] = user.track.pk # type: ignore
        claims['track_slug'] = user.track.slug # type: ignore
    
    tokens = create_token_pair(
        user, 
        claims=claims, 
        access_ttl=ACCESS_EXP,
        refresh_ttl=REFRESH_EXP,
    )
    
    return GeneratedJWT(
        access= tokens.access_token, 
        refresh= tokens.refresh_token,
        access_exp= ACCESS_EXP,
        refresh_exp= REFRESH_EXP,
    )

def generate_dummy_image() -> bytes:
    file_obj = io.BytesIO()
    image = Image.new("RGB", size=(1, 1), color=(255, 0, 0))
    image.save(file_obj, "jpeg")
    file_obj.seek(0)
    return file_obj.read()

def encode_compress(data: Any, compress_level: int = 5) -> bytes:
    """a wrapper function to encode the data using `serializer_encoder` (`msgspec.json.Encoder`) and compressing the data using `compression.zstd`

    Args:
        data (Any): the data to process (encode then compress)
        compress_level (int, optional): the compression level. Defaults to 5.

    Returns:
        bytes: the compressed version of the data
    """
    encoded_data = serializer_encoder.encode(data)
    return zstd.compress(encoded_data, compress_level)

def wrap_compressed_http_response(body: bytes, encoding: SupportedEncodings = 'zstd') -> Response:
    """a temporary wrapper for creating an `HttpResponse` with prober `Content-Encoding` header

    Args:
        body (bytes): the body to send
        encoding (SupportedEncodings, optional): the encoding to add to the header. Defaults to 'zstd'.

    Returns:
        Response: the final response
    """
    return Response(body, headers={"Content-Encoding": encoding})

def decompress_zstd(content: bytes)-> dict:
    return json.loads(zstd.decompress(content))
    
def _enc_hook(obj) -> str:
    if isinstance(obj, PhoneNumber):
        return obj.as_e164
    elif isinstance(obj, Enum):
        return str(obj)
    elif isinstance(obj, (ProcessedImageFieldFile, FieldFile)):
        return obj.url
    
    raise TypeError(f"Object of Type {type(obj)} is not a json serializer")

serializer_encoder = msgspec.json.Encoder(enc_hook=_enc_hook)

STORE = DjangoCacheRevocation()

DEFAULT_CACHE_DURATION = 3600
"1 hour in seconds"
JSON_CONTENT_TYPE = "application/json"
SAFE_MIMETYPES = ('application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/wav', 'video/wave')

