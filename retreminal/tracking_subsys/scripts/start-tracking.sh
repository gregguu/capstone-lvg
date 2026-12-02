#!/usr/bin/env bash

set -e

BASE_DIR="$HOME/capstone-lvg/retreminal/tracking_subsys"
LOG_DIR="$BASE_DIR/logs"

mkdir -p "$LOG_DIR"

echo "======================================="
echo "Starting Tracking Subsystem"
echo "======================================="

# --------------------------------------
# Controller API (FastAPI)
# --------------------------------------

echo "Starting FastAPI controller..."

cd "$BASE_DIR/controller"

nohup uv run fastapi run main.py \
    > "$LOG_DIR/controller.log" 2>&1 &

CONTROLLER_PID=$!
echo "Controller PID: $CONTROLLER_PID"

sleep 3

# --------------------------------------
# Orientation 3D App
# --------------------------------------

echo "Starting orientation-3d app..."

cd "$BASE_DIR/orientation-3d"

nohup npm run dev \
    > "$LOG_DIR/orientation3d.log" 2>&1 &

ORIENTATION_PID=$!
echo "Orientation App PID: $ORIENTATION_PID"

sleep 3

# --------------------------------------
# Dashboard
# --------------------------------------

echo "Starting dashboard..."

cd "$BASE_DIR/dashboard"

nohup bun run start -w --port 8080 \
    > "$LOG_DIR/dashboard.log" 2>&1 &

DASHBOARD_PID=$!
echo "Dashboard PID: $DASHBOARD_PID"

# -----------------------------------------------------------------------------
# Wait for dashboard to become available
# -----------------------------------------------------------------------------
echo "Waiting for dashboard to boot..."

until curl -s http://localhost:8080 > /dev/null; do
    sleep 2
done

echo "Dashboard ready"

# -----------------------------------------------------------------------------
# Launch Firefox kiosk
# -----------------------------------------------------------------------------
firefox \
    --kiosk \
    --new-window http://localhost:8081 \
    > /dev/null 2>&1 &

echo "Firefox kiosk launched"

# --------------------------------------
# Save PIDs
# --------------------------------------

PID_FILE="$BASE_DIR/scripts/tracking.pids"

cat <<EOF > "$PID_FILE"
$CONTROLLER_PID
$ORIENTATION_PID
$DASHBOARD_PID
EOF


echo "======================================="
echo "Tracking subsystem started successfully"
echo "======================================="