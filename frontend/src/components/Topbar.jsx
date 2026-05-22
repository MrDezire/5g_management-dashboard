import { useState, useEffect } from 'react'
import { Search, Bell, Settings, ChevronDown, Globe, LogOut, Menu } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const PAGE_TITLES = {
  dashboard: { title: 'Welcome back!', sub: 'Monitor and manage your 5G Core network with real-time intelligence.' },
  'network-functions': { title: 'Network Functions', sub: 'Monitor and manage all network functions in the 5G Core.' },
  subscribers: { title: 'Subscribers', sub: 'View and manage all subscribers in the system.' },
  sessions: { title: 'Data Sessions', sub: 'Monitor and manage PDU sessions in the 5G Core.' },
  logs: { title: 'Logs', sub: 'View system logs and events.' },
  alarms: { title: 'Alarms', sub: 'Monitor and manage all system alarms and notifications.' },
  metrics: { title: 'System Metrics', sub: 'Real-time performance metrics and resource utilization.' },
  settings: { title: 'Settings', sub: 'Configure system preferences and manage platform settings.' },
  about: { title: 'About', sub: 'Information about the 5G Core Network Manager platform.' },
  'user-management': { title: 'User Management', sub: 'Approve, decline, activate, deactivate, or delete platform accounts.' }
}

export default function Topbar({ page, alarmCount, onNavigate, onMenuToggle, onLogout, user }) {
  const [ip, setIp] = useState('127.0.0.1')
  const [location, setLocation] = useState({ country: 'India', region: 'UP' })
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [search, setSearch] = useState('')

  const getPageInfo = () => {
    const info = PAGE_TITLES[page] || PAGE_TITLES.dashboard
    if (page === 'dashboard' && user?.username) {
      return {
        title: `Welcome back, ${user.username}! 👋`,
        sub: info.sub
      }
    }
    return info
  }

  const { title, sub } = getPageInfo()

  useEffect(() => {
    fetch('/api/system-info')
      .then(r => r.json())
      .then(d => {
        if (d.local_ip) setIp(d.local_ip)
        if (d.location) {
          setLocation({
            country: d.location.country || 'India',
            region: d.location.region || 'Live'
          })
        }
      })
      .catch(() => {})
  }, [])

  // User initials helper
  const getInitials = () => {
    if (!user?.username) return 'US'
    return user.username.substring(0, 2).toUpperCase()
  }

  return (
    <header className="h-[60px] flex items-center justify-between px-3 md:px-5 bg-white border-b border-gray-100 flex-shrink-0 z-10 gap-2">
      {/* Hamburger for mobile */}
      <button onClick={onMenuToggle} className="lg:hidden flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-50 transition-colors">
        <Menu size={18} className="text-slate-600" />
      </button>

      {/* Left: Title */}
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className="min-w-0 pr-2">
          <h1 className="text-[15px] md:text-[17px] font-bold text-slate-800 leading-tight truncate">{title}</h1>
          <p className="text-[10px] md:text-[11.5px] text-slate-400 font-medium leading-tight truncate hidden sm:block">{sub}</p>
        </div>
      </div>

      {/* Right: IP + Search + Icons + User */}
      <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
        {/* IP Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-100 bg-slate-50">
          <Globe size={13} className="text-blue-600" />
          <div>
            <p className="text-[11px] font-semibold text-slate-700 leading-none">{ip}</p>
            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />{location.country}
            </p>
          </div>
          <div className="flex items-center gap-1 ml-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
            <span className="text-[10px] font-bold text-green-600">{location.region}</span>
          </div>
        </div>

        {/* Search */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-white w-32 lg:w-44">
          <Search size={13} className="text-slate-400 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search anything..."
            className="text-[12px] bg-transparent outline-none text-slate-600 w-full placeholder-slate-300" />
          <kbd className="text-[10px] text-slate-300 font-medium hidden sm:inline">⌘K</kbd>
        </div>

        {/* Bell */}
        <button onClick={() => onNavigate('alarms')}
          className="relative w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-50 transition-colors">
          <Bell size={16} className="text-slate-500" />
          {alarmCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
              {alarmCount}
            </span>
          )}
        </button>

        {/* Settings */}
        <button onClick={() => onNavigate('settings')}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-50 transition-colors">
          <Settings size={16} className="text-slate-500" />
        </button>

        {/* User */}
        <div className="relative">
          <button onClick={() => setUserMenuOpen(o => !o)}
            className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-lg hover:bg-slate-50 transition-colors">
            <div className="w-7 h-7 rounded-full bg-blue-900 flex items-center justify-center text-white text-[11px] font-bold">
              {getInitials()}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-[12px] font-semibold text-slate-700 leading-none">{user?.username || 'User'}</p>
              <p className="text-[10px] text-slate-400">{user?.role || 'Approved User'}</p>
            </div>
            <ChevronDown size={12} className="text-slate-400" />
          </button>
          <AnimatePresence>
            {userMenuOpen && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute right-0 top-full mt-1 w-40 bg-white border border-gray-100 rounded-xl shadow-lg z-50 overflow-hidden">
                <button onClick={() => { setUserMenuOpen(false); onLogout() }}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
                  <LogOut size={14} /> Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
