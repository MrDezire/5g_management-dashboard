import { useState, useEffect } from 'react'

export default function About() {
  const [sysInfo, setSysInfo] = useState({})

  useEffect(() => {
    fetch('/api/system-info').then(r => r.json()).then(setSysInfo).catch(() => {})
  }, [])

  const infoRows = [
    { label: 'Product Name', value: '5G Core Network Manager' },
    { label: 'Version', value: sysInfo.version || 'v1.0.0' },
    { label: 'Build', value: sysInfo.build || '—' },
    { label: 'Release Date', value: sysInfo.release_date || '—' },
    { label: 'Platform', value: sysInfo.platform || 'Web Application' },
  ]

  const nfArch = [
    { id: 'AMF', label: 'AMF', sub: '(Access & Mobility Management)' },
    { id: 'SMF', label: 'SMF', sub: '(Session Management)' },
    { id: 'UDM', label: 'UDM', sub: '(Unified Data Management)' },
    { id: 'UPF', label: 'UPF', sub: '(User Plane Function)' },
    { id: 'PCF', label: 'PCF', sub: '(Policy Control Function)' },
    { id: 'CHF', label: 'CHF', sub: '(Charging Function)' },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Institute & Developers */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <span className="text-xl">👥</span>
            </div>
            <h2 className="text-[16px] font-bold text-slate-800">Institute & Developers</h2>
          </div>
          <div className="flex items-start gap-5">
            <div className="w-24 h-24 rounded-full border-4 border-blue-100 flex items-center justify-center overflow-hidden flex-shrink-0">
              <img src="/static/images/iiitdm_logo.png" alt="IIITDM" className="w-20 h-20 object-contain" onError={e => e.target.style.display='none'} />
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Developed by</p>
                <p className="text-[15px] font-bold text-slate-800">IIITDM Kurnool</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Department</p>
                <p className="text-[13px] font-semibold text-slate-700">Department of Electronics & Communication Engineering</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Institute</p>
                <p className="text-[13px] font-semibold text-slate-700">Indian Institute of Information Technology, Design and Manufacturing, Kurnool</p>
              </div>
            </div>
          </div>
        </div>

        {/* System Information */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <span className="text-xl">🖥️</span>
            </div>
            <h2 className="text-[16px] font-bold text-slate-800">System Information</h2>
          </div>
          <div className="space-y-0">
            {infoRows.map(({ label, value }) => (
              <div key={label} className="flex justify-between py-3 border-b border-gray-50">
                <span className="text-[13px] text-slate-500 font-medium">{label}</span>
                <span className="text-[13px] font-semibold text-slate-800">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5G Core Architecture */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <span className="text-xl">🏗️</span>
          </div>
          <h2 className="text-[16px] font-bold text-slate-800">5G Core Architecture</h2>
        </div>
        <div className="flex items-stretch gap-4 overflow-x-auto">
          {/* UE */}
          <div className="flex flex-col items-center gap-2 min-w-[110px]">
            <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-wide">User Equipment (UE)</p>
            <div className="flex-1 border-2 border-gray-200 rounded-xl p-4 flex flex-col items-center justify-center gap-2 w-full">
              <span className="text-3xl">📱</span>
              <span className="text-[12px] font-semibold text-slate-600">Devices</span>
            </div>
          </div>
          {/* Arrow */}
          <div className="flex items-center text-gray-300 text-2xl pt-6">- - -▶</div>
          {/* RAN */}
          <div className="flex flex-col items-center gap-2 min-w-[120px]">
            <p className="text-[11px] font-semibold text-green-600 uppercase tracking-wide text-center">Radio Access Network (RAN)</p>
            <div className="flex-1 border-2 border-green-200 bg-green-50 rounded-xl p-4 flex flex-col items-center justify-center gap-2 w-full">
              <span className="text-3xl">📡</span>
              <span className="text-[12px] font-semibold text-slate-600">gNB</span>
              <span className="text-[10px] text-slate-400">(5G Base Station)</span>
            </div>
          </div>
          {/* Arrow */}
          <div className="flex items-center text-gray-300 text-2xl pt-6">▶</div>
          {/* 5G Core */}
          <div className="flex flex-col items-center gap-2 flex-1">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">5G Core Network</p>
            <div className="flex-1 border-2 border-blue-100 bg-blue-50/50 rounded-xl p-4 w-full">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 h-full">
                {nfArch.map(nf => (
                  <div key={nf.id} className="bg-white border border-blue-100 rounded-lg p-2 flex flex-col items-center justify-center text-center">
                    <p className="text-[13px] font-bold text-slate-800">{nf.label}</p>
                    <p className="text-[9px] text-slate-400 leading-tight mt-0.5">{nf.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* Arrow */}
          <div className="flex items-center text-gray-300 text-2xl pt-6">▶</div>
          {/* Data Network */}
          <div className="flex flex-col items-center gap-2 min-w-[110px]">
            <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wide">Data Network</p>
            <div className="flex-1 border-2 border-amber-100 bg-amber-50/50 rounded-xl p-4 flex flex-col items-center justify-center gap-2 w-full">
              <span className="text-3xl">🌐</span>
              <span className="text-[12px] font-semibold text-slate-600 text-center">Internet / External Networks</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
