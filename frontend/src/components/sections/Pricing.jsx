import { useState, useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Check, Crown, Sparkles, Zap, ArrowRight, Lock, ShieldCheck } from 'lucide-react'
import authStorage from '../../utils/authStorage'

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
    color: '#00F0FF',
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
    color: '#10B981',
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
    color: '#6366F1',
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
    color: '#F59E0B',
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
      {/* Background glow */}
      <div className="ambient-glow bg-cyan-500/15 top-[15%] left-[-10%]" />
      <div className="ambient-glow bg-indigo-500/15 bottom-[10%] right-[-10%]" />

      <div className="container-narrow mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
            Transparent Pricing
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
            Simple, predictable <span className="gradient-text">plans for every team</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed mb-8">
            Start with our 7-day free trial or choose a plan tailored to your workforce size. All prices in Indian Rupees (₹).
          </p>

          {/* Billing Switcher Pill */}
          <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl glass border border-theme shadow-inner">
            <button
              onClick={() => setIsYearly(false)}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                !isYearly ? 'bg-indigo-600 text-white shadow-md' : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-2 ${
                isYearly ? 'bg-indigo-600 text-white shadow-md' : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              <span>Annual Billing</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-cyan-400 text-slate-950">
                Save 20%+
              </span>
            </button>
          </div>
        </div>

        {/* 4 Pricing Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((plan, i) => {
            const isTrialPlan = plan.isTrial
            const isTrialBlocked = isTrialPlan && trialUsed

            return (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 25 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className={`glass-card p-6 rounded-2xl relative flex flex-col justify-between group ${
                  plan.popular ? 'border-indigo-500/60 shadow-2xl shadow-indigo-500/20' : 'border-theme'
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white bg-gradient-to-r from-cyan-500 to-indigo-600 shadow-lg shadow-indigo-500/30 z-20">
                    Most Popular
                  </div>
                )}

                {isTrialBlocked && (
                  <div className="absolute -top-3 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-theme-secondary text-theme-tertiary border border-theme z-20">
                    Trial Already Used
                  </div>
                )}

                <div>
                  {/* Plan Icon & Title */}
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{
                        background: `radial-gradient(circle, ${plan.color}30 0%, ${plan.color}10 100%)`,
                        color: plan.color,
                        border: `1px solid ${plan.color}40`,
                      }}
                    >
                      <plan.icon size={20} />
                    </div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full glass border border-theme text-theme-tertiary">
                      {plan.badge}
                    </span>
                  </div>

                  <h3 className="font-outfit text-lg font-bold text-theme-primary mb-1">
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
                          <span className="text-3xl sm:text-4xl font-extrabold font-outfit text-theme-primary">₹0</span>
                          <span className="text-xs text-theme-tertiary">/ 7 days</span>
                        </div>
                        <p className="text-[11px] text-cyan-400 font-medium mt-1">No credit card required</p>
                      </div>
                    ) : isYearly ? (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-extrabold font-outfit text-theme-primary">
                            ₹{plan.yearlyTotal.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-theme-tertiary">/ year</span>
                        </div>
                        <div className="text-[11px] font-semibold text-cyan-400 mt-1">
                          ₹{plan.monthlyEquivalent.toLocaleString('en-IN')} / month effective
                        </div>
                        {plan.savingsLabel && (
                          <div className="text-[10px] text-emerald-400 font-bold mt-0.5">{plan.savingsLabel}</div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl sm:text-4xl font-extrabold font-outfit text-theme-primary">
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
                    <span className="text-[10px] font-mono uppercase tracking-wider text-theme-tertiary font-bold block mb-2">
                      Included Capabilities
                    </span>
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-xs text-theme-secondary">
                        <Check size={14} className="text-cyan-400 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                    {plan.lockedFeatures?.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-xs text-theme-tertiary opacity-50">
                        <Lock size={13} className="text-theme-tertiary flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA Action Button */}
                {isTrialBlocked ? (
                  <div className="w-full py-3 rounded-xl font-bold text-xs text-center bg-theme-secondary border border-theme text-theme-tertiary cursor-not-allowed opacity-60 flex items-center justify-center gap-1.5">
                    <Lock size={12} />
                    <span>Trial Already Used</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={trialLoading && isTrialPlan}
                    className={`w-full py-3 rounded-xl font-bold text-xs transition-all duration-300 flex items-center justify-center gap-2 ${
                      plan.popular || isTrialPlan
                        ? 'btn-primary shadow-lg shadow-cyan-500/25'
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
