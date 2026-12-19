from django.urls import path
from .consumers import NotificationConsumer

websocket_urlpatterns = [
    path("technical/notify/<str:track_name>/", NotificationConsumer.as_asgi()), # type: ignore
]