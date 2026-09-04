#!/bin/bash
set -e

REMOTE="homebridge"
PLUGINS_DIR="/Users/rogerjoys/VMs/smart-home/homebridge/config/plugins"

echo "Building..."
npm run build

echo "Packaging..."
TARBALL=$(npm pack | tail -n 1)
echo "Built $TARBALL"

echo "Copying $TARBALL to $REMOTE..."
ssh "$REMOTE" "mkdir -p $PLUGINS_DIR"
scp "$TARBALL" "$REMOTE:$PLUGINS_DIR/$TARBALL"
rm "$TARBALL"

echo "Restarting the homebridge container (not just the process) to ensure startup.sh re-runs..."
ssh "$REMOTE" "docker restart homebridge"

echo "Done. Check logs with: ssh $REMOTE 'docker logs -f homebridge'"