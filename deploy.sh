#!/bin/bash
set -e

REMOTE="homebridge"
PLUGIN_NAME="homebridge-unifi-network"

echo "Building..."
npm run build

echo "Packaging..."
TARBALL=$(npm pack | tail -n 1)
echo "Built $TARBALL"

echo "Copying $TARBALL to $REMOTE..."
scp "$TARBALL" "$REMOTE:/tmp/$TARBALL"

echo "Installing on $REMOTE..."
ssh "$REMOTE" "sudo hb-service add \"/tmp/$TARBALL\" && rm -f /tmp/$TARBALL"

echo "Restarting Homebridge..."
ssh "$REMOTE" "sudo hb-service restart"

echo "Done. Check logs with: ssh $REMOTE 'sudo hb-service logs'"