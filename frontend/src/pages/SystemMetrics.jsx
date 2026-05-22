import { useState, useEffect } from 'react'
import { Download } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { motion } from 'framer-motion'
import { socket } from '../socket'

const TABS = ['Real Time','5 Minutes','1 Hour','6 Hours','24 Hours']

export default function SystemMetrics() {
  const [metrics, setMetrics] = useState(null)
  const [history, setHistory] = useState([])
  const [tab, setTab] = useState('Real Time')
  const [nfStatus, setNfStatus] = useState([])

  const fetchAll = async () => {
    try {
      const [mR, hR, nR] = await Promise.all([fetch('/api/metrics'), fetch('/api/metrics/history'), fetch('/api/nf/status')])
      const [m, h, n] = await Promise.all([mR.json(), hR.json(), nR.json()])
      setMetrics(m)
      setHistory(Array.isArray(h) ? h.map(x => ({
        t: x.timestamp?.slice(0,5) || '',
        cpu: x.cpu || 0,
        memory: x.memory || 0,
        throughput: ((x.rx_bytes || 0) + (x.tx_bytes || 0)) / 1e9,
        packet_loss: x.packet_loss_pct || 0,
      })) : [])
      setNfStatus(Array.isArray(n) ? n : [])
    } catch {}
  }

  useEffect(() => {
    fetchAll()

    socket.on('metrics_update', (newMetrics) => {
      setMetrics(newMetrics)
      setHistory(prev => {
        const next = [...prev, {
          t: newMetrics.timestamp?.slice(0,5) || '',
          cpu: newMetrics.cpu || 0,
          memory: newMetrics.memory || 0,
          throughput: ((newMetrics.rx_bytes || 0) + (newMetrics.tx_bytes || 0)) / 1e9,
          packet_loss: newMetrics.packet_loss_pct || 0,
        }]
        if (next.length > 360) next.shift() // maintain history locally
        return next
      })
    })

    socket.on('nf_status_change', (update) => {
      setNfStatus(prev => prev.map(n => n.id === update.id ? { ...n, running: update.running, status: update.status } : n))
    })

    socket.on('nf_refresh_trigger', fetchAll)

    return () => {
      socket.off('metrics_update')
      socket.off('nf_status_change')
      socket.off('nf_refresh_trigger')
    }
  }, [])

  const DONUT_DATA = metrics ? [
    { name: 'CPU', value: metrics.cpu || 0, color: '#2563eb' },
    { name: 'Memory', value: metrics.memory || 0, color: '#8b5cf6' },
    { name: 'Disk', value: metrics.disk || 0, color: '#f59e0b' },
    { name: 'Network', value: Math.min(100 - (metrics.cpu||0) - (metrics.memory||0) - (metrics.disk||0), 30), color: '#0d9488' },
    { name: 'Other', value: Math.max(0, 100 - (metrics.cpu||0) - (metrics.memory||0) - (metrics.disk||0) - 30), color: '#cbd5e1' },
  ] : []

  const KPI = ({ label, value, sub, delta, color }) => (
    <div className="card p-4">
      <p className="text-[11px] text-slate-400 font-medium">{label}</p>
      <p className="text-[22px] font-bold mt-0.5" style={{ color }}>{value}</p>
      {delta && <p className="text-[10px] text-green-600 font-semibold mt-0.5">▲ {delta}</p>}
      <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>
    </div>
  )

  const throughputGbps = metrics ? (((metrics.rx_bytes||0) + (metrics.tx_bytes||0)) / 1e9).toFixed(2) : '0.00'

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KPI label="CPU Usage" value={metrics ? `${metrics.cpu}%` : '—'} sub="vs last 5 min" color="#2563eb" />
        <KPI label="Memory Usage" value={metrics ? `${metrics.memory}%` : '—'} sub="vs last 5 min" color="#8b5cf6" />
        <KPI label="Throughput" value={`${throughputGbps} Gbps`} sub="vs last 5 min" color="#0891b2" />
        <KPI label="Active UEs" value={metrics?.active_ues ?? '—'} sub="vs last 5 min" color="#22c55e" />
        <KPI label="Packet Loss" value={metrics ? `${metrics.packet_loss_pct?.toFixed(2)||0}%` : '—'} sub="vs last 5 min" color="#ef4444" />
        <KPI label="Uptime" value={metrics?.uptime || '—'} sub="vs last 24h" color="#64748b" />
      </div>

      {/* Time Tabs + Export */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-[12px] font-semibold rounded-lg transition-all ${tab === t ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
              {t}
            </button>
          ))}
        </div>
        <a href="/api/export/alarms" className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
          <Download size={12} /> Export
        </a>
      </div>

      {/* Charts Grid */}
      <div className="flex flex-col xl:flex-row gap-4">
        <div className="flex-1 min-w-0 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'cpu', label: 'CPU Usage (%)', color: '#2563eb', domain: [0, 100] },
              { key: 'memory', label: 'Memory Usage (%)', color: '#8b5cf6', domain: [0, 100] },
              { key: 'throughput', label: 'Throughput (Gbps)', color: '#2563eb', domain: [0, 'auto'] },
              { key: 'packet_loss', label: 'Packet Loss (%)', color: '#ef4444', domain: [0, 1] },
            ].map(({ key, label, color, domain }) => (
              <div key={key} className="card p-4">
                <p className="text-[12px] font-semibold text-slate-600 mb-2">{label}</p>
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="t" tick={{ fontSize: 10 }} />
                    <YAxis domain={domain} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey={key} stroke={color} strokeWidth={2} dot={false}
                      fill={color + '10'} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>

          {/* NF Status Table */}
          <div className="card p-4">
            <p className="text-[13px] font-bold text-slate-700 mb-3">System Components Status</p>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap min-w-[600px]">
              <thead>
                <tr>
                  {['Component','Status','CPU (%)','Memory (%)','Uptime','Last Updated'].map(h => (
                    <th key={h} className="tbl-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {nfStatus.map(nf => (
                  <tr key={nf.id} className="hover:bg-slate-50">
                    <td className="tbl-td font-semibold text-[13px]">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${nf.running ? 'bg-green-500' : 'bg-red-500'}`} />
                        {nf.id}
                      </div>
                    </td>
                    <td className="tbl-td">
                      <span className={nf.running ? 'status-active' : 'status-inactive'}>{nf.status}</span>
                    </td>
                    <td className="tbl-td text-[12px]">
                      <div className="flex items-center gap-2">
                        <span>{metrics?.cpu || 0}%</span>
                        <div className="flex-1 h-1 bg-gray-100 rounded-full max-w-[60px]">
                          <div className="h-1 bg-blue-500 rounded-full" style={{ width: `${metrics?.cpu || 0}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="tbl-td text-[12px]">
                      <div className="flex items-center gap-2">
                        <span>{metrics?.memory || 0}%</span>
                        <div className="flex-1 h-1 bg-gray-100 rounded-full max-w-[60px]">
                          <div className="h-1 bg-purple-500 rounded-full" style={{ width: `${metrics?.memory || 0}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="tbl-td text-[12px]">{nf.uptime || '—'}</td>
                    <td className="tbl-td text-[11px] text-slate-400">{metrics?.timestamp ? new Date().toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>

        {/* Right: Donut + Network Interfaces */}
        <div className="w-full xl:w-[280px] flex-shrink-0">
          <div className="card p-4">
            <p className="text-[13px] font-bold text-slate-700 mb-2">Resource Usage Distribution</p>
            <PieChart width={240} height={180}>
              <Pie data={DONUT_DATA} cx={120} cy={90} innerRadius={55} outerRadius={80} dataKey="value">
                {DONUT_DATA.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <text x={120} y={85} textAnchor="middle" className="text-xs" fill="#1e293b" fontSize={11} fontWeight="bold">Total</text>
              <text x={120} y={100} textAnchor="middle" fill="#1e293b" fontSize={13} fontWeight="bold">100%</text>
            </PieChart>
            <div className="space-y-1 mt-1">
              {DONUT_DATA.map(d => (
                <div key={d.name} className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                    <span className="text-slate-500">{d.name}</span>
                  </div>
                  <span className="font-semibold text-slate-700">{d.value.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
