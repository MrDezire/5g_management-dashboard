import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Play, Square, RotateCcw, ChevronRight, AlertTriangle, Info } from 'lucide-react'
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { socket } from '../socket'

// NF icon colors from design
const NF_COLORS = {
  NRF: '#7c3aed', SGP: '#2563eb', AMF: '#0891b2', SMF: '#ea580c',
  UHF: '#3b82f6', AUSF: '#f59e0b', UDM: '#ec4899', UDR: '#0d9488',
  PCF: '#8b5cf6', MSPF: '#f43f5e', BSF: '#0369a1',
}
const NF_ICONS = {
  NRF: '🗄️', SGP: '🛡️', AMF: '👤', SMF: '⚡', UHF: '🏠',
  AUSF: '🔐', UDM: '🗂️', UDR: '💾', PCF: '⚙️', MSPF: '🔀', BSF: '🔒',
}

function Sparkline({ data, color = '#2563eb' }) {
  return (
    <ResponsiveContainer width="100%" height={32}>
      <LineChart data={data}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function MetricCard({ icon, label, value, color, sparkData }) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: color + '20' }}>
        <span className="text-base">{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-slate-400 font-medium leading-none">{label}</p>
        <p className="text-[15px] font-bold text-slate-800 mt-0.5">{value}</p>
      </div>
      <div className="w-20 flex-shrink-0">
        <Sparkline data={sparkData} color={color} />
      </div>
    </div>
  )
}

export default function Dashboard({ onNavigate }) {
  const [nfs, setNfs] = useState([])
  const [metrics, setMetrics] = useState(null)
  const [history, setHistory] = useState([])
  const [logs, setLogs] = useState([])
  const [alerts, setAlerts] = useState([])
  const [actionLoading, setActionLoading] = useState('')

  const fetchAll = useCallback(async () => {
    try {
      const [nfR, mR, hR, lR, aR] = await Promise.all([
        fetch('/api/nf/status'), fetch('/api/metrics'), fetch('/api/metrics/history'),
        fetch('/api/logs?nf=AMF&limit=15'), fetch('/api/alarms'),
      ])
      const [nfD, mD, hD, lD, aD] = await Promise.all([nfR.json(), mR.json(), hR.json(), lR.json(), aR.json()])
      setNfs(Array.isArray(nfD) ? nfD : [])
      setMetrics(mD)
      setHistory(Array.isArray(hD) ? hD : [])
      setLogs(Array.isArray(lD) ? lD.reverse() : [])
      setAlerts(Array.isArray(aD) ? aD : [])
    } catch (e) { console.error(e) }
  }, [])

  useEffect(() => {
    fetchAll()

    // WebSocket listeners
    socket.on('metrics_update', (newMetrics) => {
      setMetrics(newMetrics)
      setHistory(prev => {
        const next = [...prev, newMetrics]
        if (next.length > 20) next.shift() // keep 20 for sparklines locally
        return next
      })
    })

    socket.on('new_log', (entry) => {
      setLogs(prev => [entry, ...prev].slice(0, 15))
    })

    socket.on('new_alarm', (alarm) => {
      setAlerts(prev => [alarm, ...prev])
    })
    
    socket.on('alarm_update', (alarm) => {
      setAlerts(prev => prev.map(a => a.id === alarm.id ? alarm : a))
    })

    socket.on('nf_status_change', (update) => {
      setNfs(prev => prev.map(n => n.id === update.id ? { ...n, running: update.running, status: update.status } : n))
    })
    
    socket.on('nf_refresh_trigger', fetchAll)

    return () => {
      socket.off('metrics_update')
      socket.off('new_log')
      socket.off('new_alarm')
      socket.off('alarm_update')
      socket.off('nf_status_change')
      socket.off('nf_refresh_trigger')
    }
  }, [fetchAll])

  const doAction = async action => {
    setActionLoading(action)
    await fetch(`/api/nf/${action}-all`, { method: 'POST' }).catch(() => {})
    await fetchAll()
    setActionLoading('')
  }

  const running = nfs.filter(n => n.running).length
  const stopped = nfs.filter(n => !n.running).length
  const healthPct = nfs.length ? Math.round((running / nfs.length) * 100) : 0

  const sparkOf = key => history.map(h => ({ v: h[key] || 0 })).slice(-20)

  const fmtBytes = b => {
    if (!b) return '0 B'
    const gb = b / 1e9
    return gb >= 1 ? `${gb.toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`
  }
  const throughputGbps = metrics ? ((metrics.rx_bytes + metrics.tx_bytes) / 1e9).toFixed(2) : '0.00'

  // Traffic chart from history
  const trafficData = history.slice(-24).map((h, i) => ({
    t: h.timestamp || `${i}h`,
    uplink: ((h.rx_bytes || 0) / 1e9).toFixed(2),
    downlink: ((h.tx_bytes || 0) / 1e9).toFixed(2),
  }))

  return (
    <div className="space-y-4">
      {/* Action Buttons Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { action: 'start', label: 'START ALL', sub: 'Start all network functions', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', icon: <Play size={20} fill="#16a34a" className="text-green-600" /> },
          { action: 'stop', label: 'STOP ALL', sub: 'Stop all network functions', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', icon: <Square size={20} fill="#dc2626" className="text-red-600" /> },
          { action: 'restart', label: 'RESTART ALL', sub: 'Restart all network functions', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', icon: <RotateCcw size={20} className="text-blue-600" /> },
        ].map(({ action, label, sub, color, bg, border, icon }) => (
          <motion.button key={action} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
            onClick={() => doAction(action)} disabled={!!actionLoading}
            className="flex items-center gap-4 px-5 py-4 rounded-xl border-2 transition-all"
            style={{ backgroundColor: bg, borderColor: border }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: color + '20' }}>{icon}</div>
            <div className="text-left flex-1">
              <p className="font-bold text-[14px]" style={{ color }}>{label}</p>
              <p className="text-[11px] text-slate-500">{sub}</p>
            </div>
            {actionLoading === action
              ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" style={{ color }} />
              : <ChevronRight size={16} style={{ color }} />}
          </motion.button>
        ))}
      </div>

      {/* Main Grid */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Center: NFs + Bottom panels */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* NF Cards */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title">Core Network Functions</h2>
              <button onClick={() => onNavigate('network-functions')} className="text-xs text-blue-600 font-semibold hover:underline">View All</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
              {nfs.map(nf => (
                <motion.div key={nf.id} whileHover={{ y: -1 }}
                  className="flex items-center gap-2.5 p-3 rounded-lg border border-gray-100 bg-slate-50 hover:bg-white hover:shadow-card transition-all">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-lg"
                    style={{ backgroundColor: (NF_COLORS[nf.id] || '#64748b') + '20' }}>
                    {NF_ICONS[nf.id] || '📡'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-slate-800">{nf.id}</p>
                    <p className="text-[10px] text-slate-400 truncate">{nf.name || nf.id}</p>
                    <p className={`text-[10px] font-semibold mt-0.5 flex items-center gap-1 ${nf.running ? 'text-green-600' : 'text-red-500'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full inline-block ${nf.running ? 'bg-green-500' : 'bg-red-500'}`} />
                      {nf.status}
                    </p>
                  </div>
                  <div className="ml-auto flex-shrink-0">
                    <span className={`w-2 h-2 rounded-full inline-block ${nf.running ? 'bg-green-500' : 'bg-red-500'}`} />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Bottom panels: Network Health + Traffic + Logs + Alerts */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Network Health */}
            <div className="card p-4 col-span-1">
              <h2 className="section-title mb-3">Network Health</h2>
              <div className="flex flex-col items-center">
                <div className="relative w-28 h-16 flex items-end justify-center mb-2">
                  <svg viewBox="0 0 120 60" className="w-full">
                    <path d="M10,55 A50,50 0 0,1 110,55" stroke="#e2e8f0" strokeWidth="10" fill="none" strokeLinecap="round" />
                    <path d="M10,55 A50,50 0 0,1 110,55"
                      stroke={healthPct >= 90 ? '#22c55e' : healthPct >= 60 ? '#f59e0b' : '#ef4444'}
                      strokeWidth="10" fill="none" strokeLinecap="round"
                      strokeDasharray={`${healthPct * 1.57} 157`} />
                  </svg>
                  <div className="absolute bottom-0 text-center">
                    <p className="text-[18px] font-bold text-slate-800">{healthPct}%</p>
                    <p className="text-[10px] font-semibold text-green-600">Healthy</p>
                  </div>
                </div>
                <div className="w-full space-y-1 mt-2">
                  {[
                    { label: 'Running', count: running, pct: nfs.length ? ((running/nfs.length)*100).toFixed(1) : 0, color: 'bg-green-500' },
                    { label: 'Stopped', count: stopped, pct: nfs.length ? ((stopped/nfs.length)*100).toFixed(1) : 0, color: 'bg-red-500' },
                    { label: 'Other', count: 0, pct: 0, color: 'bg-slate-300' },
                  ].map(r => (
                    <div key={r.label} className="flex items-center gap-2 text-[11px]">
                      <span className={`w-2 h-2 rounded-full ${r.color}`} />
                      <span className="text-slate-500 flex-1">{r.label}</span>
                      <span className="font-semibold text-slate-700">{r.count} ({r.pct}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Traffic Overview */}
            <div className="card p-4 col-span-1">
              <div className="flex items-center justify-between mb-1">
                <h2 className="section-title">Traffic Overview</h2>
                <span className="text-[10px] text-slate-400">24H</span>
              </div>
              <div className="flex gap-3 mb-2">
                {[{l:'Uplink',c:'#2563eb'},{l:'Downlink',c:'#8b5cf6'},{l:'Total',c:'#0891b2'}].map(i=>(
                  <div key={i.l} className="flex items-center gap-1">
                    <span className="w-2 h-0.5 inline-block rounded" style={{backgroundColor:i.c}} />
                    <span className="text-[9px] text-slate-500">{i.l}</span>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={80}>
                <LineChart data={trafficData}>
                  <XAxis dataKey="t" hide />
                  <Tooltip contentStyle={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="uplink" stroke="#2563eb" strokeWidth={1.5} dot={false} />
                  <Line type="monotone" dataKey="downlink" stroke="#8b5cf6" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* AMF Logs */}
            <div className="card p-4 col-span-1">
              <div className="flex items-center justify-between mb-2">
                <h2 className="section-title">Recent AMF Logs</h2>
                <button onClick={() => onNavigate('logs')} className="text-[10px] text-blue-600 font-semibold hover:underline">View All Logs</button>
              </div>
              <div className="space-y-1.5">
                {logs.length === 0 && <p className="text-xs text-slate-400 text-center py-4">No logs available</p>}
                {logs.slice(0, 5).map((l, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="text-[9px] text-slate-400 flex-shrink-0 mt-0.5 font-mono">{(l.time || '').slice(0,8)}</span>
                    <span className={`text-[9px] font-bold flex-shrink-0 ${l.level === 'ERROR' ? 'text-red-500' : l.level === 'WARN' ? 'text-yellow-500' : 'text-blue-500'}`}>{l.level?.slice(0,3)}</span>
                    <span className="text-[9px] text-slate-600 truncate">{l.message?.slice(0, 40)}...</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Alerts */}
            <div className="card p-4 col-span-1">
              <div className="flex items-center justify-between mb-2">
                <h2 className="section-title">Recent Alerts</h2>
                <button onClick={() => onNavigate('alarms')} className="text-[10px] text-blue-600 font-semibold hover:underline">View All</button>
              </div>
              {alerts.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No alerts</p>
              ) : (
                <div className="space-y-2">
                  {alerts.slice(0, 3).map((a, i) => (
                    <div key={i} className="flex items-start gap-2">
                      {a.severity === 'Critical' ? <AlertTriangle size={12} className="text-red-500 flex-shrink-0 mt-0.5" /> : <Info size={12} className="text-blue-500 flex-shrink-0 mt-0.5" />}
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-slate-700 truncate">{a.name}</p>
                        <p className="text-[9px] text-slate-400 truncate">{a.details?.slice(0, 35)}</p>
                      </div>
                    </div>
                  ))}
                  {alerts.length > 3 && (
                    <button onClick={() => onNavigate('alarms')} className="text-[10px] text-blue-600 font-semibold hover:underline">+{alerts.length - 3} more alerts</button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Network Overview + System Metrics */}
        <div className="w-full lg:w-[220px] xl:w-[260px] flex-shrink-0 flex flex-col sm:flex-row lg:flex-col gap-4">
          {/* Network Overview */}
          <div className="flex-1 rounded-xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f2657 0%, #1a3bc2 100%)' }}>
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-bold text-white uppercase tracking-wider">Network Overview</h2>
                <span className="flex items-center gap-1 text-[10px] text-green-300 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block animate-pulse" /> Live
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Total', val: nfs.length, icon: '🔷' },
                  { label: 'Running', val: running, icon: '✅' },
                  { label: 'Stopped', val: stopped, icon: '🔴' },
                ].map(item => (
                  <div key={item.label} className="text-center">
                    <p className="text-lg">{item.icon}</p>
                    <p className="text-[18px] font-bold text-white">{item.val}</p>
                    <p className="text-[9px] text-blue-200 font-medium">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
            <svg viewBox="0 0 200 30" className="w-full opacity-40">
              <path d="M0,15 Q25,5 50,15 Q75,25 100,15 Q125,5 150,15 Q175,25 200,15" stroke="#60a5fa" strokeWidth="2" fill="none" />
            </svg>
          </div>

          {/* System Metrics */}
          <div className="flex-1 card p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="section-title">System Metrics</h2>
              <span className="text-[10px] text-blue-600 font-semibold">Live</span>
            </div>
            {metrics ? (
              <>
                <MetricCard icon="⚙️" label="CPU Usage" value={`${metrics.cpu}%`} color="#2563eb" sparkData={sparkOf('cpu')} />
                <MetricCard icon="🧠" label="Memory Usage" value={`${metrics.memory}%`} color="#8b5cf6" sparkData={sparkOf('memory')} />
                <MetricCard icon="👥" label="Active UEs" value={metrics.active_ues ?? '—'} color="#22c55e" sparkData={sparkOf('active_ues')} />
                <MetricCard icon="📶" label="Throughput" value={`${throughputGbps} Gbps`} color="#0891b2" sparkData={sparkOf('rx_bytes')} />
              </>
            ) : (
              <div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom KPI Bar */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {[
            { icon: '👥', label: 'LIVE UEs', value: metrics.active_ues ?? 0 },
            { icon: '📡', label: 'SESSIONS', value: metrics.sessions ?? 0 },
            { icon: '📶', label: 'THROUGHPUT', value: `${throughputGbps} Gbps` },
            { icon: '⏱️', label: 'LATENCY', value: `${metrics.latency_ms?.toFixed(1) || 0} ms` },
            { icon: '📉', label: 'PACKET LOSS', value: `${metrics.packet_loss_pct?.toFixed(2) || 0}%` },
            { icon: '🕐', label: 'UPTIME', value: metrics.uptime || '—' },
          ].map(k => (
            <div key={k.label} className="card px-4 py-3 flex items-center gap-3">
              <span className="text-xl">{k.icon}</span>
              <div className="min-w-0">
                <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">{k.label}</p>
                <p className="text-[13px] font-bold text-slate-800 truncate">{k.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
