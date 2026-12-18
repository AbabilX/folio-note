#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${FOLIO_NOTE_BASE_URL:-https://assetsbox.ababilx.com}"
RELEASE_URL="$BASE_URL/folio-note"
APP_NAME_PATTERN="^Folio Note(-[A-Za-z0-9.]+)?\.app$"
VERSION_PATTERN="^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$"
BUNDLE_ID="com.lazyhumans.folionote"

say() { printf '%s\n' "$*"; }
stop() { printf 'Folio Note install failed: %s\n' "$*" >&2; exit 1; }

json_field() {
  /usr/bin/osascript -l JavaScript - "$1" "$2" <<'JS'
function run(argv) {
  const text = $.NSString.stringWithContentsOfFileEncodingError(argv[0], $.NSUTF8StringEncoding, null).js;
  let value = JSON.parse(text);
  for (const key of argv[1].split(".")) value = value == null ? undefined : value[key];
  return value == null ? "" : String(value);
}
JS
}

install_folio_note() {
  [ "$(uname -s)" = "Darwin" ] || stop "this installer is for macOS"
  if [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" = "1" ]; then
    PLATFORM="darwin-aarch64"
  elif [ "$(uname -m)" = "x86_64" ]; then
    PLATFORM="darwin-x86_64"
  else
    stop "unknown processor $(uname -m)"
  fi

  WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/folio-note-install.XXXXXX")"
  cleanup() { rm -rf "$WORK_DIR"; }
  trap cleanup EXIT

  say "Checking the latest Folio Note..."
  curl -fsSL --proto '=https' "$RELEASE_URL/latest.json?t=$(date +%s)" -o "$WORK_DIR/latest.json"
  VERSION="$(json_field "$WORK_DIR/latest.json" "version")"
  ARCHIVE_NAME="$(json_field "$WORK_DIR/latest.json" "platforms.$PLATFORM.url_archive")"
  ARCHIVE_NAME="${ARCHIVE_NAME##*/}"
  EXPECTED_SHA="$(json_field "$WORK_DIR/latest.json" "platforms.$PLATFORM.sha256_archive")"
  [[ "$VERSION" =~ $VERSION_PATTERN ]] || stop "latest.json has no valid version"
  [ -n "$ARCHIVE_NAME" ] || stop "no build for $PLATFORM yet"
  [[ "$ARCHIVE_NAME" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || stop "unexpected file name $ARCHIVE_NAME"
  case "$ARCHIVE_NAME" in
    *..*) stop "unexpected file name $ARCHIVE_NAME" ;;
    *.zip) ARCHIVE_FILE="$WORK_DIR/folio-note.zip" ;;
    *.tar.gz) ARCHIVE_FILE="$WORK_DIR/folio-note.tar.gz" ;;
    *) stop "unexpected file type $ARCHIVE_NAME" ;;
  esac
  [[ "$EXPECTED_SHA" =~ ^[0-9a-f]{64}$ ]] || stop "latest.json has no valid checksum"
  ARCHIVE_URL="$RELEASE_URL/v$VERSION/$ARCHIVE_NAME"

  say "Downloading Folio Note $VERSION ($PLATFORM)..."
  curl -fL --proto '=https' --progress-bar "$ARCHIVE_URL" -o "$ARCHIVE_FILE"
  ACTUAL_SHA="$(shasum -a 256 "$ARCHIVE_FILE" | awk '{print $1}')"
  [ "$ACTUAL_SHA" = "$EXPECTED_SHA" ] || stop "checksum mismatch, the download was not installed"

  mkdir -p "$WORK_DIR/unpacked"
  case "$ARCHIVE_FILE" in
    *.zip) /usr/bin/ditto -x -k "$ARCHIVE_FILE" "$WORK_DIR/unpacked" ;;
    *) /usr/bin/tar -xzf "$ARCHIVE_FILE" -C "$WORK_DIR/unpacked" ;;
  esac
  APP_COUNT=0
  for candidate in "$WORK_DIR"/unpacked/*.app; do
    [ -d "$candidate" ] || continue
    NEW_APP="$candidate"
    APP_COUNT=$((APP_COUNT + 1))
  done
  [ "$APP_COUNT" -eq 1 ] || stop "the download must contain exactly one app"
  APP_NAME="${NEW_APP##*/}"
  [[ "$APP_NAME" =~ $APP_NAME_PATTERN ]] || stop "unexpected app name $APP_NAME"
  [ -d "$NEW_APP/Contents/MacOS" ] || stop "the download does not contain a valid $APP_NAME"

  if [ -w "/Applications" ]; then
    INSTALL_DIR="/Applications"
  else
    INSTALL_DIR="$HOME/Applications"
    mkdir -p "$INSTALL_DIR"
  fi
  TARGET_APP="$INSTALL_DIR/$APP_NAME"

  if pgrep -f "$APP_NAME/Contents/MacOS/" >/dev/null 2>&1; then
    say "Closing the running Folio Note..."
    /usr/bin/osascript -e "tell application id \"$BUNDLE_ID\" to quit" >/dev/null 2>&1 || true
    for _ in $(seq 1 20); do
      pgrep -f "$APP_NAME/Contents/MacOS/" >/dev/null 2>&1 || break
      sleep 0.5
    done
  fi

  if [ -d "$TARGET_APP" ]; then
    mv "$TARGET_APP" "$WORK_DIR/previous.app"
  fi
  if ! /usr/bin/ditto "$NEW_APP" "$TARGET_APP"; then
    rm -rf "$TARGET_APP"
    [ -d "$WORK_DIR/previous.app" ] && mv "$WORK_DIR/previous.app" "$TARGET_APP"
    stop "could not copy into $INSTALL_DIR"
  fi
  /usr/bin/xattr -dr com.apple.quarantine "$TARGET_APP" 2>/dev/null || true

  say "Folio Note $VERSION is installed in $INSTALL_DIR."
  open "$TARGET_APP"
}

install_folio_note
