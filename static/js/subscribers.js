/* Subscribers Page */
async function loadSubscribers() {
    const container = document.getElementById('page-subscribers');
    const subs = await api('/api/subscribers') || [];
    const active = subs.filter(s=>s.status==='Active').length;
    const inactive = subs.length - active;

    container.innerHTML = `
        <div class="stat-cards">
            <div class="stat-card"><div class="stat-icon blue">👥</div><div><div class="stat-label">Total Subscribers</div><div class="stat-value">${subs.length.toLocaleString()}</div><div class="stat-change up">▲ 12.5% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon green">👤</div><div><div class="stat-label">Active Subscribers</div><div class="stat-value">${active.toLocaleString()}</div><div class="stat-change up">▲ 8.7% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon red">👤</div><div><div class="stat-label">Inactive Subscribers</div><div class="stat-value">${inactive.toLocaleString()}</div><div class="stat-change down">▼ 3.2% vs last 24h</div></div></div>
            <div class="stat-card"><div class="stat-icon purple">⏱️</div><div><div class="stat-label">Avg. Session Time</div><div class="stat-value">02:14:23</div><div class="stat-change up">▲ 4.6% vs last 24h</div></div></div>
        </div>
        <div class="filter-bar">
            <div class="search-box" style="max-width:350px"><span>🔍</span><input type="text" placeholder="Search subscriber..." onkeyup="searchSubs(this.value)"></div>
            <div style="flex:1"></div>
            <button class="btn btn-outline">🔽 Filter ▾</button>
            <button class="btn btn-primary" onclick="showAddSubModal()">+ Add Subscriber</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden">
            <table class="data-table" id="subsTable">
                <thead><tr><th>SUPI</th><th>Mobile Number</th><th>Status</th><th>Access Type</th><th>Data Used</th><th>Last Active</th><th>Actions</th></tr></thead>
                <tbody>${subs.map(s => `
                    <tr class="sub-row" data-supi="${s.supi}">
                        <td style="font-family:monospace;font-size:12px">${s.supi}</td>
                        <td>${s.mobile||'-'}</td>
                        <td>${statusBadge(s.status)}</td>
                        <td>${s.access_type||'-'}</td>
                        <td>${s.data_used}</td>
                        <td>${s.last_active||'-'}</td>
                        <td><button class="action-dots">⋯</button></td>
                    </tr>`).join('')}</tbody>
            </table>
            <div class="pagination" style="padding:12px 14px">
                <span class="pagination-info">Showing 1 to ${subs.length} of ${subs.length} entries</span>
                <div class="pagination-btns"><button class="page-btn">‹</button><button class="page-btn active">1</button><button class="page-btn">›</button></div>
            </div>
        </div>
        
        <!-- Add Subscriber Modal -->
        <div id="addSubModal" class="modal" style="display:none; position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:100; align-items:center; justify-content:center;">
            <div class="modal-content" style="background:var(--bg-card); padding:24px; border-radius:var(--radius); width:400px; max-width:90%;">
                <h3 style="margin-top:0;">Add Subscriber</h3>
                <div style="margin-bottom:12px;">
                    <label style="display:block; font-size:12px; margin-bottom:4px;">IMSI</label>
                    <input type="text" id="subImsi" placeholder="001010000000001" style="width:100%; padding:8px; border:1px solid var(--border); border-radius:4px; background:var(--bg); color:var(--text);">
                </div>
                <div style="margin-bottom:12px;">
                    <label style="display:block; font-size:12px; margin-bottom:4px;">Security K</label>
                    <input type="text" id="subK" value="465B5CE8B199B49FAA5F0A2EE238A6BC" style="width:100%; padding:8px; border:1px solid var(--border); border-radius:4px; background:var(--bg); color:var(--text);">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:12px; margin-bottom:4px;">Security OPC</label>
                    <input type="text" id="subOpc" value="E8ED289DEBA952E4283B54E88E6183CA" style="width:100%; padding:8px; border:1px solid var(--border); border-radius:4px; background:var(--bg); color:var(--text);">
                </div>
                <div style="display:flex; justify-content:flex-end; gap:8px;">
                    <button class="btn btn-outline" onclick="document.getElementById('addSubModal').style.display='none'">Cancel</button>
                    <button class="btn btn-primary" onclick="submitSubscriber()">Save</button>
                </div>
            </div>
        </div>`;
}

function showAddSubModal() {
    document.getElementById('addSubModal').style.display = 'flex';
}

async function submitSubscriber() {
    const imsi = document.getElementById('subImsi').value;
    const k = document.getElementById('subK').value;
    const opc = document.getElementById('subOpc').value;
    if (!imsi) return alert("IMSI required");
    
    try {
        const res = await fetch('/api/subscribers', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({imsi, k, opc})
        });
        if (res.ok) {
            document.getElementById('addSubModal').style.display = 'none';
            loadSubscribers();
        } else {
            alert("Failed to add subscriber");
        }
    } catch (e) {
        alert("Error adding subscriber: " + e);
    }
}
function searchSubs(q) {
    document.querySelectorAll('.sub-row').forEach(r => {
        r.style.display = r.dataset.supi.includes(q) ? '' : 'none';
    });
}
