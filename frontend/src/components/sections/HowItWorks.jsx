import { motion } from 'framer-motion'
import { Building2, UserPlus, ScanFace, FileBarChart, ArrowRight } from 'lucide-react'

const steps = [
  {
    step: '01',
    icon: Building2,
    title: 'Create Your Workspace',
    description: 'Sign up in under 60 seconds. Choose your organization name and start with our 7-day full feature trial.',
    color: '#00F0FF',
  },
  {
    step: '02',
    icon: UserPlus,
    title: 'Add & Onboard Staff',
    description: 'Register employees with a single reference selfie or import teams via CSV. Configure shifts and departments.',
    color: '#6366F1',
  },
  {
    step: '03',
    icon: ScanFace,
    title: 'Sub-Second Check-ins',
    description: 'Staff mark attendance at shared tablet kiosks, office laptops, or mobile geofenced portals without friction.',
    color: '#EC4899',
  },
  {
    step: '04',
    icon: FileBarChart,
    title: 'Automated Audit Reports',
    description: 'Access real-time telemetry dashboards, approve leave requests, and download automated Excel & PDF reports.',
    color: '#10B981',
  },
]

export default function HowItWorks() {
  return (
    <section className="section-padding relative overflow-hidden" id="how-it-works">
      {/* Background Glow */}
      <div className="ambient-glow bg-cyan-500/10 top-[20%] right-[-5%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
            Simple Workflow
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
            Up and running in <span className="gradient-text">4 simple steps</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Zero complex server setup, zero expensive proprietary hardware. Deploy modern workforce attendance in minutes.
          </p>
        </div>

        {/* 4 Steps Grid with Laser Connector Line */}
        <div className="relative">
          {/* Desktop Connector Line */}
          <div className="hidden lg:block absolute top-1/2 left-8 right-8 h-0.5 bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-500 opacity-20 -translate-y-12" />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((item, i) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className="glass-card p-6 rounded-2xl border border-theme flex flex-col justify-between group hover:border-cyan-400/40 relative z-10"
                >
                  <div>
                    {/* Top Row: Step Number & Icon */}
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-mono text-2xl font-extrabold text-theme-tertiary group-hover:text-cyan-400 transition-colors">
                        {item.step}
                      </span>
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                        style={{
                          background: `radial-gradient(circle, ${item.color}30 0%, ${item.color}10 100%)`,
                          border: `1px solid ${item.color}40`,
                          color: item.color,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                    </div>

                    <h3 className="font-outfit text-lg font-bold text-theme-primary mb-2.5">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-theme flex items-center gap-1 text-[11px] font-mono text-cyan-400 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>Phase {item.step} Configured</span>
                    <ArrowRight size={12} />
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
