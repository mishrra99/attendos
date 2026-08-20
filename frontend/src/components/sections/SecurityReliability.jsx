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
    <section className="section-padding relative overflow-hidden bg-theme-secondary/30" id="security">
      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-emerald-500/30 text-emerald-400">
            Enterprise Grade Security
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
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
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="glass-card p-6 rounded-2xl border border-theme flex flex-col justify-between group hover:border-emerald-400/40"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                    <Icon size={22} />
                  </div>
                  <h3 className="font-outfit text-lg font-bold text-theme-primary mb-2.5">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-theme flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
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
