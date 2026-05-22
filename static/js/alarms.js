/* Alarms Page */
async function loadAlarms() {
    const container = document.getElementById('page-alarms');
    const alarms = await api('/api/alarms') || [];
    const critical = alarms.filter(a=>a.severity==='Critical').length;
    const major = alarms.filter(a=>a.severity==='Major').length;
    const minor = alarms.filter(a=>a.severity==='Minor').length;
    const info = alarms.filter(a=>a.severity==='Info').length;
    const activeA = alarms.filter(a=>a.status==='Active').length;
    const ackA = alarms.filter(a=>a.status==='Acknowledged').length;
    const clrA = alarms.filter(a=>a.status==='Cleared').length;

    container.innerHTML = `
        <div class="stat-cards">
            <div class="stat-card"><div class="stat-icon red">🔴</div><div><div class="stat-label">Critical Alarms</div><div class="stat-value" style="color:var(--red)">${critical}</div><div class="stat-change up">vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon orange">🟠</div><div><div class="stat-label">Major Alarms</div><div class="stat-value" style="color:var(--orange)">${major}</div></div></div>
            <div class="stat-card"><div class="stat-icon" style="background:#fef3c7">🟡</div><div><div class="stat-label">Minor Alarms</div><div class="stat-value" style="color:#b45309">${minor}</div></div></div>
            <div class="stat-card"><div class="stat-icon blue">ℹ️</div><div><div class="stat-label">Informational</div><div class="stat-value" style="color:var(--blue)">${info}</div></div></div>
        </div>
        <div class="filter-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" onclick="filterAlarms('all',this)">All Alarms <span class="count">${alarms.length}</span></button>
                <button class="filter-tab" onclick="filterAlarms('Active',this)">Active <span class="count">${activeA}</span></button>
                <button class="filter-tab" onclick="filterAlarms('Acknowledged',this)">Acknowledged <span class="count">${ackA}</span></button>
                <button class="filter-tab" onclick="filterAlarms('Cleared',this)">Cleared <span class="count">${clrA}</span></button>
            </div>
            <div style="flex:1"></div>
            <button class="btn btn-outline" onclick="exportData('alarms')">📥 Export</button>
        </div>
        <div class="filter-bar">
            <div class="search-box"><span>🔍</span><input type="text" placeholder="Search alarms..." onkeyup="searchAlarms(this.value)"></div>
            <select class="filter-select"><option>All Severities</option><option>Critical</option><option>Major</option><option>Minor</option><option>Info</option></select>
            <select class="filter-select"><option>All Functions</option></select>
            <select class="filter-select"><option>All Statuses</option></select>
            <button class="btn btn-outline" onclick="loadAlarms()">🔄 Refresh</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden">
            <table class="data-table">
                <thead><tr><th>Time ↓</th><th>Severity</th><th>Alarm Name</th><th>Function</th><th>Status</th><th>Resource / Details</th><th>Actions</th></tr></thead>
                <tbody id="alarmsBody">${alarms.map(a => `
                    <tr class="alarm-row" data-status="${a.status}" data-name="${a.name.toLowerCase()}">
                        <td style="white-space:nowrap;font-size:12px">${a.time}</td>
                        <td>${severityBadge(a.severity)}</td>
                        <td>${a.name}</td>
                        <td>${a.function}</td>
                        <td>${statusBadge(a.status)}</td>
                        <td><span style="font-family:monospace;font-size:12px">${a.resource}</span><br><span style="font-size:11px;color:var(--text-muted)">${a.details}</span></td>
                        <td>${a.status==='Active'?`<button class="btn btn-sm btn-outline" onclick="ackAlarm(${a.id})">Ack</button>`:'<button class="action-dots">⋯</button>'}</td>
                    </tr>`).join('')}</tbody>
            </table>
            <div class="pagination" style="padding:12px 14px">
                <span class="pagination-info">Showing 1 to ${alarms.length} of ${alarms.length} entries</span>
                <div class="pagination-btns"><button class="page-btn">‹</button><button class="page-btn active">1</button><button class="page-btn">›</button></div>
            </div>
        </div>`;
}

function filterAlarms(status, btn) {
    document.querySelectorAll('.filter-tab').forEach(t=>t.classList.remove('active'));
    if(btn) btn.classList.add('active');
    document.querySelectorAll('.alarm-row').forEach(r => {
        r.style.display = (status==='all' || r.dataset.status===status) ? '' : 'none';
    });
}
function searchAlarms(q) {
    document.querySelectorAll('.alarm-row').forEach(r => {
        r.style.display = r.dataset.name.includes(q.toLowerCase()) ? '' : 'none';
    });
}
async function ackAlarm(id) {
    await api(`/api/alarms/${id}/acknowledge`, {method:'POST'});
    loadAlarms();
}
