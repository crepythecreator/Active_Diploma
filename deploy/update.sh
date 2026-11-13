#!/usr/bin/env bash
# Автообновление на сервере (cron раз в 5 минут): если в GHCR вышли новые образы backend/frontend -
# включает страницу «Технические работы», пересоздаёт контейнеры, ждёт /api/health и выключает её.
# Лежит рядом с docker-compose.yml и .env; crontab: */5 * * * * $HOME/rgup/update.sh >> $HOME/rgup/update.log 2>&1
set -uo pipefail
cd "$(dirname "$0")"
exec 9>/tmp/rgup-update.lock
flock -n 9 || exit 0

set -a; . ./.env; set +a
log() { echo "$(date '+%F %T') $*"; }

docker compose pull -q backend frontend || { log "pull не удался"; exit 1; }

changed=0
for s in backend frontend; do
  cid=$(docker compose ps -q "$s")
  running=none
  [ -n "$cid" ] && running=$(docker inspect -f '{{.Image}}' "$cid")
  latest=$(docker image inspect -f '{{.Id}}' "ghcr.io/crepythecreator/rgup-$s:${IMAGE_TAG}")
  [ "$running" != "$latest" ] && changed=1
done
[ "$changed" = 0 ] && exit 0

log "Новая версия, обновляю"
touch maintenance/on
docker compose up -d backend frontend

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
