/* Dashboard Page */
let healthChart = null, trafficChart = null;

async function loadDashboard() {
    const container = document.getElementById('page-dashboard');
    const [nfData, metricsData, metricsHistory] = await Promise.all([
        api('/api/nf/status'),
        api('/api/metrics'),
        api('/api/metrics/history')
    ]);
    const nfs = nfData || [];
    const hist = metricsHistory || [];
    const m = metricsData || {cpu:0,memory:0,active_ues:0,sessions:0,latency_ms:0,packet_loss_pct:0,rx_bytes:0,tx_bytes:0,uptime:'--'};
    const running = nfs.filter(n => n.running).length;
    const stopped = nfs.length - running;
    const healthPct = nfs.length ? ((running/nfs.length)*100).toFixed(1) : 0;
    
    // Calculate real changes
    let ues_chg=0, sess_chg=0, tp_chg=0, lat_chg=0, pl_chg=0;
    if (hist.length > 0) {
        const first = hist[0];
        const safePct = (newVal, oldVal) => oldVal ? (((newVal - oldVal)/oldVal)*100).toFixed(1) : 0;
        ues_chg = safePct(m.active_ues, first.active_ues);
        sess_chg = safePct(m.sessions, first.sessions);
        tp_chg = safePct(m.rx_bytes + m.tx_bytes, first.rx_bytes + first.tx_bytes);
        lat_chg = safePct(m.latency_ms, first.latency_ms);
        pl_chg = safePct(m.packet_loss_pct, first.packet_loss_pct);
    }
    const fmtChg = (v) => { const num=parseFloat(v); return num>0 ? `<span style="color:var(--green)">▲ ${num}%</span>` : num<0 ? `<span style="color:var(--red)">▼ ${Math.abs(num)}%</span>` : `<span style="color:var(--text-muted)">- 0%</span>`; };

    container.innerHTML = `
        <!-- Quick Actions -->
        <div class="quick-actions">
            <div class="action-btn" onclick="dashAction('start-all')">
                <div class="action-icon start">▶</div>
                <div class="action-text"><h3 style="color:var(--green)">START ALL</h3><p>Start all network functions</p></div>
                <span class="action-arrow">→</span>
            </div>
            <div class="action-btn" onclick="dashAction('stop-all')">
                <div class="action-icon stop">⏹</div>
                <div class="action-text"><h3 style="color:var(--red)">STOP ALL</h3><p>Stop all network functions</p></div>
                <span class="action-arrow">→</span>
            </div>
            <div class="action-btn" onclick="dashAction('restart-all')">
                <div class="action-icon restart">↻</div>
                <div class="action-text"><h3 style="color:var(--primary)">RESTART ALL</h3><p>Restart all network functions</p></div>
                <span class="action-arrow">→</span>
            </div>
        </div>

        <div class="dashboard-grid">
            <div class="dashboard-main">
                <!-- Core NF Grid -->
                <div class="section-header">
                    <h2 class="section-title">CORE NETWORK FUNCTIONS</h2>
                    <button class="btn btn-outline btn-sm" onclick="navigateTo('network-functions')" style="border-radius:20px;padding:4px 16px;color:var(--primary);font-weight:600">View All</button>
                </div>
                <div class="nf-grid">${nfs.map(nf => {
                    const color = NF_COLORS[nf.name] || '#1a3bc2';
                    return `
                    <div class="nf-card" onclick="navigateTo('network-functions')">
                        <div class="nf-card-header">
                            <div class="nf-card-icon" style="background:${color};color:white">
                                <span style="font-size:18px">${NF_ICONS[nf.name]||'⚡'}</span>
                            </div>
                            <div style="flex:1">
                                <div class="nf-card-name">${nf.name}</div>
                                <div class="nf-card-desc">${nf.full_name}</div>
                            </div>
                        </div>
                        <div class="nf-card-status" style="color:${nf.running?'var(--green)':'var(--red)'}">
                            <span style="font-size:8px">●</span> ${nf.status}
                        </div>
                        <div class="nf-card-dot" style="background:${nf.running?'var(--green)':'var(--red)'}"></div>
                    </div>`;
                }).join('')}</div>

                <!-- Bottom 4-column section -->
                <div class="dash-bottom-grid">
                    <!-- Network Health Donut -->
                    <div class="card">
                        <h3 class="card-title" style="font-size:12px;font-weight:700;margin-bottom:24px;text-transform:uppercase">NETWORK HEALTH</h3>
                        <div style="display:flex;align-items:center;justify-content:center;gap:24px">
                            <div style="position:relative;width:120px;height:120px;flex-shrink:0">
                                <canvas id="healthChart" width="120" height="120"></canvas>
                                <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center">
                                    <div style="font-size:24px;font-weight:800;color:var(--text)">${healthPct}%</div>
                                    <div style="font-size:11px;color:var(--green);font-weight:600;margin-top:2px">Healthy</div>
                                </div>
                            </div>
                            <div style="font-size:11px;width:100%">
                                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                                    <div style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:var(--green)"></span><span>Running</span></div>
                                    <strong>${running} (${healthPct}%)</strong>
                                </div>
                                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                                    <div style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:var(--red)"></span><span>Stopped</span></div>
                                    <strong>${stopped} (${(100-healthPct).toFixed(1)}%)</strong>
                                </div>
                                <div style="display:flex;align-items:center;justify-content:space-between">
                                    <div style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:#d1d5db"></span><span>Other</span></div>
                                    <strong>0 (0%)</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Traffic Overview -->
                    <div class="card">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                            <h3 class="card-title" style="font-size:12px;font-weight:700">TRAFFIC OVERVIEW <span style="font-size:9px;color:var(--text-muted);font-weight:400;margin-left:4px">(24H)</span></h3>
                        </div>
                        <div style="display:flex;gap:12px;margin-bottom:12px;font-size:10px">
                            <div><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--green);margin-right:4px"></span>Uplink<br><strong style="margin-left:10px">1.23 Gbps</strong></div>
                            <div><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--blue);margin-right:4px"></span>Downlink<br><strong style="margin-left:10px">3.45 Gbps</strong></div>
                            <div><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#8b5cf6;margin-right:4px"></span>Total<br><strong style="margin-left:10px">4.68 Gbps</strong></div>
                        </div>
                        <div style="height:120px;width:100%"><canvas id="trafficChart"></canvas></div>
                    </div>

                    <!-- Recent AMF Logs -->
                    <div class="card">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                            <h3 class="card-title" style="font-size:12px;font-weight:700">RECENT AMF LOGS</h3>
                            <a class="section-link" onclick="navigateTo('logs')" style="font-size:10px">View All Logs</a>
                        </div>
                        <div id="dashLogs" style="font-size:10px;line-height:1.4"></div>
                    </div>

                    <!-- Recent Alerts -->
                    <div class="card">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                            <h3 class="card-title" style="font-size:12px;font-weight:700">RECENT ALERTS</h3>
                            <a class="section-link" onclick="navigateTo('alarms')" style="font-size:10px">View All</a>
                        </div>
                        <div id="dashAlerts" style="font-size:10px"></div>
                        <div style="margin-top:12px;font-size:11px;color:var(--primary);cursor:pointer;font-weight:600" onclick="navigateTo('alarms')">+5 more alerts</div>
                    </div>
                </div>

                <!-- Bottom Stats Bar -->
                <div class="bottom-stats">
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon green">👤</div>
                        <div>
                            <div class="bs-label">LIVE UEs</div>
                            <div class="bs-value">${m.active_ues||0} <span class="bs-change" style="margin-left:8px">${fmtChg(ues_chg)}</span></div>
                        </div>
                    </div>
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon blue">⚄</div>
                        <div>
                            <div class="bs-label">SESSIONS</div>
                            <div class="bs-value">${m.sessions||0} <span class="bs-change" style="margin-left:8px">${fmtChg(sess_chg)}</span></div>
                        </div>
                    </div>
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon blue">📶</div>
                        <div>
                            <div class="bs-label">DATA TX/RX</div>
                            <div class="bs-value">${((m.rx_bytes+m.tx_bytes)/1024/1024/1024).toFixed(2)} GB <span class="bs-change" style="margin-left:8px">${fmtChg(tp_chg)}</span></div>
                        </div>
                    </div>
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon purple">⏱</div>
                        <div>
                            <div class="bs-label">LATENCY</div>
                            <div class="bs-value">${m.latency_ms||0} ms <span class="bs-change" style="margin-left:8px">${fmtChg(lat_chg)}</span></div>
                        </div>
                    </div>
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon red">◴</div>
                        <div>
                            <div class="bs-label">PACKET LOSS</div>
                            <div class="bs-value">${m.packet_loss_pct||0}% <span class="bs-change" style="margin-left:8px">${fmtChg(pl_chg)}</span></div>
                        </div>
                    </div>
                    <div class="bottom-stat">
                        <div class="bs-icon glass-icon green">🕒</div>
                        <div>
                            <div class="bs-label">UPTIME</div>
                            <div class="bs-value" style="font-size:14px">${m.uptime}</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Dashboard Right Sidebar -->
            <div class="dashboard-sidebar">
                <!-- Network Overview (dark blue card) -->
                <div class="network-overview" style="background:linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%);">
                    <h3 style="font-size:11px;text-transform:uppercase;margin-bottom:20px;font-weight:600;color:rgba(255,255,255,0.9)">NETWORK OVERVIEW <span style="display:flex;align-items:center;gap:4px;background:rgba(255,255,255,0.1);padding:2px 8px;border-radius:12px;font-size:9px"><span class="live-dot" style="width:6px;height:6px;background:#4ade80"></span>Live</span></h3>
                    <div class="overview-icons" style="margin-bottom:24px">
                        <div class="overview-stat">
                            <div class="ov-icon" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:white;border-radius:50%;width:48px;height:48px;font-size:20px;margin-bottom:8px">⬡</div>
                            <span class="ov-num" style="font-size:24px">${nfs.length}</span>
                            <span class="ov-label" style="font-size:10px;opacity:0.8">Total Functions</span>
                        </div>
                        <div class="overview-stat">
                            <div class="ov-icon" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:white;border-radius:50%;width:48px;height:48px;font-size:20px;margin-bottom:8px">∿</div>
                            <span class="ov-num" style="font-size:24px">${running}</span>
                            <span class="ov-label" style="font-size:10px;opacity:0.8">Running</span>
                        </div>
                        <div class="overview-stat">
                            <div class="ov-icon" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:white;border-radius:50%;width:48px;height:48px;font-size:20px;margin-bottom:8px">⏹</div>
                            <span class="ov-num" style="font-size:24px">${stopped}</span>
                            <span class="ov-label" style="font-size:10px;opacity:0.8">Stopped</span>
                        </div>
                    </div>
                    <div style="height:60px;margin-top:auto;position:relative;opacity:0.5;margin:-20px;margin-top:20px">
                        <svg width="100%" height="100%" viewBox="0 0 280 60" preserveAspectRatio="none">
                            <path d="M0,45 Q30,20 60,35 Q90,50 120,30 Q150,10 180,35 Q210,60 240,40 Q260,25 280,45 L280,60 L0,60 Z" fill="rgba(255,255,255,0.05)"/>
                            <path d="M0,45 Q30,20 60,35 Q90,50 120,30 Q150,10 180,35 Q210,60 240,40 Q260,25 280,45" fill="none" stroke="rgba(147,197,253,0.4)" stroke-width="1.5"/>
                            <path d="M0,35 Q40,15 80,40 Q120,65 160,35 Q200,5 240,30 Q260,45 280,25" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1"/>
                        </svg>
                    </div>
                </div>

                <!-- System Metrics Sidebar Card -->
                <div class="metrics-side-card" style="margin-top:20px">
                    <h3 style="font-size:11px;text-transform:uppercase;margin-bottom:16px;color:var(--text)">SYSTEM METRICS <span style="font-size:9px;color:var(--green);font-weight:600;display:flex;align-items:center;gap:4px">Live <span style="font-size:8px">▼</span></span></h3>
                    
                    <div class="metric-row">
                        <div class="mr-icon" style="background:var(--primary);color:white">⚙</div>
                        <div class="mr-info">
                            <div class="mr-label">CPU Usage</div>
                            <div class="mr-value">${m.cpu}%</div>
                        </div>
                        <div class="mr-spark"><canvas id="sparkCpu"></canvas></div>
                    </div>
                    <div class="metric-row">
                        <div class="mr-icon" style="background:#8b5cf6;color:white">▦</div>
                        <div class="mr-info">
                            <div class="mr-label">Memory Usage</div>
                            <div class="mr-value">${m.memory}%</div>
                        </div>
                        <div class="mr-spark"><canvas id="sparkMem"></canvas></div>
                    </div>
                    <div class="metric-row">
                        <div class="mr-icon" style="background:var(--green);color:white">👤</div>
                        <div class="mr-info">
                            <div class="mr-label">Active UEs</div>
                            <div class="mr-value">${m.active_ues||128}</div>
                        </div>
                        <div class="mr-spark"><canvas id="sparkUes"></canvas></div>
                    </div>
                    <div class="metric-row" style="border-bottom:none">
                        <div class="mr-icon" style="background:var(--primary);color:white">⥂</div>
                        <div class="mr-info">
                            <div class="mr-label">Throughput</div>
                            <div class="mr-value">4.68 Gbps</div>
                        </div>
                        <div class="mr-spark"><canvas id="sparkTp"></canvas></div>
                    </div>
                </div>
            </div>
        </div>
    `;

    renderHealthChart(running, stopped);
    renderTrafficChart(hist);
    renderSparklines(hist);
    loadDashLogs();
    loadDashAlerts();
}

function renderHealthChart(running, stopped) {
    const ctx = document.getElementById('healthChart');
    if (!ctx) return;
    if (healthChart) healthChart.destroy();
    healthChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Running', 'Stopped', 'Other'],
            datasets: [{ data: [running, stopped, 0], backgroundColor: ['#16a34a', '#dc2626', '#d1d5db'], borderWidth: 0, cutout: '80%', circumference: 180, rotation: -90 }]
        },
        options: { responsive: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, animation: { animateRotate: true, duration: 800 } }
    });
}

function renderTrafficChart(hist) {
    const ctx = document.getElementById('trafficChart');
    if (!ctx) return;
    if (trafficChart) trafficChart.destroy();
    
    // We'll use the history array or generate one if it's empty
    let labels = [], rxData = [], txData = [], totalData = [];
    if (hist && hist.length > 0) {
        labels = hist.map(h => h.timestamp.substring(0, 5));
        rxData = hist.map(h => h.rx_bytes / 1024 / 1024);
        txData = hist.map(h => h.tx_bytes / 1024 / 1024);
        totalData = hist.map(h => (h.rx_bytes + h.tx_bytes) / 1024 / 1024);
    } else {
        labels = ['00:00','04:00','08:00','12:00','16:00','20:00','24:00'];
        rxData = [0.4, 0.8, 1.2, 1.0, 1.8, 1.4, 2.0];
        txData = [1.2, 1.6, 2.5, 2.1, 3.2, 2.8, 4.0];
        totalData = [1.6, 2.4, 3.7, 3.1, 5.0, 4.2, 6.0];
    }

    trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Uplink',   data: rxData, borderColor: '#16a34a', backgroundColor: 'rgba(22, 163, 74, 0.1)', borderWidth: 2, tension: 0.4, pointRadius: 0, fill: true },
                { label: 'Downlink', data: txData, borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderWidth: 2, tension: 0.4, pointRadius: 0, fill: true },
                { label: 'Total',    data: totalData, borderColor: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderWidth: 2, tension: 0.4, pointRadius: 0, fill: true },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { font: { size: 9 }, color: '#9ca3af', maxTicksLimit: 7 } },
                y: { beginAtZero: true, grid: { color: '#f3f4f6' }, ticks: { font: { size: 9 }, color: '#9ca3af', callback: v => v + ' MB' } }
            }
        }
    });
}

function renderSparklines(hist) {
    const getHist = (key, fallback) => {
        if (hist && hist.length > 0) return hist.map(h => h[key] || 0);
        return Array.from({length:10},()=>Math.random()*10+5);
    };
    
    const opts = (color, dataArr) => ({
        type: 'line',
        data: { labels: dataArr.map((_, i) => i), datasets: [{ data: dataArr, borderColor: color, borderWidth: 1.5, tension: 0.4, pointRadius: 0, fill: false }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false, min: 0 } } }
    });
    
    const c1=document.getElementById('sparkCpu'); if(c1) new Chart(c1, opts('#3b82f6', getHist('cpu')));
    const c2=document.getElementById('sparkMem'); if(c2) new Chart(c2, opts('#8b5cf6', getHist('memory')));
    const c3=document.getElementById('sparkUes'); if(c3) new Chart(c3, opts('#16a34a', getHist('active_ues')));
    const c4=document.getElementById('sparkTp'); if(c4) new Chart(c4, opts('#3b82f6', getHist('rx_bytes')));
}

async function loadDashLogs() {
    const logs = await api('/api/logs?nf=AMF&limit=5');
    const el = document.getElementById('dashLogs');
    if (!el || !logs) return;
    el.innerHTML = (logs || []).slice(-5).map(l =>
        `<div style="padding:6px 0;border-bottom:1px solid #f3f4f6;display:flex;align-items:center;gap:12px">
            <span style="color:var(--text-muted);min-width:46px;font-family:monospace">${l.time ? l.time.split(' ').pop().substring(0,8) : ''}</span>
            <span style="color:var(--blue);font-weight:700">${l.level}</span>
            <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text)">${l.message}</span>
        </div>`
    ).join('') || '<div style="color:var(--text-muted);padding:12px;text-align:center">No logs available</div>';
}

async function loadDashAlerts() {
    const alarms = await api('/api/alarms');
    const el = document.getElementById('dashAlerts');
    if (!el || !alarms) return;
    el.innerHTML = (alarms || []).slice(0, 3).map(a => {
        const isCrit = a.severity==='Critical';
        const isWarn = a.severity==='Major' || a.severity==='Minor';
        const color = isCrit ? 'var(--red)' : isWarn ? 'var(--orange)' : 'var(--blue)';
        const icon = isCrit ? '⨂' : isWarn ? '⚠' : 'ℹ';
        return `<div style="padding:6px 0;border-bottom:1px solid #f3f4f6;display:flex;align-items:start;gap:12px">
            <span style="color:${color};font-size:16px;font-weight:800;margin-top:2px">${icon}</span>
            <div style="flex:1">
                <div style="font-size:11px;font-weight:700;color:var(--text)">${a.name}</div>
                <div style="font-size:10px;color:var(--text-muted);margin-top:2px">${a.details}</div>
            </div>
            <span style="font-size:10px;color:var(--text-muted);white-space:nowrap">${a.time.split(' ').pop().substring(0,5)}</span>
        </div>`;
    }).join('') || '<div style="color:var(--text-muted);padding:12px;text-align:center">No alerts</div>';
}

async function dashAction(action) {
    if (!confirm(`Are you sure you want to ${action.replace(/-/g,' ')}?`)) return;
    await api(`/api/nf/${action}`, { method: 'POST' });
    setTimeout(() => loadDashboard(), 2000);
}
