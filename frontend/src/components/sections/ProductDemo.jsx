import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import {
  Users, Clock, BarChart3, Calendar, Bell, Settings,
  TrendingUp, MapPin, CheckCircle2, AlertCircle
} from 'lucide-react'

function FullDashboardMockup() {
  return (
    <div className="glass-card overflow-hidden" style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.4), 0 0 60px var(--glow-mix)' }}>
      {/* Title Bar */}
      <div className="flex items-center gap-2 px-5 py-3 border-b" style={{ borderColor: 'var(--border-primary)' }}>
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
        </div>
        <div className="flex-1 text-center">
          <div className="inline-block px-6 py-1 rounded-md text-xs text-theme-tertiary"
               style={{ background: 'var(--bg-secondary)' }}>
            dashboard.attendos.io/admin
          </div>
        </div>
      </div>

      <div className="flex" style={{ background: 'var(--bg-secondary)' }}>
        {/* Sidebar */}
        <div className="hidden sm:block w-48 p-3 border-r" style={{ borderColor: 'var(--border-primary)' }}>
          <div className="flex items-center gap-2 mb-5 px-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
              <span className="text-white text-[10px] font-bold">A</span>
            </div>
            <span className="text-xs font-semibold text-theme-primary">AttendOS</span>
          </div>
          {[
            { icon: BarChart3, label: 'Dashboard', active: true },
            { icon: Users, label: 'Employees', active: false },
            { icon: Calendar, label: 'Schedule', active: false },
            { icon: Clock, label: 'Timesheets', active: false },
            { icon: Bell, label: 'Alerts', active: false },
            { icon: Settings, label: 'Settings', active: false },
          ].map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-2 px-2 py-2 rounded-lg mb-0.5 text-xs ${
                item.active
                  ? 'font-medium'
                  : 'text-theme-tertiary'
              }`}
              style={item.active ? {
                background: 'var(--bg-card)',
                color: 'var(--accent-primary)',
              } : {}}
            >
              <item.icon size={14} />
              {item.label}
            </div>
          ))}
        </div>

        {/* Main Content */}
        <div className="flex-1 p-4 space-y-3 min-h-[320px]">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-theme-primary font-outfit">Dashboard Overview</div>
              <div className="text-[10px] text-theme-tertiary">Monday, 7 April 2026</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-2 py-1 rounded-md text-[10px] font-medium flex items-center gap-1"
                   style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
                <TrendingUp size={10} /> +12% this week
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Total Staff', value: '2,847', icon: Users, change: '+24', color: '#00BFFF' },
              { label: 'Present', value: '2,695', icon: CheckCircle2, change: '94.7%', color: '#22c55e' },
              { label: 'On Leave', value: '98', icon: Calendar, change: '3.4%', color: '#f59e0b' },
              { label: 'Absent', value: '54', icon: AlertCircle, change: '1.9%', color: '#ef4444' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl p-2.5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
                <div className="flex items-center justify-between mb-1">
                  <stat.icon size={12} style={{ color: stat.color }} />
                  <span className="text-[9px] font-medium" style={{ color: stat.color }}>{stat.change}</span>
                </div>
                <div className="text-base font-bold text-theme-primary font-outfit">{stat.value}</div>
                <div className="text-[9px] text-theme-tertiary">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-3 gap-2">
            {/* Chart */}
            <div className="col-span-2 rounded-xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
              <div className="text-[10px] font-medium text-theme-secondary mb-2">Attendance Trend</div>
              <div className="flex items-end gap-1 h-20">
                {[82, 88, 75, 92, 95, 90, 85, 93, 88, 96, 91, 94].map((h, i) => (
                  <motion.div
                    key={i}
                    className="flex-1 rounded-sm"
                    style={{
                      background: i >= 10
                        ? 'var(--accent-gradient)'
                        : 'var(--accent-primary)',
                      opacity: i >= 10 ? 1 : 0.3 + (h / 100) * 0.5,
                    }}
                    initial={{ height: 0 }}
                    whileInView={{ height: `${h}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05, duration: 0.5 }}
                  />
                ))}
              </div>
            </div>

            {/* Locations */}
            <div className="rounded-xl p-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)' }}>
              <div className="text-[10px] font-medium text-theme-secondary mb-2">Locations</div>
              {[
                { name: 'HQ Office', pct: 95 },
                { name: 'Remote', pct: 88 },
                { name: 'Branch B', pct: 91 },
              ].map((loc) => (
                <div key={loc.name} className="mb-2">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-[9px] text-theme-primary flex items-center gap-1">
                      <MapPin size={8} style={{ color: 'var(--accent-primary)' }} />
                      {loc.name}
                    </span>
                    <span className="text-[9px] text-theme-tertiary">{loc.pct}%</span>
                  </div>
                  <div className="h-1 rounded-full" style={{ background: 'var(--bg-secondary)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'var(--accent-gradient)' }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${loc.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.5, duration: 0.8 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProductDemo() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section ref={ref} className="section-padding relative" id="demo">
      <div className="container-narrow mx-auto">
        {/* Section Header */}
        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <span
            className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4"
            style={{
              background: 'var(--bg-glass)',
              border: '1px solid var(--border-glow)',
              color: 'var(--accent-primary)',
            }}
          >
            Product Demo
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            See <span className="gradient-text">AttendOS</span> in action
          </h2>
          <p className="text-theme-secondary text-lg max-w-2xl mx-auto">
            A glimpse into the powerful admin dashboard that gives you complete control over your workforce.
          </p>
        </motion.div>

        {/* Dashboard Mockup */}
        <motion.div
          className="max-w-5xl mx-auto"
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <FullDashboardMockup />
        </motion.div>
      </div>
    </section>
  )
}
