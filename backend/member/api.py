from django_bolt.exceptions import NotFound, BadRequest, HTTPException, Forbidden
from django_bolt import BoltAPI, IsAuthenticated, Request, Response, status
from django.utils.translation import gettext_lazy as _
from django.db import IntegrityError, transaction
from django.shortcuts import aget_object_or_404
from django.db.models.functions import Coalesce
from django_bolt.param_functions import Form
from asgiref.sync import sync_to_async
from django.core.cache import cache
from django.utils import timezone
from django.conf import settings
from django.db.models import (
    PositiveSmallIntegerField,
    ExpressionWrapper,
    BooleanField,
    Prefetch,
    Subquery,
    OuterRef,
    Count,
    Q,
    F,
)

from core.auth import JWT_COOKIES_AUTH
from core.permissions import IsMember
from core.models import BdayaUser, UserRole
from core.validators import validate_track_task_files

from .serializers import MemberProfileMSGSerializer, RecivedTaskMSGSerializer
from notifications.tasks import send_notification_to_track_technicals
from .models import Member, ReciviedTask, ReciviedTaskFile

from member.api_schemas import TaskSubmitRequestMSG, TaskUpdateRequestMSG
from organizer.models import Attendance, AttendanceStatus

from technical.serializers import TaskMSGSerializer
from technical.models import Task
from technical.caches import (
    members_by_technicals_cache_key,
    tasks_from_memebrs_cache_key,
    technical_tasks_cache_key,
    task_view_cache_key,
)

from utils import (
    DEFAULT_CACHE_DURATION,
    encode_compress,
    SAFE_MIMETYPES,
    wrap_compressed_http_response
)
from .caches import member_profile_cache_key, tasks_cache_key
from channels.layers import get_channel_layer
import mimetypes, asyncio, logging
from urllib.parse import quote
from typing import Annotated
from pathlib import Path

logger = logging.getLogger("member")

bolt = BoltAPI(
    prefix="/api/member/",
    trailing_slash="append",
    validate_response=False,
    django_middleware=settings.BOLT_MIDDLEWARE,
)


@bolt.get("/tasks/", response_model=list[TaskMSGSerializer], auth=[JWT_COOKIES_AUTH], guards=[IsMember])
async def get_all_tasks(request: Request):  # type: ignore
    """get all unsigned tasks
    
    fetches all the tasks that hasen't reviewed yet by a technical `signed=False`
    """
    user_id: int = request.context['auth_claims']['sub']
    track_id: int | None = request.context["auth_claims"].get("track_id") # type: ignore
    if not track_id:
        raise BadRequest(detail="no track id found")
    
    member_code: str | None = request.context['auth_claims'].get('code') # type: ignore
    if not member_code:
        raise BadRequest(detail="no code found")
    
    CACHE_KEY = tasks_cache_key(track_id, user_id)

    if data := await cache.aget(CACHE_KEY):
        return wrap_compressed_http_response(data)

    tasks = (
        Task.objects.filter(track_id=track_id)
        .annotate(
            expired=ExpressionWrapper(
                Q(expires_at__lte=timezone.now()), output_field=BooleanField()
            )
        )
	    .prefetch_related('images')
        .exclude(
            id__in=Subquery(
                ReciviedTask.objects.only("id", "task_id")
                .filter(member__code=member_code)  # type: ignore
                .values("task_id")
            )
        )
    )

    data = [
        TaskMSGSerializer(
            id=task.pk,
            task_number=task.task_number,
            created_at=task.created_at,
            expires_at=task.expires_at,
            description=task.description,
            expired=task.expired, # type: ignore
            images=[image.image.url for image in task.images.all()], # type: ignore
            links=task.links, # type: ignore
            can_recive_tasks_after_expiration=task.can_recive_tasks_after_expiration
        )
        async for task in tasks
    ]
    encoded_data = encode_compress(data)
    await cache.aset(CACHE_KEY, encoded_data, DEFAULT_CACHE_DURATION)
    return wrap_compressed_http_response(encoded_data)

@bolt.post("/tasks/", status_code=201, auth=[JWT_COOKIES_AUTH], guards=[IsMember])
async def submit_task(request: Request, form: Annotated[TaskSubmitRequestMSG, Form()]):  # type: ignore
    "submit task solution"
    USER: BdayaUser = request.user
    
    try:
        task = (
            await Task.objects
            .only("id", "task_number", "created_at", "expires_at", "can_recive_tasks_after_expiration")
            .aget(id=form.task_id)
        )
    except Task.DoesNotExist:
        raise NotFound(detail=f"Task with id={form.task_id} does not exists")
    
    if not task.can_recive_tasks_after_expiration and task.is_expired:
        raise BadRequest(detail="Cannot Recive Tasks when expired")
    
    member: Member = USER.member  # type: ignore
    track_id: int = request.context['auth_claims'].get("track_id")
    track_name: str = request.context['auth_claims'].get("track_slug")
    
    org_files_names = [file.filename for file in form.files]
    
    try:
        new_validated_files = await validate_track_task_files(form.files, track_id, track_name)
    except ValueError as e:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, str(e))

    @sync_to_async
    def safe_transaction():
        with transaction.atomic():
            try:
                rec_task = ReciviedTask.objects.create(
                    task=task, member=member, track_id=track_id, notes=form.notes
                )
                oc_files = (
                    ReciviedTaskFile(
                        recivied_task=rec_task,
                        file=valid_file.file,
                        file_name=Path(org_file_name).name,
                    )
                    for valid_file, org_file_name in zip(new_validated_files, org_files_names, strict=True)
                )
                ReciviedTaskFile.objects.bulk_create(oc_files)

                return Response(status_code=status.HTTP_201_CREATED)
            except IntegrityError:
                raise BadRequest(detail="this task already submited")

            except Exception as e:
                raise BadRequest(detail=f"somthing went wrong, please try again {repr(e)}")

    response = await safe_transaction()

    await cache.adelete_many(
        [
            tasks_cache_key(track_id, USER.pk),
            task_view_cache_key(form.task_id),
            member_profile_cache_key(member.code),
            technical_tasks_cache_key(track_id),
            members_by_technicals_cache_key(track_id),
            tasks_from_memebrs_cache_key(track_id, form.task_id)
        ]
    )

    channel_layer = get_channel_layer()
    group_name = f"technical_{track_name}_notifications"

    await asyncio.gather(
        channel_layer.group_send(  # type: ignore
            group_name,
            {
                "type": "broadcast_technical",
                "data": {
                    "message": _("Member {username} sent task {task_number}").format(
                        username=USER.username, task_number=task.task_number
                    )
                },
            },
        ),
        send_notification_to_track_technicals(
            track_id=track_id,
            title=f"{USER.username} - {member.code}",
            body=f"Sent Task {task.task_number}",
            url=f"/technical/{track_name}/tasks/{task.pk}",
        ),
    )
    return response


def get_sub_queries():
    absents_subquery = Subquery(
        Attendance.objects.filter(
            member=OuterRef("pk"),
            status__in=(AttendanceStatus.ABSENT, AttendanceStatus.EXCUSED),
        )
        .values("member")
        .annotate(cnt=Count("id"))
        .values("cnt")
    )

    tasks_sent_subquery = Subquery(
        ReciviedTask.objects.filter(member=OuterRef("pk"))
        .values("member")
        .annotate(cnt=Count("id"))
        .values("cnt")
    )

    tasks_prefetch = Prefetch(
        "tasks_sent",
        queryset=ReciviedTask.objects.select_related(
            "task",
            "track",
        ).prefetch_related("files", "task__images"),
        to_attr="tasks",
    )

    return (
        Member.objects.select_related("track", "bdaya_user")
        .prefetch_related(tasks_prefetch)
        .annotate(
            absents=Coalesce(absents_subquery, 0),
            total_tasks_sent=Coalesce(tasks_sent_subquery, 0),
            total_tasks=Count("track__tasks"),
        )
        .annotate(
            missing_tasks=ExpressionWrapper(
                F("total_tasks") - F("total_tasks_sent"),
                output_field=PositiveSmallIntegerField(),
            ),
        )
    )


@bolt.get("/profile/{member_code}/", response_model=MemberProfileMSGSerializer, auth=[JWT_COOKIES_AUTH], guards=[IsAuthenticated()])
async def get_profile(request: Request, member_code: str):  # type: ignore
    """get member profile
    
    if the requested user is a `member` the `member_code` parameter is ignored
    
    else then it uses the `member_code` parameter
    """
    
    user_role: str = request.context['auth_claims'].get("role")
    user_code_from_token: str | None = request.context['auth_claims'].get("code")
    
    if user_role == UserRole.MEMBER:
        if not user_code_from_token:
            raise Forbidden(detail="user has no code")
        target_code = user_code_from_token
    else:
        target_code = member_code

    if cached_data := await cache.aget(member_profile_cache_key(target_code)):
        return wrap_compressed_http_response(cached_data)

    query = get_sub_queries()

    try:
        member = await aget_object_or_404(query, code=target_code)
    except:
        raise NotFound(detail=f"Member with code {member_code} not found")

    data = MemberProfileMSGSerializer.from_model(member)
    encoded_data = encode_compress(data)
    await cache.aset(member_profile_cache_key(data.code), encoded_data, 1800)  # 30 minutes
    return wrap_compressed_http_response(encoded_data)

@bolt.get("/edit-task/{sent_task_id}/", response_model=RecivedTaskMSGSerializer, auth=[JWT_COOKIES_AUTH], guards=[IsMember])
async def get_editable_task(request: Request, sent_task_id: int):
    """get the signed task to edit
    
    it allows the `member` to get the task that he sent to edit it
    """
    
    try:
        task = await (
            ReciviedTask.objects.select_related("task", "member__bdaya_user", "track")
            .prefetch_related("files")
            .defer(
                "task__track",
                "member__collage_code",
                "member__bonus",
                "member__track",
                "member__joined_at",
                "member__status",
            )
	        .prefetch_related("task__images")
            .aget(id=sent_task_id, member__code=request.context['auth_claims']['code'])
        )
    except ReciviedTask.DoesNotExist:
        raise NotFound(detail=f"Recived Task with id {sent_task_id} does not exists")

    task_serialized_encoded = RecivedTaskMSGSerializer.from_model(task).encode()
    return Response(task_serialized_encoded)

@bolt.put("/edit-task/{sent_task_id}/", status_code=204, auth=[JWT_COOKIES_AUTH], guards=[IsMember])
async def update_my_task(request: Request, sent_task_id: int, payload: Annotated[TaskUpdateRequestMSG, Form()]): # type: ignore
    """send task edits
    
    once the `member` finish editing and sends it here it marks the task to be `signed=False`
    """
    USER: BdayaUser = request.user
    track_id: int = request.context['auth_claims'].get("track_id")
    track_name: str = request.context['auth_claims'].get("track_slug")
    org_files_names = [file.filename for file in payload.files]
    
    try:
        new_validated_files = await validate_track_task_files(payload.files, track_id, track_name)
    except ValueError as e:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, str(e))
    
    try:
        task = await (
            ReciviedTask.objects
            .only("notes", "signed", "member__code", "task_id")
            .select_related("member", "task")
            .aget(id=sent_task_id, member__bdaya_user__email=USER.email) # type: ignore
        )
    except ReciviedTask.DoesNotExist:
        raise NotFound(detail=f"Recived Task with id {sent_task_id} does not exists")

    @sync_to_async
    def safe_transaction() -> None:
        update_fields: set[str] = {"signed"}
        needs_save: bool = False
        with transaction.atomic():
            if payload.notes is not None:
                task.notes = payload.notes
                update_fields.add("notes")
                needs_save = True

            if payload.files:
                ReciviedTaskFile.objects.filter(recivied_task=task).delete()
                task_files = (
                    ReciviedTaskFile(
                        recivied_task=task, 
                        file=valid_file.file,
                        file_name=org_file_name
                    )
                    for valid_file, org_file_name in zip(new_validated_files, org_files_names, strict=True)
                )
                ReciviedTaskFile.objects.bulk_create(task_files)
                needs_save = True

            if needs_save:
                task.signed = False
                task.save(update_fields=update_fields)

    await safe_transaction()
    await cache.adelete_many(
        [
            member_profile_cache_key(task.member.code),
            tasks_from_memebrs_cache_key(track_id, task.task.pk) # type: ignore
        ]
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)

@bolt.get("/protected_media/tasks/{sent_task_id}/", auth=[JWT_COOKIES_AUTH], guards=[IsAuthenticated()])
async def get_protected_file(request: Request, sent_task_id: int): # type: ignore
    """access a protected file
    
    it check if the requested user is an `organizer` or `technical` to get the file
    
    or check if the user is a `member` and it's the same `member` that uplouded this task to get open the file
    """
    USER: BdayaUser = request.user
    try:
        document = await ReciviedTaskFile.objects \
            .only("id", 'file', "file_name", "recivied_task__member__bdaya_user__email") \
            .select_related('recivied_task__member__bdaya_user') \
            .aget(id=sent_task_id)
    except ReciviedTaskFile.DoesNotExist:
        raise NotFound(detail=f"File with recived task id {sent_task_id} does not exists")
    
    # checks if it's an organizer or technical to get the file or check if the user is a member and it's the same member that uplouded this task
    if (USER.is_member and document.recivied_task.member.bdaya_user.email != USER.email):
        raise NotFound()

    content_type, _ = mimetypes.guess_type(document.file.url)

    nginx_url = quote(f"/api/media/{document.file.name}")
    final_content_type = content_type or 'application/octet-stream'

    disposition_type = 'inline' if final_content_type in SAFE_MIMETYPES else 'attachment'

    response = Response(
        b"", 
        media_type=final_content_type,
        headers={
            'X-Accel-Redirect': nginx_url,
            'Content-Disposition': f"{disposition_type}; filename*=UTF-8''{quote(document.file_name)}"
        }
    )

    return response
