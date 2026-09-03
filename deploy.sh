#!/bin/bash
set -e

REMOTE="homebridge"
REMOTE_PLUGIN_DIR="/var/lib/homebridge/node_modules/homebridge-unifi-network"

echo "Building..."
npm run build

echo "Deploying dist/ to $REMOTE..."
ssh "$REMOTE" "mkdir -p /tmp/hb-dist"
scp -r dist/* "$REMOTE:/tmp/hb-dist/"

echo "Installing on $REMOTE..."
ssh "$REMOTE" "
  sudo cp -r /tmp/hb-dist/* $REMOTE_PLUGIN_DIR/dist/ &&
  rm -rf /tmp/hb-dist
"

echo "Restarting Homebridge..."
ssh "$REMOTE" "sudo hb-service restart"

echo "Done. Check logs with: ssh homebridge 'sudo hb-service logs'"
