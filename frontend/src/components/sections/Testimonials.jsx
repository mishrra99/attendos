import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { Star, Quote } from 'lucide-react'

const testimonials = [
  {
    name: 'Rahul Menon',
    role: 'CTO',
    company: 'TechVista Solutions',
    quote: 'AttendOS transformed how we manage our 500+ remote team. The AI face recognition is incredibly accurate, and the dashboard gives us insights we never had before.',
    rating: 5,
    avatar: 'RM',
    color: '#00BFFF',
  },
  {
    name: 'Sarah Johnson',
    role: 'HR Director',
    company: 'GlobalForce Inc.',
    quote: 'We reduced time theft by 87% in the first month. The automated reports save our HR team 20+ hours every week. Absolutely game-changing.',
    rating: 5,
    avatar: 'SJ',
    color: '#7B61FF',
  },
  {
    name: 'Amit Patel',
    role: 'Operations Head',
    company: 'InnoWorkx',
    quote: 'The multi-location tracking and shift scheduling features are exactly what we needed. Setup took 10 minutes. The support team is phenomenal.',
    rating: 5,
    avatar: 'AP',
    color: '#22c55e',
  },
  {
    name: 'Lisa Chen',
    role: 'Founder',
    company: 'NexaPrime Labs',
    quote: 'As a startup, we needed something affordable yet powerful. AttendOS Pro plan is perfect — it scales with us and the API integration was seamless.',
    rating: 5,
    avatar: 'LC',
    color: '#f59e0b',
  },
  {
    name: 'David Rodriguez',
    role: 'VP Engineering',
    company: 'CloudStack Systems',
    quote: 'Best attendance solution we have used. The real-time dashboard and compliance reports make audits effortless. Our enterprise deployment was smooth.',
    rating: 5,
    avatar: 'DR',
    color: '#ef4444',
  },
]

export default function Testimonials() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section ref={ref} className="section-padding relative overflow-hidden" id="testimonials">
      <div className="container-narrow mx-auto">
        {/* Section Header */}
        <motion.div
          className="text-center mb-14"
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
            Testimonials
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            Loved by <span className="gradient-text">teams worldwide</span>
          </h2>
          <p className="text-theme-secondary text-lg max-w-2xl mx-auto">
            See what leaders at top companies are saying about AttendOS.
          </p>
        </motion.div>

        {/* Testimonial Cards - Marquee Style */}
        <div className="relative">
          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
               style={{ background: 'linear-gradient(to right, var(--bg-primary), transparent)' }} />
          <div className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
               style={{ background: 'linear-gradient(to left, var(--bg-primary), transparent)' }} />

          {/* Scrolling Container */}
          <motion.div
            className="flex gap-5 py-4"
            animate={{ x: ['0%', '-50%'] }}
            transition={{
              x: {
                repeat: Infinity,
                repeatType: 'loop',
                duration: 30,
                ease: 'linear',
              },
            }}
          >
            {[...testimonials, ...testimonials].map((t, i) => (
              <div
                key={i}
                className="glass-card p-6 min-w-[340px] max-w-[340px] flex-shrink-0 group hover:border-opacity-50 cursor-default"
                style={{ '--border-glow': `${t.color}33` }}
              >
                {/* Quote Icon */}
                <Quote
                  size={24}
                  className="mb-3 opacity-20"
                  style={{ color: t.color }}
                />

                {/* Stars */}
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} size={14} fill="#f59e0b" className="text-amber-400" />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-theme-secondary leading-relaxed mb-5">
                  "{t.quote}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: t.color }}
                  >
                    {t.avatar}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-theme-primary">{t.name}</div>
                    <div className="text-xs text-theme-tertiary">{t.role} at {t.company}</div>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
