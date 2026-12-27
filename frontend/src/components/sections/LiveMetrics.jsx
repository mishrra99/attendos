import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Building2, Users, CheckCircle2, ShieldCheck, Activity, RefreshCw } from 'lucide-react'

function AnimatedCounter({ value, duration = 1.5 }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const target = typeof value === 'number' ? value : parseInt(value, 10) || 0
    if (target === 0) {
      setCount(0)
      return
    }

    let start = 0
    const steps = 30
    const increment = target / steps
    const stepTime = (duration * 1000) / steps

    const timer = setInterval(() => {
      start += increment
      if (start >= target) {
        setCount(target)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [value, duration])

  return <span>{count.toLocaleString('en-IN')}</span>
}

export default function LiveMetrics() {
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const fetchMetrics = async () => {
    setLoading(true)
    setError(false)
    try {
      const isLocal = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1')
      const apiUrl = isLocal ? '/api/public-metrics' : 'https://attendos-backend.onrender.com/api/public-metrics'
      
      const res = await fetch(apiUrl)
      if (res.ok) {
        const json = await res.json()
        if (json.success && json.data) {
          setMetrics(json.data)
        } else {
          setError(true)
        }
      } else {
        setError(true)
      }
    } catch (e) {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMetrics()
  }, [])

  return (
    <section className="relative py-12 border-y border-theme bg-theme-secondary/40 backdrop-blur-sm" id="metrics">
      <div className="container-narrow mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[var(--accent-ink)] uppercase tracking-[0.08em] mb-1">
              <span className="w-2 h-2 rounded-full bg-[var(--sage)]" />
              Live Platform Telemetry
            </div>
            <p className="text-xs text-theme-tertiary">
              Aggregate statistics queried in real time from the AttendOS production database.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-full bg-[var(--sage-soft)] border border-[var(--border)] text-[var(--sage)] font-mono text-[11px] font-semibold flex items-center gap-1.5">
              <Activity size={13} />
              <span>System: {metrics?.systemStatus || 'Operational'}</span>
            </div>
            <button
              onClick={fetchMetrics}
              className="p-2 rounded-full bg-[var(--surface)] border border-theme text-theme-secondary hover:text-[var(--accent)] transition-all text-xs flex items-center gap-1"
              style={{ boxShadow: 'var(--nm-out-sm)' }}
              title="Refresh live metrics"
              aria-label="Refresh live metrics"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* 1. Organizations */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0 }}
            className="glass-card p-5 rounded-3xl relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-theme-tertiary uppercase tracking-wider">Organizations</span>
              <div className="w-9 h-9 rounded-xl nm-inset text-[var(--accent)] flex items-center justify-center">
                <Building2 size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-semibold font-outfit text-theme-primary tracking-[-0.03em]">
                <AnimatedCounter value={metrics?.totalOrganizations || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Active workspaces provisioned</div>
            <svg viewBox="0 0 120 28" className="w-full h-7 mt-3 overflow-visible" fill="none" aria-hidden="true">
              <motion.path
                d="M2 22 L20 18 L36 20 L54 12 L72 15 L92 6 L118 8"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>

          {/* 2. Enrolled Employees */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.06 }}
            className="glass-card p-5 rounded-3xl relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-theme-tertiary uppercase tracking-wider">Enrolled Staff</span>
              <div className="w-9 h-9 rounded-xl nm-inset text-[var(--ochre)] flex items-center justify-center">
                <Users size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-semibold font-outfit text-theme-primary tracking-[-0.03em]">
                <AnimatedCounter value={metrics?.totalEmployeesEnrolled || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Biometric profiles registered</div>
            <svg viewBox="0 0 120 28" className="w-full h-7 mt-3 overflow-visible" fill="none" aria-hidden="true">
              <motion.path
                d="M2 24 L24 20 L42 16 L60 18 L80 10 L100 11 L118 4"
                stroke="var(--ochre)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.25, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>

          {/* 3. Verified Clock-ins */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.12 }}
            className="glass-card p-5 rounded-3xl relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-theme-tertiary uppercase tracking-wider">Verified Events</span>
              <div className="w-9 h-9 rounded-xl nm-inset text-[var(--sage)] flex items-center justify-center">
                <CheckCircle2 size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-24 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-semibold font-outfit text-theme-primary tracking-[-0.03em]">
                <AnimatedCounter value={metrics?.totalAttendanceEvents || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Cryptographic attendance logs</div>
            <svg viewBox="0 0 120 28" className="w-full h-7 mt-3 overflow-visible" fill="none" aria-hidden="true">
              <motion.path
                d="M2 18 L18 18 L28 6 L38 24 L48 14 L64 14 L74 8 L84 20 L96 12 L118 12"
                stroke="var(--sage)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>

          {/* 4. Sub-Second Uptime */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.18 }}
            className="glass-card p-5 rounded-3xl relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-theme-tertiary uppercase tracking-wider">API Reliability</span>
              <div className="w-9 h-9 rounded-xl nm-inset text-[var(--info)] flex items-center justify-center">
                <ShieldCheck size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-semibold font-outfit text-theme-primary tracking-[-0.03em]">
                {metrics?.uptime || '99.9%'}
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Cloud SLA target guaranteed</div>
            <svg viewBox="0 0 120 28" className="w-full h-7 mt-3 overflow-visible" fill="none" aria-hidden="true">
              <motion.path
                d="M2 10 L26 9 L50 10 L74 8 L96 9 L118 8"
                stroke="var(--info)"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
