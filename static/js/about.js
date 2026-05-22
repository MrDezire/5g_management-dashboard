/* About Page */
async function loadAbout() {
    const container = document.getElementById('page-about');
    const info = await api('/api/system-info') || {};

    container.innerHTML = `
        <div class="about-grid">
            <div class="card">
                <h3 class="card-title"><span class="icon">👥</span> Institute & Developers</h3>
                <div class="about-institute" style="margin-top:16px">
                    <div style="display:flex; gap: 20px; align-items:center; margin-bottom:16px;">
                        <div class="about-logo" style="width: 80px; height: 80px;">
                            <img src="/static/images/iiitdm_logo.png" alt="IIITDM" onerror="this.outerHTML='<span style=font-size:24px;font-weight:800;color:var(--primary)>IIITDM</span>'">
                        </div>
                        <div class="about-logo" style="width: 80px; height: 80px;">
                            <img src="/static/images/trigun_logo.png" alt="Trigun" onerror="this.outerHTML='<span style=font-size:16px;font-weight:800;color:var(--primary)>TRIGUN</span>'" style="width:100%; object-fit:contain;">
                        </div>
                    </div>
                    <div>
                        <div class="about-detail"><div class="label">Developed by</div><div class="value">IIITDM Kurnool & HUSENABASHA M S</div></div>
                        <div class="about-detail"><div class="label">Industry Partner</div><div class="value">TRIGUN ROBOTIC SYSTEMS PRIVATE LIMITED</div></div>
                        <div class="about-detail"><div class="label">Department</div><div class="value">Department of Electronics & Communication Engineering</div></div>
                        <div class="about-detail"><div class="label">Institute</div><div class="value">Indian Institute of Information Technology, Design and Manufacturing, Kurnool</div></div>
                    </div>
                </div>
            </div>
            <div class="card">
                <h3 class="card-title"><span class="icon">🖥️</span> System Information</h3>
                <table class="info-table">
                    <tr><td>Product Name</td><td>5G Core Network Manager</td></tr>
                    <tr><td>Version</td><td>${info.version||'v1.0.0'}</td></tr>
                    <tr><td>Build</td><td>${info.build||'2026.05.18.1110'}</td></tr>
                    <tr><td>Release Date</td><td>${info.release_date||'18 May 2026'}</td></tr>
                    <tr><td>Platform</td><td>${info.platform||'Web Application'}</td></tr>
                </table>
            </div>
        </div>
        <div class="card">
            <h3 class="card-title"><span class="icon">🏗️</span> 5G Core Architecture</h3>
            <div class="arch-diagram">
                <div class="arch-section">
                    <div class="arch-section-title">User Equipment (UE)</div>
                    <div class="arch-box" style="border-color:#6b7280">
                        <div style="font-size:24px;margin-bottom:4px">📱 💻</div>
                        <div style="font-size:12px;font-weight:600">Devices</div>
                    </div>
                </div>
                <div class="arch-connector">- - - →</div>
                <div class="arch-section">
                    <div class="arch-section-title">Radio Access Network (RAN)</div>
                    <div class="arch-box" style="border-color:var(--green);background:var(--green-bg)">
                        <div style="font-size:24px;margin-bottom:4px">📡</div>
                        <div style="font-size:12px;font-weight:700">gNB</div>
                        <div style="font-size:10px;color:var(--text-secondary)">(5G Base Station)</div>
                    </div>
                </div>
                <div class="arch-connector">━━━→</div>
                <div class="arch-section">
                    <div class="arch-section-title">5G Core Network</div>
                    <div class="arch-nf-grid">
                        <div class="arch-box primary"><strong>AMF</strong><div style="font-size:9px">(Access & Mobility Management)</div></div>
                        <div class="arch-box primary"><strong>SMF</strong><div style="font-size:9px">(Session Management)</div></div>
                        <div class="arch-box primary"><strong>UDM</strong><div style="font-size:9px">(Unified Data Management)</div></div>
                        <div class="arch-box primary"><strong>UPF</strong><div style="font-size:9px">(User Plane Function)</div></div>
                        <div class="arch-box primary"><strong>PCF</strong><div style="font-size:9px">(Policy Control Function)</div></div>
                        <div class="arch-box primary"><strong>CHF</strong><div style="font-size:9px">(Charging Function)</div></div>
                    </div>
                </div>
                <div class="arch-connector">━━━→</div>
                <div class="arch-section">
                    <div class="arch-section-title">Data Network</div>
                    <div class="arch-box green">
                        <div style="font-size:24px;margin-bottom:4px">🌐</div>
                        <div style="font-size:12px;font-weight:700">Internet /</div>
                        <div style="font-size:11px">External Networks</div>
                    </div>
                </div>
            </div>
        </div>`;
}
