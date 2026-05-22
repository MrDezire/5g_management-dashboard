import { useState, useEffect } from 'react'
import { Search, Filter, Download, AlertTriangle, AlertCircle, Info, RotateCcw } from 'lucide-react'
import { motion } from 'framer-motion'
import { socket } from '../socket'

export default function Alarms() {
  const [alarms, setAlarms] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const fetchAlarms = async () => {
    setLoading(true)
    try { const r = await fetch('/api/alarms'); setAlarms(await r.json()) }
    catch {} setLoading(false)
  }

  useEffect(() => {
    fetchAlarms()
    
    socket.on('new_alarm', (alarm) => {
      setAlarms(prev => [alarm, ...prev])
    })
    
    socket.on('alarm_update', (alarm) => {
      setAlarms(prev => prev.map(a => a.id === alarm.id ? alarm : a))
    })

    return () => {
      socket.off('new_alarm')
      socket.off('alarm_update')
    }
  }, [])

  const acknowledge = async id => {
    await fetch(`/api/alarms/${id}/acknowledge`, { method: 'POST' }).catch(() => {})
    fetchAlarms()
  }

  const critical = alarms.filter(a => a.severity === 'Critical')
  const major = alarms.filter(a => a.severity === 'Major')
  const minor = alarms.filter(a => a.severity === 'Minor')
  const activeOnes = alarms.filter(a => a.status === 'Active')

  const filtered = alarms.filter(a => {
    if (tab === 'active' && a.status !== 'Active') return false
    if (tab === 'acknowledged' && a.status !== 'Acknowledged') return false
    if (tab === 'cleared' && a.status !== 'Cleared') return false
    if (severityFilter && a.severity !== severityFilter) return false
    if (statusFilter && a.status !== statusFilter) return false
    if (search && !a.name?.toLowerCase().includes(search.toLowerCase()) && !a.details?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const SevIcon = ({ sev }) => {
    if (sev === 'Critical') return <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center"><AlertCircle size={16} className="text-red-600" /></div>
    if (sev === 'Major') return <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center"><AlertTriangle size={16} className="text-orange-500" /></div>
    if (sev === 'Minor') return <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center"><AlertTriangle size={16} className="text-yellow-500" /></div>
    return <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center"><Info size={16} className="text-blue-500" /></div>
  }

  const SevBadge = ({ sev }) => {
    const cls = sev === 'Critical' ? 'tag-critical' : sev === 'Major' ? 'tag-major' : sev === 'Minor' ? 'tag-minor' : 'tag-info'
    return <span className={cls}>{sev}</span>
  }

  const StatusBadge = ({ st }) => {
    const cls = st === 'Active' ? 'status-active' : st === 'Acknowledged' ? 'status-acknowledged' : 'status-cleared'
    const dot = st === 'Active' ? 'bg-green-500' : st === 'Acknowledged' ? 'bg-orange-400' : 'bg-green-400'
    return <span className={`${cls} flex items-center gap-1`}><span className={`w-1.5 h-1.5 rounded-full ${dot}`} />{st}</span>
  }

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: <AlertCircle size={22} className="text-red-600" />, label: 'Critical Alarms', value: critical.length, bg: 'bg-red-50', border: 'border-red-100' },
          { icon: <AlertTriangle size={22} className="text-orange-500" />, label: 'Major Alarms', value: major.length, bg: 'bg-orange-50', border: 'border-orange-100' },
          { icon: <AlertTriangle size={22} className="text-yellow-500" />, label: 'Minor Alarms', value: minor.length, bg: 'bg-yellow-50', border: 'border-yellow-100' },
          { icon: <Info size={22} className="text-blue-500" />, label: 'Informational', value: alarms.filter(a => a.severity !== 'Critical' && a.severity !== 'Major' && a.severity !== 'Minor').length, bg: 'bg-blue-50', border: 'border-blue-100' },
        ].map(k => (
          <div key={k.label} className={`card p-4 flex items-center gap-4 border ${k.border}`}>
            <div className={`w-12 h-12 rounded-xl ${k.bg} flex items-center justify-center flex-shrink-0`}>{k.icon}</div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">{k.label}</p>
              <p className="text-[26px] font-bold text-slate-800">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        {/* Tabs + controls */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'All Alarms', count: alarms.length },
              { id: 'active', label: 'Active', count: activeOnes.length },
              { id: 'acknowledged', label: 'Acknowledged', count: alarms.filter(a => a.status === 'Acknowledged').length },
              { id: 'cleared', label: 'Cleared', count: alarms.filter(a => a.status === 'Cleared').length },
            ].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-lg transition-all ${tab === t.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
                {t.label}
                {t.count > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${tab === t.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={fetchAlarms} className="flex items-center gap-1.5 text-[12px] text-blue-600 font-semibold border border-blue-100 px-3 py-1.5 rounded-lg hover:bg-blue-50">
              <RotateCcw size={12} /> Refresh
            </button>
            <a href="/api/export/alarms" className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
              <Download size={12} /> Export
            </a>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
            <Search size={13} className="text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search alarms..."
              className="text-[12px] outline-none text-slate-600 placeholder-slate-300 w-full" />
          </div>
          <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}
            className="text-[12px] border border-gray-200 rounded-lg px-3 py-1.5 text-slate-600 outline-none">
            <option value="">All Severities</option><option>Critical</option><option>Major</option><option>Minor</option>
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="text-[12px] border border-gray-200 rounded-lg px-3 py-1.5 text-slate-600 outline-none">
            <option value="">All Statuses</option><option>Active</option><option>Acknowledged</option><option>Cleared</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap min-w-[800px]">
          <thead>
            <tr>
              {['Time','Severity','Alarm Name','Function','Status','Resource / Details','Actions'].map(h => (
                <th key={h} className="tbl-th">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10">
                <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-slate-400 text-sm">No alarms found</td></tr>
            ) : filtered.map((a, i) => (
              <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 transition-colors">
                <td className="tbl-td text-[12px] font-mono whitespace-nowrap">{a.time}</td>
                <td className="tbl-td"><SevBadge sev={a.severity} /></td>
                <td className="tbl-td text-[13px] font-semibold text-slate-700">{a.name}</td>
                <td className="tbl-td text-[12px] font-semibold text-slate-600">{a.function}</td>
                <td className="tbl-td"><StatusBadge st={a.status} /></td>
                <td className="tbl-td text-[11px] text-slate-500 max-w-xs truncate">{a.details}</td>
                <td className="tbl-td">
                  {a.status === 'Active' && (
                    <button onClick={() => acknowledge(a.id)}
                      className="text-[11px] text-orange-500 hover:bg-orange-50 px-2 py-1 rounded font-semibold transition-colors">
                      Ack
                    </button>
                  )}
                  <span className="text-slate-300 px-1 cursor-pointer hover:text-slate-600">···</span>
                </td>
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
