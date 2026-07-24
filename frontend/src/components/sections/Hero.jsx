import { motion, useInView } from 'framer-motion'
import { useRef, useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, BarChart3, Clock, CheckCircle2, User, LogOut, LogIn } from 'lucide-react'
import toast from 'react-hot-toast'

/* Animated mini dashboard that loops — replaces video preview */
function DashboardPreview() {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      {/* Browser Chrome */}
      <div className="glass-card overflow-hidden" style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.4), 0 0 40px var(--glow-mix)' }}>
        {/* Title Bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b" style={{ borderColor: 'var(--border-primary)' }}>
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <div className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          <div className="flex-1 text-center">
            <div className="inline-block px-4 py-0.5 rounded-md text-xs text-theme-tertiary"
                 style={{ background: 'var(--bg-secondary)' }}>
              dashboard.attendos.io
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="p-4 space-y-3" style={{ background: 'var(--bg-secondary)' }}>
          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Present', value: '94%', color: '#22c55e', icon: CheckCircle2 },
              { label: 'On Leave', value: '4%', color: '#f59e0b', icon: Clock },
              { label: 'Total', value: '2,847', color: '#00BFFF', icon: Users },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                className="rounded-xl p-3 text-center"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.15 }}
              >
                <stat.icon size={14} className="mx-auto mb-1" style={{ color: stat.color }} />
                <div className="text-lg font-bold font-outfit" style={{ color: stat.color }}>
                  {stat.value}
                </div>
                <div className="text-[10px] text-theme-tertiary">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          {/* Mini Chart */}
          <div className="rounded-xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
            <div className="text-xs font-medium text-theme-secondary mb-2 flex items-center gap-1.5">
              <BarChart3 size={12} style={{ color: 'var(--accent-primary)' }} />
              Weekly Attendance
            </div>
            <div className="flex items-end gap-1.5 h-16">
              {[75, 88, 92, 70, 95, 85, 90].map((h, i) => (
                <motion.div
                  key={i}
                  className="flex-1 rounded-md"
                  style={{
                    background: i === 4
                      ? 'var(--accent-gradient)'
                      : 'var(--accent-primary)',
                    opacity: i === 4 ? 1 : 0.4 + (h / 100) * 0.6,
                  }}
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{
                    delay: 1 + i * 0.1,
                    duration: 0.6,
                    ease: 'easeOut',
                  }}
                />
              ))}
            </div>
            <div className="flex justify-between mt-1.5">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} className="text-[9px] text-theme-tertiary flex-1 text-center">{d}</span>
              ))}
            </div>
          </div>

          {/* Employee List */}
          <div className="rounded-xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
            <div className="text-xs font-medium text-theme-secondary mb-2">Recent Check-ins</div>
            {[
              { name: 'Sarah Chen', time: '9:01 AM', status: 'On Time' },
              { name: 'James Wilson', time: '9:15 AM', status: 'Late' },
              { name: 'Priya Sharma', time: '8:55 AM', status: 'On Time' },
            ].map((emp, i) => (
              <motion.div
                key={emp.name}
                className="flex items-center justify-between py-1.5"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.5 + i * 0.2 }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold text-white"
                       style={{ background: 'var(--accent-gradient)' }}>
                    {emp.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <span className="text-xs text-theme-primary">{emp.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-theme-tertiary">{emp.time}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${
                    emp.status === 'On Time'
                      ? 'bg-green-500/15 text-green-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}>
                    {emp.status}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Elements */}
      <motion.div
        className="absolute -top-4 -right-4 w-20 h-20 rounded-2xl glass-card flex items-center justify-center"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="text-center">
          <div className="text-lg font-bold gradient-text">99%</div>
          <div className="text-[8px] text-theme-tertiary">Uptime</div>
        </div>
      </motion.div>

      <motion.div
        className="absolute -bottom-3 -left-3 w-24 h-14 rounded-xl glass-card flex items-center justify-center gap-2 px-2"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
          <CheckCircle2 size={12} className="text-green-400" />
        </div>
        <div>
          <div className="text-[9px] font-semibold text-theme-primary">Verified</div>
          <div className="text-[7px] text-theme-tertiary">Face Match</div>
        </div>
      </motion.div>
    </div>
  )
}

export default function Hero() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  const loadUser = () => {
    const storedUser = localStorage.getItem('user')
    try {
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        setUser(JSON.parse(storedUser))
      } else {
        setUser(null)
      }
    } catch (e) {
      setUser(null)
    }
  }

  useEffect(() => {
    loadUser()
    window.addEventListener('user-updated', loadUser)
    window.addEventListener('storage', loadUser)
    return () => {
      window.removeEventListener('user-updated', loadUser)
      window.removeEventListener('storage', loadUser)
    }
  }, [])

  const handleLogout = () => {
    localStorage.clear()
    setUser(null)
    window.dispatchEvent(new Event('user-updated'))
    toast.success('Logged out securely')
    navigate('/login')
  }

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex items-center section-padding pt-28 lg:pt-32 overflow-hidden"
      id="hero"
    >
      <div className="container-narrow mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-6"
              style={{
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-glow)',
                color: 'var(--accent-primary)',
              }}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent-primary)' }} />
              {user ? `Welcome back, ${user.name || 'User'}!` : 'Now with AI-Powered Face Recognition'}
            </motion.div>

            <h1 className="font-outfit text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight mb-6 text-theme-primary">
              Run Your Workforce{' '}
              <br className="hidden sm:block" />
              Like an{' '}
              <span className="gradient-text">Operating System.</span>
            </h1>

            <p className="text-lg sm:text-xl text-theme-secondary leading-relaxed mb-8 max-w-xl">
              AttendOS brings intelligent attendance tracking, real-time analytics, and seamless workforce management into one powerful platform.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              {user ? (
                <>
                  <Link 
                    to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                    className="btn-primary text-center flex items-center justify-center gap-2" 
                    id="hero-cta-primary"
                  >
                    <User size={18} />
                    <span>{user.role === 'admin' ? 'Go to Admin Portal' : 'Go to Dashboard'}</span>
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="px-6 py-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 font-semibold transition-all text-center flex items-center justify-center gap-2" 
                    id="hero-cta-secondary"
                  >
                    <LogOut size={18} />
                    <span>Logout Account</span>
                  </button>
                </>
              ) : (
                <>
                  <a href="#pricing" className="btn-primary text-center" id="hero-cta-primary">
                    Start Free Trial
                  </a>
                  <Link to="/login" className="btn-secondary text-center flex items-center justify-center gap-2" id="hero-cta-secondary">
                    <LogIn size={18} />
                    <span>Sign In</span>
                  </Link>
                </>
              )}
            </div>

            {/* Social Proof */}
            <motion.div
              className="mt-10 flex items-center gap-4"
              initial={{ opacity: 0 }}
              animate={isInView ? { opacity: 1 } : {}}
              transition={{ delay: 0.8 }}
            >
              <div className="flex -space-x-2">
                {['#00BFFF', '#7B61FF', '#22c55e', '#f59e0b'].map((c, i) => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ background: c, borderColor: 'var(--bg-primary)' }}
                  >
                    {['SK', 'RP', 'AJ', 'ML'][i]}
                  </div>
                ))}
              </div>
              <div>
                <div className="text-sm font-semibold text-theme-primary">2,500+ companies</div>
                <div className="text-xs text-theme-tertiary">trust AttendOS worldwide</div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right: Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, x: 40 }}
            animate={isInView ? { opacity: 1, scale: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <DashboardPreview />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
