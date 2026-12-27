#!/usr/bin/env bash
# Installs the Anbu–Bee connector as a background job on this Mac (runs every 15 minutes while
# the Mac is awake). Stores the Anbu password in the macOS Keychain, never in a file.
#
#   ./scripts/install-connector.sh you@example.com https://<backend-url> <publishable-key> [Grandma-name]
#   ./scripts/install-connector.sh --uninstall
set -euo pipefail
LABEL=com.anbu.bee-connector
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
APP_DIR=$(cd "$(dirname "$0")/.." && pwd)
LOG_DIR="$HOME/.anbu"

if [ "${1:-}" = "--uninstall" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Removed. (Keychain item 'anbu-connector' kept; delete it in Keychain Access if you want.)"
  exit 0
fi

EMAIL=${1:?email}; BACKEND=${2:?backend url}; KEY=${3:?publishable key}; NAME=${4:-Grandma}
command -v bee >/dev/null || { echo "Install the Bee CLI first: npm install -g @beeai/cli"; exit 1; }
bee status >/dev/null 2>&1 || { echo "Run 'bee login' first (needs Bee Developer Mode)."; exit 1; }

read -r -s -p "Anbu password for $EMAIL (stored in Keychain): " PASS; echo
security add-generic-password -U -s anbu-connector -a "$EMAIL" -w "$PASS"
unset PASS

mkdir -p "$LOG_DIR" "$HOME/Library/LaunchAgents"; chmod 700 "$LOG_DIR"
NODE_DIR=$(dirname "$(command -v node)")
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>WorkingDirectory</key><string>$APP_DIR</string>
  <key>ProgramArguments</key><array>
    <string>$NODE_DIR/npx</string><string>tsx</string><string>--require</string><string>./scripts/server-only-shim.cjs</string><string>connector/bee-connector.ts</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>PATH</key><string>$NODE_DIR:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin</string>
    <key>ANBU_EMAIL</key><string>$EMAIL</string>
    <key>ANBU_RECIPIENT</key><string>$NAME</string>
    <key>AMPLIFY_BACKEND_URL</key><string>$BACKEND</string>
    <key>AMPLIFY_BACKEND_PUBLISHABLE_KEY</key><string>$KEY</string>
    <key>AWS_PROFILE</key><string>${AWS_PROFILE:-default}</string>
    <key>AWS_REGION</key><string>ap-south-1</string>
  </dict>
  <key>StartInterval</key><integer>900</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG_DIR/connector.log</string>
  <key>StandardErrorPath</key><string>$LOG_DIR/connector.log</string>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Installed. Runs every 15 minutes. Log: $LOG_DIR/connector.log"
