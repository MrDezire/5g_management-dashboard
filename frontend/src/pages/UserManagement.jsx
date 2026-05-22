import { useState, useEffect } from 'react'
import { Search, Filter, Check, X, Shield, Trash2, Key, RefreshCw, AlertTriangle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('all') // all, pending, approved, blocked

  // Password reset modal state
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetSuccess, setResetSuccess] = useState('')
  const [resetLoading, setResetLoading] = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/admin/users')
      if (r.ok) {
        const data = await r.json()
        setUsers(data)
      }
    } catch (e) {
      console.error("Error fetching users:", e)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleUpdateStatus = async (username, status) => {
    try {
      const r = await fetch(`/api/admin/users/${username}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      const d = await r.json()
      if (r.ok) {
        fetchUsers()
      } else {
        alert(d.error || 'Failed to update user status')
      }
    } catch {
      alert('Network error')
    }
  }

  const handleUpdateRole = async (username, role) => {
    try {
      const r = await fetch(`/api/admin/users/${username}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      })
      const d = await r.json()
      if (r.ok) {
        fetchUsers()
      } else {
        alert(d.error || 'Failed to update user role')
      }
    } catch {
      alert('Network error')
    }
  }

  const handleDeleteUser = async (username) => {
    if (!confirm(`Are you sure you want to permanently delete user "${username}"?`)) return
    try {
      const r = await fetch(`/api/admin/users/${username}`, { method: 'DELETE' })
      const d = await r.json()
      if (r.ok) {
        fetchUsers()
      } else {
        alert(d.error || 'Failed to delete user')
      }
    } catch {
      alert('Network error')
    }
  }

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 6) {
      return setResetError('Password must be at least 6 characters long')
    }
    setResetLoading(true)
    setResetError('')
    setResetSuccess('')
    try {
      const r = await fetch(`/api/admin/users/${selectedUser}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      })
      const d = await r.json()
      if (r.ok) {
        setResetSuccess('Password reset successfully')
        setNewPassword('')
        setTimeout(() => {
          setResetModalOpen(false)
          setResetSuccess('')
        }, 1500)
      } else {
        setResetError(d.error || 'Failed to reset password')
      }
    } catch {
      setResetError('Network error')
    }
    setResetLoading(false)
  }

  const openResetModal = (username) => {
    setSelectedUser(username)
    setNewPassword('')
    setResetError('')
    setResetSuccess('')
    setResetModalOpen(true)
  }

  const filteredUsers = users.filter(u => {
    // Search match
    const matchSearch = 
      (u.username || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase())
    
    if (!matchSearch) return false

    // Tab filter
    if (activeTab === 'pending') return u.status === 'pending'
    if (activeTab === 'approved') return u.status === 'approved'
    if (activeTab === 'blocked') return u.status === 'disabled' || u.status === 'rejected'
    return true
  })

  // Stats
  const totalUsers = users.length
  const pendingCount = users.filter(u => u.status === 'pending').length
  const approvedCount = users.filter(u => u.status === 'approved').length
  const blockedCount = users.filter(u => u.status === 'disabled' || u.status === 'rejected').length

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-50 text-green-700 border border-green-200'
      case 'pending': return 'bg-amber-50 text-amber-700 border border-amber-200'
      case 'disabled': return 'bg-rose-50 text-rose-700 border border-rose-200'
      case 'rejected': return 'bg-slate-100 text-slate-600 border border-slate-200'
      default: return 'bg-slate-50 text-slate-500 border border-slate-100'
    }
  }

  const formatDateTime = (isoString) => {
    if (!isoString) return '—'
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return isoString
    }
  }

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: '👥', label: 'Total Users', value: totalUsers, color: '#2563eb' },
          { icon: '⏳', label: 'Pending Requests', value: pendingCount, color: '#d97706' },
          { icon: '✅', label: 'Approved Users', value: approvedCount, color: '#16a34a' },
          { icon: '🚫', label: 'Blocked / Rejected', value: blockedCount, color: '#e11d48' },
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

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'all', label: 'All Users' },
          { id: 'pending', label: `Pending Requests (${pendingCount})` },
          { id: 'approved', label: 'Approved Users' },
          { id: 'blocked', label: 'Blocked / Rejected' }
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 text-[12px] font-semibold whitespace-nowrap transition-all ${activeTab === t.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Table Card */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 bg-white w-full sm:w-auto">
            <Search size={13} className="text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users by name or email..."
              className="text-[12px] outline-none text-slate-600 placeholder-slate-300 w-64" />
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button onClick={fetchUsers} className="flex items-center gap-1.5 text-[12px] text-slate-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-slate-50">
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap min-w-[800px]">
            <thead>
              <tr>
                {['Username', 'Email Address', 'Role', 'Status', 'Requested At', 'Actions'].map(h => (
                  <th key={h} className="tbl-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10">
                    <div className="flex justify-center">
                      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400 text-sm">No users found</td>
                </tr>
              ) : filteredUsers.map((u, i) => (
                <motion.tr key={u.username} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 transition-colors">
                  <td className="tbl-td font-semibold text-slate-700 text-[13px]">{u.username}</td>
                  <td className="tbl-td text-[13px]">{u.email}</td>
                  <td className="tbl-td">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${u.role === 'Master Admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {u.role}
                      </span>
                      {u.role !== 'Master Admin' && (
                        <button onClick={() => handleUpdateRole(u.username, 'Master Admin')} className="text-purple-600 hover:text-purple-800 text-[10px] font-bold underline">
                          Make Admin
                        </button>
                      )}
                      {u.role === 'Master Admin' && u.username !== 'admin' && (
                        <button onClick={() => handleUpdateRole(u.username, 'Approved User')} className="text-blue-600 hover:text-blue-800 text-[10px] font-bold underline">
                          Make User
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="tbl-td">
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(u.status)}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="tbl-td text-[12px] text-slate-500">{formatDateTime(u.created_at)}</td>
                  <td className="tbl-td">
                    <div className="flex items-center gap-3">
                      {/* Approve / Reject for Pending */}
                      {u.status === 'pending' && (
                        <>
                          <button onClick={() => handleUpdateStatus(u.username, 'approved')} title="Approve Request"
                            className="flex items-center justify-center w-7 h-7 bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 rounded-lg transition-colors">
                            <Check size={14} />
                          </button>
                          <button onClick={() => handleUpdateStatus(u.username, 'rejected')} title="Reject Request"
                            className="flex items-center justify-center w-7 h-7 bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors">
                            <X size={14} />
                          </button>
                        </>
                      )}

                      {/* Activate / Deactivate for Existing Approved/Disabled */}
                      {u.status === 'approved' && u.role !== 'Master Admin' && (
                        <button onClick={() => handleUpdateStatus(u.username, 'disabled')}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800 border border-rose-100 px-2 py-1 rounded-md hover:bg-rose-50 transition-colors">
                          Deactivate
                        </button>
                      )}
                      {u.status === 'disabled' && (
                        <button onClick={() => handleUpdateStatus(u.username, 'approved')}
                          className="text-xs font-semibold text-green-600 hover:text-green-800 border border-green-100 px-2 py-1 rounded-md hover:bg-green-50 transition-colors">
                          Activate
                        </button>
                      )}
                      {u.status === 'rejected' && (
                        <button onClick={() => handleUpdateStatus(u.username, 'approved')}
                          className="text-xs font-semibold text-green-600 hover:text-green-800 border border-green-100 px-2 py-1 rounded-md hover:bg-green-50 transition-colors">
                          Approve Request
                        </button>
                      )}

                      {/* Password Reset */}
                      <button onClick={() => openResetModal(u.username)} title="Reset Password"
                        className="flex items-center justify-center w-7 h-7 text-slate-500 hover:text-blue-600 border border-slate-200 hover:border-blue-200 rounded-lg transition-colors hover:bg-blue-50">
                        <Key size={14} />
                      </button>

                      {/* Delete */}
                      {u.role !== 'Master Admin' && (
                        <button onClick={() => handleDeleteUser(u.username)} title="Delete User"
                          className="flex items-center justify-center w-7 h-7 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded-lg transition-colors hover:bg-rose-50">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-400 mt-3">Showing 1 to {filteredUsers.length} of {filteredUsers.length} entries</p>
      </div>

      {/* Password Reset Modal */}
      <AnimatePresence>
        {resetModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden border border-gray-100">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-[15px] text-slate-800">Reset User Password</h3>
                <button onClick={() => setResetModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
              </div>
              <form onSubmit={handleResetPasswordSubmit} className="p-5 space-y-4">
                {resetError && <p className="text-xs text-rose-500 bg-rose-50 p-2 rounded-lg font-medium">{resetError}</p>}
                {resetSuccess && <p className="text-xs text-green-700 bg-green-50 p-2 rounded-lg font-medium">{resetSuccess}</p>}
                
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Target User</label>
                  <input value={selectedUser || ''} disabled
                    className="w-full border border-gray-100 bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-500 font-semibold" />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">New Password</label>
                  <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimum 6 characters"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 text-slate-700" required />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setResetModalOpen(false)}
                    className="border border-gray-200 rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                  <button type="submit" disabled={resetLoading}
                    className="btn-primary px-4 py-2 text-xs flex items-center gap-1.5">
                    {resetLoading ? 'Resetting...' : 'Update Password'}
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
