import { motion, AnimatePresence } from 'framer-motion'
import { Lock, ArrowRight, X, Sparkles, Crown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/**
 * UpgradePrompt — shown when a user tries to access a locked feature.
 * Uses existing glass-card design system. Zero new styles.
 * 
 * Usage:
 *   <UpgradePrompt
 *     isOpen={showPrompt}
 *     onClose={() => setShowPrompt(false)}
 *     featureName="AI Face Recognition"
 *     requiredPlan="pro"   // 'pro' | 'enterprise'
 *   />
 */

const PLAN_INFO = {
  pro: {
    label: 'Pro',
    icon: Sparkles,
    color: '#c2512d',
    price: '₹2,399/month',
    features: ['AI Face Recognition', 'Advanced Analytics', 'Up to 200 Employees', 'Priority Support'],
  },
  enterprise: {
    label: 'Enterprise',
    icon: Crown,
    color: '#96570e',
    price: '₹6,399/month',
    features: ['Unlimited Employees', 'All Features Unlocked', 'Multi-Admin', 'Dedicated Onboarding', 'Dedicated Support'],
  },
}

export default function UpgradePrompt({ isOpen, onClose, featureName = 'This feature', requiredPlan = 'pro' }) {
  const navigate = useNavigate()
  const plan = PLAN_INFO[requiredPlan] || PLAN_INFO.pro
  const PlanIcon = plan.icon

  const handleUpgrade = () => {
    onClose()
    // Navigate to pricing section on home page
    navigate('/#pricing')
    setTimeout(() => {
      const el = document.getElementById('pricing')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[99999] flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
          style={{ background: 'rgba(22,20,31,0.42)', backdropFilter: 'blur(8px)' }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="glass-card max-w-md w-full p-8 relative rounded-[28px]"
            style={{ boxShadow: 'var(--shadow-lg)' }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-[var(--surface-2)] dark:bg-white/5 hover:bg-[var(--accent-soft)] text-theme-secondary hover:text-theme-primary transition-colors"
            >
              <X size={16} />
            </button>

            {/* Lock icon */}
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" style={{ background: `${plan.color}18` }}>
              <Lock size={24} style={{ color: plan.color }} />
            </div>

            <h3 className="font-outfit text-xl font-medium text-theme-primary mb-2 tracking-[-0.03em]">
              Feature Locked
            </h3>
            <p className="text-theme-secondary text-sm mb-6">
              <strong style={{ color: 'var(--text-primary)' }}>{featureName}</strong> is available in the{' '}
              <strong style={{ color: plan.color }}>{plan.label} Plan</strong> and above.
            </p>

            {/* Plan highlight */}
            <div className="rounded-xl p-4 mb-6 border" style={{ background: `${plan.color}10`, borderColor: `${plan.color}30` }}>
              <div className="flex items-center gap-2 mb-3">
                <PlanIcon size={16} style={{ color: plan.color }} />
                <span className="font-bold text-sm" style={{ color: plan.color }}>{plan.label} Plan</span>
                <span className="ml-auto text-xs font-semibold text-theme-secondary">{plan.price}</span>
              </div>
              <ul className="space-y-1.5">
                {plan.features.map(f => (
                  <li key={f} className="text-xs text-theme-secondary flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: plan.color }} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={handleUpgrade}
              className="btn-primary w-full py-3 flex items-center justify-center gap-2 group"
            >
              Upgrade to {plan.label}
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={onClose}
              className="w-full mt-3 py-2.5 text-sm text-theme-tertiary hover:text-theme-secondary transition-colors"
            >
              Maybe later
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
