import { useRef } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { Building2, UserPlus, ScanFace, FileBarChart, ArrowRight } from 'lucide-react'

const steps = [
  {
    step: '01',
    icon: Building2,
    title: 'Create Your Workspace',
    description: 'Sign up in under 60 seconds. Choose your organization name and start with our 7-day full feature trial.',
    color: 'var(--accent)',
  },
  {
    step: '02',
    icon: UserPlus,
    title: 'Add & Onboard Staff',
    description: 'Register employees with a single reference selfie or import teams via CSV. Configure shifts and departments.',
    color: 'var(--ochre)',
  },
  {
    step: '03',
    icon: ScanFace,
    title: 'Sub-Second Check-ins',
    description: 'Staff mark attendance at shared tablet kiosks, office laptops, or mobile geofenced portals without friction.',
    color: 'var(--info)',
  },
  {
    step: '04',
    icon: FileBarChart,
    title: 'Automated Audit Reports',
    description: 'Access real-time telemetry dashboards, approve leave requests, and download automated Excel & PDF reports.',
    color: 'var(--sage)',
  },
]

export default function HowItWorks() {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 75%', 'end 55%'],
  })
  const lineScale = useSpring(scrollYProgress, { stiffness: 160, damping: 24, restDelta: 0.001 })

  return (
    <section ref={sectionRef} className="section-padding relative overflow-hidden" id="how-it-works">
      <div className="ambient-glow bg-[#246353]/12 top-[20%] right-[-6%]" />

      <div className="container-narrow mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="eyebrow mb-4">
            Simple Workflow
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-4 tracking-[-0.035em]">
            Up and running in <span className="gradient-text">4 simple steps</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Zero complex server setup, zero expensive proprietary hardware. Deploy modern workforce attendance in minutes.
          </p>
        </div>

        {/* 4 Steps Grid with Continuous Scroll-Driven Progress Beam */}
        <div className="relative">
          <div className="hidden lg:block absolute top-1/2 left-8 right-8 h-[2px] bg-[var(--border)] -translate-y-12 rounded-full" />
          <motion.div
            style={{ scaleX: lineScale, transformOrigin: 'left center' }}
            className="hidden lg:block absolute top-1/2 left-8 right-8 h-[3px] bg-gradient-to-r from-[var(--accent)] via-[var(--ochre)] to-[var(--sage)] -translate-y-12 rounded-full"
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((item, i) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: i * 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="glass-card p-6 rounded-3xl flex flex-col justify-between group relative z-10"
                >
                  <div>
                    {/* Top Row: Step Number & Icon */}
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-mono text-2xl font-semibold text-theme-tertiary group-hover:text-[var(--accent)] transition-colors">
                        {item.step}
                      </span>
                      <div
                        className="w-12 h-12 rounded-2xl nm-inset flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                        style={{ color: item.color }}
                      >
                        <Icon size={21} />
                      </div>
                    </div>

                    <h3 className="font-outfit text-lg font-semibold text-theme-primary mb-2.5 tracking-[-0.025em]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-theme flex items-center gap-1 text-[11px] font-mono text-[var(--accent-ink)] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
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
