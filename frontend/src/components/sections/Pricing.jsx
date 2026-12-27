import { useState, useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Check, Crown, Sparkles, Zap, ArrowRight, Lock, ShieldCheck } from 'lucide-react'
import authStorage from '../../utils/authStorage'
import LiquidGlassPillSwitcher from '../ui/LiquidGlassPillSwitcher'

// ── Canonical plan definitions (matching backend PLAN_PRICING map) ───────────
const plans = [
  {
    name: 'Free Trial',
    planType: 'free_trial',
    icon: Sparkles,
    badge: 'Zero Risk',
    description: 'Full premium access for 7 days. No credit card required.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    yearlyTotal: 0,
    monthlyEquivalent: 0,
    savingsLabel: null,
    popular: false,
    color: 'var(--info)',
    features: [
      'Full Premium Access — 7 Days',
      'Unlimited Staff Profiles',
      'AI Face Biometric Scanner',
      'Real-Time Analytics & Crons',
      'Multi-Admin & Role Management',
      'Exportable Excel & PDF Reports',
    ],
    buttonLabel: 'Start 7-Day Free Trial',
    isTrial: true,
  },
  {
    name: 'Starter',
    planType: 'starter',
    icon: Zap,
    badge: 'Small Teams',
    description: 'Perfect for small teams and offices getting started.',
    monthlyPrice: 799,
    yearlyPrice: 667,
    yearlyTotal: 7999,
    monthlyEquivalent: 667,
    savingsLabel: 'Save ₹1,589 / year',
    popular: false,
    color: 'var(--sage)',
    features: [
      'Up to 25 Staff Profiles',
      'Geofenced Mobile Check-ins',
      'Basic Timesheets & Reports',
      'Standard Email Support',
    ],
    lockedFeatures: [
      'AI Face Biometric Scanner',
      'Advanced Department Analytics',
    ],
    buttonLabel: 'Select Starter Plan',
    isTrial: false,
  },
  {
    name: 'Pro',
    planType: 'pro',
    icon: Sparkles,
    badge: 'Most Popular',
    description: 'For growing businesses requiring neural vision biometrics.',
    monthlyPrice: 2399,
    yearlyPrice: 2000,
    yearlyTotal: 23999,
    monthlyEquivalent: 2000,
    savingsLabel: 'Save ₹4,789 / year',
    popular: true,
    color: 'var(--accent)',
    features: [
      'Up to 200 Staff Profiles',
      'AI Face Biometric Scanner',
      'Automated Absent/Late Crons',
      'Advanced Department Analytics',
      'Priority Support',
    ],
    lockedFeatures: [
      'Multi-Admin Role Hierarchy',
      'Dedicated Onboarding Engineer',
    ],
    buttonLabel: 'Select Pro Plan',
    isTrial: false,
  },
  {
    name: 'Enterprise',
    planType: 'enterprise',
    icon: Crown,
    badge: 'Unlimited Scale',
    description: 'Unlimited capacity with full white-glove onboarding.',
    monthlyPrice: 6399,
    yearlyPrice: 5333,
    yearlyTotal: 63999,
    monthlyEquivalent: 5333,
    savingsLabel: 'Save ₹12,789 / year',
    popular: false,
    color: 'var(--ochre)',
    features: [
      'Unlimited Staff Profiles',
      'AI Face Biometric Scanner',
      'Multi-Admin & Role Management',
      'Automated Scheduled Reports',
      'Dedicated Account Manager',
      'Custom SLA & 24/7 Phone Support',
    ],
    buttonLabel: 'Select Enterprise Plan',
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
    const isLocal = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1')
    const apiUrl = isLocal ? '/api/payment/trial-status' : 'https://attendos-backend.onrender.com/api/payment/trial-status'

    fetch(apiUrl, {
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
    <section ref={ref} className="section-padding relative overflow-hidden" id="pricing">
      <div className="ambient-glow bg-[#c2512d]/12 top-[15%] left-[-12%]" />
      <div className="ambient-glow bg-[#246353]/12 bottom-[10%] right-[-12%]" />

      <div className="container-narrow mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="eyebrow mb-4">
            Transparent Pricing
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-4 tracking-[-0.035em]">
            Simple, predictable <span className="gradient-text">plans for every team</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed mb-8">
            Start with our 7-day free trial or choose a plan tailored to your workforce size. All prices in Indian Rupees (₹).
          </p>

          {/* Liquid Glass Billing Switcher Pill */}
          <div className="flex justify-center mb-2">
            <LiquidGlassPillSwitcher
              items={[
                { id: 'monthly', label: 'Monthly Billing' },
                { id: 'yearly', label: 'Annual Billing', badge: 'Save 20%+' },
              ]}
              activeId={isYearly ? 'yearly' : 'monthly'}
              onChange={(val) => setIsYearly(val === 'yearly')}
              size="md"
              id="pricing-billing-toggle"
            />
          </div>
        </div>

        {/* 4 Pricing Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan, i) => {
            const isTrialPlan = plan.isTrial
            const isTrialBlocked = isTrialPlan && trialUsed

            return (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.55, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                className={`glass-card p-6 rounded-3xl relative flex flex-col justify-between group ${
                  plan.popular ? 'ring-2 ring-[var(--accent)]/40' : ''
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider text-[#f4f1ea] bg-[var(--accent)] dark:text-[#191816] shadow-md z-20 whitespace-nowrap">
                    Most Popular
                  </div>
                )}

                {isTrialBlocked && (
                  <div className="absolute -top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-[var(--surface-2)] text-theme-tertiary border border-theme z-20">
                    Trial Already Used
                  </div>
                )}

                <div>
                  {/* Plan Icon & Title */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div
                      className="w-11 h-11 rounded-2xl nm-inset flex items-center justify-center flex-shrink-0"
                      style={{ color: plan.color }}
                    >
                      <plan.icon size={20} />
                    </div>
                    <span className="chip text-[9.5px] uppercase tracking-wider">
                      {plan.badge}
                    </span>
                  </div>

                  <h3 className="font-outfit text-lg font-semibold text-theme-primary mb-1 tracking-[-0.025em]">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-theme-secondary mb-6 min-h-[32px]">
                    {plan.description}
                  </p>

                  {/* Price Display */}
                  <div className="mb-6 pb-6 border-b border-theme">
                    {plan.name === 'Free Trial' ? (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-semibold font-outfit text-theme-primary tracking-[-0.035em]">₹0</span>
                          <span className="text-xs text-theme-tertiary">/ 7 days</span>
                        </div>
                        <p className="text-[11px] text-[var(--accent-ink)] font-semibold mt-1">No credit card required</p>
                      </div>
                    ) : isYearly ? (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-semibold font-outfit text-theme-primary tracking-[-0.035em]">
                            ₹{plan.yearlyTotal.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-theme-tertiary">/ year</span>
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--accent-ink)] mt-1">
                          ₹{plan.monthlyEquivalent.toLocaleString('en-IN')} / month effective
                        </div>
                        {plan.savingsLabel && (
                          <div className="text-[10px] text-[var(--sage)] font-semibold mt-0.5">{plan.savingsLabel}</div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-semibold font-outfit text-theme-primary tracking-[-0.035em]">
                            ₹{plan.monthlyPrice.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-theme-tertiary">/ month</span>
                        </div>
                        <p className="text-[11px] text-theme-tertiary mt-1">Billed monthly • Cancel anytime</p>
                      </div>
                    )}
                  </div>

                  {/* Feature Checklist */}
                  <div className="space-y-2.5 mb-8">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-theme-tertiary font-semibold block mb-2">
                      Included Capabilities
                    </span>
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-xs text-theme-secondary">
                        <Check size={14} className="text-[var(--sage)] flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                    {plan.lockedFeatures?.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-xs text-theme-tertiary opacity-60">
                        <Lock size={13} className="text-theme-tertiary flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA Action Button */}
                {isTrialBlocked ? (
                  <div className="w-full py-3 rounded-full font-semibold text-xs text-center nm-inset text-theme-tertiary cursor-not-allowed opacity-70 flex items-center justify-center gap-1.5">
                    <Lock size={12} />
                    <span>Trial Already Used</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={trialLoading && isTrialPlan}
                    className={`w-full py-3 rounded-full font-semibold text-xs transition-all duration-300 flex items-center justify-center gap-2 ${
                      plan.popular || isTrialPlan
                        ? 'btn-primary'
                        : 'btn-secondary'
                    }`}
                  >
                    <span>{plan.buttonLabel}</span>
                    <ArrowRight size={13} />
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
