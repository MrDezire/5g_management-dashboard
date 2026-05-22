/* Main SPA Router & Navigation */
let currentPage = 'dashboard';
let refreshInterval = null;
const PAGE_TITLES = {
    'dashboard': ['Welcome back, Admin! 👋', 'Monitor and manage your 5G Core network with real-time intelligence.'],
    'network-functions': ['Network Functions', 'Monitor and manage all network functions in the 5G Core.'],
    'subscribers': ['Subscribers', 'View and manage all subscribers in the system.'],
    'sessions': ['Data Sessions', 'Monitor and manage PDU sessions in the 5G Core.'],
    'logs': ['Logs', 'View system logs and events.'],
    'alarms': ['Alarms', 'Monitor and manage all system alarms and notifications.'],
    'metrics': ['System Metrics', 'Real-time performance metrics and resource utilization.'],
    'settings': ['Settings', 'Configure system preferences and manage platform settings.'],
    'about': ['About', 'Information about the 5G Core Network Manager platform.']
};

function navigateTo(page) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const pageEl = document.getElementById('page-' + page);
    const navEl = document.getElementById('nav-' + page);
    if (pageEl) pageEl.style.display = 'block';
    if (navEl) navEl.classList.add('active');
    const titles = PAGE_TITLES[page] || [page, ''];
    document.getElementById('pageTitle').textContent = titles[0];
    document.getElementById('pageSubtitle').textContent = titles[1];
    currentPage = page;
    // Load page data
    switch(page) {
        case 'dashboard': loadDashboard(); break;
        case 'network-functions': loadNetworkFunctions(); break;
        case 'subscribers': loadSubscribers(); break;
        case 'sessions': loadSessions(); break;
        case 'logs': loadLogs(); break;
        case 'alarms': loadAlarms(); break;
        case 'metrics': loadMetrics(); break;
        case 'settings': loadSettings(); break;
        case 'about': loadAbout(); break;
    }
}

// Sidebar navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(item.dataset.page);
    });
});

// API helper
async function api(url, options = {}) {
    try {
        const res = await fetch(url, { headers: {'Content-Type': 'application/json'}, ...options });
        if (res.status === 401) { window.location.href = '/login'; return null; }
        return await res.json();
    } catch(e) { console.error('API error:', e); return null; }
}

// Format helpers
function badge(text, type) {
    return `<span class="badge ${type}">${text}</span>`;
}
function statusBadge(status) {
    const s = status.toLowerCase();
    if (s === 'running' || s === 'active' || s === 'healthy') return `<span class="badge active">● ${status}</span>`;
    if (s === 'stopped' || s === 'inactive') return `<span class="badge stopped">● ${status}</span>`;
    if (s === 'acknowledged') return `<span class="badge acknowledged">● ${status}</span>`;
    if (s === 'cleared') return `<span class="badge cleared">● ${status}</span>`;
    return `<span class="badge info">${status}</span>`;
}
function levelBadge(level) {
    const l = level.toUpperCase();
    const cls = l === 'ERROR' ? 'error' : l === 'WARN' || l === 'WARNING' ? 'warn' : 'info';
    return `<span class="badge ${cls}">${l}</span>`;
}
function severityBadge(sev) {
    const s = sev.toLowerCase();
    return `<span class="badge ${s}">${sev}</span>`;
}

// NF icon colors
const NF_COLORS = {
    'NRF':'#1a3bc2','SCP':'#7c3aed','AMF':'#2563eb','SMF':'#059669','UPF':'#0891b2',
    'AUSF':'#16a34a','UDM':'#ea580c','UDR':'#4f46e5','PCF':'#0d9488','NSSF':'#9333ea','BSF':'#0284c7',
    'MSPF':'#dc2626','SGP':'#7c3aed'
};
const NF_ICONS = {
    'NRF':'🌐','SCP':'🔗','AMF':'📡','SMF':'📶','UPF':'🏠','AUSF':'🔐',
    'UDM':'💾','UDR':'📦','PCF':'⚙️','NSSF':'🧩','BSF':'🔷','MSPF':'📊','SGP':'🛡️'
};
function nfIcon(name, size=36) {
    const color = NF_COLORS[name] || '#1a3bc2';
    const icon = NF_ICONS[name] || '⚡';
    return `<div class="nf-icon-sm" style="width:${size}px;height:${size}px;background:${color}15;border:1px solid ${color}30;color:${color}">${icon}</div>`;
}

// Load system info
async function loadSystemInfo() {
    const info = await api('/api/system-info');
    if (info) {
        document.getElementById('ipAddr').textContent = info.ip;
    }
}

// Auto-refresh
function startAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(() => {
        if (currentPage === 'dashboard') loadDashboard();
        else if (currentPage === 'metrics') loadMetrics();
    }, 10000);
}

// User menu logout
document.getElementById('userMenu').addEventListener('click', async () => {
    if (confirm('Do you want to log out?')) {
        await api('/api/logout', { method: 'POST' });
        window.location.href = '/login';
    }
});

// Initialize
loadSystemInfo();
navigateTo('dashboard');
startAutoRefresh();
