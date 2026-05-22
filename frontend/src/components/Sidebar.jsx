import { LayoutDashboard, Network, Users, Activity, FileText, Bell, BarChart2, Settings, Info, CheckCircle, ShieldCheck } from 'lucide-react'
import { motion } from 'framer-motion'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'network-functions', label: 'Network Functions', Icon: Network },
  { id: 'subscribers', label: 'Subscribers', Icon: Users },
  { id: 'sessions', label: 'Data Sessions', Icon: Activity },
  { id: 'logs', label: 'Logs', Icon: FileText },
  { id: 'alarms', label: 'Alarms', Icon: Bell, badge: true },
  { id: 'metrics', label: 'System Metrics', Icon: BarChart2 },
  { id: 'settings', label: 'Settings', Icon: Settings },
  { id: 'about', label: 'About', Icon: Info },
]

export default function Sidebar({ activePage, onNavigate, alarmCount, user }) {
  // Dynamically insert "User Management" if the user is a Master Admin
  const navItems = [...NAV]
  if (user?.role === 'Master Admin') {
    const settingsIndex = navItems.findIndex(item => item.id === 'settings')
    if (settingsIndex !== -1) {
      navItems.splice(settingsIndex, 0, { id: 'user-management', label: 'User Management', Icon: ShieldCheck })
    } else {
      navItems.push({ id: 'user-management', label: 'User Management', Icon: ShieldCheck })
    }
  }

  return (
    <aside className="w-[168px] xl:w-[190px] flex-shrink-0 bg-white border-r border-gray-100 flex flex-col h-screen overflow-hidden">
      {/* Brand */}
      <div className="flex flex-col items-center pt-4 pb-3 px-3 border-b border-gray-100">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src="/static/images/iiitdm_logo.png" alt="IIITDM"
            className="w-9 h-9 xl:w-11 xl:h-11 object-contain"
            onError={e => { e.target.style.display = 'none' }} />
          <img src="/static/images/logo2.png" alt="Logo"
            className="w-9 h-9 xl:w-11 xl:h-11 object-contain"
            onError={e => { e.target.style.display = 'none' }} />
        </div>
        <h1 className="text-[12px] xl:text-[13px] font-bold text-slate-800 tracking-wide text-center leading-tight">IIITDM KURNOOL</h1>
        <p className="text-[9px] xl:text-[10px] text-slate-400 font-medium text-center mt-0.5 leading-tight">5G Core Network</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-0.5 overflow-x-hidden">
        {navItems.map(({ id, label, Icon, badge }) => {
          const active = activePage === id
          return (
            <motion.button key={id} whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate(id)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors rounded-lg mx-1 ${active ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Icon size={15} className={`flex-shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
              <span className="text-[11.5px] xl:text-[12.5px] leading-tight flex-1 text-left truncate">{label}</span>
              {badge && alarmCount > 0 && (
                <span className={`text-[9px] xl:text-[10px] font-bold px-1 py-0.5 rounded-full min-w-[16px] text-center flex-shrink-0 ${active ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white'}`}>
                  {alarmCount}
                </span>
              )}
            </motion.button>
          )
        })}
      </nav>

      {/* System Status */}
      <div className="mx-2 mb-2 p-2 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden">
        <div className="flex items-center gap-2">
          <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
          <div>
            <p className="text-[9px] text-slate-400 font-medium">System Status</p>
            <p className="text-[11px] font-bold text-green-600">Healthy</p>
          </div>
        </div>
        <p className="text-[9px] text-slate-400 mt-1">All systems operational</p>
      </div>

      {/* Tower Image */}
      <div className="mt-auto">
        <img src="/static/images/loginpagebackground.png" alt="5G Tower"
          className="w-full block object-cover"
          style={{ maxHeight: '276px' }}
          onError={e => { e.target.style.display = 'none' }} />
      </div>
    </aside>
  )
}
