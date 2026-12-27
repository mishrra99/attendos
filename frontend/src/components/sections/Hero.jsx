import { useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform, useScroll } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  ScanFace, ShieldCheck, Zap, ArrowRight, User, LogOut,
  CheckCircle2, Clock, Cpu, Sparkles
} from 'lucide-react'
import toast from 'react-hot-toast'
import authStorage from '../../utils/authStorage'

const tickerItems = [
  '128-D Vector Embeddings',
  'Sub-Second Biometric Match',
  'Geofence Radius Enforcement',
  'Automated Absent & Late Crons',
  'Zero Proprietary Hardware',
  'Encrypted Audit Trails',
  'Multi-Role Tenant Isolation',
  'Excel & PDF Compliance Exports',
]

/* Wide Horizontal Machined Ceramic Hardware Console with Scroll Parallax */
function WideHardwareConsole() {
  const wrapRef = useRef(null)
  const [time, setTime] = useState('')
  const [date, setDate] = useState('')
  const [isHovered, setIsHovered] = useState(false)

  // Scroll-linked motion graphics (console settles flat & lifts gently as you scroll)
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ['start end', 'end start'],
  })
  const scrollTiltX = useTransform(scrollYProgress, [0, 0.45, 1], [10, 0, -6])
  const scrollScale = useTransform(scrollYProgress, [0, 0.4, 1], [0.95, 1, 0.98])
  const scrollY = useTransform(scrollYProgress, [0, 1], [28, -22])

  // Subtle mouse tilt on top of scroll tilt
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const springCfg = { damping: 24, stiffness: 190 }
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), springCfg)
  const mouseRotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), springCfg)

  const handleMouseMove = (e) => {
    if (!wrapRef.current) return
    const rect = wrapRef.current.getBoundingClientRect()
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5)
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5)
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
      ref={wrapRef}
      className="relative w-full max-w-5xl mx-auto perspective-1200 pt-2 pb-4"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      {/* Subtle warm halo behind console */}
      <div
        className="absolute -inset-6 rounded-[40px] blur-3xl pointer-events-none transition-opacity duration-700"
        style={{
          background: 'radial-gradient(closest-side, rgba(194,81,45,0.20), transparent 72%) 20% 40% / 55% 65% no-repeat, radial-gradient(closest-side, rgba(36,99,83,0.18), transparent 72%) 80% 60% / 55% 65% no-repeat',
          opacity: isHovered ? 0.95 : 0.72,
        }}
      />

      <motion.div
        style={{
          y: scrollY,
          scale: scrollScale,
          rotateX: scrollTiltX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative glass-card rounded-[32px] p-4 sm:p-6 overflow-hidden"
      >
        {/* Inner Hardware Title Strip */}
        <motion.div
          style={{ rotateX: mouseRotateX, transformStyle: 'preserve-3d' }}
          className="w-full"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-theme">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-60" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--accent)]" />
              </span>
              <span className="text-[11px] font-mono font-semibold tracking-wider text-theme-primary uppercase">
                AttendOS Terminal v2.4
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline text-[10px] font-mono text-theme-tertiary">{date}</span>
              <div className="px-3 py-1 rounded-full nm-inset text-[var(--accent-ink)] font-mono text-[10px] font-semibold">
                {time || '09:00:00 AM'}
              </div>
            </div>
          </div>

          {/* Horizontal Split Inside Wide Console */}
          <div className="grid md:grid-cols-12 gap-4 sm:gap-5 items-stretch">
            {/* Left: Recessed Dark-Graphite Optical Biometric Bay */}
            <div className="md:col-span-7 relative rounded-2xl overflow-hidden nm-screen p-5 min-h-[250px] flex flex-col justify-between items-center">
              <div className="absolute inset-0 dot-grid opacity-70" />
              <div className="absolute left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#e0714d] to-transparent animate-laser" />

              {/* Orbital Gauge & Radar Reticle */}
              <div className="relative w-44 h-44 flex items-center justify-center my-auto">
                <div className="absolute inset-3 rounded-full border border-[#e0714d]/40 animate-radar-pulse" />
                <div className="absolute inset-3 rounded-full border border-[#58bea5]/30 animate-radar-pulse" style={{ animationDelay: '1.3s' }} />

                <svg viewBox="0 0 180 180" className="absolute inset-0 w-full h-full animate-spin-slow" fill="none" aria-hidden="true">
                  <circle cx="90" cy="90" r="82" stroke="rgba(244,241,234,0.2)" strokeWidth="1" strokeDasharray="3 7" />
                  <path d="M90 8 A82 82 0 0 1 164 56" stroke="#e0714d" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M90 172 A82 82 0 0 1 16 124" stroke="#58bea5" strokeWidth="1.8" strokeLinecap="round" />
                </svg>

                <svg viewBox="0 0 140 140" className="absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] animate-spin-reverse-slow" fill="none" aria-hidden="true">
                  <circle cx="70" cy="70" r="64" stroke="rgba(244,241,234,0.16)" strokeWidth="1" strokeDasharray="1 8" />
                </svg>

                <div className="relative w-24 h-24 rounded-2xl border border-[#f4f1ea]/20 flex flex-col items-center justify-center bg-[#232220]/75 backdrop-blur-sm">
                  <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-[#e0714d]" />
                  <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-[#e0714d]" />
                  <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#58bea5]" />
                  <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#58bea5]" />
                  <ScanFace size={40} className="text-[#f4f1ea]" />
                  <span className="mt-1.5 text-[8px] font-mono uppercase tracking-widest text-[#e0714d] font-medium">
                    Vector Alignment
                  </span>
                </div>
              </div>

              {/* Live Signal Waveform Footer */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#d0cac0] z-10 pt-2.5 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <div className="flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
                    {[0, 0.14, 0.28, 0.42, 0.56, 0.7].map((d, idx) => (
                      <span
                        key={idx}
                        className="w-[2.5px] h-3.5 rounded-full bg-[#58bea5] animate-signal-bar"
                        style={{ animationDelay: `${d}s` }}
                      />
                    ))}
                  </div>
                  <span>Biometric Confidence: <strong className="font-semibold text-[#58bea5]">99.8%</strong></span>
                </div>
                <div className="flex items-center gap-1">
                  <Cpu size={12} className="text-[#e0714d]" />
                  <span>Latency: <strong className="font-semibold text-[#f49b7d]">18ms</strong></span>
                </div>
              </div>
            </div>

            {/* Right: Tactile Readout Instruments Column */}
            <div className="md:col-span-5 flex flex-col justify-between gap-3">
              <div className="nm-inset p-4 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-theme-tertiary">Liveness Check</div>
                  <div className="text-sm font-semibold text-[var(--sage)] flex items-center gap-1.5 mt-1">
                    <CheckCircle2 size={14} />
                    <span>Passed</span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-theme-tertiary">Anti-Spoofing Active</div>
              </div>

              <div className="nm-inset p-4 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-theme-tertiary">Geofence Radius</div>
                  <div className="text-sm font-semibold text-[var(--accent-ink)] flex items-center gap-1.5 mt-1">
                    <ShieldCheck size={14} />
                    <span>Within Zone</span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-theme-tertiary">Zero Proxy Check-ins</div>
              </div>

              <div className="nm-inset p-4 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-theme-tertiary">Audit Hash</div>
                  <div className="text-sm font-semibold text-theme-primary flex items-center gap-1.5 mt-1">
                    <Clock size={14} className="text-[var(--ochre)]" />
                    <span>Instant</span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-theme-tertiary">Neural Vision Pipeline</div>
              </div>

              {/* Animated Scan Throughput Bar */}
              <div className="nm-inset p-4 rounded-2xl">
                <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                  <span className="text-theme-tertiary uppercase tracking-wider">Sub-Second Match</span>
                  <span className="text-[var(--sage)] font-semibold">18ms</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 0.94 }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
                    style={{ transformOrigin: 'left center' }}
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] via-[var(--ochre)] to-[var(--sage)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Subtle Floating Kinetic Badges (Desktop only so 360px stays spotless) */}
      <motion.div
        className="hidden lg:flex absolute -top-2 -right-4 glass-card px-3.5 py-2 rounded-2xl items-center gap-2"
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-2.5 h-2.5 rounded-full bg-[var(--sage)]" />
        <div>
          <div className="text-[10px] font-semibold text-theme-primary">Zero Proxy Check-ins</div>
          <div className="text-[8px] text-theme-tertiary">Anti-Spoofing Active</div>
        </div>
      </motion.div>

      <motion.div
        className="hidden lg:flex absolute -bottom-1 -left-4 glass-card px-3.5 py-2 rounded-2xl items-center gap-2"
        animate={{ y: [0, 7, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      >
        <div className="w-7 h-7 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
          <Zap size={14} />
        </div>
        <div>
          <div className="text-[10px] font-semibold text-theme-primary">Sub-Second Match</div>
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
    <section className="relative section-padding pt-28 sm:pt-32 lg:pt-36 pb-12 overflow-hidden" id="hero">
      <div className="ambient-glow bg-[#c2512d]/16 top-[-8%] left-[12%]" />
      <div className="ambient-glow bg-[#246353]/14 top-[18%] right-[6%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* NEW EDITORIAL CENTERED MASTHEAD */}
        <motion.div
          className="text-center max-w-4xl mx-auto mb-10 sm:mb-12"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="eyebrow mb-6"
          >
            <Sparkles size={13} className="text-[var(--accent)]" />
            <span>Next-Gen Workforce Operating System</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="font-outfit text-4xl sm:text-6xl lg:text-[4.85rem] font-semibold tracking-[-0.045em] text-theme-primary leading-[1.01] mb-6"
          >
            Attendance, without <br className="hidden sm:block" />
            the <span className="gradient-text">paperwork.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-lg text-theme-secondary leading-relaxed mb-8 max-w-2xl mx-auto"
          >
            AttendOS unites precision AI face recognition, geofenced mobile clock-ins, automated shift policies, and real-time attendance analytics into a single high-performance cloud platform.
          </motion.p>

          {/* Action Pill Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col sm:flex-row justify-center gap-3.5"
          >
            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin/overview' : '/dashboard'}
                  className="btn-primary text-sm py-3.5 px-7"
                  id="hero-cta-primary"
                >
                  <User size={16} />
                  <span>{user.role === 'admin' ? 'Open Admin Portal' : 'Open Dashboard'}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-5 py-3.5 rounded-full bg-[var(--danger-soft)] hover:opacity-90 text-[var(--danger)] border border-[var(--border)] font-semibold text-sm transition-all flex items-center justify-center gap-2"
                  id="hero-cta-secondary"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <a href="#pricing" className="btn-primary text-sm py-3.5 px-8" id="hero-cta-primary">
                  <span>Start 7-Day Free Trial</span>
                  <ArrowRight size={15} />
                </a>
                <a href="#terminal" className="btn-secondary text-sm py-3.5 px-7" id="hero-cta-secondary">
                  <ScanFace size={16} className="text-[var(--accent)]" />
                  <span>Explore Biometric Terminal</span>
                </a>
              </>
            )}
          </motion.div>

          {/* Compact Recessed Spec Trio */}
          <div className="mt-8 inline-grid grid-cols-3 gap-2.5 sm:gap-4 max-w-lg w-full">
            <div className="nm-inset px-3 py-2.5 rounded-2xl">
              <div className="text-xs sm:text-sm font-semibold font-outfit text-theme-primary">AI Vision</div>
              <div className="text-[10px] text-theme-tertiary">Sub-second Match</div>
            </div>
            <div className="nm-inset px-3 py-2.5 rounded-2xl">
              <div className="text-xs sm:text-sm font-semibold font-outfit text-theme-primary">Automated</div>
              <div className="text-[10px] text-theme-tertiary">Cron Deductions</div>
            </div>
            <div className="nm-inset px-3 py-2.5 rounded-2xl">
              <div className="text-xs sm:text-sm font-semibold font-outfit text-theme-primary">Zero Setup</div>
              <div className="text-[10px] text-theme-tertiary">Web & Tablet Ready</div>
            </div>
          </div>
        </motion.div>

        {/* WIDE HARDWARE CONSOLE WITH SCROLL PARALLAX */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <WideHardwareConsole />
        </motion.div>
      </div>

      {/* KINETIC CAPABILITY MARQUEE STRIP */}
      <div className="mt-14 pt-5 border-t border-theme marquee-wrap overflow-hidden" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}>
        <div className="animate-marquee gap-4 items-center">
          {[...tickerItems, ...tickerItems].map((label, idx) => (
            <div
              key={`${label}-${idx}`}
              className="flex items-center gap-3 px-4 py-2 mr-3 rounded-full nm-inset text-[11px] font-mono text-theme-secondary whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
