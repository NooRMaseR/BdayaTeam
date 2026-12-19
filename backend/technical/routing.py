from django.urls import path
from .consumers import LiveMemberEditConsumer, OnlineTechnicalTaskConsumer

websocket_urlpatterns =  [
    path("technical/edit-member/<str:track_name>/", LiveMemberEditConsumer.as_asgi()), # type: ignore
    path("technical/live-online-tasks/<str:track_name>/", OnlineTechnicalTaskConsumer.as_asgi()), # type: ignore
]