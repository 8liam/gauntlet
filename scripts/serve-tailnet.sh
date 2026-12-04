#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STATE_DIR="$ROOT/.gauntlet-tailnet"
PID_FILE="$STATE_DIR/preview.pid"
PORT_FILE="$STATE_DIR/ports"
PREVIEW_PORT="${GAUNTLET_PREVIEW_PORT:-4173}"
HTTPS_PORT="${GAUNTLET_HTTPS_PORT:-8443}"

stop_service() {
  if [[ -f "$PORT_FILE" ]]; then
    read -r saved_preview saved_https < "$PORT_FILE"
    tailscale serve --https="$saved_https" off >/dev/null 2>&1 || true
    PREVIEW_PORT="$saved_preview"
    HTTPS_PORT="$saved_https"
  fi
  if [[ -f "$PID_FILE" ]]; then
    pid="$(cat "$PID_FILE")"
    if [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
      command_line="$(ps -p "$pid" -o command= 2>/dev/null || true)"
      if [[ "$command_line" == *"vite"* && "$command_line" == *"preview"* && "$command_line" == *"$PREVIEW_PORT"* ]]; then
        kill "$pid"
        for _ in {1..50}; do
          kill -0 "$pid" 2>/dev/null || break
          sleep 0.1
        done
        kill -0 "$pid" 2>/dev/null && kill -9 "$pid" || true
      else
        echo "Refusing to stop PID $pid: command does not match managed Vite preview." >&2
        return 1
      fi
    fi
    rm -f "$PID_FILE"
  fi
  rm -f "$PORT_FILE"
  rmdir "$STATE_DIR" 2>/dev/null || true
}

case "${1:-start}" in
  stop)
    stop_service
    ;;
  start)
    if [[ -e "$PID_FILE" || -e "$PORT_FILE" ]]; then
      echo "Managed tailnet preview already exists. Run '$0 stop' first." >&2
      exit 1
    fi
    command -v tailscale >/dev/null || { echo "tailscale command not found" >&2; exit 1; }
    mkdir -p "$STATE_DIR"
    cd "$ROOT"
    npm run build
    nohup "$ROOT/node_modules/.bin/vite" preview --host 127.0.0.1 --port "$PREVIEW_PORT" --strictPort >"$STATE_DIR/preview.log" 2>&1 </dev/null &
    preview_pid=$!
    printf '%s\n' "$preview_pid" > "$PID_FILE"
    printf '%s %s\n' "$PREVIEW_PORT" "$HTTPS_PORT" > "$PORT_FILE"
    ready=0
    for _ in {1..50}; do
      if curl --silent --fail "http://127.0.0.1:$PREVIEW_PORT/" >/dev/null; then ready=1; break; fi
      if ! kill -0 "$preview_pid" 2>/dev/null; then break; fi
      sleep 0.2
    done
    if [[ "$ready" != 1 ]]; then
      stop_service
      echo "Vite preview did not become ready. See $STATE_DIR/preview.log" >&2
      exit 1
    fi
    if ! tailscale serve --bg --https="$HTTPS_PORT" "http://127.0.0.1:$PREVIEW_PORT"; then
      stop_service
      exit 1
    fi
    dns_name="$(tailscale status --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);process.stdout.write((d.Self?.DNSName||"").replace(/\.$/,""))})')"
    if [[ -z "$dns_name" ]]; then
      stop_service
      echo "Could not determine this machine's tailnet DNS name." >&2
      exit 1
    fi
    printf 'https://%s:%s\n' "$dns_name" "$HTTPS_PORT"
    ;;
  *)
    echo "Usage: $0 [start|stop]" >&2
    exit 2
    ;;
esac
