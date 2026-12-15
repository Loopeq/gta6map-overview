# GTA 6 — интерактивная карта Леониды

## Локальная сборка

```bash
npm ci
npm run build
npm run preview
```

## Docker-деплой

```bash
docker compose -f docker/docker-compose.yml pull
docker compose -f docker/docker-compose.yml up -d --wait
curl -fsS http://127.0.0.1:8080/healthz
```

Проверка локального образа:

```bash
docker build -f docker/Dockerfile -t mapgta6:local .
MAPGTA6_IMAGE=mapgta6:local docker compose -f docker/docker-compose.yml up -d --pull never --wait
```
