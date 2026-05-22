/* Logs Page */
async function loadLogs() {
    const container = document.getElementById('page-logs');
    container.innerHTML = `
        <div class="filter-bar">
            <select class="filter-select" id="logLevel" onchange="fetchLogs()"><option value="">All Levels</option><option>INFO</option><option>WARN</option><option>ERROR</option></select>
            <select class="filter-select" id="logNF" onchange="fetchLogs()"><option value="AMF">AMF</option><option value="SMF">SMF</option><option value="UPF">UPF</option><option value="NRF">NRF</option><option value="AUSF">AUSF</option><option value="UDM">UDM</option><option value="UDR">UDR</option><option value="PCF">PCF</option><option value="SCP">SCP</option><option value="BSF">BSF</option></select>
            <div style="flex:1"></div>
            <button class="btn btn-outline" onclick="exportData('logs')">📥 Export</button>
        </div>
        <div class="filter-bar">
            <div class="search-box" style="max-width:100%"><span>🔍</span><input type="text" placeholder="Search logs..." id="logSearch" onkeyup="fetchLogs()"></div>
        </div>
        <div class="card" style="padding:0;overflow:hidden">
            <table class="data-table">
                <thead><tr><th>Time ↓</th><th>Level</th><th>Function</th><th>Message</th><th>Details</th></tr></thead>
                <tbody id="logsBody"><tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted)">Loading...</td></tr></tbody>
            </table>
            <div class="pagination" style="padding:12px 14px">
                <span class="pagination-info" id="logsInfo">Loading...</span>
                <div class="pagination-btns"><button class="page-btn">‹</button><button class="page-btn active">1</button><button class="page-btn">›</button></div>
            </div>
        </div>`;
    fetchLogs();
}

async function fetchLogs() {
    const nf = document.getElementById('logNF')?.value || 'AMF';
    const level = document.getElementById('logLevel')?.value || '';
    const search = document.getElementById('logSearch')?.value || '';
    const logs = await api(`/api/logs?nf=${nf}&level=${level}&search=${encodeURIComponent(search)}&limit=50`) || [];
    const body = document.getElementById('logsBody');
    if (!body) return;
    if (logs.length === 0) {
        body.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted)">No log entries found</td></tr>';
    } else {
        body.innerHTML = logs.map(l => `
            <tr>
                <td style="white-space:nowrap;font-size:12px">${l.time}</td>
                <td>${levelBadge(l.level)}</td>
                <td>${l.function}</td>
                <td style="max-width:400px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${l.message}</td>
                <td style="font-size:11px;color:var(--text-muted)">-</td>
            </tr>`).join('');
    }
    const info = document.getElementById('logsInfo');
    if (info) info.textContent = `Showing 1 to ${logs.length} of ${logs.length} entries`;
}

function exportData(type) {
    window.open(`/api/export/${type}`, '_blank');
}
