import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { Building2, UserPlus, ScanFace, FileBarChart } from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: Building2,
    title: 'Register Your Company',
    description: 'Sign up and create your workspace in under 2 minutes. No credit card needed.',
  },
  {
    number: '02',
    icon: UserPlus,
    title: 'Add Employees',
    description: 'Import your team via CSV or add them manually. Set roles, departments, and shifts.',
  },
  {
    number: '03',
    icon: ScanFace,
    title: 'Track Attendance',
    description: 'Employees check in via face recognition, QR code, or GPS. Fully automated and tamper-proof.',
  },
  {
    number: '04',
    icon: FileBarChart,
    title: 'View Reports',
    description: 'Access real-time dashboards, export reports, and uncover workforce insights with AI analytics.',
  },
]

export default function HowItWorks() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section ref={ref} className="section-padding relative" id="how-it-works">
      <div className="container-narrow mx-auto">
        {/* Section Header */}
        <motion.div
          className="text-center mb-16"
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
            How It Works
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            Up and running in{' '}
            <span className="gradient-text">4 simple steps</span>
          </h2>
          <p className="text-theme-secondary text-lg max-w-2xl mx-auto">
            No complex setup. No steep learning curve. Just a streamlined process to get your team tracked instantly.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connecting Line (Desktop) */}
          <div
            className="hidden lg:block absolute top-24 left-0 right-0 h-px"
            style={{
              background: 'linear-gradient(to right, transparent, var(--border-glow), var(--accent-primary), var(--border-glow), transparent)',
            }}
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={step.number}
                className="relative text-center group"
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: i * 0.2 }}
              >
                {/* Step Number Circle */}
                <div className="relative mx-auto mb-6">
                  <div
                    className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center relative z-10 group-hover:scale-110 transition-transform duration-300"
                    style={{
                      background: 'var(--accent-gradient)',
                      boxShadow: '0 8px 25px var(--glow-primary)',
                    }}
                  >
                    <step.icon size={26} className="text-white" />
                  </div>
                  {/* Glow ring */}
                  <div
                    className="absolute inset-0 w-16 h-16 mx-auto rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{
                      background: 'var(--accent-gradient)',
                      filter: 'blur(20px)',
                    }}
                  />
                </div>

                {/* Step Number */}
                <div
                  className="text-xs font-bold uppercase tracking-widest mb-2"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Step {step.number}
                </div>

                <h3 className="font-outfit text-lg font-semibold text-theme-primary mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-theme-secondary leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
