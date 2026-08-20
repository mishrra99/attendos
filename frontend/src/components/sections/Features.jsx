import { motion } from 'framer-motion'
import { 
  ScanFace, MapPin, Clock, BarChart3, 
  CalendarCheck, Shield, FileSpreadsheet, Lock 
} from 'lucide-react'

const featuresList = [
  {
    icon: ScanFace,
    title: 'AI Face Biometrics',
    badge: 'Neural Vision',
    description: 'Instant facial verification with non-reversible vector embeddings. Works in varying light with liveness anti-spoofing.',
    gradient: 'from-cyan-500/20 to-blue-500/20',
    color: '#00F0FF',
  },
  {
    icon: MapPin,
    title: 'Geofenced Locations',
    badge: 'GPS Radii',
    description: 'Enforce perimeter-based check-ins. Prevent off-site clock-ins by validating coordinates against your office or job site.',
    gradient: 'from-emerald-500/20 to-teal-500/20',
    color: '#10B981',
  },
  {
    icon: Clock,
    title: 'Automated Shift Crons',
    badge: 'Background Jobs',
    description: 'Smart backend crons automatically detect late arrivals, mark half-days, and flag unexcused absences without manual HR input.',
    gradient: 'from-indigo-500/20 to-purple-500/20',
    color: '#6366F1',
  },
  {
    icon: BarChart3,
    title: 'Department Analytics',
    badge: 'Real-Time Insights',
    description: 'Comprehensive attendance telemetry. Track punctuality percentages, department ratios, and shift compliance in real time.',
    gradient: 'from-pink-500/20 to-rose-500/20',
    color: '#EC4899',
  },
  {
    icon: CalendarCheck,
    title: 'Leave & Time-off Workflows',
    badge: 'Approvals',
    description: 'Employees submit leave requests with one click. Admins review balances, approve time-off, and track leave calendar conflicts.',
    gradient: 'from-amber-500/20 to-orange-500/20',
    color: '#F59E0B',
  },
  {
    icon: Shield,
    title: 'Multi-Role Access Control',
    badge: 'Tenant Isolation',
    description: 'Granular permissions from Super Admin to Team Admins to Employees. Complete tenant isolation with JWT authentication.',
    gradient: 'from-violet-500/20 to-indigo-500/20',
    color: '#8B5CF6',
  },
  {
    icon: FileSpreadsheet,
    title: 'Automated PDF & Excel Reports',
    badge: 'Scheduled Crons',
    description: 'Generate compliance audit reports automatically. Download Excel timesheets or receive automated weekly summaries via email.',
    gradient: 'from-blue-500/20 to-cyan-500/20',
    color: '#3B82F6',
  },
  {
    icon: Lock,
    title: 'Hardware & Browser Binding',
    badge: 'Tamper-Proof',
    description: 'Optional single-device binding prevents credential sharing and ensures terminals operate only on authorized hardware.',
    gradient: 'from-emerald-500/20 to-green-500/20',
    color: '#059669',
  },
]

export default function Features() {
  return (
    <section className="section-padding relative overflow-hidden" id="features">
      {/* Background Ambient Glow */}
      <div className="ambient-glow bg-cyan-500/10 top-[20%] left-[-10%]" />
      <div className="ambient-glow bg-purple-500/10 bottom-[10%] right-[-10%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
            Core Architecture
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
            Engineered for <span className="gradient-text">speed, precision & scale</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Every feature is natively integrated into AttendOS. No clunky external plugins, no fragile integrations — just pure workforce intelligence.
          </p>
        </div>

        {/* Features 8-Card Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuresList.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.5 }}
              className="glass-card p-6 rounded-2xl border border-theme flex flex-col justify-between group hover:border-cyan-400/40"
            >
              <div>
                {/* Icon & Badge Header */}
                <div className="flex items-center justify-between mb-5">
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: `radial-gradient(circle, ${feature.color}30 0%, ${feature.color}10 100%)`,
                      border: `1px solid ${feature.color}40`,
                      color: feature.color,
                    }}
                  >
                    <feature.icon size={22} />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full glass border border-theme text-theme-tertiary">
                    {feature.badge}
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="font-outfit text-lg font-bold text-theme-primary mb-2">
                  {feature.title}
                </h3>
                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                  {feature.description}
                </p>
              </div>

              {/* Status Indicator Bottom */}
              <div className="mt-5 pt-3 border-t border-theme flex items-center gap-1.5 text-[10px] font-mono text-cyan-400">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Production Ready</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
