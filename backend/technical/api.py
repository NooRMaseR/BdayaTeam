from core.auth import JWT_COOKIES_AUTH
from core.models import Track, TrackMaterial
from core.serializers import TrackNameOnlyMSGSerializer
from core.permissions import IsTechnical, IsTechnicalOrMember, check_same_track
from notifications.tasks import send_notification_to_track_members, send_notification_to_user

from member.serializers import MemberTechnicalMSGSerializer, RecivedTaskMSGSerializer
from member.models import AllowedTrackFileExtention, Member, ReciviedTask
from member.caches import member_profile_cache_key, tasks_cache_key

from .models import MemberTechEditType, Task, TaskImage
from .serializers import TaskMSGSerializer, TrackExtenstionsSerializer, TrackMaterialMSGSerializer
from .api_schemas import (
    TaskCreateRequestMSG,
    TaskSignRequestMSG,
    TechnicalMembersTasksUpdateRequestMSG,
    TrackExtensionsRequestMSG,
    TrackMaterialCreateMSG,
    TrackMaterialUpdateMSG,
)
from .caches import (
    extenstions_cache_key,
    materials_cache_key,
    members_by_technicals_cache_key,
    tasks_from_memebrs_cache_key,
    technical_tasks_cache_key,
    task_view_cache_key,
)

from utils import DEFAULT_CACHE_DURATION, SAFE_MIMETYPES, encode_compress, wrap_compressed_http_response
from urllib.parse import quote
from typing import Annotated
import mimetypes

from django.db.models.functions import Coalesce
from asgiref.sync import sync_to_async
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone
from django.conf import settings
from django.db.models import (
    ExpressionWrapper,
    BooleanField,
    IntegerField,
    Prefetch,
    Subquery,
    OuterRef,
    Count,
    Q,
)
from django_bolt import BoltAPI, Depends, Request, Response, status
from django_bolt.exceptions import NotFound, BadRequest
from django_bolt.serializers import PositiveInt, Slug
from django_bolt.param_functions import Form

bolt = BoltAPI(
    prefix="/api/technical/",
    trailing_slash="append",
    validate_response=False,
    django_middleware=settings.BOLT_MIDDLEWARE
)

@bolt.get("/tasks/", response_model=list[TaskMSGSerializer], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def tech_get_all(request: Request):
    "get all created tasks"
    
    track_id: int | None = request.context["auth_claims"].get("track_id")
    if not track_id:
        raise BadRequest(detail="no track id found")
    
    if cached := await cache.aget(technical_tasks_cache_key(track_id)):
        return wrap_compressed_http_response(cached)
    
    sub = Subquery(
        ReciviedTask.objects
        .filter(
            task_id=OuterRef('pk'), 
            track_id=track_id, 
            signed=False
        )
        .values("task_id")
        .annotate(cnt=Count('id'))
        .values('cnt'),
        output_field=IntegerField()
    )
    
    data = (
        Task.objects
        .filter(track_id=track_id)
        .prefetch_related('images')
        .annotate(
            expired=ExpressionWrapper(
                Q(expires_at__lte=timezone.now()), 
                output_field=BooleanField()
            ),
            unsigned_tasks_count=Coalesce(sub, 0)
        )
    )
    
    encoded_data = encode_compress(await TaskMSGSerializer.afrom_models(data))
    await cache.aset(technical_tasks_cache_key(track_id), encoded_data, DEFAULT_CACHE_DURATION)
    return wrap_compressed_http_response(encoded_data)

@bolt.post("/tasks/", status_code=201, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def add_task(request: Request, payload: Annotated[TaskCreateRequestMSG, Form()]):
    "create a task"
    
    track_id: int = request.context['auth_claims'].get("track_id") # type: ignore
    track_slug: str = request.context['auth_claims'].get("track_slug") # type: ignore
    if not track_id or not track_slug:
        raise BadRequest(detail="user has no track")
    
    if await Task.objects.filter(track_id=track_id, task_number=payload.task_number).aexists():
        return Response({"task_number": "This task number already exists"}, status.HTTP_400_BAD_REQUEST)
    
    @sync_to_async
    def perform_safe_create() -> Task:
        with transaction.atomic():
            created_task = Task.objects.create(
                task_number = payload.task_number,
                expires_at = payload.expires_at,
                description = payload.description,
                track_id=track_id,
                links=payload.links,
                can_recive_tasks_after_expiration=payload.can_recive_tasks_after_expiration
            )
            task_images = (TaskImage(task=created_task, image=image.file) for image in payload.images)
            TaskImage.objects.bulk_create(task_images)
            return created_task
    
    try:
        created_task = await perform_safe_create()
    except:
        raise BadRequest(detail="error while saving")
    
    send_notification_to_track_members(
        track_id=track_id,
        title="New Task!",
        body=f"Task {created_task.task_number} is now avilable",
        url=f"/member/{track_slug}/tasks/{created_task.pk}"
    )
    
    members_ids = Member.objects.filter(track_id=track_id).values_list("bdaya_user_id", flat=True)
    
    await cache.adelete_many(
        [
            technical_tasks_cache_key(track_id),
            *[tasks_cache_key(track_id, idx) async for idx in members_ids]
        ]
    )
    return Response(status_code=status.HTTP_201_CREATED)

@bolt.get("/tasks/{task_id}/", response_model=TaskMSGSerializer, auth=[JWT_COOKIES_AUTH], guards=[IsTechnicalOrMember])
async def get_one_task(task_id: int):
    "get one task"
    
    CACHE_KEY = task_view_cache_key(task_id)
    if cached := await cache.aget(CACHE_KEY):
        return Response(cached)

    try:
        data = await (
            Task.objects.annotate(
                expired=ExpressionWrapper(
                    Q(expires_at__lte=timezone.now()), output_field=BooleanField()
                )
            )
            .prefetch_related('images')
            .aget(id=task_id)
        )
    except Task.DoesNotExist:
        raise NotFound(detail=f"Task with id {task_id} does not exists")
    
    encoded_data = TaskMSGSerializer(
        id=data.pk,
        task_number=data.task_number,
        created_at=data.created_at,
        expires_at=data.expires_at,
        description=data.description,
        expired=data.expired, # type: ignore
        images=[image.image.url for image in data.images.all()], # type: ignore
        links=data.links, # type: ignore
        can_recive_tasks_after_expiration=data.can_recive_tasks_after_expiration
    ).encode()
    await cache.aset(CACHE_KEY, encoded_data, DEFAULT_CACHE_DURATION)
    return Response(encoded_data)

@bolt.put('/tasks/{task_id}/', status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def update_task(request: Request, task_id: int, payload: Annotated[TaskCreateRequestMSG, Form()]):
    "update task info"
    
    track_id: int = request.context['auth_claims'].get("track_id") # type: ignore
    track_slug: str = request.context['auth_claims'].get("track_slug") # type: ignore
    if not track_id or not track_slug:
        raise BadRequest(detail="user has no track")
    
    try:
        TASK = await Task.objects.aget(id=task_id)
    except Task.DoesNotExist:
        raise NotFound(detail=f"Task with id {task_id} does not exists")
    
    data_to_update: set[str] = set()
    
    if payload.task_number:
        TASK.task_number = payload.task_number
        data_to_update.add("task_number")

    if payload.expires_at:
        TASK.expires_at = payload.expires_at
        data_to_update.add("expires_at")

    if payload.description:
        TASK.description = payload.description
        data_to_update.add("description")

    if payload.images:
        task_images = (TaskImage(task=TASK, image=image.file) for image in payload.images)
        await TaskImage.objects.filter(task=TASK).adelete()
        await TaskImage.objects.abulk_create(task_images)

    if payload.links:
        TASK.links = payload.links
        data_to_update.add("links")
    
    if payload.can_recive_tasks_after_expiration != TASK.can_recive_tasks_after_expiration:
        TASK.can_recive_tasks_after_expiration = payload.can_recive_tasks_after_expiration
        data_to_update.add("can_recive_tasks_after_expiration")

    if not data_to_update:
        raise BadRequest(detail="nothing to update")
    
    try:
        await TASK.asave(update_fields=data_to_update)
        await cache.adelete_many(
            [
                task_view_cache_key(task_id),
                technical_tasks_cache_key(track_id)
            ]
        )
        send_notification_to_track_members(
            track_id=track_id,
            title="Task Update",
            body=f"Task {TASK.task_number} has been updated",
            url=f"/member/{track_slug}/tasks/{task_id}"
        )
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except Exception as e:
        raise BadRequest(detail=repr(e))

@bolt.delete('/tasks/{task_id}/', status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def delete_task(request: Request, task_id: int):
    """delete task
    
    delete a task and all sent tasks to this task
    """
    
    track_id: int | None = request.context['auth_claims'].get("track_id")
    if not track_id:
        raise BadRequest(detail="user has no track")
    
    @sync_to_async
    def safe_transaction() -> None:
        with transaction.atomic():
            count, _ = Task.objects.filter(id=task_id).delete()
            if count == 0:
                raise NotFound(detail=f"Task with id {task_id} does not exists")
            
    await safe_transaction()
    await cache.adelete_many(
        [
            task_view_cache_key(task_id),
            technical_tasks_cache_key(track_id),
        ]
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/tasks/{task_id}/recived/", response_model=list[RecivedTaskMSGSerializer], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def get_recived_tasks_from_members(request: Request, task_id: int):
    "get recived tasks from members"
    
    track_id: int | None = request.context["auth_claims"].get("track_id")
    if not track_id:
        raise BadRequest(detail="user has no track")
    
    CACHE_KEY = tasks_from_memebrs_cache_key(track_id, task_id)
    if cached := await cache.aget(CACHE_KEY):
        return wrap_compressed_http_response(cached)

    tasks = (
        ReciviedTask.objects
        .select_related("track", "task", "member", "member__bdaya_user", 'signed_by')
        .prefetch_related("files", 'task__images')
        .defer(
            "task__track",
            "member__collage_code",
            "member__bonus",
            "member__track",
            "member__joined_at",
            "member__status",
        )
        .filter(
            track_id=track_id,
            task_id=task_id,
            signed=False
        )
    )
    
    data: list[RecivedTaskMSGSerializer] = []
    async for task in tasks:
        task_to_add = RecivedTaskMSGSerializer.from_model(task)
        task_to_add.task.images = [image.image.url for image in task.task.images.all()] # type: ignore
        data.append(task_to_add)
    
    encoded_data = encode_compress(data)
    await cache.aset(CACHE_KEY, encoded_data, DEFAULT_CACHE_DURATION)
    return wrap_compressed_http_response(encoded_data)

@bolt.post("/tasks/{task_id}/recived/", status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def sign_task(request: Request, task_id: int, payload: TaskSignRequestMSG):
    "sign a task with a `degree` and `message`"
    
    user_id: int = request.context['auth_claims']['sub']
    track_id: int | None = request.context["auth_claims"].get("track_id")
    if not track_id:
        raise BadRequest(detail="user has no track")
    
    try:
        recived_task = await (
            ReciviedTask.objects
            .select_related('task', 'member', 'member__bdaya_user')
            .aget(id=task_id, track_id=track_id)
        )
    except ReciviedTask.DoesNotExist:
        raise NotFound(detail=f"Recived Task with id {task_id} does not exists")
    
    try:
        await ReciviedTask.objects.filter(id=recived_task.pk).aupdate(
            degree=payload.degree,
            technical_notes=payload.technical_notes,
            signed=True,
            signed_by_id=user_id
        )
        
        await send_notification_to_user(
            user_id=recived_task.member.bdaya_user.pk,
            title=f"Task {recived_task.task.task_number} Signed",
            body=payload.technical_notes,
            url=f"/profile/{recived_task.member.code}"
        )
        
        await cache.adelete_many(
            [
                tasks_from_memebrs_cache_key(track_id, recived_task.task.pk),
                member_profile_cache_key(recived_task.member.code),
                technical_tasks_cache_key(track_id)
            ]
        )
    except Exception as e:
        raise BadRequest(detail=repr(e))
    
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/members/{track_name}/with-tasks/", response_model=list[MemberTechnicalMSGSerializer], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def get_members(request: Request, same_track = Depends(check_same_track)):
    "get all track members with their sent tasks"
    
    track_id: int = request.context["auth_claims"].get("track_id")

    CACHE_KEY = members_by_technicals_cache_key(track_id)
    if cached_data := await cache.aget(CACHE_KEY):
        return wrap_compressed_http_response(cached_data)

    members = (
        Member.objects
        .prefetch_related(
            Prefetch(
                "tasks_sent",
                ReciviedTask.objects.select_related('task', 'signed_by'),
                "prefetched_tasks"
            )
        )
        .select_related("bdaya_user", "bdaya_user__track")
        .order_by("joined_at")
        .filter(track_id=track_id)
    )
    
    data = await MemberTechnicalMSGSerializer.afrom_models(members)
    encoded_data = encode_compress(data)
    await cache.aset(CACHE_KEY, encoded_data, DEFAULT_CACHE_DURATION)
    return wrap_compressed_http_response(encoded_data)

@bolt.put("/members/{track_name}/with-tasks/", status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def update_member_task(request: Request, track_name: Slug, payload: TechnicalMembersTasksUpdateRequestMSG): # type: ignore
    "update a reviewed task"
    
    try:
        recivied_task = await (
            ReciviedTask.objects
            .only("id", "notes", "degree")
            .aget(task_id=payload.task_id, member__code=payload.code)
        )
    except ReciviedTask.DoesNotExist:
        raise NotFound(detail=f"Recived task with id {payload.task_id} does not exists")
    
    match payload.field:
        case MemberTechEditType.NOTES:
            recivied_task.notes = str(payload.value)
        case MemberTechEditType.DEGREE:
            recivied_task.degree = int(payload.value)
    
    recivied_task.signed_by_id = request.context['auth_claims']['sub'] # type: ignore
            
    await recivied_task.asave()
    cache.delete(members_by_technicals_cache_key(request.context['auth_claims'].get('track_id')))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/extension/", response_model=TrackExtenstionsSerializer, auth=[JWT_COOKIES_AUTH], guards=[IsTechnicalOrMember])
async def get_extensions(request: Request):
    track_id: int | None = request.context["auth_claims"].get("track_id")
    if not track_id:
        raise BadRequest(detail="no track id found")
    
    CACHE_KEY = extenstions_cache_key(track_id)
    
    if cached_data:=await cache.aget(CACHE_KEY):
        return Response(cached_data)
    
    TRACK = await Track.objects.aget(id=track_id)
    try:
        exts = await AllowedTrackFileExtention.objects.only("extensions").aget(track=TRACK)
    except AllowedTrackFileExtention.DoesNotExist:
        raise BadRequest(detail=f"no extensions found for track {TRACK.name}")
    
    encoded_data = TrackExtenstionsSerializer(track=TrackNameOnlyMSGSerializer.from_model(TRACK), extensions=exts.extensions).encode()
    await cache.aset(CACHE_KEY, encoded_data, DEFAULT_CACHE_DURATION)
    return Response(encoded_data)

@bolt.put("/extension/", status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def update_extensions(request: Request, payload: TrackExtensionsRequestMSG):
    track_id: int | None = request.context["auth_claims"].get("track_id")
    if not track_id:
        raise BadRequest(detail="no track id found")
    
    CACHE_KEY = extenstions_cache_key(track_id)
    
    extensions_lowerd = [x.lower() for x in payload.extensions]
    
    for i, ext in enumerate(extensions_lowerd):
        if ext == 'jpeg':
            extensions_lowerd[i] = "jpg"
    
    extensions_lowerd = list(set(extensions_lowerd))
    
    try:
        await AllowedTrackFileExtention.objects.aupdate_or_create(track_id=track_id, defaults={"extensions":extensions_lowerd})
    except:
        raise BadRequest(detail=f"error when updating the extensions")
    
    cache.delete(CACHE_KEY)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/material/{track_name}/", response_model=list[TrackMaterialMSGSerializer], tags=["Materials"], auth=[JWT_COOKIES_AUTH], guards=[IsTechnicalOrMember])
async def get_track_materials(request: Request, same_track = Depends(check_same_track)):
    track_id: int = request.context['auth_claims'].get("track_id")
    
    CACHE_KEY = materials_cache_key(track_id)
    if cached_data:= await cache.aget(CACHE_KEY):
        return wrap_compressed_http_response(cached_data)
    
    material = TrackMaterial.objects.filter(track_id=track_id).values("id", "file", "file_name", "updated_at")
    encoded_material = encode_compress(await TrackMaterialMSGSerializer.afrom_queryset_values(material))
    await cache.aset(CACHE_KEY, encoded_material)
    return wrap_compressed_http_response(encoded_material)

@bolt.post("/material/{track_name}/", status_code=status.HTTP_201_CREATED, tags=["Materials"], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def add_track_material(request: Request, payload: Annotated[TrackMaterialCreateMSG, Form()], same_track = Depends(check_same_track)):
    track_id: int = request.context['auth_claims'].get("track_id")
    
    await TrackMaterial.objects.acreate(track_id=track_id, file=payload.file.file, file_name=payload.file_name)
    await cache.adelete(materials_cache_key(track_id))
    return Response(status_code=status.HTTP_201_CREATED)
    
@bolt.patch("/material/{track_name}/{material_id}/", tags=["Materials"], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def edit_track_material(request: Request, material_id: PositiveInt, payload: Annotated[TrackMaterialUpdateMSG, Form()], same_track = Depends(check_same_track)):
    track_id: int = request.context['auth_claims'].get("track_id")

    try:
        material = await TrackMaterial.objects.aget(id=material_id, track_id=track_id)
    except TrackMaterial.DoesNotExist:
        raise NotFound(detail="Material not found")
    
    needs_update: set[str] = set()

    if payload.file_name is not None:
        material.file_name = payload.file_name
        needs_update.add("file_name")

    if payload.file is not None:
        material.file = payload.file.file # type: ignore
        needs_update.add("file")

    if needs_update:
        needs_update.add("updated_at")
        await material.asave(update_fields=needs_update)
        await cache.adelete(materials_cache_key(track_id))
    return Response()

@bolt.delete("/material/{track_name}/{material_id}/", status_code=status.HTTP_204_NO_CONTENT, tags=["Materials"], auth=[JWT_COOKIES_AUTH], guards=[IsTechnical])
async def delete_track_material(request: Request, material_id: PositiveInt, same_track = Depends(check_same_track)):
    track_id: int = request.context["auth_claims"].get("track_id")

    counter, _ = await TrackMaterial.objects.filter(id=material_id, track_id=track_id).adelete()
    if counter == 0:
        raise NotFound(detail="Material not found")
    
    await cache.adelete(materials_cache_key(track_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/protected_media/materials/{material_id}/", tags=["Materials"], auth=[JWT_COOKIES_AUTH], guards=[IsTechnicalOrMember])
async def get_protected_material(request: Request, material_id: PositiveInt):
    """Access a protected track material file.

    Only allows a `technical` or `member` belonging to the same track
    to open/download the material.
    """
    
    track_id: int | None = request.context["auth_claims"].get("track_id")

    try:
        document = await TrackMaterial.objects \
            .only("id", "file", "file_name", "track_id") \
            .aget(id=material_id, track_id=track_id)
    except TrackMaterial.DoesNotExist:
        raise NotFound(detail=f"Material does not exist")

    content_type, _ = mimetypes.guess_type(document.file.name)

    nginx_url = quote(f"/api/media/{document.file.name}")
    final_content_type = content_type or "application/octet-stream"

    disposition_type = "inline" if final_content_type in SAFE_MIMETYPES else "attachment"
    download_name = document.file_name or document.file.name.rsplit("/", 1)[-1]

    return Response(
        b"",
        media_type=final_content_type,
        headers={
            "X-Accel-Redirect": nginx_url,
            "Content-Disposition": f"{disposition_type}; filename*=UTF-8''{quote(download_name)}",
        },
    )
