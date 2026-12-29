#!/bin/sh
# One-click installer for TARS — Antigravity Void UI theme, wallpapers & reactive mascot.
set -eu

REPO_URL="${TARS_REPO_URL:-https://github.com/NikhilDasari6/TARS.git}"
TARBALL_URL="${TARS_TARBALL_URL:-https://github.com/NikhilDasari6/TARS/archive/refs/heads/main.tar.gz}"
PLUGINS_DIR="${HOME}/.gemini/config/plugins"
DEST="${PLUGINS_DIR}/tars-theme"

install_from_dir() {
  SRC="$1"
  mkdir -p "$PLUGINS_DIR"
  TMP_DEST="${DEST}.tmp.$$"
  rm -rf "$TMP_DEST"
  mkdir -p "$TMP_DEST/assets/states" "$TMP_DEST/themes" "$TMP_DEST/scripts"

  cp "$SRC/plugin.json" "$TMP_DEST/plugin.json"
  cp "$SRC/hooks.json" "$TMP_DEST/hooks.json"
  cp "$SRC/themes/antigravity-void.json" "$TMP_DEST/themes/antigravity-void.json"
  cp "$SRC/themes/antigravity-void-oled.json" "$TMP_DEST/themes/antigravity-void-oled.json"
  cp "$SRC/scripts/set-state.sh" "$TMP_DEST/scripts/set-state.sh"
  cp "$SRC/assets/logo.png" "$TMP_DEST/assets/logo.png"
  cp "$SRC/assets/gargantua-blue-home.jpg" "$TMP_DEST/assets/gargantua-blue-home.jpg"
  cp "$SRC/assets/gargantua-blue-chat.jpg" "$TMP_DEST/assets/gargantua-blue-chat.jpg"
  cp "$SRC/assets/states/"*.svg "$TMP_DEST/assets/states/"
  chmod +x "$TMP_DEST/scripts/set-state.sh"

  rm -rf "$DEST"
  mv "$TMP_DEST" "$DEST"
}

# If run from inside a local checkout of the repo, install directly without network.
SCRIPT_DIR=""
if [ -n "${0:-}" ] && [ -f "$0" ]; then
  SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
fi

if [ -n "$SCRIPT_DIR" ] && [ -f "$SCRIPT_DIR/plugin.json" ] && [ -d "$SCRIPT_DIR/themes" ]; then
  echo "Installing TARS theme from local directory..."
  install_from_dir "$SCRIPT_DIR"
else
  TMP_WORK="$(mktemp -d)"
  trap 'rm -rf "$TMP_WORK"' EXIT INT TERM
  echo "Downloading TARS theme from GitHub..."
  if command -v git >/dev/null 2>&1; then
    git clone --depth 1 --quiet "$REPO_URL" "$TMP_WORK/TARS"
    install_from_dir "$TMP_WORK/TARS"
  elif command -v curl >/dev/null 2>&1 && command -v tar >/dev/null 2>&1; then
    curl -fsSL "$TARBALL_URL" | tar -xz -C "$TMP_WORK"
    install_from_dir "$TMP_WORK/TARS-main"
  else
    echo "Error: requires git, or curl + tar." >&2
    exit 1
  fi
fi

echo ""
echo "Installed TARS — Antigravity Void to:"
echo "  $DEST"
echo ""
echo "Next steps in Antigravity:"
echo "  1. Open Settings > Appearance > Preset (or Plugins > TARS — Antigravity Void)"
echo "  2. Select 'Antigravity Void' or 'Antigravity Void OLED' and click Apply"
echo "  3. Start chatting — TARS/LIFT on your prompt bar reacts live to every step!"
