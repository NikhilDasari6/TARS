#!/bin/sh
set -eu
DEST="${HOME}/.gemini/config/plugins/tars-theme"
if [ -d "$DEST" ]; then
  rm -rf "$DEST"
  echo "Removed TARS theme plugin from $DEST"
else
  echo "TARS theme plugin is not installed at $DEST"
fi
