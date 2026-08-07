import { useState, useEffect } from 'react'
import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { Check, Crown, Sparkles, Zap, ArrowRight, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import authStorage from '../../utils/authStorage'

// ── Canonical plan definitions (must match backend PLAN_PRICING) ──────────────
const plans = [
  {
    name: 'Free Trial',
    planType: 'free_trial',
    icon: Sparkles,
    description: 'Full premium access for 7 days. No credit card required.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    yearlyTotal: 0,
    monthlyEquivalent: 0,
    savingsLabel: null,
    popular: false,
    features: [
      'Full Premium Access — 7 Days',
      'Unlimited Employees',
      'AI Face Recognition',
      'Advanced Analytics',
      'All Reports',
      'Multi-Admin & Roles',
      'Every Premium Feature',
    ],
    buttonLabel: 'Get 7-Day Free Trial',
    isTrial: true,
  },
  {
    name: 'Starter',
    planType: 'starter',
    icon: Zap,
    description: 'Perfect for small teams getting started.',
    monthlyPrice: 799,
    yearlyPrice: 667,          // monthly equivalent when billed yearly
    yearlyTotal: 7999,         // actual yearly charge
    monthlyEquivalent: 667,
    savingsLabel: 'Save ₹1,589/year',
    popular: false,
    features: [
      'Up to 25 Employees',
      'Basic Attendance Tracking',
      'Simple Reports',
      'Email Support',
    ],
    lockedFeatures: [
      'AI Face Recognition',
      'Advanced Analytics',
    ],
    buttonLabel: 'Subscribe Now',
    isTrial: false,
  },
  {
    name: 'Pro',
    planType: 'pro',
    icon: Sparkles,
    description: 'For growing companies needing advanced tools.',
    monthlyPrice: 2399,
    yearlyPrice: 2000,         // monthly equivalent when billed yearly
    yearlyTotal: 23999,        // actual yearly charge
    monthlyEquivalent: 2000,
    savingsLabel: 'Save ₹4,789/year',
    popular: true,
    features: [
      'Up to 200 Employees',
      'AI Face Recognition',
      'Advanced Analytics',
      'All Starter Features',
      'Priority Support',
    ],
    lockedFeatures: [
      'Multi-Admin & Role Management',
      'Dedicated Onboarding',
    ],
    buttonLabel: 'Subscribe Now',
    isTrial: false,
  },
  {
    name: 'Enterprise',
    planType: 'enterprise',
    icon: Crown,
    description: 'Unlimited scale with every feature unlocked.',
    monthlyPrice: 6399,
    yearlyPrice: 5333,         // monthly equivalent when billed yearly
    yearlyTotal: 63999,        // actual yearly charge
    monthlyEquivalent: 5333,
    savingsLabel: 'Save ₹12,789/year',
    popular: false,
    features: [
      'Unlimited Employees',
      'AI Face Recognition',
      'Advanced Analytics',
      'Multi-Admin & Role Management',
      'Dedicated Onboarding',
      'Dedicated Support',
      'All Future Premium Features',
    ],
    buttonLabel: 'Subscribe Now',
    isTrial: false,
  },
]

export default function Pricing({ onSelectPlan }) {
  const [isYearly, setIsYearly] = useState(false)
  const [trialUsed, setTrialUsed] = useState(false)
  const [trialLoading, setTrialLoading] = useState(true)
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  // Fetch trial status on mount — server-side permanent flag
  useEffect(() => {
    const token = authStorage.getItem('token')
    if (!token) {
      setTrialLoading(false)
      return
    }
    fetch('/api/payment/trial-status', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (data.success) setTrialUsed(data.trialUsed === true)
      })
      .catch(() => {})
      .finally(() => setTrialLoading(false))
  }, [])

  const handleSelectPlan = (plan) => {
    if (!onSelectPlan) return

    if (plan.isTrial) {
      // Pass trial info — backend will enforce trial-once
      onSelectPlan(plan.name, 0, 'trial', true)
      return
    }

    // For paid plans: pass planName + billing cycle; backend computes price
    const price = isYearly ? plan.yearlyTotal : plan.monthlyPrice
    const billing = isYearly ? 'yearly' : 'monthly'
    onSelectPlan(plan.name, price, billing, false)
  }

  return (
    <section ref={ref} className="section-padding relative" id="pricing">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <motion.div
          className="text-center mb-12"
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
            Pricing
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            Pick your <span className="gradient-text">plan</span>
          </h2>
          <p className="text-theme-secondary text-lg max-w-2xl mx-auto mb-8">
            Start for free or upgrade for professional features. All prices in Indian Rupees (₹).
          </p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-4 p-1.5 rounded-xl mb-12" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)' }}>
            <button
              onClick={() => setIsYearly(false)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                !isYearly ? 'text-white shadow-lg' : 'text-theme-secondary hover:text-theme-primary'
              }`}
              style={!isYearly ? { background: 'var(--accent-gradient)' } : {}}
            >
              Monthly
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 ${
                isYearly ? 'text-white shadow-lg' : 'text-theme-secondary hover:text-theme-primary'
              }`}
              style={isYearly ? { background: 'var(--accent-gradient)' } : {}}
            >
              Yearly
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-white/20 text-white">
                Save 20%+
              </span>
            </button>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan, i) => {
            const isTrialPlan = plan.isTrial
            const isTrialBlocked = isTrialPlan && trialUsed

            return (
              <motion.div
                key={plan.name}
                className={`glass-card p-5 relative flex flex-col ${plan.popular ? 'ring-2' : ''}`}
                style={plan.popular ? {
                  '--tw-ring-color': 'var(--accent-primary)',
                  boxShadow: '0 0 30px var(--glow-primary), var(--shadow-card)',
                } : {}}
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: i * 0.1 }}
              >
                {plan.popular && (
                  <div
                    className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-[10px] font-bold text-white whitespace-nowrap z-20 shadow-lg shadow-indigo-500/20"
                    style={{ background: 'var(--accent-gradient)' }}
                  >
                    Most Popular
                  </div>
                )}

                {isTrialBlocked && (
                  <div className="absolute -top-3 right-3 px-3 py-1 rounded-full text-[10px] font-bold bg-slate-700/80 text-slate-400 border border-white/10 z-20">
                    Trial Used
                  </div>
                )}

                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <plan.icon size={16} style={{ color: 'var(--accent-primary)' }} />
                    <h3 className="font-outfit text-sm font-bold text-theme-primary uppercase tracking-wider">{plan.name}</h3>
                  </div>
                  <p className="text-[10px] text-theme-tertiary leading-tight">{plan.description}</p>
                </div>

                {/* Price Display */}
                <div className="mb-6">
                  {plan.name === 'Free Trial' ? (
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-outfit font-extrabold text-theme-primary">₹0</span>
                      </div>
                      <p className="text-[10px] text-theme-tertiary mt-1">7 days full access</p>
                    </div>
                  ) : isYearly ? (
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-outfit font-extrabold text-theme-primary">₹{plan.yearlyTotal.toLocaleString('en-IN')}</span>
                        <span className="text-theme-tertiary text-xs">/year</span>
                      </div>
                      <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--accent-primary)' }}>
                        Only ₹{plan.monthlyEquivalent.toLocaleString('en-IN')}/month
                      </p>
                      {plan.savingsLabel && (
                        <p className="text-[10px] text-emerald-400 mt-0.5">{plan.savingsLabel}</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-outfit font-extrabold text-theme-primary">₹{plan.monthlyPrice.toLocaleString('en-IN')}</span>
                        <span className="text-theme-tertiary text-xs">/month</span>
                      </div>
                      <p className="text-[10px] text-theme-tertiary mt-1">billed monthly</p>
                    </div>
                  )}
                </div>

                {/* Features */}
                <div className="flex-grow">
                  <ul className="space-y-2 mb-6">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-[11px] text-theme-secondary">
                        <Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent-primary)' }} />
                        {feature}
                      </li>
                    ))}
                    {/* Locked features for non-enterprise plans */}
                    {plan.lockedFeatures?.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-[11px] text-theme-tertiary opacity-50">
                        <Lock size={12} className="mt-0.5 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                {isTrialBlocked ? (
                  // Trial already used — show disabled state permanently
                  <div className="w-full py-2.5 rounded-xl font-bold text-xs text-center bg-white/5 border border-white/10 text-theme-tertiary cursor-not-allowed opacity-60 flex items-center justify-center gap-1.5">
                    <Lock size={11} />
                    Trial Already Used
                  </div>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={trialLoading && isTrialPlan}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all duration-300 flex items-center justify-center gap-1.5 ${
                      plan.popular || isTrialPlan
                        ? 'text-white hover:opacity-90'
                        : 'text-theme-primary bg-white/5 border border-white/10 hover:bg-white/10'
                    }`}
                    style={(plan.popular || isTrialPlan) ? { background: 'var(--accent-gradient)' } : {}}
                  >
                    {plan.buttonLabel}
                    <ArrowRight size={11} />
                  </button>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
