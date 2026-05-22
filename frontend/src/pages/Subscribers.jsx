import { useState, useEffect } from 'react'
import { Search, Filter, Plus, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Subscribers() {
  const [subs, setSubs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Add Subscriber Form State
  const [modalOpen, setModalOpen] = useState(false)
  const [imsi, setImsi] = useState('')
  const [k, setK] = useState('465B5CE8B199B49FAA5F0A2EE238A6BC')
  const [opc, setOpc] = useState('E8ED289DEBA952E4283B54E88E6183CA')
  const [dnn, setDnn] = useState('internet')
  const [sst, setSst] = useState('1')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const fetchSubs = async () => {
    setLoading(true)
    try { const r = await fetch('/api/subscribers'); setSubs(await r.json()) }
    catch {} setLoading(false)
  }

  useEffect(() => {
    fetchSubs(); const iv = setInterval(fetchSubs, 30000); return () => clearInterval(iv)
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!imsi) return setError('IMSI is required')
    setAdding(true)
    setError('')
    try {
      const r = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imsi, k, opc, dnn, sst: parseInt(sst) })
      })
      const d = await r.json()
      if (r.ok) {
        setModalOpen(false)
        setImsi('')
        fetchSubs()
      } else {
        setError(d.error || 'Failed to add subscriber')
      }
    } catch {
      setError('Network error')
    }
    setAdding(false)
  }

  const handleDelete = async (rawImsi) => {
    if (!confirm(`Are you sure you want to delete IMSI ${rawImsi}?`)) return
    try {
      const r = await fetch(`/api/subscribers/${rawImsi}`, { method: 'DELETE' })
      if (r.ok) {
        fetchSubs()
      }
    } catch {}
  }

  const filtered = subs.filter(s =>
    (s.supi || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.mobile || '').includes(search)
  )

  const total = subs.length
  const active = subs.filter(s => s.status === 'Active').length
  const inactive = subs.filter(s => s.status !== 'Active').length

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon:'👥', label:'Total Subscribers', value: total, sub:'vs last 24h', color:'#2563eb' },
          { icon:'👤', label:'Active Subscribers', value: active, sub:'vs last 24h', color:'#22c55e' },
          { icon:'🚫', label:'Inactive Subscribers', value: inactive, sub:'vs last 24h', color:'#ef4444' },
          { icon:'⏱️', label:'Avg Session Time', value:'—', sub:'vs last 24h', color:'#8b5cf6' },
        ].map(k => (
          <div key={k.label} className="card p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
              style={{ backgroundColor: k.color + '15' }}>{k.icon}</div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">{k.label}</p>
              <p className="text-[22px] font-bold text-slate-800">{k.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 bg-white w-full sm:w-auto">
            <Search size={13} className="text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search subscriber..."
              className="text-[12px] outline-none text-slate-600 placeholder-slate-300 w-44" />
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
              <Filter size={13} /> Filter
            </button>
            <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-1.5 text-[12px]">
              <Plus size={14} /> Add Subscriber
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap min-w-[700px]">
          <thead>
            <tr>
              {['SUPI','Mobile Number','Status','Access Type','Data Used','Last Active','Actions'].map(h => (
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
              <tr><td colSpan={7} className="text-center py-10 text-slate-400 text-sm">No subscribers found</td></tr>
            ) : filtered.map((s, i) => (
              <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 transition-colors">
                <td className="tbl-td font-mono text-[12px] text-slate-700">{s.supi}</td>
                <td className="tbl-td text-[12px]">{s.mobile || '—'}</td>
                <td className="tbl-td">
                  <span className={s.status === 'Active' ? 'status-active' : 'status-inactive'}>{s.status}</span>
                </td>
                <td className="tbl-td text-[12px] font-semibold text-slate-600">{s.access_type || '—'}</td>
                <td className="tbl-td text-[12px]">{s.data_used || '0 B'}</td>
                <td className="tbl-td text-[12px] text-slate-500">{s.last_active || '—'}</td>
                <td className="tbl-td">
                  <button onClick={() => handleDelete(s.supi.replace('imsi-', ''))} className="text-red-600 hover:text-red-800 text-[11px] font-bold">Delete</button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="text-[11px] text-slate-400 mt-3">Showing 1 to {filtered.length} of {filtered.length} entries</p>
      </div>

      {/* Add Subscriber Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-[15px] text-slate-800">Add New Subscriber</h3>
                <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              <form onSubmit={handleAdd} className="p-5 space-y-4">
                {error && <p className="text-xs text-red-500 bg-red-50 p-2 rounded-lg font-medium">{error}</p>}
                
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">IMSI</label>
                  <input value={imsi} onChange={e => setImsi(e.target.value)} placeholder="e.g. 001010000000003"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700 font-mono" required />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Security Key (K)</label>
                    <input value={k} onChange={e => setK(e.target.value)} placeholder="32-hex characters"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700 font-mono" required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">OPC Key</label>
                    <input value={opc} onChange={e => setOpc(e.target.value)} placeholder="32-hex characters"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700 font-mono" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">APN / DNN</label>
                    <input value={dnn} onChange={e => setDnn(e.target.value)} placeholder="e.g. internet"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700" required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Slice SST</label>
                    <input value={sst} onChange={e => setSst(e.target.value)} type="number" min="1" max="255"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700" required />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)}
                    className="border border-gray-200 rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                  <button type="submit" disabled={adding}
                    className="btn-primary px-4 py-2 text-xs flex items-center gap-1.5">
                    {adding ? 'Adding...' : 'Add Subscriber'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
