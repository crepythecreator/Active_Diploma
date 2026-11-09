# RGUP Active
См. [CLAUDE.md](CLAUDE.md) для структуры и соглашений.

## Деплой

Образы `backend` и `frontend` собирает GitHub Actions (`.github/workflows/docker.yml`) при каждом пуше в `main` и `dev`
и кладёт в GitHub Container Registry: `ghcr.io/crepythecreator/rgup-backend` и `rgup-frontend`. Теги - ветка (`main`, `dev`),
`sha-<коммит>` и `latest` (ветка по умолчанию). Ход сборки - вкладка Actions на GitHub.

На сервере (Docker, в папке с `docker-compose.yml` и `.env` из `.env.example`):

```sh
# один раз, если пакеты приватные: токен GitHub с правом read:packages
docker login ghcr.io -u <логин GitHub>

docker compose pull          # скачать свежие образы (тег - IMAGE_TAG в .env, по умолчанию main)
docker compose up -d         # перезапустить; миграции и сид применяются при старте backend
docker image prune -f        # убрать старые образы
```

Откат - `IMAGE_TAG=sha-<коммит>` в `.env`, затем те же `pull` и `up -d`. Собрать из исходников без реестра -
`docker compose up -d --build`.
