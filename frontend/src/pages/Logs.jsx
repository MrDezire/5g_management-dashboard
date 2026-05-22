import { useState, useEffect, useRef } from 'react'
import { Search, Download } from 'lucide-react'
import { motion } from 'framer-motion'
import { socket } from '../socket'

const NFS = ['AMF','SMF','UPF','NRF','UDM','UDR','AUSF','NSSF','PCF','SCP','BSF','MongoDB','gNB','UERANSIM']

export default function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [nf, setNf] = useState('AMF')
  const [level, setLevel] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState(null)

  // Watch Live state
  const [isWatching, setIsWatching] = useState(false)
  const [liveLogs, setLiveLogs] = useState([])
  const terminalRef = useRef(null)

  const fetchLogs = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ limit: 100, nf })
      if (level) params.set('level', level)
      if (search) params.set('search', search)
      const r = await fetch(`/api/logs?${params}`)
      const data = await r.json()
      if (data.error) {
        setError(data.error)
        setLogs([])
      } else {
        setLogs(data)
      }
    } catch {
      setError("Failed to communicate with the logging API backend.")
    }
    setLoading(false)
  }

  // Auto-scroll terminal when liveLogs are populated
  useEffect(() => {
    if (isWatching && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [liveLogs, isWatching])

  // Reference to prevent duplicate subscriptions in React StrictMode
  const subRef = useRef(false)

  useEffect(() => { 
    if (!isWatching) {
      fetchLogs()
      return
    }
    
    // Clean state only if we are starting fresh
    if (subRef.current !== nf) {
      setLiveLogs([])
      setError(null)
    }
    
    const handleNewLog = (entry) => {
      setError(null)
      // Filter live logs based on selected level and search
      if (level && entry.level !== level) return
      if (search && !entry.message.toLowerCase().includes(search.toLowerCase())) return
      
      setLiveLogs(prev => [...prev, entry].slice(-250))
    }
    
    const handleStreamError = (data) => {
      setError(data.error)
    }
    
    // 4. KILL PREVIOUS STREAM COMPLETELY First before connecting
    socket.emit('unsubscribe_logs', { nf })
    
    const timer = setTimeout(() => {
      socket.on('log_stream_update', handleNewLog)
      socket.on('log_stream_error', handleStreamError)
      socket.emit('subscribe_logs', { nf })
      subRef.current = nf
    }, 50)
    
    return () => {
      clearTimeout(timer)
      socket.off('log_stream_update', handleNewLog)
      socket.off('log_stream_error', handleStreamError)
      socket.emit('unsubscribe_logs', { nf })
    }
  }, [nf, level, search, isWatching])

  const LevelBadge = ({ lvl }) => {
    const cls = lvl === 'ERROR' ? 'tag-error' : lvl === 'WARN' || lvl === 'WARNING' ? 'tag-warn' : 'tag-info'
    return <span className={cls}>{lvl}</span>
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        {/* Header Controls */}
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <select value={level} onChange={e => setLevel(e.target.value)}
              className="text-[12px] border border-gray-200 rounded-lg px-3 py-1.5 text-slate-600 outline-none bg-white">
              <option value="">All Levels</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
            <select value={nf} onChange={e => setNf(e.target.value)}
              className="text-[12px] border border-gray-200 rounded-lg px-3 py-1.5 text-slate-600 outline-none bg-white">
              {NFS.map(n => <option key={n}>{n}</option>)}
            </select>
            {isWatching && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-gray-100">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse animate-ping inline-block" />
                Live streaming logs for: <span className="text-blue-600 font-bold">{nf}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={() => { setIsWatching(!isWatching); if (!isWatching) setLiveLogs([]) }}
              className={`flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-lg border font-semibold transition-all duration-200 ${
                isWatching 
                  ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100 shadow-sm shadow-red-50' 
                  : 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100 shadow-sm shadow-green-50'
              }`}>
              <span className={`w-1.5 h-1.5 rounded-full inline-block ${isWatching ? 'bg-red-500 animate-ping' : 'bg-green-500'}`} />
              {isWatching ? 'Stop Watch' : 'Watch Live'}
            </button>
            <a href="/api/export/logs" className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
              <Download size={13} /> Export
            </a>
          </div>
        </div>

        {/* Search Box */}
        <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 mb-4 bg-white">
          <Search size={14} className="text-slate-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); if (!isWatching) fetchLogs() }}
            placeholder={isWatching ? "Filter live stream..." : "Search logs..."}
            className="flex-1 text-[13px] outline-none text-slate-600 placeholder-slate-300" />
        </div>

        {/* Table or Dynamic Terminal scrolling view */}
        {isWatching ? (
          error ? (
            <div className="bg-red-950/30 border border-red-900/40 rounded-xl p-8 text-red-200 h-[520px] flex flex-col items-center justify-center gap-4">
              <span className="text-red-400 text-3xl font-bold">⚠️ Connection Error</span>
              <p className="text-[13px] text-center max-w-md text-red-300/80 leading-relaxed bg-red-950/50 p-4 rounded-lg border border-red-900/30 font-mono">{error}</p>
            </div>
          ) : liveLogs.length === 0 ? (
            <div className="bg-slate-950 rounded-xl p-4 font-mono text-[12px] text-slate-300 h-[520px] overflow-y-auto border border-slate-900 shadow-inner flex flex-col items-center justify-center text-slate-500 gap-2">
              <span className="text-green-500 text-2xl font-bold">●</span>
              <span>Connected. Waiting for new log events from <strong className="text-blue-400">{nf}</strong>...</span>
            </div>
          ) : (
            <div ref={terminalRef} className="bg-slate-950 rounded-xl p-4 font-mono text-[12px] text-slate-300 h-[520px] overflow-y-auto border border-slate-900 shadow-inner scrollbar-thin scrollbar-thumb-slate-800">
              <div className="space-y-1">
                {liveLogs.map((l, i) => (
                  <div key={i} className="flex gap-2 hover:bg-slate-900/30 py-0.5 px-1 rounded transition-colors">
                    <span className="text-slate-500 select-none">[{l.time}]</span>
                    <span className={`font-bold select-none whitespace-nowrap ${l.level === 'ERROR' ? 'text-red-400' : l.level === 'WARN' || l.level === 'WARNING' ? 'text-amber-400' : 'text-blue-400'}`}>
                      [{l.level}]
                    </span>
                    <span className="text-purple-400 font-semibold select-none whitespace-nowrap">[{l.function}]</span>
                    <span className="text-slate-200 flex-1 break-all">{l.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap min-w-[700px]">
              <thead>
                <tr>
                  {['Time','Level','Function','Message','Details'].map(h => (
                    <th key={h} className="tbl-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-10">
                    <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
                  </td></tr>
                ) : logs.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-10 text-slate-400 text-sm">No log entries found</td></tr>
                ) : logs.map((l, i) => (
                  <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 transition-colors">
                    <td className="tbl-td font-mono text-[11px] text-slate-500 whitespace-nowrap">{l.time}</td>
                    <td className="tbl-td"><LevelBadge lvl={l.level} /></td>
                    <td className="tbl-td text-[12px] font-semibold text-slate-600">{l.function}</td>
                    <td className="tbl-td text-[12px] text-slate-700 max-w-xs truncate">{l.message}</td>
                    <td className="tbl-td text-[11px] text-slate-400">—</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            </div>
            <p className="text-[11px] text-slate-400 mt-3">Showing 1 to {logs.length} of {logs.length} entries</p>
          </>
        )}
      </div>
    </div>
  )
}
