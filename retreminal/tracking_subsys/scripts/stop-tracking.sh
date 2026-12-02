#!/usr/bin/env bash

BASE_DIR="$HOME/capstone-lvg/retreminal/tracking_subsys"
PID_FILE="$BASE_DIR/scripts/tracking.pids"

if [ ! -f "$PID_FILE" ]; then
    echo "No PID file found"
    exit 1
fi

echo "Stopping tracking subsystem..."

pkill -f "firefox.*localhost:8081"

if [ -f /tmp/tracking-subsystem/controller.pid ]; then
    kill $(cat /tmp/tracking-subsystem/controller.pid)
fi

if [ -f /tmp/tracking-subsystem/orientation.pid ]; then
    kill $(cat /tmp/tracking-subsystem/orientation.pid)
fi

if [ -f /tmp/tracking-subsystem/dashboard.pid ]; then
    kill $(cat /tmp/tracking-subsystem/dashboard.pid)
fi

rm -rf /tmp/tracking-subsystem

echo "Tracking subsystem stopped"