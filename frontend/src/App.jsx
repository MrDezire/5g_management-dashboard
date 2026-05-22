import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import LoginPage from './pages/LoginPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NetworkFunctions from './pages/NetworkFunctions.jsx'
import Subscribers from './pages/Subscribers.jsx'
import DataSessions from './pages/DataSessions.jsx'
import Logs from './pages/Logs.jsx'
import Alarms from './pages/Alarms.jsx'
import SystemMetrics from './pages/SystemMetrics.jsx'
import Settings from './pages/Settings.jsx'
import About from './pages/About.jsx'
import UserManagement from './pages/UserManagement.jsx'

export default function App() {
  const [authed, setAuthed] = useState(false)
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [page, setPage] = useState('dashboard')
  const [alarmCount, setAlarmCount] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const fetchAuthStatus = () => {
    fetch('/api/auth/status')
      .then(r => r.json())
      .then(d => {
        setAuthed(d.authenticated)
        if (d.authenticated) {
          setUser(d)
        } else {
          setUser(null)
        }
        setChecking(false)
      })
      .catch(() => setChecking(false))
  }

  useEffect(() => {
    fetchAuthStatus()
  }, [])

  useEffect(() => {
    if (!authed) return
    const poll = () =>
      fetch('/api/alarms').then(r => r.json()).then(d => setAlarmCount(Array.isArray(d) ? d.filter(a => a.status === 'Active').length : 0)).catch(() => {})
    poll()
    const iv = setInterval(poll, 30000)
    return () => clearInterval(iv)
  }, [authed])

  const handleLoginSuccess = () => {
    setChecking(true)
    fetch('/api/auth/status')
      .then(r => r.json())
      .then(d => {
        setAuthed(d.authenticated)
        if (d.authenticated) {
          setUser(d)
        }
        setChecking(false)
      })
      .catch(() => {
        setAuthed(true)
        setChecking(false)
      })
  }

  if (checking) return (
    <div className="flex items-center justify-center h-screen bg-page">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-slate-500 text-sm font-medium">Loading...</span>
      </div>
    </div>
  )

  if (!authed) return <LoginPage onLogin={handleLoginSuccess} />

  const pages = {
    dashboard: Dashboard,
    'network-functions': NetworkFunctions,
    subscribers: Subscribers,
    sessions: DataSessions,
    logs: Logs,
    alarms: Alarms,
    metrics: SystemMetrics,
    settings: Settings,
    about: About,
    'user-management': UserManagement
  }
  const PageComponent = pages[page] || Dashboard

  const handleNavigate = (p) => {
    setPage(p)
    setSidebarOpen(false) // close drawer on mobile after navigation
  }

  return (
    <div className="flex h-screen bg-page overflow-hidden font-inter">
      {/* Mobile overlay backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - hidden on mobile unless open, always visible on lg+ */}
      <div className={`
        fixed lg:relative inset-y-0 left-0 z-50 lg:z-auto
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex-shrink-0
      `}>
        <Sidebar activePage={page} onNavigate={handleNavigate} alarmCount={alarmCount} user={user} />
      </div>

      {/* Main content area - always gets full width properly */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden w-full">
        <Topbar
          page={page}
          alarmCount={alarmCount}
          onNavigate={setPage}
          onMenuToggle={() => setSidebarOpen(o => !o)}
          onLogout={() => { fetch('/api/logout', { method: 'POST' }); setAuthed(false); setUser(null) }}
          user={user}
        />
        <main className="flex-1 overflow-y-auto p-3 md:p-5">
          <AnimatePresence mode="wait">
            <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <PageComponent onNavigate={setPage} />
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="text-center text-xs text-slate-400 py-2 border-t border-gray-100 bg-white flex-shrink-0">
          © 2026 IIITDM Kurnool. All rights reserved.
        </footer>
      </div>
    </div>
  )
}
