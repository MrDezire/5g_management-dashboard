import { useState, useEffect } from 'react'

const TABS = ['General','Notifications','Users & Access','Security','Integrations','Backup & Restore','Maintenance']

export default function Settings() {
  const [tab, setTab] = useState('General')
  const [settings, setSettings] = useState({})
  const [saved, setSaved] = useState(false)
  const [sysInfo, setSysInfo] = useState({})

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(setSettings).catch(() => {})
    fetch('/api/system-info').then(r => r.json()).then(setSysInfo).catch(() => {})
  }, [])

  const save = async patch => {
    await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
    setSettings(s => ({ ...s, ...patch }))
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-colors flex items-center ${value ? 'bg-blue-600' : 'bg-gray-200'}`}>
      <span className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  )

  const Input = ({ label, value, onChange, placeholder }) => (
    <div className="mb-4">
      <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">{label}</label>
      <input value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50" />
    </div>
  )

  const Select = ({ label, value, onChange, options }) => (
    <div className="mb-4">
      <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">{label}</label>
      <select value={value || ''} onChange={e => onChange(e.target.value)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-[13px] text-slate-700 outline-none focus:border-blue-400">
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-[12px] font-semibold whitespace-nowrap transition-all ${tab === t ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
            {t}
          </button>
        ))}
      </div>

      {saved && <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-2.5 rounded-xl">Settings saved successfully!</div>}

      {tab === 'General' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* General Settings */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">⚙️</span>
              <h3 className="text-[14px] font-bold text-slate-700">General Settings</h3>
            </div>
            <Input label="System Name" value={settings.system_name || 'IIITDM Kurnool 5G Core'} onChange={v => setSettings(s => ({ ...s, system_name: v }))} />
            <Select label="Time Zone" value={settings.timezone || '(UTC+05:30) Asia/Kolkata'} onChange={v => setSettings(s => ({ ...s, timezone: v }))}
              options={['(UTC+05:30) Asia/Kolkata','(UTC+00:00) UTC','(UTC-05:00) EST']} />
            <Select label="Date Format" value={settings.date_format} onChange={v => setSettings(s => ({ ...s, date_format: v }))}
              options={['25 May 2024 (DD MMM YYYY)','2024-05-25 (YYYY-MM-DD)','05/25/2024 (MM/DD/YYYY)']} />
            <Select label="Time Format" value={settings.time_format} onChange={v => setSettings(s => ({ ...s, time_format: v }))}
              options={['24 Hour (HH:mm:ss)','12 Hour (hh:mm:ss AM/PM)']} />
            <Select label="Language" value={settings.language} onChange={v => setSettings(s => ({ ...s, language: v }))}
              options={['English','Hindi']} />
            <button onClick={() => save(settings)} className="btn-primary w-full mt-2">Save Changes</button>
          </div>

          {/* Platform Preferences */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">🖥️</span>
              <h3 className="text-[14px] font-bold text-slate-700">Platform Preferences</h3>
            </div>
            {[
              { key: 'auto_refresh', label: 'Auto Refresh Dashboard', sub: 'Automatically refresh dashboard data' },
              { key: 'compact_mode', label: 'Compact Mode', sub: 'Reduce spacing for more data' },
              { key: 'show_hints', label: 'Show System Hints', sub: 'Show helpful hints and tooltips' },
              { key: 'dark_mode', label: 'Dark Mode', sub: 'Enable dark mode for the platform' },
              { key: 'confirm_actions', label: 'Confirm Before Actions', sub: 'Ask for confirmation on critical actions' },
            ].map(({ key, label, sub }) => (
              <div key={key} className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[13px] font-semibold text-slate-700">{label}</p>
                  <p className="text-[11px] text-slate-400">{sub}</p>
                </div>
                <Toggle value={!!settings[key]} onChange={v => setSettings(s => ({ ...s, [key]: v }))} />
              </div>
            ))}
            <button onClick={() => save(settings)} className="btn-primary w-full mt-2">Save Preferences</button>
          </div>

          {/* System Info */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">ℹ️</span>
              <h3 className="text-[14px] font-bold text-slate-700">System Information</h3>
            </div>
            {[
              { label: 'Version', value: sysInfo.version || 'v1.0.0' },
              { label: 'Build', value: sysInfo.build || '—' },
              { label: 'Last Updated', value: new Date().toLocaleString() },
              { label: 'Uptime', value: sysInfo.uptime || '—' },
              { label: 'License', value: 'Enterprise' },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-[12px] text-slate-500">{label}</span>
                <span className={`text-[12px] font-semibold ${label === 'License' ? 'text-green-600 bg-green-50 px-2 rounded' : 'text-slate-700'}`}>{value}</span>
              </div>
            ))}
            <button className="w-full mt-4 flex items-center justify-center gap-2 border border-gray-200 rounded-xl py-2.5 text-[13px] text-slate-600 hover:bg-slate-50 transition-colors">
              🔄 Check for Updates
            </button>
          </div>
        </div>
      )}

      {tab !== 'General' && (
        <div className="card p-10 flex items-center justify-center">
          <p className="text-slate-400 text-sm">Select "General" tab to configure settings.</p>
        </div>
      )}
    </div>
  )
}
