import { useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { 
  ScanFace, ShieldCheck, Zap, ArrowRight, User, LogOut, 
  LogIn, CheckCircle2, Clock, Activity, Cpu, Sparkles 
} from 'lucide-react'
import toast from 'react-hot-toast'
import authStorage from '../../utils/authStorage'

/* 3D Spatial Biometric Terminal Preview */
function Spatial3DTerminal() {
  const cardRef = useRef(null)
  const [time, setTime] = useState('')
  const [date, setDate] = useState('')
  const [isHovered, setIsHovered] = useState(false)

  // Mouse tilt physics using Framer Motion springs
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  const springConfig = { damping: 25, stiffness: 200 }
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [12, -12]), springConfig)
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-14, 14]), springConfig)

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const width = rect.width
    const height = rect.height
    const xPos = (e.clientX - rect.left) / width - 0.5
    const yPos = (e.clientY - rect.top) / height - 0.5
    mouseX.set(xPos)
    mouseY.set(yPos)
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    mouseX.set(0)
    mouseY.set(0)
  }

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      setDate(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }))
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div 
      className="relative w-full max-w-lg mx-auto perspective-1200 py-6"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      ref={cardRef}
    >
      {/* Volumetric ambient background glow */}
      <div 
        className="absolute -inset-4 rounded-3xl opacity-30 blur-3xl pointer-events-none transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle at center, #00F0FF 0%, #6366F1 50%, transparent 80%)',
          opacity: isHovered ? 0.45 : 0.25,
        }}
      />

      {/* Main 3D Tilted Card Body */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative glass-card rounded-2xl overflow-hidden border border-theme shadow-2xl p-4 sm:p-5"
      >
        {/* Terminal Header Bar */}
        <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-theme" style={{ transform: 'translateZ(20px)' }}>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-cyan-400 uppercase">
              AttendOS Terminal v2.4
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-theme-tertiary">{date}</span>
            <div className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-[10px] font-bold">
              {time || '09:00:00 AM'}
            </div>
          </div>
        </div>

        {/* Biometric Scanning Viewport */}
        <div className="relative rounded-xl overflow-hidden bg-theme-primary border border-cyan-500/30 p-4 min-h-[220px] flex flex-col justify-between items-center" style={{ transform: 'translateZ(30px)' }}>
          {/* Hologram Matrix Background */}
          <div className="absolute inset-0 hologram-grid opacity-30" />

          {/* Laser Scanning Line */}
          <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-laser shadow-[0_0_12px_#00F0FF]" />

          {/* Reticle Target Frame */}
          <div className="relative w-36 h-36 rounded-2xl border-2 border-dashed border-cyan-400/40 flex items-center justify-center my-auto">
            {/* Corner Markers */}
            <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-cyan-400" />
            <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-cyan-400" />
            <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-cyan-400" />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-cyan-400" />

            {/* Central Face Mesh Silhouette */}
            <div className="relative flex flex-col items-center">
              <ScanFace size={52} className="text-cyan-400 animate-pulse" />
              <span className="mt-2 text-[9px] font-mono uppercase tracking-widest text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
                Vector Alignment
              </span>
            </div>
          </div>

          {/* Real-Time Telemetry Bar */}
          <div className="w-full flex items-center justify-between text-[10px] font-mono text-theme-secondary z-10 pt-2 border-t border-theme">
            <div className="flex items-center gap-1.5">
              <Activity size={12} className="text-emerald-400" />
              <span>Biometric Confidence: <strong className="text-emerald-400">99.8%</strong></span>
            </div>
            <div className="flex items-center gap-1">
              <Cpu size={12} className="text-cyan-400" />
              <span>Latency: <strong className="text-cyan-400">18ms</strong></span>
            </div>
          </div>
        </div>

        {/* Live Status Row */}
        <div className="grid grid-cols-3 gap-2 mt-3.5" style={{ transform: 'translateZ(25px)' }}>
          <div className="glass-card p-2.5 rounded-xl border border-theme text-center">
            <div className="text-[10px] text-theme-tertiary">Liveness Check</div>
            <div className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
              <CheckCircle2 size={12} />
              <span>Passed</span>
            </div>
          </div>

          <div className="glass-card p-2.5 rounded-xl border border-theme text-center">
            <div className="text-[10px] text-theme-tertiary">Geofence Radius</div>
            <div className="text-xs font-bold text-cyan-400 flex items-center justify-center gap-1 mt-0.5">
              <ShieldCheck size={12} />
              <span>Within Zone</span>
            </div>
          </div>

          <div className="glass-card p-2.5 rounded-xl border border-theme text-center">
            <div className="text-[10px] text-theme-tertiary">Audit Hash</div>
            <div className="text-xs font-bold text-indigo-400 flex items-center justify-center gap-1 mt-0.5">
              <Clock size={12} />
              <span>Instant</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating 3D Depth Badge 1: Top Right */}
      <motion.div
        className="absolute -top-3 -right-3 sm:-right-5 glass-card px-3 py-2 rounded-xl border border-cyan-400/30 shadow-xl flex items-center gap-2"
        style={{ transform: 'translateZ(50px)' }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        <div>
          <div className="text-[10px] font-bold text-theme-primary">Zero Proxy Check-ins</div>
          <div className="text-[8px] text-theme-tertiary">Anti-Spoofing Active</div>
        </div>
      </motion.div>

      {/* Floating 3D Depth Badge 2: Bottom Left */}
      <motion.div
        className="absolute -bottom-3 -left-3 sm:-left-5 glass-card px-3 py-2 rounded-xl border border-indigo-400/30 shadow-xl flex items-center gap-2"
        style={{ transform: 'translateZ(45px)' }}
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
          <Zap size={14} />
        </div>
        <div>
          <div className="text-[10px] font-bold text-theme-primary">Sub-Second Match</div>
          <div className="text-[8px] text-theme-tertiary">Neural Vision Pipeline</div>
        </div>
      </motion.div>
    </div>
  )
}

export default function Hero() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  const loadUser = () => {
    const storedUser = authStorage.getItem('user')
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
    authStorage.clear()
    setUser(null)
    window.dispatchEvent(new Event('user-updated'))
    toast.success('Logged out securely')
    navigate('/login')
  }

  return (
    <section className="relative min-h-[90vh] flex items-center section-padding pt-24 sm:pt-28 lg:pt-32 overflow-hidden" id="hero">
      {/* Background Ambient Neon Blobs */}
      <div className="ambient-glow bg-cyan-500/20 top-[-10%] left-[-5%]" />
      <div className="ambient-glow bg-indigo-500/20 top-[30%] right-[-10%]" />

      <div className="container-narrow mx-auto relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Column */}
          <motion.div
            className="lg:col-span-7 text-left"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* High-Tech Eyebrow Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-6 glass border border-cyan-500/30 text-cyan-400 shadow-sm">
              <Sparkles size={13} className="text-cyan-400 animate-spin-slow" />
              <span>Next-Gen Workforce Operating System</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-outfit text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-theme-primary leading-[1.08] mb-6">
              Attendance, without <br className="hidden sm:block" />
              the <span className="gradient-text">paperwork.</span>
            </h1>

            {/* Clear, Truthful Value Proposition */}
            <p className="text-base sm:text-lg text-theme-secondary leading-relaxed mb-8 max-w-xl">
              AttendOS unites precision AI face recognition, geofenced mobile clock-ins, automated shift policies, and real-time attendance analytics into a single high-performance cloud platform.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3.5">
              {user ? (
                <>
                  <Link 
                    to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                    className="btn-primary text-sm py-3.5 px-6 shadow-xl shadow-cyan-500/25" 
                    id="hero-cta-primary"
                  >
                    <User size={16} />
                    <span>{user.role === 'admin' ? 'Open Admin Portal' : 'Open Dashboard'}</span>
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="px-5 py-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 font-semibold text-sm transition-all flex items-center justify-center gap-2" 
                    id="hero-cta-secondary"
                  >
                    <LogOut size={16} />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <a 
                    href="#pricing" 
                    className="btn-primary text-sm py-3.5 px-7 shadow-xl shadow-cyan-500/25" 
                    id="hero-cta-primary"
                  >
                    <span>Start 7-Day Free Trial</span>
                    <ArrowRight size={15} />
                  </a>
                  <a 
                    href="#terminal" 
                    className="btn-secondary text-sm py-3.5 px-6" 
                    id="hero-cta-secondary"
                  >
                    <ScanFace size={16} className="text-cyan-400" />
                    <span>Explore Biometric Terminal</span>
                  </a>
                </>
              )}
            </div>

            {/* Architecture Highlights */}
            <div className="mt-10 pt-8 border-t border-theme grid grid-cols-3 gap-2 sm:gap-4 max-w-lg">
              <div>
                <div className="text-sm sm:text-lg font-bold font-outfit text-theme-primary">AI Vision</div>
                <div className="text-[10px] sm:text-xs text-theme-tertiary">Sub-second Match</div>
              </div>
              <div>
                <div className="text-sm sm:text-lg font-bold font-outfit text-theme-primary">Automated</div>
                <div className="text-[10px] sm:text-xs text-theme-tertiary">Cron Deductions</div>
              </div>
              <div>
                <div className="text-sm sm:text-lg font-bold font-outfit text-theme-primary">Zero Setup</div>
                <div className="text-[10px] sm:text-xs text-theme-tertiary">Web & Tablet Ready</div>
              </div>
            </div>
          </motion.div>

          {/* Right Hero Column: 3D Biometric Terminal */}
          <motion.div
            className="lg:col-span-5 flex justify-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Spatial3DTerminal />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
