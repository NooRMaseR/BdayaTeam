import msgspec

class SubscriptionRequestMSG(msgspec.Struct, gc=False):
    endpoint: str
    auth: str
    p256dh: str

class UnsubscribeRequestMSG(msgspec.Struct, gc=False):
    endpoint: str
