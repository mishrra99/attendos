import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  BarChart3, Users, Clock, CalendarCheck, ShieldCheck, 
  ArrowUpRight, CheckCircle2, AlertCircle, ChevronRight, Activity 
} from 'lucide-react'

const demoTabs = [
  { id: 'overview', label: 'Live Overview', icon: Activity },
  { id: 'departments', label: 'Department Analytics', icon: BarChart3 },
  { id: 'shifts', label: 'Shift Roster & Crons', icon: Clock },
  { id: 'leaves', label: 'Leave Requests', icon: CalendarCheck },
]

export default function ProductDemo() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <section className="section-padding relative overflow-hidden" id="demo">
      {/* Background Ambient Glow */}
      <div className="ambient-glow bg-indigo-500/10 top-1/3 right-[-5%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
            Interactive Dashboard Walkthrough
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
            Complete visibility across <br />
            <span className="gradient-text">every team & shift</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Experience the actual administrative command center. Switch tabs below to explore real-time telemetry, department metrics, shift rules, and leave workflows.
          </p>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {demoTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                    : 'glass border border-theme text-theme-secondary hover:text-theme-primary hover:bg-theme-secondary'
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Mock Dashboard Window */}
        <div className="max-w-5xl mx-auto glass-card rounded-2xl overflow-hidden border border-theme shadow-2xl">
          {/* Browser Chrome Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-theme bg-theme-secondary/80">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/80" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
              <div className="w-3 h-3 rounded-full bg-green-500/80" />
            </div>
            <div className="px-4 py-1 rounded-md bg-theme-primary border border-theme text-xs font-mono text-theme-tertiary">
              dashboard.attendos.io/admin/overview
            </div>
            <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Synced</span>
            </div>
          </div>

          {/* Dashboard Dynamic Content */}
          <div className="p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="glass-card p-4 rounded-xl border border-theme">
                      <div className="text-[11px] text-theme-tertiary">On Time Today</div>
                      <div className="text-2xl font-bold font-outfit text-emerald-400 mt-1">94.8%</div>
                      <div className="text-[10px] text-emerald-400/80 mt-0.5">↑ +2.4% vs last week</div>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-theme">
                      <div className="text-[11px] text-theme-tertiary">Late Check-ins</div>
                      <div className="text-2xl font-bold font-outfit text-amber-400 mt-1">3.2%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Grace period active</div>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-theme">
                      <div className="text-[11px] text-theme-tertiary">Approved Leaves</div>
                      <div className="text-2xl font-bold font-outfit text-cyan-400 mt-1">2.0%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Planned time-off</div>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-theme">
                      <div className="text-[11px] text-theme-tertiary">Unexcused Absence</div>
                      <div className="text-2xl font-bold font-outfit text-red-400 mt-1">0.0%</div>
                      <div className="text-[10px] text-theme-tertiary mt-0.5">Auto-cron verified</div>
                    </div>
                  </div>

                  {/* Recent Check-in Table Preview */}
                  <div className="glass-card rounded-xl border border-theme overflow-hidden">
                    <div className="px-4 py-3 border-b border-theme flex items-center justify-between">
                      <span className="text-xs font-bold text-theme-primary uppercase tracking-wider">Example Live Telemetry Feed</span>
                      <span className="text-[10px] font-mono text-cyan-400">Sub-second Auto Refresh</span>
                    </div>
                    <div className="divide-y divide-white/5 text-xs">
                      {[
                        { id: 'EMP_101', role: 'Frontend Engineer', time: '08:58:12 AM', method: 'AI Face Biometrics', status: 'On Time', badge: 'bg-emerald-500/20 text-emerald-400' },
                        { id: 'EMP_102', role: 'DevOps Lead', time: '09:01:45 AM', method: 'Geofence Mobile', status: 'On Time', badge: 'bg-emerald-500/20 text-emerald-400' },
                        { id: 'EMP_103', role: 'Product Designer', time: '09:12:30 AM', method: 'Kiosk Terminal', status: 'Grace Late', badge: 'bg-amber-500/20 text-amber-400' },
                      ].map((item, idx) => (
                        <div key={idx} className="px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 font-mono text-[10px] font-bold flex items-center justify-center">
                              {item.id}
                            </div>
                            <div>
                              <div className="font-semibold text-theme-primary">{item.role}</div>
                              <div className="text-[10px] text-theme-tertiary">{item.method}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[11px] font-mono text-theme-secondary">{item.time}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.badge}`}>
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
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="grid sm:grid-cols-3 gap-4">
                    {[
                      { dept: 'Engineering', count: '48 Staff', rate: '97.2%', bar: 'w-[97%]', color: 'bg-cyan-400' },
                      { dept: 'Sales & Growth', count: '32 Staff', rate: '92.5%', bar: 'w-[92%]', color: 'bg-indigo-400' },
                      { dept: 'Customer Success', count: '24 Staff', rate: '95.0%', bar: 'w-[95%]', color: 'bg-emerald-400' },
                    ].map((d) => (
                      <div key={d.dept} className="glass-card p-4 rounded-xl border border-theme">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-bold text-sm text-theme-primary">{d.dept}</h4>
                          <span className="text-[10px] font-mono text-cyan-400 font-bold">{d.rate}</span>
                        </div>
                        <p className="text-[11px] text-theme-tertiary mb-3">{d.count}</p>
                        <div className="w-full h-2 rounded-full bg-theme-primary overflow-hidden border border-theme">
                          <div className={`h-full rounded-full ${d.color} ${d.bar}`} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl border border-theme bg-theme-secondary/40 text-xs flex items-center justify-between">
                    <span className="text-theme-secondary">Department-level punctuality automatically calculated every 30 minutes.</span>
                    <span className="font-mono text-cyan-400 font-bold">Auto-Reconciled</span>
                  </div>
                </motion.div>
              )}

              {activeTab === 'shifts' && (
                <motion.div
                  key="shifts"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="glass-card p-5 rounded-xl border border-theme space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-theme-primary">General Morning Shift</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">Active</span>
                      </div>
                      <div className="text-xs text-theme-secondary space-y-1 font-mono">
                        <div>Schedule: 09:00 AM – 06:00 PM</div>
                        <div>Grace Period: 15 Minutes (09:15 AM cutoff)</div>
                        <div>Half-Day Threshold: Clock-in after 11:30 AM</div>
                      </div>
                      <div className="pt-2 border-t border-theme text-[11px] text-cyan-400">
                        ⚡ Background cron runs automatically at 09:16 AM
                      </div>
                    </div>

                    <div className="glass-card p-5 rounded-xl border border-theme space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-theme-primary">Night Support Shift</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-bold">Active</span>
                      </div>
                      <div className="text-xs text-theme-secondary space-y-1 font-mono">
                        <div>Schedule: 07:00 PM – 04:00 AM</div>
                        <div>Grace Period: 10 Minutes (07:10 PM cutoff)</div>
                        <div>Cross-day settlement: Enabled</div>
                      </div>
                      <div className="pt-2 border-t border-theme text-[11px] text-cyan-400">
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
                  transition={{ duration: 0.3 }}
                  className="space-y-3"
                >
                  {[
                    { name: 'Pooja Verma', type: 'Annual Paid Leave', dates: '24 Aug – 26 Aug (3 Days)', status: 'Approved', badge: 'bg-emerald-500/20 text-emerald-400' },
                    { name: 'Amitabh Sen', type: 'Medical Leave', dates: '21 Aug (1 Day)', status: 'Approved', badge: 'bg-emerald-500/20 text-emerald-400' },
                    { name: 'Kavita Nair', type: 'Casual Leave', dates: '28 Aug (1 Day)', status: 'Pending Review', badge: 'bg-amber-500/20 text-amber-400' },
                  ].map((req, idx) => (
                    <div key={idx} className="glass-card p-4 rounded-xl border border-theme flex items-center justify-between">
                      <div>
                        <div className="font-bold text-theme-primary text-sm">{req.name}</div>
                        <div className="text-xs text-theme-secondary">{req.type} • {req.dates}</div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${req.badge}`}>
                        {req.status}
                      </span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
