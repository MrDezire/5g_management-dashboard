/* Network Functions Page */
async function loadNetworkFunctions() {
    const container = document.getElementById('page-network-functions');
    const nfs = await api('/api/nf/status') || [];
    const running = nfs.filter(n=>n.running).length;
    const stopped = nfs.length - running;

    container.innerHTML = `
        <div class="filter-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" onclick="filterNFs('all',this)">All Functions <span class="count">${nfs.length}</span></button>
                <button class="filter-tab" onclick="filterNFs('running',this)">Running <span class="count">${running}</span></button>
                <button class="filter-tab" onclick="filterNFs('stopped',this)">Stopped <span class="count">${stopped}</span></button>
            </div>
            <div class="search-box"><span>🔍</span><input type="text" placeholder="Search functions..." onkeyup="searchNFs(this.value)"></div>
            <select class="filter-select"><option>All Types</option></select>
            <button class="btn btn-primary" onclick="dashAction('start-all')">+ Add Function</button>
        </div>
        <div class="card" style="padding:0;overflow:hidden">
            <table class="data-table" id="nfTable">
                <thead><tr>
                    <th>Function Name</th><th>Type</th><th>IP Address</th><th>Uptime</th><th>Actions</th>
                </tr></thead>
                <tbody>${nfs.map(nf => `
                    <tr class="nf-row" data-status="${nf.running?'running':'stopped'}" data-name="${nf.name.toLowerCase()}">
                        <td><div class="nf-icon-cell">${nfIcon(nf.name,32)}<div><strong>${nf.name}</strong><br><span style="font-size:11px;color:var(--text-secondary)">${nf.full_name}</span></div></div></td>
                        <td>${statusBadge(nf.status)}</td>
                        <td style="font-family:monospace">${nf.ip}</td>
                        <td>${nf.uptime}</td>
                        <td>
                            <button class="btn btn-sm btn-success" onclick="nfAction('${nf.id}','start')">Start</button>
                            <button class="btn btn-sm btn-danger" onclick="nfAction('${nf.id}','stop')">Stop</button>
                            <button class="btn btn-sm btn-outline" onclick="nfAction('${nf.id}','restart')">Restart</button>
                        </td>
                    </tr>
                `).join('')}</tbody>
            </table>
            <div class="pagination" style="padding:12px 14px">
                <span class="pagination-info">Showing 1 to ${nfs.length} of ${nfs.length} entries</span>
                <div class="pagination-btns"><button class="page-btn">‹</button><button class="page-btn active">1</button><button class="page-btn">›</button></div>
            </div>
        </div>`;
}

function filterNFs(type, btn) {
    document.querySelectorAll('.filter-tab').forEach(t=>t.classList.remove('active'));
    if(btn) btn.classList.add('active');
    document.querySelectorAll('.nf-row').forEach(r => {
        if(type==='all') r.style.display='';
        else r.style.display = r.dataset.status===type ? '' : 'none';
    });
}
function searchNFs(q) {
    document.querySelectorAll('.nf-row').forEach(r => {
        r.style.display = r.dataset.name.includes(q.toLowerCase()) ? '' : 'none';
    });
}
async function nfAction(id, action) {
    const res = await api(`/api/nf/${id}/${action}`, {method:'POST'});
    if(res) setTimeout(()=>loadNetworkFunctions(), 500);
}
