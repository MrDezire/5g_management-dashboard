#!/usr/bin/env bash

# Exit on error
set -e

# Clear screen (disabled for non-TTY safety)
# clear
echo "=========================================================="
echo "      IIITDM Kurnool - 5G Core Network Manager            "
echo "=========================================================="
echo ""

# Get the script's directory
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# 1. Install Backend Dependencies
echo "[*] Checking Python backend dependencies..."
python3 -c "import flask, flask_socketio, eventlet, psutil, pymongo" 2>/dev/null || {
    echo "[!] Some python dependencies are missing. Installing them..."
    pip3 install flask flask-socketio eventlet psutil pymongo
}

# 2. Install Frontend Dependencies
echo "[*] Checking frontend dependencies..."
if [ ! -d "frontend/node_modules" ]; then
    echo "[!] Node modules not found. Running npm install..."
    cd frontend && npm install && cd ..
fi

# 3. Handle shutdown of background processes on script exit
cleanup() {
    echo ""
    echo "[*] Stopping 5G Core Network Manager..."
    kill "$BACKEND_PID" 2>/dev/null || true
    kill "$FRONTEND_PID" 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM

# 4. Start Flask Backend
echo "[*] Starting Flask backend..."
python3 -u app.py > backend.log 2>&1 &
BACKEND_PID=$!

# Wait a brief moment to ensure backend is starting
sleep 2

# Check if backend is still running
if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "[ERROR] Flask backend failed to start! Check backend.log for details."
    cat backend.log
    exit 1
fi
echo "[+] Backend started successfully (PID: $BACKEND_PID)."

# 5. Start Vite Frontend
echo "[*] Starting Vite frontend..."
cd frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# Wait a moment to ensure frontend starts
sleep 2

if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
    echo "[ERROR] Vite frontend failed to start! Check frontend.log for details."
    exit 1
fi
echo "[+] Frontend started successfully (PID: $FRONTEND_PID)."

echo ""
echo "=========================================================="
echo "🚀 5G GUI is now running!"
echo "👉 Open your browser at: http://localhost:5173"
echo "👉 Press Ctrl+C to stop both servers."
echo "=========================================================="
echo ""

# Script finished, processes are running in background.
