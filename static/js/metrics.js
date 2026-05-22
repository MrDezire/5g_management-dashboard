/* System Metrics Page */
let cpuChart=null, memChart=null, tpChart=null, plChart=null, resChart=null;

async function loadMetrics() {
    const container = document.getElementById('page-metrics');
    const m = await api('/api/metrics') || {cpu:0,memory:0,disk:0,active_ues:0,uptime:'--'};
    const history = await api('/api/metrics/history') || [];

    container.innerHTML = `
        <div class="stat-cards" style="grid-template-columns:repeat(6,1fr)">
            <div class="stat-card"><div class="stat-icon blue">💻</div><div><div class="stat-label">CPU Usage</div><div class="stat-value">${m.cpu}%</div><div class="stat-change down">▼ 2.1% vs last 5 min</div></div></div>
            <div class="stat-card"><div class="stat-icon purple">🧠</div><div><div class="stat-label">Memory Usage</div><div class="stat-value">${m.memory}%</div><div class="stat-change down">▼ 1.3% vs last 5 min</div></div></div>
            <div class="stat-card"><div class="stat-icon green">📡</div><div><div class="stat-label">Throughput</div><div class="stat-value">4.68 Gbps</div><div class="stat-change up">▲ 5.2% vs last 5 min</div></div></div>
            <div class="stat-card"><div class="stat-icon blue">👥</div><div><div class="stat-label">Active UEs</div><div class="stat-value">${m.active_ues}</div><div class="stat-change up">▲ 8.7% vs last 5 min</div></div></div>
            <div class="stat-card"><div class="stat-icon red">📉</div><div><div class="stat-label">Packet Loss</div><div class="stat-value">0.02%</div><div class="stat-change down">▼ 0.01% vs last 5 min</div></div></div>
            <div class="stat-card"><div class="stat-icon green">⏰</div><div><div class="stat-label">Uptime</div><div class="stat-value" style="font-size:16px">${m.uptime||'--'}</div></div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:20px">
            <div class="card"><h3 class="card-title" style="font-size:13px;margin-bottom:12px">CPU Usage (%)</h3><div class="chart-container"><canvas id="cpuChart"></canvas></div></div>
            <div class="card"><h3 class="card-title" style="font-size:13px;margin-bottom:12px">Memory Usage (%)</h3><div class="chart-container"><canvas id="memChart"></canvas></div></div>
            <div class="card">
                <h3 class="card-title" style="font-size:13px;margin-bottom:12px">Resource Usage Distribution</h3>
                <div style="display:flex;align-items:center;gap:20px"><canvas id="resChart" width="140" height="140"></canvas>
                <div style="font-size:12px">
                    <div style="margin:4px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#3b82f6"></span> CPU ${m.cpu}%</div>
                    <div style="margin:4px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#8b5cf6"></span> Memory ${m.memory}%</div>
                    <div style="margin:4px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#f59e0b"></span> Disk ${m.disk}%</div>
                    <div style="margin:4px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#10b981"></span> Network 32.7%</div>
                </div></div>
            </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">
            <div class="card"><h3 class="card-title" style="font-size:13px;margin-bottom:12px">Throughput (Gbps)</h3><div class="chart-container"><canvas id="tpChart"></canvas></div></div>
            <div class="card"><h3 class="card-title" style="font-size:13px;margin-bottom:12px">Packet Loss (%)</h3><div class="chart-container"><canvas id="plChart"></canvas></div></div>
            <div class="card">
                <h3 class="card-title" style="font-size:13px;margin-bottom:12px">Top Network Interfaces</h3>
                <table class="data-table" style="font-size:12px">
                    <thead><tr><th>Interface</th><th>In</th><th>Out</th><th>Util</th></tr></thead>
                    <tbody>
                        <tr><td>eth0</td><td>2.45</td><td>2.23</td><td><div style="width:60px;height:6px;background:#e5e7eb;border-radius:3px"><div style="width:46%;height:100%;background:var(--primary);border-radius:3px"></div></div></td></tr>
                        <tr><td>eth1</td><td>1.32</td><td>1.08</td><td><div style="width:60px;height:6px;background:#e5e7eb;border-radius:3px"><div style="width:32%;height:100%;background:var(--green);border-radius:3px"></div></div></td></tr>
                        <tr><td>ogstun</td><td>0.68</td><td>0.55</td><td><div style="width:60px;height:6px;background:#e5e7eb;border-radius:3px"><div style="width:18%;height:100%;background:#f59e0b;border-radius:3px"></div></div></td></tr>
                    </tbody>
                </table>
            </div>
        </div>`;

    // Render charts
    const labels = history.map(h=>h.timestamp).slice(-20);
    const cpuData = history.map(h=>h.cpu).slice(-20);
    const memData = history.map(h=>h.memory).slice(-20);
    const chartOpts = (color) => ({
        responsive:true, maintainAspectRatio:false,
        plugins:{legend:{display:false}},
        scales:{x:{grid:{display:false},ticks:{font:{size:9}}},y:{beginAtZero:true,max:100,grid:{color:'#f3f4f6'},ticks:{font:{size:10}}}},
        elements:{line:{tension:0.4},point:{radius:0}}
    });

    if(cpuChart) cpuChart.destroy();
    cpuChart = new Chart(document.getElementById('cpuChart'),{type:'line',data:{labels,datasets:[{data:cpuData,borderColor:'#3b82f6',backgroundColor:'#3b82f620',fill:true,borderWidth:2}]},options:chartOpts()});
    if(memChart) memChart.destroy();
    memChart = new Chart(document.getElementById('memChart'),{type:'line',data:{labels,datasets:[{data:memData,borderColor:'#8b5cf6',backgroundColor:'#8b5cf620',fill:true,borderWidth:2}]},options:chartOpts()});

    if(resChart) resChart.destroy();
    resChart = new Chart(document.getElementById('resChart'),{type:'doughnut',data:{labels:['CPU','Memory','Disk','Network','Other'],datasets:[{data:[m.cpu,m.memory,m.disk,32.7,100-m.cpu-m.memory-m.disk-32.7],backgroundColor:['#3b82f6','#8b5cf6','#f59e0b','#10b981','#d1d5db'],borderWidth:0,cutout:'70%'}]},options:{responsive:false,plugins:{legend:{display:false}}}});

    // Throughput & packet loss with sample data
    const tpLabels = labels.length ? labels : ['15:25','15:26','15:27','15:28','15:29','15:30'];
    if(tpChart) tpChart.destroy();
    tpChart = new Chart(document.getElementById('tpChart'),{type:'line',data:{labels:tpLabels,datasets:[{data:[3.2,3.5,4.1,3.8,4.5,4.68],borderColor:'#2563eb',backgroundColor:'#2563eb20',fill:true,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{font:{size:9}}},y:{beginAtZero:true,grid:{color:'#f3f4f6'}}},elements:{line:{tension:0.4},point:{radius:0}}}});
    if(plChart) plChart.destroy();
    plChart = new Chart(document.getElementById('plChart'),{type:'line',data:{labels:tpLabels,datasets:[{data:[0.05,0.03,0.08,0.02,0.01,0.02],borderColor:'#ef4444',backgroundColor:'#ef444420',fill:true,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{font:{size:9}}},y:{beginAtZero:true,grid:{color:'#f3f4f6'}}},elements:{line:{tension:0.4},point:{radius:0}}}});
}
