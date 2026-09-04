#!/bin/bash
set -e

REMOTE="homebridge"
PLUGINS_DIR="/Users/rogerjoys/VMs/smart-home/homebridge/config/plugins"

echo "Building..."
npm run build

echo "Packaging..."
TARBALL=$(npm pack | tail -n 1)
echo "Built $TARBALL"

echo "Copying $TARBALL into persistent plugins directory..."
mkdir -p "$PLUGINS_DIR"
cp "$TARBALL" "$PLUGINS_DIR/$TARBALL"
rm "$TARBALL"

echo "Restarting the homebridge container (not just the process) to ensure startup.sh re-runs..."
docker restart "$REMOTE"

echo "Done. Check logs with: docker logs -f $REMOTE"
