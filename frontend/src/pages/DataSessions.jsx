import { useState, useEffect } from 'react'
import { Search, Filter, RotateCcw } from 'lucide-react'
import { motion } from 'framer-motion'

export default function DataSessions() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetch_ = async () => {
      setLoading(true)
      try { const r = await fetch('/api/sessions'); setSessions(await r.json()) }
      catch {} setLoading(false)
    }
    fetch_(); const iv = setInterval(fetch_, 20000); return () => clearInterval(iv)
  }, [])

  const totalSess = sessions.length
  const active = sessions.filter(s => s.status === 'Active').length
  const filtered = sessions.filter(s =>
    (s.session_id||'').toLowerCase().includes(search.toLowerCase()) ||
    (s.supi||'').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon:'👥', label:'Total Sessions', value: totalSess, color:'#2563eb' },
          { icon:'✅', label:'Active Sessions', value: active, color:'#22c55e' },
          { icon:'⏱️', label:'Avg Session Duration', value:'—', color:'#f59e0b' },
          { icon:'📦', label:'Total Data Volume', value:'—', color:'#8b5cf6' },
        ].map(k => (
          <div key={k.label} className="card p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl"
              style={{ backgroundColor: k.color + '15' }}>{k.icon}</div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">{k.label}</p>
              <p className="text-[22px] font-bold text-slate-800">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 bg-white flex-1 max-w-xs">
            <Search size={13} className="text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search sessions..."
              className="text-[12px] outline-none text-slate-600 placeholder-slate-300 w-full" />
          </div>
          <button className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
            <Filter size={13} /> Filter
          </button>
          <select className="text-[12px] border border-gray-200 rounded-lg px-2 py-1.5 text-slate-600 outline-none">
            <option>Access Type All</option><option>5G</option><option>4G</option>
          </select>
          <select className="text-[12px] border border-gray-200 rounded-lg px-2 py-1.5 text-slate-600 outline-none">
            <option>Status All</option><option>Active</option><option>Inactive</option>
          </select>
          <button className="flex items-center gap-1 text-[12px] text-blue-600 font-semibold hover:underline ml-auto">
            <RotateCcw size={12} /> Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap min-w-[750px]">
          <thead>
            <tr>
              {['Session ID','SUPI','DNN','Status','Data Usage','Duration','Start Time','Actions'].map(h => (
                <th key={h} className="tbl-th">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="text-center py-10">
                <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
              </td></tr>
            ) : filtered.map((s, i) => (
              <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 transition-colors">
                <td className="tbl-td font-mono text-[12px]">{s.session_id}</td>
                <td className="tbl-td font-mono text-[11px] text-slate-600">{s.supi}</td>
                <td className="tbl-td text-[12px]">{s.dnn || 'internet'}</td>
                <td className="tbl-td">
                  <span className={s.status === 'Active' ? 'status-active' : 'status-inactive'}>{s.status}</span>
                </td>
                <td className="tbl-td text-[12px]">{s.data_usage || '0 B'}</td>
                <td className="tbl-td text-[12px] font-mono">{s.duration || '—'}</td>
                <td className="tbl-td text-[12px] font-mono">{s.start_time || '—'}</td>
                <td className="tbl-td text-slate-400 font-bold cursor-pointer hover:text-slate-600">···</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="text-[11px] text-slate-400 mt-3">Showing 1 to {filtered.length} of {filtered.length} entries</p>
      </div>
    </div>
  )
}
