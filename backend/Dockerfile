# ---------- Stage 1: Builder ----------
FROM debian:bookworm-slim AS builder

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_INSTALL_DIR=/opt/uv/python \
    UV_PYTHON_PREFERENCE=only-managed

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    git \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project --no-cache

COPY . .
RUN uv sync --locked --no-dev --no-cache

# Collect static files here (if you don't need runtime DB access for it)
RUN SECRET_KEY="build-only-dummy-key" \
    uv run --no-sync --no-dev manage.py collectstatic --no-input


# ---------- Stage 2: Runtime ----------
FROM debian:bookworm-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Only install postgresql-client-18 if you actively run pg_dump/psql inside this container
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    wget \
    gnupg2 \
    lsb-release \
    ca-certificates && \
    wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/pgdg-archive-keyring.gpg && \
    echo "deb [signed-by=/usr/share/keyrings/pgdg-archive-keyring.gpg] https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list && \
    apt-get update && \
    apt-get install -y --no-install-recommends postgresql-client-18 && \
    apt-get purge -y --auto-remove wget gnupg2 lsb-release && \
    rm -rf /var/lib/apt/lists/*

RUN adduser \
    --disabled-password \
    --gecos "" \
    --home "/nonexistent" \
    --shell "/sbin/nologin" \
    --no-create-home \
    appuser

COPY --from=builder /opt/uv/python /opt/uv/python
COPY --from=builder --chown=appuser:appuser /app /app

RUN mkdir -p /app/media_files /app/logs && \
    touch /app/app.log && \
    chown -R appuser:appuser /app/media_files /app/logs /app/app.log

USER appuser

EXPOSE 8000

CMD ["sh", "-c", "exec python manage.py runbolt --processes $(nproc) --keep-alive 10 --backlog 3000 --max-rss 700 --workers-lifetime 3600 --respawn-failed-workers"]