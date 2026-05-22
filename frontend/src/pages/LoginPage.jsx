import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPass, setShowPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true); setError(''); setSuccessMsg('')

    if (isRegister) {
      if (password !== confirmPassword) {
        setError('Passwords do not match')
        setLoading(false)
        return
      }
      try {
        const r = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, username, password })
        })
        const d = await r.json()
        if (d.success) {
          setSuccessMsg(d.message || 'Registration request submitted. Pending admin approval.')
          setIsRegister(false)
          // Reset registration specific fields
          setEmail('')
          setPassword('')
          setConfirmPassword('')
        } else {
          setError(d.error || 'Registration failed')
        }
      } catch {
        setError('Connection failed. Is the server running?')
      }
    } else {
      try {
        const r = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        })
        const d = await r.json()
        if (d.success) {
          onLogin()
        } else {
          setError(d.error || 'Invalid username or password')
        }
      } catch {
        setError('Connection failed. Is the server running?')
      }
    }
    setLoading(false)
  }

  const toggleMode = () => {
    setIsRegister(!isRegister)
    setError('')
    setSuccessMsg('')
    setUsername('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
  }

  return (
    /* Full-screen background container */
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat font-inter overflow-x-hidden"
      style={{ backgroundImage: 'url(/images/loginpagebackground.png)' }}
    >
      {/* ── MOBILE / TABLET (< lg): Centred card over background ── */}
      <div className="flex lg:hidden min-h-screen flex-col">

        {/* Logos bar — scrolls horizontally if tight */}
        <div className="flex items-center gap-2 p-4 flex-shrink-0 overflow-x-auto">
          <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-2 h-[50px] flex-shrink-0">
            <img src="/images/iiitdm_logo.png" alt="IIITDM" className="h-full object-contain" />
            <div className="ml-2 flex flex-col justify-center">
              <span className="text-[#0f2657] font-bold text-[13px] leading-none">IIITDM</span>
              <span className="text-slate-500 text-[9px] font-semibold tracking-widest mt-0.5">KURNOOL</span>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-2 h-[50px] flex-shrink-0">
            <img src="/images/trigun_logo.png" alt="Trigun" className="h-full object-contain" />
            <div className="ml-2 flex flex-col justify-center">
              <span className="text-[#0f2657] font-bold text-[9px] leading-tight">TRIGUN ROBOTIC SYSTEMS</span>
              <span className="text-[#0f2657] font-semibold text-[8px] leading-tight mt-0.5">PRIVATE LIMITED</span>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-2 h-[50px] flex-shrink-0">
            <img src="/images/5glab.jpeg" alt="5G Lab" className="h-full object-contain rounded-md" />
          </div>
        </div>

        {/* Centered card */}
        <div className="flex-1 flex items-center justify-center p-4 py-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="w-full max-w-sm bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-6"
          >
            <h2 className="text-[22px] font-bold text-slate-800 mb-0.5">
              {isRegister ? 'Account Request' : 'Welcome Back!'}
            </h2>
            <p className="text-slate-500 text-[13px] mb-5">
              {isRegister ? 'Submit registration for admin approval' : 'Sign in to continue'}
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2.5 rounded-lg mb-4">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-xs px-3 py-2.5 rounded-lg mb-4">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Email Address</label>
                  <div className="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-lg px-3 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                    <span className="text-slate-400 flex-shrink-0 text-sm">✉️</span>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="flex-1 bg-transparent outline-none text-[13px] text-slate-700 placeholder-slate-400 min-w-0"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Username</label>
                <div className="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-lg px-3 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <span className="text-slate-400 flex-shrink-0 text-sm">👤</span>
                  <input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="flex-1 bg-transparent outline-none text-[13px] text-slate-700 placeholder-slate-400 min-w-0"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Password</label>
                <div className="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-lg px-3 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <span className="text-slate-400 flex-shrink-0 text-sm">🔒</span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="flex-1 bg-transparent outline-none text-[13px] text-slate-700 placeholder-slate-400 min-w-0"
                    required
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Confirm Password</label>
                  <div className="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-lg px-3 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                    <span className="text-slate-400 flex-shrink-0 text-sm">🔒</span>
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="flex-1 bg-transparent outline-none text-[13px] text-slate-700 placeholder-slate-400 min-w-0"
                      required
                    />
                    <button type="button" onClick={() => setShowConfirmPass(s => !s)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
                      {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#0047ff] hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 text-white font-semibold text-[14px] py-3 rounded-lg transition-colors"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  isRegister ? '→ Submit Account Request' : '→ Sign In'
                )}
              </button>
            </form>

            {/* Toggle Link */}
            <div className="mt-4 text-center">
              <button onClick={toggleMode} className="text-[#0047ff] hover:underline text-xs font-semibold">
                {isRegister ? 'Already have an account? Sign In' : 'Submit Account Registration Request'}
              </button>
            </div>

            {/* About section */}
            <div className="mt-5 border border-gray-100 bg-slate-50/50 rounded-xl p-4">
              <h3 className="text-[#0047ff] font-bold text-[12px] mb-3">About</h3>
              <div className="space-y-2">
                {[
                  { l: 'Developed By', v: 'IIITDM Kurnool & Trigun' },
                  { l: 'Version', v: 'v1.0.0' },
                  { l: 'Build', v: '2026.05.21' },
                ].map(({ l, v }) => (
                  <div key={l} className="flex justify-between items-start gap-3">
                    <span className="text-slate-400 text-[10px] font-medium whitespace-nowrap">{l}</span>
                    <span className="text-[#0f2657] text-[10px] font-semibold text-right">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── DESKTOP (lg+): Right-panel full-height layout ── */}
      <div className="hidden lg:flex min-h-screen">

        {/* Left area — logos + title image (absorbs remaining space) */}
        <div className="flex-1 relative">
          {/* Logos */}
          <div className="absolute top-8 left-8 flex items-center gap-4 z-10">
            <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-3 h-[70px]">
              <img src="/images/iiitdm_logo.png" alt="IIITDM Kurnool" className="h-full object-contain" />
              <div className="ml-3 flex flex-col justify-center">
                <span className="text-[#0f2657] font-bold text-lg leading-none tracking-wide">IIITDM</span>
                <span className="text-slate-500 text-xs font-semibold tracking-widest mt-1">KURNOOL</span>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-3 h-[70px] max-w-[200px]">
              <img src="/images/trigun_logo.png" alt="Trigun Robotics" className="h-full object-contain" />
              <div className="ml-3 flex flex-col justify-center">
                <span className="text-[#0f2657] font-bold text-[10px] leading-tight">TRIGUN ROBOTIC SYSTEMS</span>
                <span className="text-[#0f2657] font-semibold text-[9px] leading-tight mt-0.5">PRIVATE LIMITED</span>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-lg flex items-center justify-center p-3 h-[70px]">
              <img src="/images/5glab.jpeg" alt="5G Lab" className="h-full object-contain rounded-md" />
            </div>
          </div>

          {/* Title image */}
          <div className="absolute top-[130px] left-8 z-10 pointer-events-none mt-2 pr-4">
            <img
              src="/images/1000238714.png"
              alt="5G Core Network Management"
              className="max-w-[380px] xl:max-w-[480px] w-full h-auto object-contain"
              onError={e => e.target.style.display = 'none'}
            />
          </div>
        </div>

        {/* Right login panel */}
        <div className="w-[520px] xl:w-[620px] flex-shrink-0 flex flex-col">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="flex-1 bg-white/95 backdrop-blur-md rounded-l-[40px] shadow-2xl
                       px-10 xl:px-16 py-12 flex flex-col justify-center overflow-y-auto"
          >
            <h2 className="text-[26px] xl:text-[28px] font-bold text-slate-800 mb-1 text-center sm:text-left">
              {isRegister ? 'Account Request' : 'Welcome to the 5g core system manager'}
            </h2>
            <p className="text-slate-500 text-[14px] mb-8 text-center sm:text-left">
              {isRegister ? 'Submit your account details for admin approval' : 'Sign in to continue'}
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg mb-6">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-lg mb-6">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {isRegister && (
                <div>
                  <label className="block text-[12px] font-bold text-slate-700 mb-1.5">Email Address</label>
                  <div className="flex items-center gap-3 bg-slate-50 border border-gray-200 rounded-lg px-4 py-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                    <span className="text-slate-400 flex-shrink-0">✉️</span>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="Enter email address"
                      className="flex-1 bg-transparent outline-none text-[14px] text-slate-700 placeholder-slate-400 min-w-0"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1.5">Username</label>
                <div className="flex items-center gap-3 bg-slate-50 border border-gray-200 rounded-lg px-4 py-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <span className="text-slate-400 flex-shrink-0">👤</span>
                  <input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter username"
                    className="flex-1 bg-transparent outline-none text-[14px] text-slate-700 placeholder-slate-400 min-w-0"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-700 mb-1.5">Password</label>
                <div className="flex items-center gap-3 bg-slate-50 border border-gray-200 rounded-lg px-4 py-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <span className="text-slate-400 flex-shrink-0">🔒</span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="flex-1 bg-transparent outline-none text-[14px] text-slate-700 placeholder-slate-400 min-w-0"
                    required
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)} className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0">
                    {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <div>
                  <label className="block text-[12px] font-bold text-slate-700 mb-1.5">Confirm Password</label>
                  <div className="flex items-center gap-3 bg-slate-50 border border-gray-200 rounded-lg px-4 py-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                    <span className="text-slate-400 flex-shrink-0">🔒</span>
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="flex-1 bg-transparent outline-none text-[14px] text-slate-700 placeholder-slate-400 min-w-0"
                      required
                    />
                    <button type="button" onClick={() => setShowConfirmPass(s => !s)} className="text-slate-400 hover:text-slate-600 transition-colors flex-shrink-0">
                      {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#0047ff] hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 text-white font-semibold text-[15px] py-3.5 rounded-lg transition-colors mt-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  isRegister ? '→ Submit Account Request' : '→ Sign In'
                )}
              </button>
            </form>

            {/* Toggle Link */}
            <div className="mt-4 text-center">
              <button onClick={toggleMode} className="text-[#0047ff] hover:underline text-sm font-semibold">
                {isRegister ? 'Already have an account? Sign In' : 'Need an account? Submit Registration Request'}
              </button>
            </div>

            {/* About section */}
            <div className="mt-8 border border-gray-100 bg-slate-50/50 rounded-xl p-5">
              <h3 className="text-[#0047ff] font-bold text-[14px] mb-4">About</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-4">
                  <span className="text-slate-400 text-[11px] font-medium whitespace-nowrap">Developed By</span>
                  <div className="text-right flex flex-col">
                    <span className="text-[#0f2657] text-[11px] font-semibold">IIITDM Kurnool</span>
                    <span className="text-[#0f2657] text-[11px] font-semibold">TRIGUN ROBOTIC SYSTEMS PRIVATE LIMITED</span>
                  </div>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-slate-400 text-[11px] font-medium whitespace-nowrap">Department</span>
                  <span className="text-[#0f2657] text-[11px] font-medium text-right">Department of Electronics &amp; Communication Engineering</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-slate-400 text-[11px] font-medium whitespace-nowrap">Institute</span>
                  <span className="text-[#0f2657] text-[11px] font-medium text-right max-w-[200px]">Indian Institute of Information Technology, Design and Manufacturing, Kurnool</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
