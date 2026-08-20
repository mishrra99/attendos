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
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Platform Telemetry
            </div>
            <p className="text-xs text-theme-tertiary">
              Aggregate statistics queried in real time from the AttendOS production database.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[11px] font-bold flex items-center gap-1.5">
              <Activity size={13} />
              <span>System: {metrics?.systemStatus || 'Operational'}</span>
            </div>
            <button
              onClick={fetchMetrics}
              className="p-1.5 rounded-lg border border-theme text-theme-tertiary hover:text-theme-primary hover:bg-theme-secondary transition-all text-xs flex items-center gap-1"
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
          <div className="glass-card p-5 rounded-2xl border border-theme relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider">Organizations</span>
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Building2 size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold font-outfit text-theme-primary tracking-tight">
                <AnimatedCounter value={metrics?.totalOrganizations || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Active workspaces provisioned</div>
          </div>

          {/* 2. Enrolled Employees */}
          <div className="glass-card p-5 rounded-2xl border border-theme relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider">Enrolled Staff</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Users size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold font-outfit text-theme-primary tracking-tight">
                <AnimatedCounter value={metrics?.totalEmployeesEnrolled || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Biometric profiles registered</div>
          </div>

          {/* 3. Verified Clock-ins */}
          <div className="glass-card p-5 rounded-2xl border border-theme relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider">Verified Events</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-24 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold font-outfit text-theme-primary tracking-tight">
                <AnimatedCounter value={metrics?.totalAttendanceEvents || 0} />
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Cryptographic attendance logs</div>
          </div>

          {/* 4. Sub-Second Uptime */}
          <div className="glass-card p-5 rounded-2xl border border-theme relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider">API Reliability</span>
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <ShieldCheck size={16} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 rounded-lg skeleton-shimmer mb-1" />
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold font-outfit text-theme-primary tracking-tight">
                {metrics?.uptime || '99.9%'}
              </div>
            )}
            <div className="text-[11px] text-theme-secondary mt-1">Cloud SLA target guaranteed</div>
          </div>
        </div>
      </div>
    </section>
  )
}
