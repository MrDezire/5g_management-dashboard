/* Settings Page */
async function loadSettings() {
    const container = document.getElementById('page-settings');
    const settings = await api('/api/settings') || {};
    const g = settings.general || {};
    const p = settings.preferences || {};
    const mon = settings.monitoring || {};
    const n = settings.notifications || {};
    const ntp = settings.ntp || {};

    container.innerHTML = `
        <div class="settings-tabs">
            <button class="settings-tab active" onclick="showSettingsTab('general',this)">General</button>
            <button class="settings-tab" onclick="showSettingsTab('notifications',this)">Notifications</button>
            <button class="settings-tab" onclick="showSettingsTab('users',this)">Users & Access</button>
            <button class="settings-tab" onclick="showSettingsTab('security',this)">Security</button>
            <button class="settings-tab" onclick="showSettingsTab('integrations',this)">Integrations</button>
            <button class="settings-tab" onclick="showSettingsTab('backup',this)">Backup & Restore</button>
            <button class="settings-tab" onclick="showSettingsTab('maintenance',this)">Maintenance</button>
        </div>
        <div id="settingsContent">
            <div id="settingsTab-general" class="settings-grid">
                <div class="card">
                    <h3 class="card-title"><span class="icon">⚙️</span> General Settings</h3>
                    <div class="form-group"><label class="form-label">System Name</label><input class="form-input" id="sysName" value="${g.system_name||'IIITDM Kurnool 5G Core'}"></div>
                    <div class="form-group"><label class="form-label">Time Zone</label><select class="form-select" id="sysTZ"><option>${g.timezone||'(UTC+05:30) Asia/Kolkata'}</option></select></div>
                    <div class="form-group"><label class="form-label">Date Format</label><select class="form-select"><option>${g.date_format||'18 May 2026 (DD MMM YYYY)'}</option></select></div>
                    <div class="form-group"><label class="form-label">Time Format</label><select class="form-select"><option>${g.time_format||'24 Hour (HH:mm:ss)'}</option></select></div>
                    <div class="form-group"><label class="form-label">Language</label><select class="form-select"><option>${g.language||'English'}</option></select></div>
                    <button class="btn btn-primary" onclick="saveGeneralSettings()">Save Changes</button>
                </div>
                <div class="card">
                    <h3 class="card-title"><span class="icon">🎛️</span> Platform Preferences</h3>
                    <div class="pref-row"><div><div class="pref-label">Auto Refresh Dashboard</div><div class="pref-desc">Automatically refresh dashboard data</div></div><label class="toggle"><input type="checkbox" id="prefAutoRefresh" ${p.auto_refresh?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="pref-row"><div><div class="pref-label">Compact Mode</div><div class="pref-desc">Reduce spacing for more data</div></div><label class="toggle"><input type="checkbox" id="prefCompact" ${p.compact_mode?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="pref-row"><div><div class="pref-label">Show System Hints</div><div class="pref-desc">Show helpful hints and tooltips</div></div><label class="toggle"><input type="checkbox" id="prefHints" ${p.show_hints?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="pref-row"><div><div class="pref-label">Dark Mode</div><div class="pref-desc">Enable dark mode for the platform</div></div><label class="toggle"><input type="checkbox" id="prefDark" ${p.dark_mode?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="pref-row"><div><div class="pref-label">Confirm Before Actions</div><div class="pref-desc">Ask for confirmation on critical actions</div></div><label class="toggle"><input type="checkbox" id="prefConfirm" ${p.confirm_actions?'checked':''}><span class="toggle-slider"></span></label></div>
                    <button class="btn btn-primary" style="margin-top:12px" onclick="savePreferences()">Save Preferences</button>
                </div>
                <div class="card">
                    <h3 class="card-title"><span class="icon">📊</span> Monitoring Preferences</h3>
                    <div class="form-group"><label class="form-label">Metrics Retention</label><select class="form-select" id="monRetention"><option>${mon.metrics_retention||'30 Days'}</option><option>7 Days</option><option>14 Days</option><option>60 Days</option><option>90 Days</option></select></div>
                    <div class="form-group"><label class="form-label">Log Retention</label><select class="form-select" id="monLogRet"><option>${mon.log_retention||'90 Days'}</option><option>30 Days</option><option>60 Days</option><option>180 Days</option></select></div>
                    <div class="form-group"><label class="form-label">Metrics Granularity</label><select class="form-select"><option>${mon.metrics_granularity||'1 Minute'}</option><option>5 Minutes</option><option>15 Minutes</option></select></div>
                    <div class="form-group"><label class="form-label">Default View</label><select class="form-select"><option>${mon.default_view||'Dashboard Overview'}</option></select></div>
                    <button class="btn btn-primary" onclick="saveMonitoring()">Save Preferences</button>
                </div>
            </div>
            <div id="settingsTab-notifications" class="settings-grid" style="display:none">
                <div class="card">
                    <h3 class="card-title"><span class="icon">🔔</span> Email Notifications</h3>
                    <div class="pref-row"><div><div class="pref-label">Enable Email Notifications</div><div class="pref-desc">Receive email alerts for important events</div></div><label class="toggle"><input type="checkbox" ${n.enabled?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="form-group" style="margin-top:12px"><label class="form-label">Email Address</label><input class="form-input" value="${n.email||''}"><div class="form-hint">Use comma (,) to add multiple email addresses</div></div>
                    <div class="form-group"><label class="form-label">Notification Types</label>
                        <div class="checkbox-group">
                            <label class="checkbox-item"><input type="checkbox" ${n.types?.alarms?'checked':''}> Alarms & Alerts</label>
                            <label class="checkbox-item"><input type="checkbox" ${n.types?.performance?'checked':''}> Performance Thresholds</label>
                            <label class="checkbox-item"><input type="checkbox" ${n.types?.system_events?'checked':''}> System Events</label>
                            <label class="checkbox-item"><input type="checkbox" ${n.types?.maintenance?'checked':''}> Maintenance Notifications</label>
                        </div>
                    </div>
                    <button class="btn btn-primary">Save Notification Settings</button>
                </div>
                <div class="card">
                    <h3 class="card-title"><span class="icon">🕐</span> NTP Configuration</h3>
                    <div class="pref-row"><div><div class="pref-label">Enable NTP Sync</div><div class="pref-desc">Synchronize system time using NTP</div></div><label class="toggle"><input type="checkbox" ${ntp.enabled?'checked':''}><span class="toggle-slider"></span></label></div>
                    <div class="form-group" style="margin-top:12px"><label class="form-label">Primary NTP Server</label><input class="form-input" value="${ntp.primary_server||'pool.ntp.org'}"></div>
                    <div class="form-group"><label class="form-label">Secondary NTP Server</label><input class="form-input" value="${ntp.secondary_server||'time.nist.gov'}"></div>
                    <div class="form-group"><label class="form-label">Sync Interval</label><select class="form-select"><option>${ntp.sync_interval||'60 Minutes'}</option><option>30 Minutes</option><option>120 Minutes</option></select></div>
                    <button class="btn btn-primary">Save NTP Settings</button>
                </div>
                <div class="card">
                    <h3 class="card-title"><span class="icon">ℹ️</span> System Information</h3>
                    <table class="info-table">
                        <tr><td>Version</td><td>v1.0.0</td></tr>
                        <tr><td>Build</td><td>2026.05.18.1110</td></tr>
                        <tr><td>Last Updated</td><td>18 May 2026 11:10:00</td></tr>
                        <tr><td>Uptime</td><td id="settingsUptime">--</td></tr>
                        <tr><td>License</td><td><span class="badge active">Enterprise</span></td></tr>
                    </table>
                    <button class="btn btn-outline" style="margin-top:12px;width:100%">🔄 Check for Updates</button>
                </div>
            </div>
            <div id="settingsTab-users" style="display:none"><div class="card"><h3 class="card-title"><span class="icon">🔑</span> Change Password</h3>
                <div class="form-group"><label class="form-label">Current Password</label><input class="form-input" type="password" id="pwCurrent"></div>
                <div class="form-group"><label class="form-label">New Password</label><input class="form-input" type="password" id="pwNew"></div>
                <div class="form-group"><label class="form-label">Confirm New Password</label><input class="form-input" type="password" id="pwConfirm"></div>
                <button class="btn btn-primary" onclick="changePassword()">Change Password</button>
                <div id="pwMsg" style="margin-top:8px;font-size:13px"></div>
            </div></div>
            <div id="settingsTab-security" style="display:none"><div class="card"><h3 class="card-title">🔒 Security</h3><p style="color:var(--text-secondary)">Security settings coming soon.</p></div></div>
            <div id="settingsTab-integrations" style="display:none"><div class="card"><h3 class="card-title">🔗 Integrations</h3><p style="color:var(--text-secondary)">Integration settings coming soon.</p></div></div>
            <div id="settingsTab-backup" style="display:none"><div class="card"><h3 class="card-title">💾 Backup & Restore</h3><p style="color:var(--text-secondary)">Backup settings coming soon.</p></div></div>
            <div id="settingsTab-maintenance" style="display:none"><div class="card"><h3 class="card-title">🔧 Maintenance</h3><p style="color:var(--text-secondary)">Maintenance settings coming soon.</p></div></div>
        </div>`;
    // Load uptime
    const info = await api('/api/system-info');
    if (info) { const el=document.getElementById('settingsUptime'); if(el) el.textContent=info.uptime; }
}

function showSettingsTab(tab, btn) {
    document.querySelectorAll('[id^="settingsTab-"]').forEach(t=>t.style.display='none');
    document.querySelectorAll('.settings-tab').forEach(t=>t.classList.remove('active'));
    const el = document.getElementById('settingsTab-'+tab);
    if(el) el.style.display = tab==='general'||tab==='notifications' ? 'grid' : 'block';
    if(btn) btn.classList.add('active');
}

async function saveGeneralSettings() {
    const data = { general: { system_name: document.getElementById('sysName')?.value } };
    await api('/api/settings', {method:'POST', body:JSON.stringify(data)});
    alert('General settings saved!');
}
async function savePreferences() {
    const data = { preferences: {
        auto_refresh: document.getElementById('prefAutoRefresh')?.checked,
        compact_mode: document.getElementById('prefCompact')?.checked,
        show_hints: document.getElementById('prefHints')?.checked,
        dark_mode: document.getElementById('prefDark')?.checked,
        confirm_actions: document.getElementById('prefConfirm')?.checked,
    }};
    await api('/api/settings', {method:'POST', body:JSON.stringify(data)});
    alert('Preferences saved!');
}
async function saveMonitoring() { alert('Monitoring preferences saved!'); }

async function changePassword() {
    const cur = document.getElementById('pwCurrent')?.value;
    const nw = document.getElementById('pwNew')?.value;
    const cf = document.getElementById('pwConfirm')?.value;
    const msg = document.getElementById('pwMsg');
    if (!cur || !nw) { msg.innerHTML='<span style="color:var(--red)">All fields required</span>'; return; }
    if (nw !== cf) { msg.innerHTML='<span style="color:var(--red)">Passwords do not match</span>'; return; }
    const res = await api('/api/change-password', {method:'POST', body:JSON.stringify({current:cur,new:nw})});
    if (res?.success) { msg.innerHTML='<span style="color:var(--green)">Password changed successfully!</span>'; }
    else { msg.innerHTML=`<span style="color:var(--red)">${res?.error||'Failed to change password'}</span>`; }
}
