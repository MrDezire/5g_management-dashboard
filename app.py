#!/usr/bin/env python3
import eventlet
eventlet.monkey_patch()

"""
IIITDM Kurnool - 5G Core Network Manager
Flask Web Application with WebSockets for REAL Data
"""
import json, os, subprocess, threading, time, re, csv, io
from datetime import datetime, timedelta
from functools import wraps
from collections import deque
from flask import Flask, render_template, request, jsonify, session, Response, g
from flask_socketio import SocketIO, emit
import psutil
from pymongo import MongoClient
import jwt
import bcrypt

import config

app = Flask(__name__)
app.secret_key = config.SECRET_KEY
app.permanent_session_lifetime = timedelta(minutes=config.SESSION_TIMEOUT_MINUTES)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='eventlet')

# ── In-memory stores ────────────────────────────────────────
metrics_history = deque(maxlen=360)
alarms_store = []
log_subscribers = set()
nf_status_cache = []
logs_cache = {nf: deque(maxlen=200) for nf in config.LOG_FILES.keys()}

# ── Helpers ─────────────────────────────────────────────────
def run_cmd(cmd, timeout=10):
    if cmd.startswith("sudo "):
        cmd = f'echo "IIITDMK@ECE" | sudo -S ' + cmd[5:]
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout)
        return r.stdout.strip(), r.returncode
    except Exception as e:
        return str(e), 1

def get_nf_status(unit):
    out, _ = run_cmd(f"systemctl is-active {unit}")
    return out.strip() == "active"

def get_nf_uptime(unit):
    out, _ = run_cmd(f"systemctl show {unit} --property=ActiveEnterTimestamp --value")
    if out and out.strip() != "0":
        try:
            ts = datetime.strptime(out.strip().split('.')[0], "%a %Y-%m-%d %H:%M:%S")
            delta = datetime.now() - ts
            days = delta.days
            hours, rem = divmod(delta.seconds, 3600)
            mins, _ = divmod(rem, 60)
            return f"{days}d {hours:02d}h {mins:02d}m"
        except: pass
    return "-"

def get_system_metrics():
    try:
        cpu = psutil.cpu_percent(interval=None)
        mem = psutil.virtual_memory().percent
        disk = psutil.disk_usage('/').percent
    except:
        cpu, mem, disk = 0.0, 0.0, 0.0
    return {"cpu": cpu, "memory": mem, "disk": disk}

def get_db_client():
    return MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)

def init_db():
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        admin = users_col.find_one({"role": "Master Admin"})
        if not admin:
            default_username = "admin"
            default_password = "iiitdmk@ece"
            try:
                if os.path.exists(config.CREDENTIALS_FILE):
                    with open(config.CREDENTIALS_FILE, 'r') as f:
                        creds = json.load(f)
                        default_username = creds.get('username', default_username)
                        default_password = creds.get('password', default_password)
            except Exception as e:
                print(f"Error reading credentials file: {e}")
            
            hashed = bcrypt.hashpw(default_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            users_col.insert_one({
                "username": default_username,
                "email": "admin@iiitdmk.ac.in",
                "password": hashed,
                "role": "Master Admin",
                "status": "approved",
                "created_at": datetime.utcnow().isoformat()
            })
            print("[DB] Master Admin seeded successfully.")
            
            # Remove credentials.json to avoid plain credentials storing
            if os.path.exists(config.CREDENTIALS_FILE):
                try:
                    os.remove(config.CREDENTIALS_FILE)
                    print("[DB] Removed credentials.json after seeding.")
                except Exception as e:
                    print(f"Error removing credentials file: {e}")
    except Exception as e:
        print(f"Database error during initialization: {e}")
    finally:
        client.close()

# Run database initialization at startup
init_db()

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.cookies.get('token')
        if not token:
            return jsonify({"error": "Unauthorized"}), 401
        try:
            data = jwt.decode(token, config.SECRET_KEY, algorithms=["HS256"])
            client = get_db_client()
            db = client[config.MONGO_DB]
            user = db['dashboard_users'].find_one({"username": data.get("username")})
            client.close()
            if not user or user.get("status") != "approved":
                return jsonify({"error": "Unauthorized"}), 401
            g.user = user
        except Exception:
            return jsonify({"error": "Unauthorized"}), 401
        return f(*args, **kwargs)
    return decorated

def parse_log_line(line, nf=""):
    """Parse an Open5GS log line into structured data."""
    patterns = [
        r'(\d{2}/\d{2}\s+\d{2}:\d{2}:\d{2}\.\d+):\s+\[(\w+)\]\s+(.*)',
        r'(\S+\s+\S+)\s+\[(\w+)\]\s+(.*)',
    ]
    for p in patterns:
        m = re.match(p, line)
        if m:
            return {"time": m.group(1), "level": m.group(2).upper(), "message": m.group(3), "function": nf}
    return {"time": datetime.now().strftime("%m/%d %H:%M:%S"), "level": "INFO", "message": line.strip(), "function": nf}

# ── Background Threads ────────────────────────────────────────

def metrics_collector():
    last_net = psutil.net_io_counters()
    last_time = time.time()
    
    while True:
        m = get_system_metrics()
        
        # Network throughput
        current_net = psutil.net_io_counters()
        current_time = time.time()
        dt = current_time - last_time
        if dt > 0:
            rx_bytes_sec = (current_net.bytes_recv - last_net.bytes_recv) / dt
            tx_bytes_sec = (current_net.bytes_sent - last_net.bytes_sent) / dt
        else:
            rx_bytes_sec, tx_bytes_sec = 0, 0
        last_net = current_net
        last_time = current_time
        
        # Real MongoDB active sessions/UEs
        active_ues, active_sessions = 0, 0
        try:
            client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=1000)
            db = client[config.MONGO_DB]
            # UEs are often tracked by sessions in real systems
            active_sessions = db.sessions.count_documents({"status": "Active"})
            active_ues = db.subscribers.count_documents({"status": "Active"})
            client.close()
        except:
            # Fallback to checking logs for context if mongo is unavailable or empty
            ue_out, _ = run_cmd("grep -c 'UE Context' /var/log/open5gs/amf.log 2>/dev/null || echo 0")
            try: active_ues = int(ue_out)
            except: active_ues = 0
            sess_out, _ = run_cmd("grep -c 'PDU Session' /var/log/open5gs/smf.log 2>/dev/null || echo 0")
            try: active_sessions = int(sess_out)
            except: active_sessions = 0
        
        # Ping latency/loss
        ping_out, _ = run_cmd("ping -c 2 8.8.8.8 | tail -2", timeout=3)
        latency, packet_loss = 0.0, 0.0
        try:
            if "packet loss" in ping_out:
                packet_loss = float(ping_out.split("% packet loss")[0].split(",")[-1].strip())
            if "rtt" in ping_out:
                latency = float(ping_out.split("=")[1].split("/")[1])
        except: pass
        
        up_out, _ = run_cmd("uptime -p")
        uptime = up_out.replace("up ", "").strip()
        
        m.update({
            "rx_bytes": rx_bytes_sec,
            "tx_bytes": tx_bytes_sec,
            "active_ues": active_ues,
            "sessions": active_sessions,
            "latency_ms": latency,
            "packet_loss_pct": packet_loss,
            "uptime": uptime,
            "timestamp": datetime.now().strftime("%H:%M:%S")
        })
        
        metrics_history.append(m)
        socketio.emit('metrics_update', m)
        time.sleep(5)

# ── Log Stream Manager ────────────────────────────────────────

class LogStreamManager:
    def __init__(self):
        self.proc = None
        self.thread = None
        self.active_sid = None
        self.active_nf = None
        
    def start_stream(self, sid, nf_name):
        import subprocess, fcntl, os, eventlet
        print(f"\n[LogManager] --- STARTING NEW STREAM ---")
        print(f"[LogManager] Request from sid: {sid} for NF: {nf_name}")
        
        # 1. KILL PREVIOUS STREAM COMPLETELY
        self.stop_stream()
        
        self.active_sid = sid
        self.active_nf = nf_name

        service_map = {
            "AMF": "open5gs-amfd",
            "SMF": "open5gs-smfd",
            "UPF": "open5gs-upfd",
            "NRF": "open5gs-nrfd",
            "UDM": "open5gs-udmd",
            "UDR": "open5gs-udrd",
            "AUSF": "open5gs-ausfd",
            "NSSF": "open5gs-nssfd",
            "PCF": "open5gs-pcfd",
            "SCP": "open5gs-scpd",
            "BSF": "open5gs-bsfd",
            "MongoDB": "mongod",
            "gNB": "ueransim-gnb",
            "UERANSIM": "ueransim-ue"
        }
        
        service_name = service_map.get(nf_name)
        if not service_name:
            print(f"[LogManager] Error: Unknown NF {nf_name}")
            socketio.emit('log_stream_error', {"error": f"Invalid NF: {nf_name}"}, room=sid)
            return
            
        print(f"[LogManager] Verifying service '{service_name}' exists...")
        chk_out, _ = run_cmd(f"systemctl list-unit-files {service_name}.service")
        if f"{service_name}.service" not in chk_out:
            print(f"[LogManager] Error: Service '{service_name}' does not exist.")
            socketio.emit('log_stream_error', {"error": f"Service '{service_name}' does not exist."}, room=sid)
            return
            
        print(f"[LogManager] Verifying service '{service_name}' is active...")
        status_out, _ = run_cmd(f"systemctl is-active {service_name}")
        if "active" not in status_out:
            print(f"[LogManager] Error: Service '{service_name}' is not active.")
            socketio.emit('log_stream_error', {"error": f"Service '{service_name}' is stopped. Please start it first."}, room=sid)
            return
            
        # 5. IMPLEMENT TWO-STAGE FLOW
        # STEP 1: Fetch last 50 lines synchronously
        print(f"[LogManager] Fetching initial history for {nf_name}...")
        hist_cmd = f'echo "IIITDMK@ECE" | sudo -S journalctl -u {service_name} -n 50 --no-pager'
        out, _ = run_cmd(hist_cmd)
        
        for line in out.split('\n'):
            line = line.strip()
            if not line or "password for" in line.lower() or "IIITDMK@ECE" in line:
                continue
            
            if "]: " in line:
                core_line = line.split("]: ", 1)[1]
            else:
                core_line = line
                
            entry = parse_log_line(core_line, nf_name)
            socketio.emit('log_stream_update', entry, room=sid)
            
        # STEP 2: Start live follow stream for NEW logs only
        print(f"[LogManager] Starting live follow subprocess for {nf_name}")
        cmd = f'echo "IIITDMK@ECE" | sudo -S stdbuf -oL journalctl -u {service_name} -f -n 0 --no-pager'
        
        try:
            self.proc = subprocess.Popen(cmd, shell=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)
            print(f"[LogManager] Subprocess PID: {self.proc.pid} started successfully.")
        except Exception as e:
            print(f"[LogManager] Exception starting subprocess: {e}")
            socketio.emit('log_stream_error', {"error": f"Failed to start stream process: {e}"}, room=sid)
            return
        
        # Make stdout non-blocking
        fd = self.proc.stdout.fileno()
        fl = fcntl.fcntl(fd, fcntl.F_GETFL)
        fcntl.fcntl(fd, fcntl.F_SETFL, fl | os.O_NONBLOCK)
        
        # Make stderr non-blocking
        fd_err = self.proc.stderr.fileno()
        fl_err = fcntl.fcntl(fd_err, fcntl.F_GETFL)
        fcntl.fcntl(fd_err, fcntl.F_SETFL, fl_err | os.O_NONBLOCK)
        
        def reader():
            print(f"[LogManager] Reader thread started for {nf_name} (sid: {sid})")
            while True:
                if self.active_sid != sid:
                    print(f"[LogManager] Reader thread terminating: SID changed or stream stopped.")
                    break
                    
                # Read stderr
                try:
                    err_line = self.proc.stderr.readline()
                    if err_line:
                        print(f"[LogManager] [Stderr] {err_line.strip()}")
                except: pass

                # Read stdout
                try:
                    line = self.proc.stdout.readline()
                    if not line:
                        eventlet.sleep(0.1)
                        if self.proc.poll() is not None:
                            print(f"[LogManager] Subprocess PID {self.proc.pid} terminated naturally.")
                            socketio.emit('log_stream_error', {"error": f"Stream process terminated unexpectedly (exit code {self.proc.returncode})."}, room=sid)
                            break
                        continue
                except Exception:
                    eventlet.sleep(0.1)
                    continue
                
                line = line.strip()
                if not line or "password for" in line.lower(): continue
                
                if "]: " in line:
                    core_line = line.split("]: ", 1)[1]
                else:
                    core_line = line
                    
                entry = parse_log_line(core_line, nf_name)
                print(f"[LogManager] Emitting live log: {core_line[:50]}...")
                socketio.emit('log_stream_update', entry, room=sid)

        self.thread = eventlet.spawn(reader)
        print(f"[LogManager] --- STREAM FULLY ESTABLISHED ---")
        
    def stop_stream(self, sid=None):
        if sid and self.active_sid != sid:
            return
            
        if not self.proc and not self.thread:
            return
            
        print(f"\n[LogManager] --- STOPPING CURRENT STREAM ---")
        self.active_sid = None
        self.active_nf = None
        
        if self.proc:
            print(f"[LogManager] Terminating subprocess PID: {self.proc.pid}")
            try:
                self.proc.terminate()
                self.proc.kill()
                print("[LogManager] Subprocess killed.")
            except Exception as e:
                print(f"[LogManager] Error killing process: {e}")
            self.proc = None
            
        if self.thread:
            print(f"[LogManager] Killing reader thread")
            try:
                self.thread.kill()
                print("[LogManager] Thread killed.")
            except Exception as e:
                print(f"[LogManager] Error killing thread: {e}")
            self.thread = None

log_manager = LogStreamManager()

@socketio.on('subscribe_logs')
def handle_subscribe_logs(data):
    nf = data.get('nf')
    print(f"[Websocket] subscribe_logs received for {nf} from {request.sid}")
    log_manager.start_stream(request.sid, nf)

@socketio.on('unsubscribe_logs')
def handle_unsubscribe_logs(data):
    print(f"[Websocket] unsubscribe_logs received from {request.sid}")
    log_manager.stop_stream(request.sid)

@socketio.on('disconnect')
def handle_disconnect():
    print(f"[Websocket] client disconnected: {request.sid}")
    log_manager.stop_stream(request.sid)

def nf_status_monitor():
    global nf_status_cache
    while True:
        results = []
        for nf in config.NF_LIST:
            active = get_nf_status(nf['unit'])
            uptime = get_nf_uptime(nf['unit']) if active else "-"
            results.append({**nf, "running": active, "status": "Running" if active else "Stopped", "uptime": uptime})
        nf_status_cache = results
        time.sleep(4)

socketio.start_background_task(metrics_collector)
socketio.start_background_task(nf_status_monitor)

# ── API Routes ─────────────────────────────────────────────

@app.route('/api/register', methods=['POST'])
def api_register():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not username or not email or not password:
        return jsonify({"success": False, "error": "All fields are required"}), 400
        
    if len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters long"}), 400
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        
        if users_col.find_one({"username": username}):
            return jsonify({"success": False, "error": "Username already exists"}), 400
        if users_col.find_one({"email": email}):
            return jsonify({"success": False, "error": "Email already registered"}), 400
            
        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        users_col.insert_one({
            "username": username,
            "email": email,
            "password": hashed,
            "role": "Approved User",
            "status": "pending",
            "created_at": datetime.utcnow().isoformat()
        })
        return jsonify({"success": True, "message": "Registration request submitted. Pending admin approval."})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"success": False, "error": "Username and password are required"}), 400
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        user = users_col.find_one({"username": username})
        if not user:
            return jsonify({"success": False, "error": "Invalid username or password"}), 401
            
        if not bcrypt.checkpw(password.encode('utf-8'), user['password'].encode('utf-8')):
            return jsonify({"success": False, "error": "Invalid username or password"}), 401
            
        if user.get("status") == "pending":
            return jsonify({"success": False, "error": "Your account is pending admin approval"}), 403
        elif user.get("status") == "rejected":
            return jsonify({"success": False, "error": "Your registration request was rejected"}), 403
        elif user.get("status") == "disabled":
            return jsonify({"success": False, "error": "Your account has been disabled"}), 403
            
        payload = {
            "username": user["username"],
            "email": user["email"],
            "role": user["role"],
            "exp": datetime.utcnow() + timedelta(minutes=config.SESSION_TIMEOUT_MINUTES)
        }
        token = jwt.encode(payload, config.SECRET_KEY, algorithm="HS256")
        
        response = jsonify({"success": True, "role": user["role"], "username": user["username"]})
        response.set_cookie(
            'token',
            token,
            httponly=True,
            samesite='Lax',
            max_age=config.SESSION_TIMEOUT_MINUTES * 60
        )
        return response
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/logout', methods=['POST'])
def api_logout():
    response = jsonify({"success": True})
    response.set_cookie('token', '', expires=0, httponly=True, samesite='Lax')
    return response

@app.route('/api/auth/status')
def auth_status():
    token = request.cookies.get('token')
    if not token:
        return jsonify({"authenticated": False})
    try:
        data = jwt.decode(token, config.SECRET_KEY, algorithms=["HS256"])
        client = get_db_client()
        db = client[config.MONGO_DB]
        user = db['dashboard_users'].find_one({"username": data.get("username")})
        client.close()
        if not user or user.get("status") != "approved":
            return jsonify({"authenticated": False})
        return jsonify({
            "authenticated": True,
            "username": user.get("username"),
            "email": user.get("email"),
            "role": user.get("role")
        })
    except Exception:
        return jsonify({"authenticated": False})

# ── Admin User Management Routes ─────────────────────────────

@app.route('/api/admin/users', methods=['GET'])
@login_required
def admin_get_users():
    if g.user.get('role') != 'Master Admin':
        return jsonify({"error": "Forbidden"}), 403
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users = list(db['dashboard_users'].find({}, {'password': 0}).sort('created_at', -1))
        for u in users:
            if '_id' in u:
                u['_id'] = str(u['_id'])
        return jsonify(users)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/admin/users/<username>/status', methods=['POST'])
@login_required
def admin_update_user_status(username):
    if g.user.get('role') != 'Master Admin':
        return jsonify({"error": "Forbidden"}), 403
        
    data = request.json
    new_status = data.get('status')
    if new_status not in ('pending', 'approved', 'rejected', 'disabled'):
        return jsonify({"error": "Invalid status"}), 400
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        target_user = users_col.find_one({"username": username})
        if not target_user:
            return jsonify({"error": "User not found"}), 404
            
        if target_user.get('role') == 'Master Admin' and new_status != 'approved':
            return jsonify({"error": "Cannot change status of Master Admin"}), 400
            
        users_col.update_one({"username": username}, {"$set": {"status": new_status}})
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/admin/users/<username>/role', methods=['POST'])
@login_required
def admin_update_user_role(username):
    if g.user.get('role') != 'Master Admin':
        return jsonify({"error": "Forbidden"}), 403
        
    data = request.json
    new_role = data.get('role')
    if new_role not in ('Master Admin', 'Approved User'):
        return jsonify({"error": "Invalid role"}), 400
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        target_user = users_col.find_one({"username": username})
        if not target_user:
            return jsonify({"error": "User not found"}), 404
            
        if target_user.get('role') == 'Master Admin' and new_role != 'Master Admin':
            admin_count = users_col.count_documents({"role": "Master Admin"})
            if admin_count <= 1:
                return jsonify({"error": "Cannot demote the only Master Admin"}), 400
                
        users_col.update_one({"username": username}, {"$set": {"role": new_role}})
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/admin/users/<username>/reset-password', methods=['POST'])
@login_required
def admin_reset_password(username):
    if g.user.get('role') != 'Master Admin':
        return jsonify({"error": "Forbidden"}), 403
        
    data = request.json
    new_password = data.get('password')
    if not new_password or len(new_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long"}), 400
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        target_user = users_col.find_one({"username": username})
        if not target_user:
            return jsonify({"error": "User not found"}), 404
            
        hashed = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        users_col.update_one({"username": username}, {"$set": {"password": hashed}})
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/admin/users/<username>', methods=['DELETE'])
@login_required
def admin_delete_user(username):
    if g.user.get('role') != 'Master Admin':
        return jsonify({"error": "Forbidden"}), 403
        
    client = get_db_client()
    try:
        db = client[config.MONGO_DB]
        users_col = db['dashboard_users']
        target_user = users_col.find_one({"username": username})
        if not target_user:
            return jsonify({"error": "User not found"}), 404
            
        if target_user.get('role') == 'Master Admin':
            admin_count = users_col.count_documents({"role": "Master Admin"})
            if admin_count <= 1:
                return jsonify({"error": "Cannot delete the only Master Admin"}), 400
                
        users_col.delete_one({"username": username})
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        client.close()

@app.route('/api/nf/status')
def nf_status():
    if not nf_status_cache:
        # Fallback if cache not ready yet
        results = []
        for nf in config.NF_LIST:
            active = get_nf_status(nf['unit'])
            uptime = get_nf_uptime(nf['unit']) if active else "-"
            results.append({**nf, "running": active, "status": "Running" if active else "Stopped", "uptime": uptime})
        return jsonify(results)
    return jsonify(nf_status_cache)

@app.route('/api/nf/<name>/<action>', methods=['POST'])
@login_required
def nf_control(name, action):
    nf = next((n for n in config.NF_LIST if n['id'] == name), None)
    if not nf: return jsonify({"error": "NF not found"}), 404
    if action not in ('start', 'stop', 'restart'): return jsonify({"error": "Invalid action"}), 400
    
    run_cmd(f"sudo systemctl {action} {nf['unit']}")
    time.sleep(1) # wait for systemctl to reflect
    active = get_nf_status(nf['unit'])
    status = "Running" if active else "Stopped"
    
    # Emit event to update frontend instantly
    socketio.emit('nf_status_change', {"id": nf['id'], "running": active, "status": status})
    return jsonify({"success": True, "running": active, "status": status})

@app.route('/api/nf/<action>-all', methods=['POST'])
@login_required
def nf_control_all(action):
    if action not in ('start', 'stop', 'restart'): return jsonify({"error": "Invalid action"}), 400
    nfs = reversed(config.NF_LIST) if action == 'stop' else config.NF_LIST
    for nf in nfs:
        run_cmd(f"sudo systemctl {action} {nf['unit']}")
        time.sleep(0.3)
    socketio.emit('nf_refresh_trigger', {})
    return jsonify({"success": True})

@app.route('/api/metrics')
def api_metrics():
    if not metrics_history: return jsonify({})
    return jsonify(metrics_history[-1])

@app.route('/api/metrics/history')
def api_metrics_history():
    return jsonify(list(metrics_history))

@app.route('/api/subscribers')
@login_required
def api_subscribers():
    try:
        client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)
        db = client[config.MONGO_DB]
        subs = list(db.subscribers.find({}, {'_id': 0}).sort('_id', -1))
        client.close()
        
        # Transform mongo data if needed
        results = []
        for s in subs:
            imsi = s.get('imsi', '')
            results.append({
                "supi": f"imsi-{imsi}" if imsi else s.get('supi', 'UNKNOWN'),
                "mobile": s.get('mobile', '-'),
                "status": s.get('status', 'Active'), # open5gs mongo might not store 'status', so we might derive it
                "access_type": "5G", 
                "data_used": s.get('data_used', "0 B"), 
                "last_active": s.get('last_active', "-")
            })
        return jsonify(results)
    except Exception as e:
        print(f"MongoDB Error: {e}")
        return jsonify([]) # Return empty array instead of fake data

@app.route('/api/subscribers', methods=['POST'])
@login_required
def add_subscriber():
    data = request.json
    imsi = data.get('imsi')
    if not imsi:
        return jsonify({"error": "IMSI is required"}), 400
        
    k = data.get('k', '465B5CE8B199B49FAA5F0A2EE238A6BC')
    opc = data.get('opc', 'E8ED289DEBA952E4283B54E88E6183CA')
    dnn = data.get('dnn', 'internet')
    sst = int(data.get('sst', 1))
    
    try:
        client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)
        db = client[config.MONGO_DB]
        
        # Check if already exists
        if db.subscribers.find_one({"imsi": imsi}):
            client.close()
            return jsonify({"error": "Subscriber already exists"}), 400
            
        doc = {
            "imsi": imsi,
            "security": {
                "k": k,
                "opc": opc,
                "amf": "8000"
            },
            "slice": [
                {
                    "sst": sst,
                    "default_indicator": True,
                    "session": [
                        {
                            "name": dnn,
                            "type": 3,
                            "qos": { "index": 9 },
                            "ambr": {
                                "uplink": { "value": 1, "unit": 3 },
                                "downlink": { "value": 1, "unit": 3 }
                            }
                        }
                    ]
                }
            ]
        }
        
        db.subscribers.insert_one(doc)
        client.close()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/subscribers/<imsi>', methods=['DELETE'])
@login_required
def delete_subscriber(imsi):
    try:
        client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)
        db = client[config.MONGO_DB]
        res = db.subscribers.delete_one({"imsi": imsi})
        client.close()
        if res.deleted_count > 0:
            return jsonify({"success": True})
        return jsonify({"error": "Subscriber not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/sessions')
@login_required
def api_sessions():
    try:
        client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)
        db = client[config.MONGO_DB]
        db_sessions = list(db.sessions.find({}, {'_id': 0}).sort('_id', -1))
        client.close()
        
        sessions = []
        for s in db_sessions:
            sessions.append({
                "session_id": s.get("session_id", "UNKNOWN"),
                "supi": s.get('supi', ""),
                "dnn": s.get("dnn", ""),
                "status": s.get("status", "Active"),
                "data_usage": s.get("data_usage", "0 B"),
                "duration": s.get("duration", "-"),
                "start_time": s.get("start_time", "-")
            })
        return jsonify(sessions)
    except:
        return jsonify([]) # Return empty array instead of fake data

@app.route('/api/alarms')
def api_alarms():
    return jsonify(alarms_store)

@app.route('/api/alarms/<int:alarm_id>/acknowledge', methods=['POST'])
@login_required
def acknowledge_alarm(alarm_id):
    for a in alarms_store:
        if a['id'] == alarm_id:
            a['status'] = 'Acknowledged'
            socketio.emit('alarm_update', a)
            return jsonify({"success": True})
    return jsonify({"error": "Not found"}), 404

@app.route('/api/logs')
def api_logs_initial():
    nf = request.args.get('nf', 'AMF')
    limit = int(request.args.get('limit', 100))
    
    service_map = {
        "AMF": "open5gs-amfd",
        "SMF": "open5gs-smfd",
        "UPF": "open5gs-upfd",
        "NRF": "open5gs-nrfd",
        "UDM": "open5gs-udmd",
        "UDR": "open5gs-udrd",
        "AUSF": "open5gs-ausfd",
        "NSSF": "open5gs-nssfd",
        "PCF": "open5gs-pcfd",
        "SCP": "open5gs-scpd",
        "BSF": "open5gs-bsfd",
        "MongoDB": "mongod",
        "gNB": "ueransim-gnb",
        "UERANSIM": "ueransim-ue"
    }
    
    if nf == 'ALL':
        return jsonify([])
        
    service_name = service_map.get(nf)
    if not service_name: return jsonify([])
    
    cmd = f'echo "IIITDMK@ECE" | sudo -S journalctl -u {service_name} -n {limit} --no-pager'
    out, _ = run_cmd(cmd)
    
    entries = []
    for line in out.split('\n'):
        if line.strip() and "IIITDMK" not in line:
            if "]: " in line:
                core_line = line.split("]: ", 1)[1]
            else:
                core_line = line
            entries.append(parse_log_line(core_line, nf))
    
    entries.sort(key=lambda x: x.get('time', ''), reverse=True)
    return jsonify(entries[:limit])

@app.route('/api/export/alarms')
@login_required
def export_alarms():
    si = io.StringIO()
    cw = csv.writer(si)
    cw.writerow(['ID', 'Time', 'Severity', 'Name', 'Function', 'Status', 'Details'])
    for a in alarms_store:
        cw.writerow([a['id'], a['time'], a['severity'], a['name'], a['function'], a['status'], a['details']])
    return Response(si.getvalue(), mimetype="text/csv", headers={"Content-disposition": "attachment; filename=alarms_export.csv"})

@app.route('/api/export/logs')
@login_required
def export_logs():
    nf = request.args.get('nf', 'AMF')
    limit = int(request.args.get('limit', 1000))
    log_file = config.LOG_FILES.get(nf, '')
    
    si = io.StringIO()
    cw = csv.writer(si)
    cw.writerow(['Time', 'Level', 'Function', 'Message'])
    
    if log_file:
        out, _ = run_cmd(f"sudo tail -{limit} {log_file} 2>/dev/null")
        for line in out.split('\n'):
            if line.strip():
                entry = parse_log_line(line, nf)
                cw.writerow([entry['time'], entry['level'], entry['function'], entry['message']])
                
    return Response(si.getvalue(), mimetype="text/csv", headers={"Content-disposition": f"attachment; filename={nf}_logs.csv"})

@app.route('/api/system-info')
def api_system_info():
    import socket, urllib.request
    
    # 1. Fetch Real Local IP
    local_ip = "127.0.0.1"
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
    except Exception:
        pass

    # 2. Fetch Public Geo Location Details
    geo = {"country": "India", "region": "UP"}
    try:
        req = urllib.request.Request("https://ipapi.co/json/", headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=2) as response:
            data = json.loads(response.read().decode())
            geo["country"] = data.get("country_name", "India")
            geo["region"] = data.get("region_code", "UP")
    except Exception:
        pass

    return jsonify({
        "version": "v1.0.0",
        "build": "Stable",
        "release_date": datetime.now().strftime("%B %Y"),
        "platform": "Ubuntu Linux - Open5GS",
        "local_ip": local_ip,
        "location": geo
    })

if __name__ == '__main__':
    print("Starting REAL WebSockets Server...")
    socketio.run(app, host='0.0.0.0', port=5000, debug=False)
