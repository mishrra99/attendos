import { useState, useRef } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import { 
  BarChart3, Users, Clock, CalendarCheck, ShieldCheck, 
  ArrowUpRight, CheckCircle2, AlertCircle, ChevronRight, Activity 
} from 'lucide-react'
import LiquidGlassPillSwitcher from '../ui/LiquidGlassPillSwitcher'

const demoTabs = [
  { id: 'overview', label: 'Live Overview', icon: Activity },
  { id: 'departments', label: 'Department Analytics', icon: BarChart3 },
  { id: 'shifts', label: 'Shift Roster & Crons', icon: Clock },
  { id: 'leaves', label: 'Leave Requests', icon: CalendarCheck },
]

export default function ProductDemo() {
  const [activeTab, setActiveTab] = useState('overview')
  const demoRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: demoRef,
    offset: ['start end', 'end start'],
  })
  const windowY = useTransform(scrollYProgress, [0, 0.5, 1], [32, 0, -18])
  const windowScale = useTransform(scrollYProgress, [0, 0.38, 1], [0.96, 1, 0.99])

  return (
    <section ref={demoRef} className="section-padding relative overflow-hidden" id="demo">
      <div className="ambient-glow bg-[#c2512d]/12 top-1/3 right-[-6%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="eyebrow mb-4">
            Interactive Dashboard Walkthrough
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-4 tracking-[-0.035em]">
            Complete visibility across <br />
            <span className="gradient-text">every team & shift</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Experience the actual administrative command center. Switch tabs below to explore real-time telemetry, department metrics, shift rules, and leave workflows.
          </p>
        </div>

        {/* Tab Navigation Liquid Glass Pill Bar */}
        <div className="flex justify-center mb-8">
          <LiquidGlassPillSwitcher
            items={demoTabs}
            activeId={activeTab}
            onChange={(val) => setActiveTab(val)}
            size="md"
            id="demo-tab-switcher"
          />
        </div>

        {/* Mock Dashboard Window */}
        <motion.div
          style={{ y: windowY, scale: windowScale }}
          className="max-w-5xl mx-auto glass-card rounded-[30px] overflow-hidden"
        >
          {/* Browser Chrome Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-theme bg-[var(--surface-2)]">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[var(--accent)]" />
              <div className="w-3 h-3 rounded-full bg-[var(--ochre)]" />
              <div className="w-3 h-3 rounded-full bg-[var(--sage)]" />
            </div>
            <div className="hidden sm:block px-4 py-1 rounded-full bg-[var(--surface)] text-xs font-mono text-theme-secondary" style={{ boxShadow: 'var(--nm-in-sm)' }}>
              dashboard.attendos.io/admin/overview
            </div>
            <div className="text-[11px] font-mono text-[var(--sage)] flex items-center gap-1.5 flex-shrink-0 font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--sage)]" />
              <span>Live Synced</span>
            </div>
          </div>

          {/* Dashboard Dynamic Content */}
          <div className="p-4 sm:p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="nm-inset p-4 rounded-2xl">
                      <div className="text-[11px] text-theme-tertiary">On Time Today</div>
                      <div className="text-2xl font-semibold font-outfit text-[var(--sage)] mt-1">94.8%</div>
                      <div className="text-[10px] text-[var(--sage)] mt-0.5">↑ +2.4% vs last week</div>
                    </div>
                    <div className="nm-inset p-4 rounded-2xl">
                      <div className="text-[11px] text-theme-tertiary">Late Check-ins</div>
                      <div className="text-2xl font-semibold font-outfit text-[var(--ochre)] mt-1">3.2%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Grace period active</div>
                    </div>
                    <div className="nm-inset p-4 rounded-2xl">
                      <div className="text-[11px] text-theme-tertiary">Approved Leaves</div>
                      <div className="text-2xl font-semibold font-outfit text-[var(--accent-ink)] mt-1">2.0%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Planned time-off</div>
                    </div>
                    <div className="nm-inset p-4 rounded-2xl">
                      <div className="text-[11px] text-theme-tertiary">Unexcused Absence</div>
                      <div className="text-2xl font-semibold font-outfit text-[var(--danger)] mt-1">0.0%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Auto-cron verified</div>
                    </div>
                  </div>

                  {/* Recent Check-in Table Preview */}
                  <div className="nm-inset rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-theme flex items-center justify-between">
                      <span className="text-xs font-semibold text-theme-primary uppercase tracking-wider">Example Live Telemetry Feed</span>
                      <span className="text-[10px] font-mono text-[var(--accent-ink)]">Sub-second Auto Refresh</span>
                    </div>
                    <div className="divide-y divide-[var(--border)] text-xs">
                      {[
                        { id: 'EMP_101', role: 'Frontend Engineer', time: '08:58:12 AM', method: 'AI Face Biometrics', status: 'On Time', badge: 'bg-[var(--sage-soft)] text-[var(--sage)]' },
                        { id: 'EMP_102', role: 'DevOps Lead', time: '09:01:45 AM', method: 'Geofence Mobile', status: 'On Time', badge: 'bg-[var(--sage-soft)] text-[var(--sage)]' },
                        { id: 'EMP_103', role: 'Product Designer', time: '09:12:30 AM', method: 'Kiosk Terminal', status: 'Grace Late', badge: 'bg-[var(--ochre-soft)] text-[var(--ochre)]' },
                      ].map((item, idx) => (
                        <div key={idx} className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-[var(--surface-2)]/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] font-mono text-[10px] font-semibold flex items-center justify-center flex-shrink-0">
                              {item.id}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-theme-primary truncate">{item.role}</div>
                              <div className="text-[10px] text-theme-tertiary">{item.method}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                            <span className="hidden sm:inline text-[11px] font-mono text-theme-secondary">{item.time}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${item.badge}`}>
                              {item.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'departments' && (
                <motion.div
                  key="departments"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div className="grid sm:grid-cols-3 gap-4">
                    {[
                      { dept: 'Engineering', count: '48 Staff', rate: '97.2%', bar: '97.2%', color: 'bg-[var(--sage)]' },
                      { dept: 'Sales & Growth', count: '32 Staff', rate: '92.5%', bar: '92.5%', color: 'bg-[var(--accent)]' },
                      { dept: 'Customer Success', count: '24 Staff', rate: '95.0%', bar: '95%', color: 'bg-[var(--ochre)]' },
                    ].map((d) => (
                      <div key={d.dept} className="nm-inset p-4 rounded-2xl">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-semibold text-sm text-theme-primary">{d.dept}</h4>
                          <span className="text-[10px] font-mono text-[var(--accent-ink)] font-semibold">{d.rate}</span>
                        </div>
                        <p className="text-[11px] text-theme-tertiary mb-3">{d.count}</p>
                        <div className="w-full h-2.5 rounded-full bg-[var(--surface-2)] overflow-hidden" style={{ boxShadow: 'var(--nm-in-sm)' }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: d.bar }}
                            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                            className={`h-full rounded-full ${d.color}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl nm-inset text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-theme-secondary">Department-level punctuality automatically calculated every 30 minutes.</span>
                    <span className="font-mono text-[var(--sage)] font-semibold">Auto-Reconciled</span>
                  </div>
                </motion.div>
              )}

              {activeTab === 'shifts' && (
                <motion.div
                  key="shifts"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="nm-inset p-5 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm text-theme-primary">General Morning Shift</h4>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)] font-semibold">Active</span>
                      </div>
                      <div className="text-xs text-theme-secondary space-y-1 font-mono">
                        <div>Schedule: 09:00 AM – 06:00 PM</div>
                        <div>Grace Period: 15 Minutes (09:15 AM cutoff)</div>
                        <div>Half-Day Threshold: Clock-in after 11:30 AM</div>
                      </div>
                      <div className="pt-2 border-t border-theme text-[11px] text-[var(--accent-ink)] font-medium">
                        ⚡ Background cron runs automatically at 09:16 AM
                      </div>
                    </div>

                    <div className="nm-inset p-5 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm text-theme-primary">Night Support Shift</h4>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold">Active</span>
                      </div>
                      <div className="text-xs text-theme-secondary space-y-1 font-mono">
                        <div>Schedule: 07:00 PM – 04:00 AM</div>
                        <div>Grace Period: 10 Minutes (07:10 PM cutoff)</div>
                        <div>Cross-day settlement: Enabled</div>
                      </div>
                      <div className="pt-2 border-t border-theme text-[11px] text-[var(--accent-ink)] font-medium">
                        ⚡ Background cron handles midnight rollover
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'leaves' && (
                <motion.div
                  key="leaves"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  {[
                    { name: 'Pooja Verma', type: 'Annual Paid Leave', dates: '24 Aug – 26 Aug (3 Days)', status: 'Approved', badge: 'bg-[var(--sage-soft)] text-[var(--sage)]' },
                    { name: 'Amitabh Sen', type: 'Medical Leave', dates: '21 Aug (1 Day)', status: 'Approved', badge: 'bg-[var(--sage-soft)] text-[var(--sage)]' },
                    { name: 'Kavita Nair', type: 'Casual Leave', dates: '28 Aug (1 Day)', status: 'Pending Review', badge: 'bg-[var(--ochre-soft)] text-[var(--ochre)]' },
                  ].map((req, idx) => (
                    <div key={idx} className="nm-inset p-4 rounded-2xl flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-theme-primary text-sm">{req.name}</div>
                        <div className="text-xs text-theme-secondary">{req.type} • {req.dates}</div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex-shrink-0 ${req.badge}`}>
                        {req.status}
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
