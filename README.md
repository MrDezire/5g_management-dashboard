# 5G Core Network Manager
### IIITDM Kurnool — Trigun Robotic Systems 5G Lab

**A web-based dashboard to manage, monitor, and control Open5GS 5G Core Network Functions, subscribers, and live logs — all from a browser, without touching the command line.**

---

## What Is This?

Managing a 5G core network testbed usually means juggling a dozen terminal windows, memorizing systemd commands, and manually digging through logs. This project fixes that.

The **5G Core Network Manager** is a full-stack real-time web dashboard built at IIITDM Kurnool's Trigun Robotic Systems 5G Lab. It wraps the entire Open5GS administration workflow into a clean browser interface that anyone on the network can access — from a laptop, tablet, or phone.

---

## Features

- **Live Dashboard** — Continuously updated metrics for CPU, RAM, disk, network throughput, active UEs, and sessions.
- **Network Function Control** — Start, stop, and restart all 11 Open5GS network functions (AMF, SMF, UPF, NRF, UDM, UDR, AUSF, PCF, NSSF, SCP, BSF) with a single click.
- **Subscriber Management** — Add, view, and delete 5G subscribers (IMSI) through a simple interface backed by MongoDB.
- **Live Log Streaming** — Real-time journalctl log tailing delivered to your browser over WebSockets — no more ssh and grep sessions.
- **Alarms and Historical Metrics** — System health monitoring with charts so you can see trends, not just snapshots.
- **Multi-User Authentication** — Role-based access control with two tiers (**Master Admin** and **Approved User**), secured with JWT tokens and bcrypt password hashing.
- **Responsive Design** — The UI adapts cleanly to desktop, tablet, and mobile viewports.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python, Flask, Flask-SocketIO, Eventlet |
| **Database** | MongoDB (PyMongo) |
| **Authentication** | JWT, bcrypt |
| **Frontend** | React 18, Vite, Socket.IO client |
| **System Integration** | Open5GS, systemd, journalctl, psutil |

---

## Getting Started

### Prerequisites

Before you begin, make sure you have the following in place:

- Ubuntu 22.04
- Open5GS installed and configured
- MongoDB running on `localhost:27017`
- Python 3.10+ and Node.js 18+

### 1. Clone the Repository

```bash
git clone https://github.com/5g-labiiitdmk-trigunrobotic-systems/5g_gui.git
cd 5g_gui
```

### 2. Install Python Dependencies

```bash
pip install flask flask-socketio eventlet pymongo pyjwt bcrypt psutil
```

### 3. Build the Frontend

```bash
cd frontend
npm install
npm run build
cd ..
```

### 4. Start the Server

```bash
bash start.sh
```

The dashboard will be live at **http://localhost:5000**

---

## Default Login

| Field | Value |
|---|---|
| **Username** | `admin` |
| **Password** | `iiitdmk@ece` |

> **Important:** Change the default password immediately after your first login. Leaving it as-is is a security risk, especially if the server is exposed beyond your local network.

---

## Project Structure

```
5g_gui/
├── app.py              # Main Flask backend — API routes, WebSocket handlers
├── config.py           # Central config — NF list, MongoDB URI, system paths
├── start.sh            # One-command startup script
├── requirements.txt    # Python dependencies
├── static/
│   ├── css/style.css   # Global stylesheet
│   └── js/             # Vanilla JS for dashboard, logs, and other pages
├── templates/          # Jinja2 HTML templates (served by Flask)
└── frontend/           # React app (built with Vite)
    └── src/
        ├── pages/      # Dashboard, Logs, Subscribers, NF Control, etc.
        └── components/ # Sidebar, navbar, and shared UI elements
```

---

## Remote Access

Need to reach the dashboard from outside your local network? The easiest way is a **Cloudflare Tunnel** — it gives you a public HTTPS URL instantly, no port forwarding or firewall rules needed.

```bash
# Download and install cloudflared
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -o cloudflared.deb
sudo dpkg -i cloudflared.deb

# Expose the dashboard (prints a public URL)
cloudflared tunnel --url http://localhost:5000
```

The tunnel is **free** for basic use and works well for lab and demo environments.

---

## Developed By

**IIITDM Kurnool — Trigun Robotic Systems 5G Lab**  
Department of Electronics and Communication Engineering

---

## License

This project is released under the **MIT License**.