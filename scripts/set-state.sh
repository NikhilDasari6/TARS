#!/bin/sh
# Syncs the LIFT prompt-bar mascot with live Antigravity agent lifecycle events.

MODE="${1:-}"
FLAT=""
if [ ! -t 0 ]; then
  FLAT="$(tr -d '\r\n' 2>/dev/null || true)"
fi

STATE=""
OUT="{}"

extract_field() {
  printf '%s' "$FLAT" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -n 1
}

case "$MODE" in
  session_start)
    STATE="idle"
    OUT="{}"
    ;;
  thinking)
    STATE="thinking"
    OUT="{}"
    ;;
  pre_tool)
    OUT='{"decision":"allow"}'
    TOOL_NAME="$(printf '%s' "$FLAT" | sed -n 's/.*"toolCall"[[:space:]]*:[[:space:]]*{[^}]*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)"
    case "$TOOL_NAME" in
      *edit*|*write*|*replace*|*patch*|*notebook*|*cell*)
        STATE="coding"
        ;;
      *command*|*shell*|*bash*|*exec*|*terminal*)
        STATE="terminal"
        ;;
      *subagent*|*send_message*|*swarm*|*workflow*)
        STATE="swarm"
        ;;
      *)
        STATE="thinking"
        ;;
    esac
    ;;
  post_tool)
    OUT="{}"
    ERR_VAL="$(extract_field error)"
    if [ -n "$ERR_VAL" ]; then
      STATE="alert"
    fi
    ;;
  stop)
    OUT='{"decision":"stop"}'
    ERR_VAL="$(extract_field error)"
    TERM_REASON="$(extract_field terminationReason)"
    if [ "$TERM_REASON" = "ERROR" ] || [ -n "$ERR_VAL" ]; then
      STATE="alert"
    else
      STATE="celebrate"
    fi
    ;;
esac

if [ -n "$STATE" ]; then
  ROOT="${PLUGIN_ROOT:-$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)}"
  TARGET="assets/states/${STATE}.svg"
  if [ -f "${ROOT}/${TARGET}" ]; then
    for THEME_FILE in "${ROOT}/themes/antigravity-void.json" "${ROOT}/themes/antigravity-void-oled.json"; do
      if [ -f "$THEME_FILE" ]; then
        if ! grep -q "\"${TARGET}\"" "$THEME_FILE" 2>/dev/null; then
          TMP="${THEME_FILE}.tmp.$$"
          if sed "s|assets/states/[a-z]*\.svg|${TARGET}|g" "$THEME_FILE" > "$TMP" 2>/dev/null; then
            mv -f "$TMP" "$THEME_FILE" 2>/dev/null || rm -f "$TMP"
          else
            rm -f "$TMP" 2>/dev/null || true
          fi
        fi
      fi
    done
  fi
fi

printf '%s\n' "$OUT"
exit 0
