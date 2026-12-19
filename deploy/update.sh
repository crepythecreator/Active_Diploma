#!/usr/bin/env bash
# Автообновление на сервере (cron раз в 5 минут): если изменились образы или конфигурация Compose -
# включает страницу «Технические работы», пересоздаёт контейнеры, ждёт /api/health и выключает её.
# Лежит рядом с docker-compose.yml и .env; crontab: */5 * * * * $HOME/active/update.sh >> $HOME/active/update.log 2>&1
set -uo pipefail
cd "$(dirname "$0")"
exec 9>/tmp/active-update.lock
flock -n 9 || exit 0

log() { echo "$(date '+%F %T') $*"; }

docker compose pull -q backend frontend || { log "pull не удался"; exit 1; }

changed=0
desired_config=$(docker compose config --hash '*') || exit 1
for s in db backend frontend; do
  cid=$(docker compose ps -q "$s")
  desired=$(awk -v service="$s" '$1 == service {print $2}' <<< "$desired_config")
  [ -n "$desired" ] || exit 1
  running=none
  [ -n "$cid" ] && running=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$cid")
  [ "$running" != "$desired" ] && changed=1
done
for s in backend frontend; do
  cid=$(docker compose ps -q "$s")
  running=none
  [ -n "$cid" ] && running=$(docker inspect -f '{{.Image}}' "$cid")
  image=$(docker compose config | awk -v service="$s" '
    /^  [A-Za-z0-9_-]+:/ { active = ($1 == service ":") }
    active && /^    image: / { print $2 }
  ')
  [ -n "$image" ] || exit 1
  latest=$(docker image inspect -f '{{.Id}}' "$image") || exit 1
  [ "$running" != "$latest" ] && changed=1
done
[ "$changed" = 0 ] && exit 0

log "Новая версия, обновляю"
touch maintenance/on
docker compose up -d db backend frontend || { log "не удалось применить конфигурацию"; exit 1; }

ok=0
for i in $(seq 1 60); do
  if docker compose exec -T backend node -e "fetch('http://localhost:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
    ok=1; break
  fi
  sleep 2
done

if [ "$ok" = 1 ]; then
  rm -f maintenance/on
  docker image prune -f >/dev/null
  log "Готово"
else
  log "backend не поднялся за 2 минуты, страница работ остаётся. Смотри: docker compose logs backend"
  exit 1
fi
