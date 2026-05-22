"""
Configuration for the 5G Core Network Manager.
"""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Flask
SECRET_KEY = "iiitdm-kurnool-5g-core-secret-2024"
SESSION_TIMEOUT_MINUTES = 30

# Credentials file
CREDENTIALS_FILE = os.path.join(BASE_DIR, "credentials.json")
SETTINGS_FILE = os.path.join(BASE_DIR, "settings.json")

# Open5GS Network Functions
NF_LIST = [
    {"id": "nrf",  "name": "NRF",  "full_name": "Network Repository Function",          "unit": "open5gs-nrfd",  "ip": "10.11.1.2",  "color": "#1a3bc2"},
    {"id": "scp",  "name": "SCP",  "full_name": "Service Communication Proxy",           "unit": "open5gs-scpd",  "ip": "10.11.1.12", "color": "#7c3aed"},
    {"id": "amf",  "name": "AMF",  "full_name": "Access & Mobility Management Function", "unit": "open5gs-amfd",  "ip": "10.11.1.3",  "color": "#2563eb"},
    {"id": "smf",  "name": "SMF",  "full_name": "Session Management Function",           "unit": "open5gs-smfd",  "ip": "10.11.1.4",  "color": "#059669"},
    {"id": "upf",  "name": "UPF",  "full_name": "User Plane Function",                   "unit": "open5gs-upfd",  "ip": "10.11.1.5",  "color": "#0891b2"},
    {"id": "ausf", "name": "AUSF", "full_name": "Authentication Server Function",        "unit": "open5gs-ausfd", "ip": "10.11.1.7",  "color": "#16a34a"},
    {"id": "udm",  "name": "UDM",  "full_name": "Unified Data Management",               "unit": "open5gs-udmd",  "ip": "10.11.1.6",  "color": "#ea580c"},
    {"id": "udr",  "name": "UDR",  "full_name": "Unified Data Repository",               "unit": "open5gs-udrd",  "ip": "10.11.1.9",  "color": "#4f46e5"},
    {"id": "pcf",  "name": "PCF",  "full_name": "Policy Control Function",                "unit": "open5gs-pcfd",  "ip": "10.11.1.8",  "color": "#0d9488"},
    {"id": "nssf", "name": "NSSF", "full_name": "Network Slice Selection Function",      "unit": "open5gs-nssfd", "ip": "10.11.1.11", "color": "#9333ea"},
    {"id": "bsf",  "name": "BSF",  "full_name": "Binding Support Function",               "unit": "open5gs-bsfd",  "ip": "10.11.1.10", "color": "#0284c7"},
]

# Log files
LOG_DIR = "/var/log/open5gs"
LOG_FILES = {
    "AMF":  f"{LOG_DIR}/amf.log",
    "SMF":  f"{LOG_DIR}/smf.log",
    "UPF":  f"{LOG_DIR}/upf.log",
    "NRF":  f"{LOG_DIR}/nrf.log",
    "AUSF": f"{LOG_DIR}/ausf.log",
    "UDM":  f"{LOG_DIR}/udm.log",
    "UDR":  f"{LOG_DIR}/udr.log",
    "PCF":  f"{LOG_DIR}/pcf.log",
    "SCP":  f"{LOG_DIR}/scp.log",
    "BSF":  f"{LOG_DIR}/bsf.log",
    "NSSF": f"{LOG_DIR}/nssf.log",
}

# Open5GS config directory
CONFIG_DIR = "/etc/open5gs"

# MongoDB
MONGO_URI = "mongodb://localhost:27017"
MONGO_DB = "open5gs"
