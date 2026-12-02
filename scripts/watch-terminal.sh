#!/usr/bin/env zsh
# scripts/watch-terminal.sh
#
# Records every command and output of an interactive terminal (or a single command)
# to `.terminal-logs/<name>.log` with immediate flushing (`script -F`), so multiple
# terminals can be inspected without taking screenshots.
#
# Usage:
#   ./scripts/watch-terminal.sh              # auto-names term-1, term-2, ...
#   ./scripts/watch-terminal.sh dev          # records an interactive shell to .terminal-logs/dev.log
#   ./scripts/watch-terminal.sh dev npm run dev   # records a single command to .terminal-logs/dev.log

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="$ROOT_DIR/.terminal-logs"
mkdir -p "$LOG_DIR"

if [[ -n "${IMS_TERMINAL_LOG:-}" ]]; then
  echo "[watcher] This terminal is already recording to: $IMS_TERMINAL_LOG"
  exit 0
fi

sanitize_name() {
  echo "$1" | tr -cd '[:alnum:]._-'
}

PID_FILE=""
cleanup() {
  if [[ -n "$PID_FILE" && -f "$PID_FILE" ]]; then
    rm -f "$PID_FILE"
  fi
}
trap cleanup EXIT INT TERM

if [[ $# -ge 1 ]]; then
  NAME="$(sanitize_name "$1")"
  shift
  if [[ -z "$NAME" ]]; then
    NAME="term"
  fi
  PID_FILE="$LOG_DIR/.${NAME}.pid"
else
  idx=1
  while true; do
    candidate="term-${idx}"
    pfile="$LOG_DIR/.${candidate}.pid"
    if [[ -f "$pfile" ]]; then
      old_pid="$(cat "$pfile" 2>/dev/null || true)"
      if [[ -n "$old_pid" ]] && kill -0 "$old_pid" 2>/dev/null; then
        idx=$((idx + 1))
        continue
      fi
      rm -f "$pfile"
    fi
    NAME="$candidate"
    PID_FILE="$pfile"
    break
  done
fi

LOG_FILE="$LOG_DIR/${NAME}.log"
echo $$ > "$PID_FILE"

BRANCH="$(git -C "$ROOT_DIR" rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'unknown')"
STAMP="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

{
  echo "===== [ims-watcher] session=$NAME started=$STAMP branch=$BRANCH pid=$$ ====="
} > "$LOG_FILE"

export IMS_TERMINAL_LOG="$LOG_FILE"
export IMS_TERMINAL_NAME="$NAME"

echo "[watcher] Recording terminal '$NAME' -> .terminal-logs/${NAME}.log"
if [[ $# -gt 0 ]]; then
  script -a -q -F "$LOG_FILE" "$@"
else
  echo "[watcher] Interactive shell active. Type 'exit' when done."
  script -a -q -F "$LOG_FILE" "${SHELL:-/bin/zsh}" -i
fi
