import { motion } from 'framer-motion'
import { ArrowLeft, Zap, Sparkles, Shield, Rocket, Globe, Mail, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'

const iconMap = {
  'Features': Zap,
  'Pricing': Rocket,
  'Integrations': Sparkles,
  'Privacy Policy': Shield,
  'Terms of Service': FileText,
  'Contact': Mail,
  'Documentation': Globe,
}

export default function StaticPage({ title }) {
  const Icon = iconMap[title] || Sparkles

  return (
    <div className="section-padding container-narrow mx-auto min-h-[60vh] flex flex-col items-center justify-center text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-card p-12 sm:p-20 relative overflow-hidden max-w-3xl"
      >
        <div className="absolute inset-0 opacity-5"
             style={{ background: 'var(--accent-gradient)' }} />
        
        <div className="relative z-10">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-8"
               style={{ background: 'var(--accent-gradient)' }}>
            <Icon size={32} className="text-white" />
          </div>

          <h1 className="font-outfit text-4xl sm:text-5xl font-bold text-theme-primary mb-6">
            {title}
          </h1>

          <div className="space-y-4 text-theme-secondary text-lg mb-10 leading-relaxed">
            <p>
              We are currently busy building out the complete <strong>{title}</strong> experience. 
              Our team is working hard to ensure every detail meets our premium standards.
            </p>
            <p className="text-base opacity-80">
              Expected launch: Q2 2026. Stay tuned for updates!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/" className="btn-primary flex items-center gap-2">
              <ArrowLeft size={18} />
              Back to Home
            </Link>
            <Link to="/" className="text-theme-secondary hover:text-theme-primary transition-colors font-medium">
              Check Changelog
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
