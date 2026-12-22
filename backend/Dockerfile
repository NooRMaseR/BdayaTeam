FROM debian:bookworm-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_CACHE_DIR=/tmp/.uv-cache \
    UV_PYTHON_INSTALL_DIR=/opt/uv/python \
    UV_PYTHON_PREFERENCE=only-managed

WORKDIR /app

RUN apt-get update && apt install -y --no-install-recommends \
    wget \
    gnupg2 \
    lsb-release \
    ca-certificates && \
    wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/pgdg-archive-keyring.gpg && \
    echo "deb [signed-by=/usr/share/keyrings/pgdg-archive-keyring.gpg] https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list && \
    apt-get update && \
    apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    postgresql-client-18 \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

RUN adduser \
    --disabled-password \
    --gecos "" \
    --home "/nonexistent" \
    --shell "/sbin/nologin" \
    --no-create-home \
    appuser

RUN mkdir -p /app/media_files /app/logs && \
    touch /app/app.log && \
    chown -R appuser:appuser /app/media_files /app/logs /app/app.log

COPY pyproject.toml uv.lock ./

RUN uv sync --locked --no-dev --no-cache

COPY . .

RUN SECRET_KEY="alskjdlaskjdni;ac;mimq;schasbgyanlucdch" \
    uv run --no-dev manage.py collectstatic --no-input

RUN chown -R appuser:appuser /tmp/.uv-cache /app/media_files

USER appuser

EXPOSE 8000

CMD ["sh", "-c", "exec uv run --no-sync --no-dev manage.py runbolt --processes $(nproc) --keep-alive 10 --backlog 3000 --max-rss 700 --workers-lifetime 3600 --respawn-failed-workers"]
