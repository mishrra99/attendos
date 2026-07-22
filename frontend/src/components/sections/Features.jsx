import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { ScanFace, BarChart3, ShieldCheck, Users } from 'lucide-react'

const features = [
  {
    icon: ScanFace,
    title: 'Smart Attendance',
    description: 'AI-powered face recognition and biometric verification ensures accurate, fraud-proof attendance tracking in real-time.',
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Comprehensive analytics with visual reports, trends, and insights — all in a beautiful, intuitive dashboard.',
    gradient: 'from-purple-500 to-indigo-600',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Cloud Storage',
    description: 'Enterprise-grade encryption and cloud infrastructure. Your data is protected with SOC2 and GDPR compliance.',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Users,
    title: 'Multi-user Roles',
    description: 'Granular role-based access control — from super admin to team leads to employees. Everyone sees what they need.',
    gradient: 'from-amber-500 to-orange-600',
  },
]

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
}

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function Features() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section ref={ref} className="section-padding relative" id="features">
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
            Features
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            Everything you need to{' '}
            <span className="gradient-text">manage attendance</span>
          </h2>
          <p className="text-theme-secondary text-lg max-w-2xl mx-auto">
            A complete operating system for workforce management. Built for modern teams that demand speed, accuracy, and intelligence.
          </p>
        </motion.div>

        {/* Feature Cards */}
        <motion.div
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={cardVariants}
              className="glass-card p-6 group cursor-default"
            >
              {/* Icon */}
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}
                style={{
                  boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
                }}
              >
                <feature.icon size={22} className="text-white" />
              </div>

              <h3 className="font-outfit text-lg font-semibold text-theme-primary mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {feature.description}
              </p>

              {/* Hover glow line */}
              <div
                className="mt-5 h-0.5 w-0 group-hover:w-full rounded-full transition-all duration-500"
                style={{ background: 'var(--accent-gradient)' }}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
