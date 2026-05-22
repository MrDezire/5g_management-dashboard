/* Data Sessions Page */
async function loadSessions() {
    const container = document.getElementById('page-sessions');
    const sessions = await api('/api/sessions') || [];
    const active = sessions.filter(s=>s.status==='Active').length;

    container.innerHTML = `
        <div class="stat-cards">
            <div class="stat-card"><div class="stat-icon blue">📡</div><div><div class="stat-label">Total Sessions</div><div class="stat-value">${sessions.length.toLocaleString()}</div><div class="stat-change up">▲ 12.5% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon green">👤</div><div><div class="stat-label">Active Sessions</div><div class="stat-value">${active}</div><div class="stat-change up">▲ 8.2% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon orange">⏱️</div><div><div class="stat-label">Avg. Session Duration</div><div class="stat-value">01:45:12</div><div class="stat-change up">▲ 6.1% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon purple">💾</div><div><div class="stat-label">Total Data Volume</div><div class="stat-value">${(sessions.length * 0.45).toFixed(2)} GB</div><div class="stat-change up">▲ 9.3% vs last 24h</div></div></div>
        </div>
        <div class="filter-bar">
            <div class="search-box" style="max-width:300px"><span>🔍</span><input type="text" placeholder="Search sessions..."></div>
            <button class="btn btn-outline">🔽 Filter ▾</button>
            <select class="filter-select"><option>Access Type: All</option></select>
            <select class="filter-select"><option>Status: All</option></select>
            <select class="filter-select"><option>DNN: All</option></select>
            <button class="btn btn-outline" onclick="loadSessions()">🔄 Refresh</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden">
            <table class="data-table">
                <thead><tr><th>Session ID</th><th>SUPI</th><th>DNN</th><th>Status</th><th>Data Usage</th><th>Duration</th><th>Start Time</th><th>Actions</th></tr></thead>
                <tbody>${sessions.map(s => `
                    <tr>
                        <td style="font-family:monospace">${s.session_id}</td>
                        <td style="font-family:monospace;font-size:12px">${s.supi}</td>
                        <td>${s.dnn}</td>
                        <td>${statusBadge(s.status)}</td>
                        <td>${s.data_usage}</td>
                        <td>${s.duration}</td>
                        <td>${s.start_time}</td>
                        <td><button class="action-dots">⋯</button></td>
                    </tr>`).join('')}</tbody>
            </table>
            <div class="pagination" style="padding:12px 14px">
                <span class="pagination-info">Showing 1 to ${sessions.length} of ${sessions.length} entries</span>
                <div class="pagination-btns"><button class="page-btn">‹</button><button class="page-btn active">1</button><button class="page-btn">›</button></div>
            </div>
        </div>`;
}
