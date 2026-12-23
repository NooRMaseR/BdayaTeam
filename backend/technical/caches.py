
def technical_tasks_cache_key(track_id: int) -> str:
    return f"technical_tasks:t{track_id}"

def tasks_from_memebrs_cache_key(track_id: int, task_id: int) -> str:
    return f"technical_recived_tasks_{track_id}:i{task_id}"

def task_view_cache_key(task_id: int) -> str:
    return f"task_view:i{task_id}"

def members_by_technicals_cache_key(track_id: int) -> str:
    return f"members_tech_{track_id}"

def extenstions_cache_key(track_id: int) -> str:
    return f"{track_id}:ext"

def materials_cache_key(track_id: int) -> str:
    return f"materials:t{track_id}"