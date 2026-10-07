TRACKS_CACHE_KEY = "tracks"

def track_cache_key(track_name: str) -> str:
    return f"Track:{track_name}"

def test_auth_key(user_id: int) -> str:
    return f"test-auth:{user_id}"
