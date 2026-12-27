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
    gradient: 'tint-lilac',
    color: 'var(--accent)',
  },
  {
    icon: MapPin,
    title: 'Geofenced Locations',
    badge: 'GPS Radii',
    description: 'Enforce perimeter-based check-ins. Prevent off-site clock-ins by validating coordinates against your office or job site.',
    gradient: 'tint-aqua',
    color: 'var(--sage)',
  },
  {
    icon: Clock,
    title: 'Automated Shift Crons',
    badge: 'Background Jobs',
    description: 'Smart backend crons automatically detect late arrivals, mark half-days, and flag unexcused absences without manual HR input.',
    gradient: 'tint-rose',
    color: 'var(--ochre)',
  },
  {
    icon: BarChart3,
    title: 'Department Analytics',
    badge: 'Real-Time Insights',
    description: 'Comprehensive attendance telemetry. Track punctuality percentages, department ratios, and shift compliance in real time.',
    gradient: 'tint-lilac',
    color: 'var(--accent-ink)',
  },
  {
    icon: CalendarCheck,
    title: 'Leave & Time-off Workflows',
    badge: 'Approvals',
    description: 'Employees submit leave requests with one click. Admins review balances, approve time-off, and track leave calendar conflicts.',
    gradient: 'tint-rose',
    color: 'var(--ochre)',
  },
  {
    icon: Shield,
    title: 'Multi-Role Access Control',
    badge: 'Tenant Isolation',
    description: 'Granular permissions from Super Admin to Team Admins to Employees. Complete tenant isolation with JWT authentication.',
    gradient: 'tint-aqua',
    color: 'var(--sage)',
  },
  {
    icon: FileSpreadsheet,
    title: 'Automated PDF & Excel Reports',
    badge: 'Scheduled Crons',
    description: 'Generate compliance audit reports automatically. Download Excel timesheets or receive automated weekly summaries via email.',
    gradient: 'tint-lilac',
    color: 'var(--info)',
  },
  {
    icon: Lock,
    title: 'Hardware & Browser Binding',
    badge: 'Tamper-Proof',
    description: 'Optional single-device binding prevents credential sharing and ensures terminals operate only on authorized hardware.',
    gradient: 'tint-aqua',
    color: 'var(--sage)',
  },
]

export default function Features() {
  return (
    <section className="section-padding relative overflow-hidden" id="features">
      <div className="ambient-glow bg-[#c2512d]/14 top-[18%] left-[-12%]" />
      <div className="ambient-glow bg-[#246353]/14 bottom-[10%] right-[-12%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="eyebrow mb-4">
            Core Architecture
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-4 tracking-[-0.035em]">
            Engineered for <span className="gradient-text">speed, precision & scale</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Every feature is natively integrated into AttendOS. No clunky external plugins, no fragile integrations — just pure workforce intelligence.
          </p>
        </div>

        {/* Asymmetric Bento Grid — fresh editorial rhythm */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-6">
          {featuresList.map((feature, i) => {
            const isHeroTile = i < 2
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={{ y: -5 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.045 }}
                className={`glass-card p-6 sm:p-7 rounded-3xl flex flex-col justify-between group ${
                  isHeroTile ? 'lg:col-span-3 sm:col-span-2' : 'lg:col-span-2'
                }`}
              >
                <div>
                  {/* Icon & Badge Header */}
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <motion.div
                      whileHover={{ rotate: -6, scale: 1.08 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      className="w-12 h-12 rounded-2xl nm-inset flex items-center justify-center flex-shrink-0"
                      style={{ color: feature.color }}
                    >
                      <feature.icon size={21} />
                    </motion.div>
                    <span className="chip text-[9.5px] uppercase tracking-wider truncate">
                      {feature.badge}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className={`font-outfit font-semibold text-theme-primary mb-2 tracking-[-0.025em] ${isHeroTile ? 'text-xl sm:text-2xl' : 'text-lg'}`}>
                    {feature.title}
                  </h3>
                  <p className={`${isHeroTile ? 'text-sm' : 'text-xs sm:text-sm'} text-theme-secondary leading-relaxed`}>
                    {feature.description}
                  </p>
                </div>

                {/* Status Indicator Bottom */}
                <div className="mt-5 pt-3 border-t border-theme flex items-center justify-between text-[10px] font-mono text-[var(--accent-ink)]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage)]" />
                    <span>Production Ready</span>
                  </div>
                  <span className="text-theme-tertiary opacity-70">0{i + 1}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
