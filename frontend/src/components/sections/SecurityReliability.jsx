import { motion } from 'framer-motion'
import { ShieldCheck, Lock, Server, Cpu, FileCheck2, Database } from 'lucide-react'

const securityPillars = [
  {
    icon: Lock,
    title: 'AES-256 Vector Encryption',
    description: 'Biometric models extract non-reversible mathematical vector hashes. Raw employee selfies are never stored in raw plaintext.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Tenant Isolation',
    description: 'Every organization is partitioned by tenant ID at the database level. Granular JWT bearer auth prevents cross-tenant access.',
  },
  {
    icon: Server,
    title: '99.9% Cloud Uptime SLA',
    description: 'Hosted on scalable high-availability cloud infrastructure with continuous health monitoring and automated failover.',
  },
  {
    icon: Cpu,
    title: 'Automated Cron Workers',
    description: 'Resilient background processes automatically evaluate grace periods, half-day deductions, and mark absences without manual delay.',
  },
  {
    icon: FileCheck2,
    title: 'Tamper-Proof Audit Trails',
    description: 'Every clock-in event captures cryptographic verification hashes, timestamp telemetry, and hardware fingerprints.',
  },
  {
    icon: Database,
    title: 'Compliance & Export Ready',
    description: 'Generate compliance audit sheets on demand with instantaneous export to structured Excel spreadsheets and formatted PDF summaries.',
  },
]

export default function SecurityReliability() {
  return (
    <section className="section-padding relative overflow-hidden bg-theme-secondary/55 border-y border-theme" id="security">
      {/* Subtle Rotating Calibration Seal Motion Graphic */}
      <svg
        viewBox="0 0 320 320"
        className="hidden md:block absolute -bottom-24 -right-20 w-[300px] h-[300px] opacity-[0.1] pointer-events-none animate-spin-reverse-slow"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="160" cy="160" r="146" stroke="var(--sage)" strokeWidth="1.2" strokeDasharray="4 9" />
        <circle cx="160" cy="160" r="118" stroke="var(--ink)" strokeWidth="0.9" strokeDasharray="18 12" />
        <circle cx="160" cy="160" r="88" stroke="var(--accent)" strokeWidth="1" />
      </svg>
      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="eyebrow mb-4">
            Enterprise Grade Security
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-4 tracking-[-0.035em]">
            Built for security, <span className="gradient-text">privacy & reliability</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            AttendOS is architected from the ground up to protect employee biometric privacy and provide uninterrupted workforce telemetry.
          </p>
        </div>

        {/* Security Pillars 6-Card Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {securityPillars.map((pillar, i) => {
            const Icon = pillar.icon
            return (
              <motion.div
                key={pillar.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: i * 0.06, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="glass-card p-6 rounded-3xl flex flex-col justify-between group"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl nm-inset text-[var(--sage)] flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                    <Icon size={21} />
                  </div>
                  <h3 className="font-outfit text-lg font-semibold text-theme-primary mb-2.5 tracking-[-0.025em]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-theme flex items-center gap-1.5 text-[10px] font-mono text-[var(--sage)] font-medium">
                  <ShieldCheck size={12} />
                  <span>Enforced by AttendOS Core</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
