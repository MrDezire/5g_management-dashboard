#!/usr/bin/env python3
import customtkinter as ctk
import subprocess
import threading
import time
import os
import re
from collections import deque

ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

NF_LIST = [
    {"id":"nrf",  "label":"NRF",  "unit":"open5gs-nrfd",  "desc":"Network Repository Function",  "color":"#F97316"},
    {"id":"scp",  "label":"SCP",  "unit":"open5gs-scpd",  "desc":"Service Communication Proxy",  "color":"#A855F7"},
    {"id":"amf",  "label":"AMF",  "unit":"open5gs-amfd",  "desc":"Access & Mobility Management", "color":"#3B82F6"},
    {"id":"smf",  "label":"SMF",  "unit":"open5gs-smfd",  "desc":"Session Management Function",  "color":"#10B981"},
    {"id":"upf",  "label":"UPF",  "unit":"open5gs-upfd",  "desc":"User Plane Function",          "color":"#8B5CF6"},
    {"id":"ausf", "label":"AUSF", "unit":"open5gs-ausfd", "desc":"Auth Server Function",         "color":"#F59E0B"},
    {"id":"udm",  "label":"UDM",  "unit":"open5gs-udmd",  "desc":"Unified Data Management",      "color":"#EF4444"},
    {"id":"udr",  "label":"UDR",  "unit":"open5gs-udrd",  "desc":"Unified Data Repository",      "color":"#06B6D4"},
    {"id":"pcf",  "label":"PCF",  "unit":"open5gs-pcfd",  "desc":"Policy Control Function",      "color":"#84CC16"},
    {"id":"nssf", "label":"NSSF", "unit":"open5gs-nssfd", "desc":"Network Slice Selection",      "color":"#EC4899"},
    {"id":"bsf",  "label":"BSF",  "unit":"open5gs-bsfd",  "desc":"Binding Support Function",     "color":"#14B8A6"},
]

LOG_FILES = {
    "AMF":"/var/log/open5gs/amf.log","SMF":"/var/log/open5gs/smf.log",
    "UPF":"/var/log/open5gs/upf.log","NRF":"/var/log/open5gs/nrf.log",
    "AUSF":"/var/log/open5gs/ausf.log","UDM":"/var/log/open5gs/udm.log",
    "UDR":"/var/log/open5gs/udr.log","PCF":"/var/log/open5gs/pcf.log",
    "SCP":"/var/log/open5gs/scp.log",
}

def run_cmd(cmd):
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=10)
        return r.stdout.strip(), r.returncode
    except Exception as e:
        return str(e), 1

def get_service_status(unit):
    out, _ = run_cmd(f"systemctl is-active {unit}")
    return out.strip() == "active"

def start_service(unit):   _, c = run_cmd(f"sudo systemctl start {unit}");   return c == 0
def stop_service(unit):    _, c = run_cmd(f"sudo systemctl stop {unit}");    return c == 0
def restart_service(unit): _, c = run_cmd(f"sudo systemctl restart {unit}"); return c == 0

def get_metrics():
    cpu_out, _ = run_cmd("top -bn1 | grep 'Cpu(s)' | awk '{print $2+$4}'")
    mem_out, _ = run_cmd("free | grep Mem | awk '{printf \"%.1f\", $3/$2*100}'")
    try: cpu = float(cpu_out)
    except: cpu = 0.0
    try: mem = float(mem_out)
    except: mem = 0.0
    return cpu, mem

def read_log(log_file, n=80):
    out, _ = run_cmd(f"sudo tail -{n} {log_file} 2>/dev/null")
    return out

class App(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.title("IIITDM Kurnool — 5G Core Network Manager")
        self.geometry("1280x820")
        self.minsize(1100,700)
        self.configure(fg_color="#0A0F1A")
        self.tabs = {}
        self.nf_status = {nf["id"]: False for nf in NF_LIST}
        self.nf_indicators = {}
        self.nf_status_labels = {}
        self.log_watching = False
        self.current_tab = "dashboard"
        self._build_sidebar()
        self._build_main()
        self._switch_tab("dashboard")
        self._start_monitors()

    def _build_sidebar(self):
        sb = ctk.CTkFrame(self, fg_color="#0D1117", width=210, corner_radius=0)
        sb.grid(row=0, column=0, sticky="nsew")
        sb.grid_propagate(False)
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        # Logo — text only, no icon box
        logo = ctk.CTkFrame(sb, fg_color="#161B27", corner_radius=0)
        logo.pack(fill="x")
        ctk.CTkLabel(logo, text="IIITDM Kurnool",
            font=ctk.CTkFont("Arial", 14, "bold"),
            text_color="#FFFFFF").pack(anchor="w", padx=16, pady=(14,2))
        ctk.CTkLabel(logo, text="5G CORE MANAGER",
            font=ctk.CTkFont("Arial", 8),
            text_color="#4B5563").pack(anchor="w", padx=16, pady=(0,14))

        self.nav_btns = {}
        nav = [
            ("🏠","Dashboard","dashboard"),
            ("⚙","Network Functions","nf"),
            ("👤","Subscribers","subscribers"),
            ("🌐","Data Sessions","sessions"),
            ("📋","Logs","logs"),
            ("🔔","Alerts","alerts"),
            ("ℹ","About","about"),
        ]
        nav_frame = ctk.CTkFrame(sb, fg_color="transparent")
        nav_frame.pack(fill="both", expand=True, padx=8, pady=8)
        for icon, label, tid in nav:
            btn = ctk.CTkButton(nav_frame,
                text=f"  {icon}  {label}",
                font=ctk.CTkFont("Arial",12),
                fg_color="transparent", text_color="#6B7280",
                hover_color="#1E2A3A", anchor="w", height=38, corner_radius=6,
                command=lambda t=tid: self._switch_tab(t))
            btn.pack(fill="x", pady=2)
            self.nav_btns[tid] = btn

        ctk.CTkLabel(sb, text="● All Systems Operational",
            font=ctk.CTkFont("Arial",10), text_color="#22C55E").pack(pady=10)

    def _build_main(self):
        main = ctk.CTkFrame(self, fg_color="#0A0F1A", corner_radius=0)
        main.grid(row=0, column=1, sticky="nsew")
        main.grid_rowconfigure(1, weight=1)
        main.grid_columnconfigure(0, weight=1)

        # Topbar
        top = ctk.CTkFrame(main, fg_color="#0D1117", height=56, corner_radius=0)
        top.grid(row=0, column=0, sticky="ew")
        top.grid_propagate(False)
        top.grid_columnconfigure(1, weight=1)
        self.page_title = ctk.CTkLabel(top, text="Dashboard",
            font=ctk.CTkFont("Arial",18,"bold"), text_color="#FFFFFF")
        self.page_title.grid(row=0, column=0, padx=20, pady=16, sticky="w")
        self.nf_count_lbl = ctk.CTkLabel(top, text="0/11 NFs Running",
            font=ctk.CTkFont("Arial",10), text_color="#60A5FA")
        self.nf_count_lbl.grid(row=0, column=2, padx=20, sticky="e")
        ctk.CTkLabel(top, text="● LIVE",
            font=ctk.CTkFont("Arial",10,"bold"), text_color="#22C55E"
        ).grid(row=0, column=3, padx=(0,20), sticky="e")

        # Scrollable content
        self.scroll = ctk.CTkScrollableFrame(main, fg_color="#0A0F1A", corner_radius=0)
        self.scroll.grid(row=1, column=0, sticky="nsew")
        self.scroll.grid_columnconfigure(0, weight=1)

        self._build_dashboard()
        self._build_nf_tab()
        self._build_subscribers()
        self._build_sessions()
        self._build_logs()
        self._build_alerts()
        self._build_about()

    # ── Section helper ───────────────────────────────────────────
    def _section(self, parent, title, row=0):
        f = ctk.CTkFrame(parent, fg_color="#0D1117", corner_radius=10)
        f.grid(row=row, column=0, sticky="ew", pady=(0,10))
        f.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(f, text=title, font=ctk.CTkFont("Arial",10,"bold"),
            text_color="#4B5563").pack(anchor="w", padx=14, pady=(10,4))
        ctk.CTkFrame(f, fg_color="#1E2A3A", height=1).pack(fill="x", padx=10, pady=(0,8))
        return f

    # ── DASHBOARD ────────────────────────────────────────────────
    def _build_dashboard(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["dashboard"] = f

        # Quick actions
        qa = self._section(f, "⚡  QUICK ACTIONS", row=0)
        row = ctk.CTkFrame(qa, fg_color="transparent")
        row.pack(fill="x", padx=6, pady=(0,8))
        ctk.CTkButton(row, text="▶  START ALL",   fg_color="#16A34A", hover_color="#15803D",
            font=ctk.CTkFont("Arial",13,"bold"), height=42, command=self._start_all
        ).pack(side="left", expand=True, fill="x", padx=(0,6))
        ctk.CTkButton(row, text="■  STOP ALL",    fg_color="#DC2626", hover_color="#B91C1C",
            font=ctk.CTkFont("Arial",13,"bold"), height=42, command=self._stop_all
        ).pack(side="left", expand=True, fill="x", padx=(0,6))
        ctk.CTkButton(row, text="↻  RESTART ALL", fg_color="#1D4ED8", hover_color="#1E40AF",
            font=ctk.CTkFont("Arial",13,"bold"), height=42, command=self._restart_all
        ).pack(side="left", expand=True, fill="x")

        # NF grid
        nf_sec = self._section(f, "⬡  CORE NETWORK FUNCTIONS", row=1)
        grid = ctk.CTkFrame(nf_sec, fg_color="transparent")
        grid.pack(fill="x", padx=6, pady=(0,8))
        for i in range(4): grid.grid_columnconfigure(i, weight=1)

        for i, nf in enumerate(NF_LIST):
            col, row2 = i%4, i//4
            card = ctk.CTkFrame(grid, fg_color="#0D1117", corner_radius=10,
                border_width=1, border_color="#1E2A3A")
            card.grid(row=row2, column=col, padx=4, pady=4, sticky="ew")

            top_row = ctk.CTkFrame(card, fg_color="transparent")
            top_row.pack(fill="x", padx=10, pady=(10,2))
            ctk.CTkLabel(top_row, text=nf["label"],
                font=ctk.CTkFont("Courier New",14,"bold"),
                text_color=nf["color"]).pack(side="left")
            dot = ctk.CTkLabel(top_row, text="●",
                font=ctk.CTkFont("Arial",12), text_color="#374151")
            dot.pack(side="right")
            self.nf_indicators[nf["id"]] = dot

            ctk.CTkLabel(card, text=nf["desc"],
                font=ctk.CTkFont("Arial",9), text_color="#4B5563",
                wraplength=130).pack(anchor="w", padx=10, pady=(0,2))
            slbl = ctk.CTkLabel(card, text="○ Checking...",
                font=ctk.CTkFont("Arial",9,"bold"), text_color="#374151")
            slbl.pack(anchor="w", padx=10, pady=(0,8))
            self.nf_status_labels[nf["id"]] = slbl

        # Metrics
        m_sec = self._section(f, "📊  SYSTEM METRICS", row=2)
        m_row = ctk.CTkFrame(m_sec, fg_color="transparent")
        m_row.pack(fill="x", padx=6, pady=(0,8))
        for i in range(3): m_row.grid_columnconfigure(i, weight=1)

        def metric_card(parent, title, val, color, col):
            c = ctk.CTkFrame(parent, fg_color="#0D1117", corner_radius=10,
                border_width=1, border_color="#1E2A3A")
            c.grid(row=0, column=col, padx=4, sticky="ew")
            ctk.CTkLabel(c, text=title, font=ctk.CTkFont("Arial",10),
                text_color="#6B7280").pack(anchor="w", padx=14, pady=(10,2))
            lbl = ctk.CTkLabel(c, text=val,
                font=ctk.CTkFont("Arial",26,"bold"), text_color=color)
            lbl.pack(anchor="w", padx=14, pady=(0,12))
            return lbl

        self.cpu_lbl = metric_card(m_row, "CPU Usage",    "—",  "#3B82F6", 0)
        self.mem_lbl = metric_card(m_row, "Memory Usage", "—",  "#8B5CF6", 1)
        self.ue_lbl  = metric_card(m_row, "Active UEs",   "—",  "#10B981", 2)

        # Log preview
        log_sec = self._section(f, "📋  RECENT AMF LOG", row=3)
        self.dash_log = ctk.CTkTextbox(log_sec, height=160,
            font=ctk.CTkFont("Courier New",10),
            fg_color="#080C14", text_color="#9CA3AF", corner_radius=6)
        self.dash_log.pack(fill="x", padx=6, pady=(0,8))
        self.dash_log.configure(state="disabled")

    # ── NF TAB ──────────────────────────────────────────────────
    def _build_nf_tab(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["nf"] = f

        ab = ctk.CTkFrame(f, fg_color="#0D1117", corner_radius=10)
        ab.grid(row=0, column=0, sticky="ew", pady=(0,10))
        br = ctk.CTkFrame(ab, fg_color="transparent")
        br.pack(fill="x", padx=12, pady=10)
        ctk.CTkButton(br, text="▶ Start All",   fg_color="#16A34A", width=110, height=36,
            font=ctk.CTkFont("Arial",12,"bold"), command=self._start_all).pack(side="left", padx=(0,8))
        ctk.CTkButton(br, text="■ Stop All",    fg_color="#DC2626", width=110, height=36,
            font=ctk.CTkFont("Arial",12,"bold"), command=self._stop_all).pack(side="left", padx=(0,8))
        ctk.CTkButton(br, text="↻ Restart All", fg_color="#1D4ED8", width=110, height=36,
            font=ctk.CTkFont("Arial",12,"bold"), command=self._restart_all).pack(side="left")

        nf_frame = ctk.CTkFrame(f, fg_color="transparent")
        nf_frame.grid(row=1, column=0, sticky="ew")
        nf_frame.grid_columnconfigure(0, weight=1)

        for i, nf in enumerate(NF_LIST):
            card = ctk.CTkFrame(nf_frame, fg_color="#0D1117", corner_radius=10,
                border_width=1, border_color="#1E2A3A")
            card.grid(row=i, column=0, sticky="ew", pady=3)
            card.grid_columnconfigure(1, weight=1)

            ctk.CTkFrame(card, fg_color=nf["color"], width=5, corner_radius=3
            ).grid(row=0, column=0, rowspan=2, sticky="ns", padx=(8,12), pady=8)

            ctk.CTkLabel(card, text=f"{nf['label']}  —  {nf['desc']}",
                font=ctk.CTkFont("Arial",13,"bold"),
                text_color="#E2E8F0").grid(row=0, column=1, sticky="w", pady=(10,2))
            ctk.CTkLabel(card, text=f"Unit: {nf['unit']}",
                font=ctk.CTkFont("Courier New",10),
                text_color="#4B5563").grid(row=1, column=1, sticky="w", pady=(0,10))

            btns = ctk.CTkFrame(card, fg_color="transparent")
            btns.grid(row=0, column=2, rowspan=2, padx=12, pady=8)
            ctk.CTkButton(btns, text="Start",   width=72, height=28, fg_color="#16A34A",
                font=ctk.CTkFont("Arial",11),
                command=lambda u=nf["unit"],n=nf["id"]: self._ctrl("start",u,n)
            ).pack(side="left", padx=2)
            ctk.CTkButton(btns, text="Stop",    width=72, height=28, fg_color="#DC2626",
                font=ctk.CTkFont("Arial",11),
                command=lambda u=nf["unit"],n=nf["id"]: self._ctrl("stop",u,n)
            ).pack(side="left", padx=2)
            ctk.CTkButton(btns, text="Restart", width=72, height=28, fg_color="#1D4ED8",
                font=ctk.CTkFont("Arial",11),
                command=lambda u=nf["unit"],n=nf["id"]: self._ctrl("restart",u,n)
            ).pack(side="left", padx=2)

    # ── SUBSCRIBERS ─────────────────────────────────────────────
    def _build_subscribers(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["subscribers"] = f

        card = ctk.CTkFrame(f, fg_color="#0D1117", corner_radius=10)
        card.grid(row=0, column=0, sticky="ew", pady=(0,10))
        ctk.CTkLabel(card, text="Manage subscribers via Open5GS WebUI",
            font=ctk.CTkFont("Arial",12), text_color="#9CA3AF").pack(padx=16, pady=(14,8))
        ctk.CTkButton(card, text="🌐  Open WebUI  (localhost:9999)", height=40,
            fg_color="#1D4ED8", font=ctk.CTkFont("Arial",13,"bold"),
            command=lambda: os.system("xdg-open http://localhost:9999")
        ).pack(padx=16, pady=(0,14))

        lookup = self._section(f, "🔍  SUBSCRIBER LOOKUP", row=1)
        lr = ctk.CTkFrame(lookup, fg_color="transparent")
        lr.pack(fill="x", padx=6, pady=(0,6))
        self.imsi_entry = ctk.CTkEntry(lr,
            placeholder_text="Enter IMSI (e.g. 001010000000001)",
            font=ctk.CTkFont("Courier New",12), height=36)
        self.imsi_entry.pack(side="left", expand=True, fill="x", padx=(0,8))
        ctk.CTkButton(lr, text="Lookup", width=90, height=36, fg_color="#1D4ED8",
            command=self._lookup_sub).pack(side="left")
        self.sub_result = ctk.CTkTextbox(lookup, height=120,
            font=ctk.CTkFont("Courier New",10),
            fg_color="#080C14", text_color="#9CA3AF")
        self.sub_result.pack(fill="x", padx=6, pady=(0,8))

    # ── SESSIONS ────────────────────────────────────────────────
    def _build_sessions(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["sessions"] = f

        sec = self._section(f, "🌐  ACTIVE DATA SESSIONS", row=0)
        hdr = ctk.CTkFrame(sec, fg_color="#161B27", corner_radius=6)
        hdr.pack(fill="x", padx=6, pady=(0,4))
        for text, w in [("IMSI",190),("PDU ID",80),("IP Address",130),("Status",90),("Duration",100)]:
            ctk.CTkLabel(hdr, text=text, font=ctk.CTkFont("Arial",10,"bold"),
                text_color="#4B5563", width=w).pack(side="left", padx=8, pady=6)

        for imsi, pdu, ip, st, dur in [
            ("001010987654321","10","10.45.0.2","Active","00:15:32"),
            ("001010987654322","11","10.45.0.3","Active","00:14:21"),
            ("001010987654323","12","10.45.0.4","Active","00:13:05"),
        ]:
            row = ctk.CTkFrame(sec, fg_color="#0D1117", corner_radius=6)
            row.pack(fill="x", padx=6, pady=2)
            for text, w, color in [
                (imsi,190,"#9CA3AF"),(pdu,80,"#6B7280"),(ip,130,"#60A5FA"),
                (st,90,"#22C55E"),(dur,100,"#6B7280")
            ]:
                ctk.CTkLabel(row, text=text, font=ctk.CTkFont("Courier New",10),
                    text_color=color, width=w).pack(side="left", padx=8, pady=8)

    # ── LOGS ────────────────────────────────────────────────────
    def _build_logs(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["logs"] = f

        ctrl = ctk.CTkFrame(f, fg_color="#0D1117", corner_radius=10)
        ctrl.grid(row=0, column=0, sticky="ew", pady=(0,8))
        cr = ctk.CTkFrame(ctrl, fg_color="transparent")
        cr.pack(fill="x", padx=12, pady=10)

        ctk.CTkLabel(cr, text="NF:", font=ctk.CTkFont("Arial",12),
            text_color="#9CA3AF").pack(side="left", padx=(0,6))
        self.log_nf_var = ctk.StringVar(value="AMF")
        ctk.CTkOptionMenu(cr, values=list(LOG_FILES.keys()),
            variable=self.log_nf_var, width=110,
            command=self._load_log).pack(side="left", padx=(0,10))
        ctk.CTkButton(cr, text="↻ Refresh", width=90, height=32, fg_color="#1D4ED8",
            command=lambda: self._load_log(self.log_nf_var.get())).pack(side="left", padx=(0,6))
        ctk.CTkButton(cr, text="🗑 Clear",   width=90, height=32, fg_color="#374151",
            command=self._clear_log).pack(side="left", padx=(0,6))
        self.watch_btn = ctk.CTkButton(cr, text="▶ Watch Live", width=110, height=32,
            fg_color="#16A34A", command=self._toggle_watch)
        self.watch_btn.pack(side="left")

        self.log_box = ctk.CTkTextbox(f, height=480,
            font=ctk.CTkFont("Courier New",10),
            fg_color="#080C14", text_color="#9CA3AF", corner_radius=8)
        self.log_box.grid(row=1, column=0, sticky="ew", pady=(0,8))
        self._load_log("AMF")

    # ── ALERTS ──────────────────────────────────────────────────
    def _build_alerts(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["alerts"] = f
        sec = self._section(f, "🔔  SYSTEM ALERTS", row=0)
        for atype, icon, title, msg, t in [
            ("warn","⚠","High CPU Usage","CPU usage above 80% on UPF","10:20:15"),
            ("info","ℹ","Config Sync","Configuration synchronized","10:18:42"),
            ("succ","✓","Backup Done","System backup completed","10:15:09"),
            ("warn","⚠","SCTP Retry","AMF retrying SCTP to gNB","10:10:33"),
            ("info","ℹ","NF Registered","AUSF registered with NRF","10:05:11"),
        ]:
            c = {"warn":"#F59E0B","info":"#3B82F6","succ":"#22C55E"}[atype]
            bc = {"warn":"#2A1F00","info":"#001A2A","succ":"#001A0D"}[atype]
            row = ctk.CTkFrame(sec, fg_color=bc, corner_radius=8, border_width=1, border_color="#2A2A2A")
            row.pack(fill="x", padx=6, pady=3)
            ctk.CTkLabel(row, text=icon, font=ctk.CTkFont("Arial",18), text_color=c).pack(side="left", padx=12, pady=10)
            inf = ctk.CTkFrame(row, fg_color="transparent")
            inf.pack(side="left", expand=True, fill="x", pady=10)
            ctk.CTkLabel(inf, text=title, font=ctk.CTkFont("Arial",12,"bold"), text_color="#E2E8F0").pack(anchor="w")
            ctk.CTkLabel(inf, text=msg, font=ctk.CTkFont("Arial",10), text_color="#6B7280").pack(anchor="w")
            ctk.CTkLabel(row, text=t, font=ctk.CTkFont("Arial",10), text_color="#374151").pack(side="right", padx=12)

    # ── ABOUT ───────────────────────────────────────────────────
    def _build_about(self):
        f = ctk.CTkFrame(self.scroll, fg_color="transparent")
        f.grid_columnconfigure(0, weight=1)
        self.tabs["about"] = f
        card = ctk.CTkFrame(f, fg_color="#0D1117", corner_radius=12)
        card.grid(row=0, column=0, sticky="ew")
        ctk.CTkLabel(card, text="IIITDM Kurnool",
            font=ctk.CTkFont("Arial",22,"bold"), text_color="#FFFFFF").pack(pady=(20,4))
        ctk.CTkLabel(card, text="5G Core Network Manager",
            font=ctk.CTkFont("Arial",14), text_color="#60A5FA").pack(pady=(0,4))
        ctk.CTkLabel(card, text="Open5GS v2.7.7  |  3GPP Release 17",
            font=ctk.CTkFont("Arial",11), text_color="#4B5563").pack(pady=(0,16))
        for label, value in [
            ("Institution","Indian Institute of IT Design & Manufacturing, Kurnool"),
            ("Core","Open5GS v2.7.7"),
            ("Simulator","UERANSIM v3.2.8"),
            ("Standards","5G SA NR, 4G LTE, NR-U, NR-V2X"),
            ("Database","MongoDB 8.0"),
            ("GUI","Python CustomTkinter"),
        ]:
            row = ctk.CTkFrame(card, fg_color="#161B27", corner_radius=6)
            row.pack(fill="x", padx=16, pady=3)
            ctk.CTkLabel(row, text=label, font=ctk.CTkFont("Arial",11,"bold"),
                text_color="#6B7280", width=140).pack(side="left", padx=12, pady=8)
            ctk.CTkLabel(row, text=value, font=ctk.CTkFont("Arial",11),
                text_color="#9CA3AF").pack(side="left", padx=4)
        ctk.CTkLabel(card, text="© 2026 IIITDM Kurnool — 5G Research Lab",
            font=ctk.CTkFont("Arial",9), text_color="#374151").pack(pady=(12,20))

    # ── TAB SWITCH ──────────────────────────────────────────────
    def _switch_tab(self, tid):
        self.current_tab = tid
        for t, fr in self.tabs.items():
            fr.grid_remove()
        if tid in self.tabs:
            self.tabs[tid].grid(row=0, column=0, sticky="nsew")
        titles = {"dashboard":"Dashboard","nf":"Network Functions",
                  "subscribers":"Subscribers","sessions":"Data Sessions",
                  "logs":"Logs","alerts":"Alerts","about":"About"}
        self.page_title.configure(text=titles.get(tid,""))
        for t, btn in self.nav_btns.items():
            btn.configure(fg_color="#1E2A3A" if t==tid else "transparent",
                          text_color="#60A5FA" if t==tid else "#6B7280")

    # ── CONTROLS ────────────────────────────────────────────────
    def _ctrl(self, action, unit, nf_id):
        def w():
            if action=="start": start_service(unit)
            elif action=="stop": stop_service(unit)
            else: restart_service(unit)
            self._poll_nf(nf_id)
        threading.Thread(target=w, daemon=True).start()

    def _start_all(self):
        def w():
            for nf in NF_LIST:
                start_service(nf["unit"])
                time.sleep(0.3)
            self._poll_all()
        threading.Thread(target=w, daemon=True).start()

    def _stop_all(self):
        def w():
            for nf in reversed(NF_LIST):
                stop_service(nf["unit"])
                time.sleep(0.2)
            self._poll_all()
        threading.Thread(target=w, daemon=True).start()

    def _restart_all(self):
        def w():
            for nf in NF_LIST:
                restart_service(nf["unit"])
                time.sleep(0.3)
            self._poll_all()
        threading.Thread(target=w, daemon=True).start()

    # ── STATUS POLLING ──────────────────────────────────────────
    def _start_monitors(self):
        def status_loop():
            while True:
                self._poll_all()
                time.sleep(5)
        def metric_loop():
            while True:
                cpu, mem = get_metrics()
                ue_out, _ = run_cmd("sudo grep -c 'Number of AMF-UEs is now [^0]' /var/log/open5gs/amf.log 2>/dev/null")
                try: ues = int(ue_out)
                except: ues = 0
                self.after(0, lambda c=cpu,m=mem,u=ues: (
                    self.cpu_lbl.configure(text=f"{c:.1f}%"),
                    self.mem_lbl.configure(text=f"{m:.1f}%"),
                    self.ue_lbl.configure(text=str(u))
                ))
                content = read_log(LOG_FILES["AMF"], 20)
                self.after(0, lambda c=content: self._set_dash_log(c))
                time.sleep(5)
        threading.Thread(target=status_loop, daemon=True).start()
        threading.Thread(target=metric_loop, daemon=True).start()

    def _poll_all(self):
        for nf in NF_LIST:
            self._poll_nf(nf["id"])

    def _poll_nf(self, nf_id):
        nf = next(n for n in NF_LIST if n["id"]==nf_id)
        running = get_service_status(nf["unit"])
        self.nf_status[nf_id] = running
        self.after(0, lambda n=nf_id, r=running: self._apply_nf(n, r))

    def _apply_nf(self, nf_id, running):
        color = "#22C55E" if running else "#EF4444"
        text  = "● Running" if running else "○ Stopped"
        if nf_id in self.nf_indicators:
            self.nf_indicators[nf_id].configure(text_color=color)
        if nf_id in self.nf_status_labels:
            self.nf_status_labels[nf_id].configure(text=text, text_color=color)
        count = sum(1 for v in self.nf_status.values() if v)
        self.nf_count_lbl.configure(text=f"{count}/{len(NF_LIST)} NFs Running")

    # ── LOG HELPERS ─────────────────────────────────────────────
    def _set_dash_log(self, content):
        self.dash_log.configure(state="normal")
        self.dash_log.delete("1.0","end")
        self.dash_log.insert("end", content)
        self.dash_log.configure(state="disabled")
        self.dash_log.see("end")

    def _load_log(self, nf_name):
        lf = LOG_FILES.get(nf_name,"")
        def w():
            content = read_log(lf, 100)
            self.after(0, lambda c=content: (
                self.log_box.delete("1.0","end"),
                self.log_box.insert("end", c),
                self.log_box.see("end")
            ))
        threading.Thread(target=w, daemon=True).start()

    def _clear_log(self):
        self.log_box.delete("1.0","end")

    def _toggle_watch(self):
        self.log_watching = not self.log_watching
        if self.log_watching:
            self.watch_btn.configure(text="■ Stop Watch", fg_color="#DC2626")
            threading.Thread(target=self._watch_log, daemon=True).start()
        else:
            self.watch_btn.configure(text="▶ Watch Live", fg_color="#16A34A")

    def _watch_log(self):
        nf = self.log_nf_var.get()
        lf = LOG_FILES.get(nf,"")
        proc = subprocess.Popen(f"sudo tail -f {lf}", shell=True,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        while self.log_watching:
            line = proc.stdout.readline()
            if line:
                self.after(0, lambda l=line: (
                    self.log_box.insert("end", l),
                    self.log_box.see("end")
                ))
        proc.kill()

    def _lookup_sub(self):
        imsi = self.imsi_entry.get().strip()
        if not imsi: return
        def w():
            out, _ = run_cmd(f"mongosh --quiet --eval \"db.getSiblingDB('open5gs').subscribers.find({{imsi:'{imsi}'}}).pretty()\" 2>/dev/null")
            self.after(0, lambda o=out: (
                self.sub_result.delete("1.0","end"),
                self.sub_result.insert("end", o or "Subscriber not found.")
            ))
        threading.Thread(target=w, daemon=True).start()

if __name__ == "__main__":
    app = App()
    app.mainloop()
