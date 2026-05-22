import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, RotateCcw } from 'lucide-react'
import { socket } from '../socket'

const NF_COLORS = {
  NRF:'#7c3aed',SGP:'#2563eb',AMF:'#0891b2',SMF:'#ea580c',
  UHF:'#3b82f6',AUSF:'#f59e0b',UDM:'#ec4899',UDR:'#0d9488',
  PCF:'#8b5cf6',MSPF:'#f43f5e',BSF:'#0369a1',
}
const NF_ICONS = {
  NRF:'🗄️',SGP:'🛡️',AMF:'👤',SMF:'⚡',UHF:'🏠',
  AUSF:'🔐',UDM:'🗂️',UDR:'💾',PCF:'⚙️',MSPF:'🔀',BSF:'🔒',
}

export default function NetworkFunctions() {
  const [nfs, setNfs] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [actionLoading, setActionLoading] = useState('')

  const fetchNfs = async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/nf/status')
      setNfs(await r.json())
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    fetchNfs()
    
    socket.on('nf_status_change', (update) => {
      setNfs(prev => prev.map(n => n.id === update.id ? { ...n, running: update.running, status: update.status } : n))
      setActionLoading('')
    })
    
    socket.on('nf_refresh_trigger', fetchNfs)
    
    return () => {
      socket.off('nf_status_change')
      socket.off('nf_refresh_trigger')
    }
  }, [])

  const doAction = async (nfId, action) => {
    setActionLoading(`${nfId}-${action}`)
    await fetch(`/api/nf/${nfId}/${action}`, { method: 'POST' }).catch(() => {})
    await fetchNfs()
    setActionLoading('')
  }

  const running = nfs.filter(n => n.running)
  const stopped = nfs.filter(n => !n.running)
  const filtered = (tab === 'all' ? nfs : tab === 'running' ? running : stopped)
    .filter(n => n.id?.toLowerCase().includes(search.toLowerCase()) || n.name?.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="card p-4">
        {/* Tabs */}
        <div className="flex flex-col md:flex-row items-start md:items-center gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'all', label: `All Functions`, count: nfs.length },
            { id: 'running', label: 'Running', count: running.length },
            { id: 'stopped', label: 'Stopped', count: stopped.length },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 text-[13px] font-semibold rounded-lg transition-all ${tab === t.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
              {t.label}
              <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${tab === t.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>
            </button>
          ))}
          </div>
          <div className="md:ml-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-white flex-1 min-w-[140px]">
              <Search size={13} className="text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search functions..." className="text-[12px] outline-none text-slate-600 placeholder-slate-300 w-32" />
            </div>
            <select className="text-[12px] border border-gray-200 rounded-lg px-2 py-1.5 text-slate-600 outline-none">
              <option>All Types</option>
            </select>
            <button className="btn-primary flex items-center gap-1.5">
              <Plus size={14} /> Add Function
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap min-w-[700px]">
          <thead>
            <tr>
              <th className="tbl-th">Function Name</th>
              <th className="tbl-th">Type</th>
              <th className="tbl-th">IP Address</th>
              <th className="tbl-th">Uptime</th>
              <th className="tbl-th">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="text-center py-10">
                <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
              </td></tr>
            ) : filtered.map(nf => (
              <motion.tr key={nf.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="hover:bg-slate-50 transition-colors">
                <td className="tbl-td">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
                      style={{ backgroundColor: (NF_COLORS[nf.id] || '#64748b') + '20' }}>
                      {NF_ICONS[nf.id] || '📡'}
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-slate-800">{nf.id}</p>
                      <p className="text-[11px] text-slate-400">{nf.name}</p>
                    </div>
                  </div>
                </td>
                <td className="tbl-td">
                  <span className={`font-semibold flex items-center gap-1.5 text-[12px] ${nf.running ? 'text-green-600' : 'text-red-500'}`}>
                    <span className={`w-2 h-2 rounded-full ${nf.running ? 'bg-green-500' : 'bg-red-500'}`} />
                    {nf.status}
                  </span>
                </td>
                <td className="tbl-td font-mono text-[12px]">{nf.ip || '—'}</td>
                <td className="tbl-td text-[12px]">{nf.uptime || '—'}</td>
                <td className="tbl-td">
                  <div className="flex items-center gap-1">
                    {!nf.running && (
                      <button onClick={() => doAction(nf.id, 'start')} disabled={!!actionLoading}
                        className="text-[11px] text-green-600 hover:bg-green-50 px-2 py-1 rounded font-semibold transition-colors">
                        {actionLoading === `${nf.id}-start` ? '...' : 'Start'}
                      </button>
                    )}
                    {nf.running && (
                      <button onClick={() => doAction(nf.id, 'stop')} disabled={!!actionLoading}
                        className="text-[11px] text-red-500 hover:bg-red-50 px-2 py-1 rounded font-semibold transition-colors">
                        {actionLoading === `${nf.id}-stop` ? '...' : 'Stop'}
                      </button>
                    )}
                    <button onClick={() => doAction(nf.id, 'restart')} disabled={!!actionLoading}
                      className="text-[11px] text-blue-600 hover:bg-blue-50 px-2 py-1 rounded font-semibold transition-colors flex items-center gap-1">
                      <RotateCcw size={11} /> {actionLoading === `${nf.id}-restart` ? '...' : 'Restart'}
                    </button>
                    <span className="text-slate-300 px-1">···</span>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="text-[11px] text-slate-400 mt-3 px-1">Showing 1 to {filtered.length} of {filtered.length} entries</p>
      </div>
    </div>
  )
}
