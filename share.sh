#!/usr/bin/env bash

VITE_PID=""
TUNNEL_PID=""
TUNNEL_LOG=$(mktemp)
VITE_LOG=$(mktemp)

cleanup() {
  echo ""
  echo "Останавливаю..."
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
  [ -n "$VITE_PID"   ] && kill "$VITE_PID"   2>/dev/null || true
  docker compose stop 2>/dev/null || true
  rm -f "$TUNNEL_LOG" "$VITE_LOG"
}
trap cleanup EXIT INT TERM

# ── 1. Backend ──────────────────────────────────────────────
echo "▶ Запускаю backend..."
docker compose up -d

# ── 2. Build ────────────────────────────────────────────────
echo "▶ Собираю frontend..."
(cd frontend && npm run build) || { echo "❌ Build провалился"; exit 1; }

# ── 3. Preview (HTTP, проксирует /api → localhost:8000) ─────
echo "▶ Запускаю сервер..."
(cd frontend && npx vite preview --port 4173 --host) > "$VITE_LOG" 2>&1 &
VITE_PID=$!

echo -n "  Жду готовности"
for i in $(seq 1 20); do
  if curl -sf http://localhost:4173 > /dev/null 2>&1; then break; fi
  sleep 1
  echo -n "."
done
echo " готово"

# ── 4. Туннель ──────────────────────────────────────────────
echo "▶ Открываю туннель..."
cloudflared tunnel --url http://localhost:4173 > "$TUNNEL_LOG" 2>&1 &
TUNNEL_PID=$!

echo -n "  Получаю URL"
URL=""
for i in $(seq 1 30); do
  URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$TUNNEL_LOG" 2>/dev/null | head -1)
  [ -n "$URL" ] && break
  sleep 1
  echo -n "."
done
echo ""

if [ -z "$URL" ]; then
  echo "❌ Не удалось получить URL. Лог:"
  cat "$TUNNEL_LOG"
  exit 1
fi

# ── 5. Готово ───────────────────────────────────────────────
echo ""
echo "┌─────────────────────────────────────────────────────┐"
echo "│  Отправь эту ссылку:                                │"
printf "│  %-51s │\n" "$URL"
echo "└─────────────────────────────────────────────────────┘"
echo ""
echo "  Ctrl+C — остановить всё"

wait $TUNNEL_PID
