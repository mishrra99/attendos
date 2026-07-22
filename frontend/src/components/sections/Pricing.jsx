import { useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { Check, Crown, Sparkles, Zap, ArrowRight } from 'lucide-react'

const plans = [
  {
    name: 'Free Trial',
    icon: Sparkles,
    description: 'Try all features for 14 days.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    popular: false,
    features: [
      '14-Day Full Access',
      'Up to 200 employees',
      'AI face recognition',
      'Priority support',
      'No credit card required',
    ],
  },
  {
    name: 'Test',
    icon: Zap,
    description: 'Verify the payment flow instantly.',
    monthlyPrice: 2,
    yearlyPrice: 2,
    popular: false,
    features: [
      'Real ₹2 payment test',
      'Verify UPI/Card/Netbanking',
      'Instant credentials',
      'Perfect for testing integration',
    ],
  },
  {
    name: 'Starter',
    icon: Zap,
    description: 'Perfect for small teams.',
    monthlyPrice: 999,
    yearlyPrice: 799,
    popular: false,
    features: [
      'Up to 25 employees',
      'Basic tracking',
      'Simple reports',
      'Email support',
    ],
  },
  {
    name: 'Pro',
    icon: Sparkles,
    description: 'For growing companies.',
    monthlyPrice: 2999,
    yearlyPrice: 2399,
    popular: true,
    features: [
      'Up to 200 employees',
      'AI face recognition',
      'Advanced analytics',
      'Priority support',
      'API access',
    ],
  },
  {
    name: 'Enterprise',
    icon: Crown,
    description: 'Unlimited scale.',
    monthlyPrice: 7999,
    yearlyPrice: 6399,
    popular: false,
    features: [
      'Unlimited employees',
      'Dedicated manager',
      'SLA guarantee',
      'Custom integrations',
    ],
  },
]

export default function Pricing({ onSelectPlan }) {
  const [isYearly, setIsYearly] = useState(false)
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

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
            Start for free or upgrade for professional features. Prices in Indian Rupees (INR).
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
                Save 20%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {plans.map((plan, i) => (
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

              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                   <plan.icon size={16} style={{ color: 'var(--accent-primary)' }} />
                   <h3 className="font-outfit text-sm font-bold text-theme-primary uppercase tracking-wider">{plan.name}</h3>
                </div>
                <p className="text-[10px] text-theme-tertiary leading-tight h-8">{plan.description}</p>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-outfit font-extrabold text-theme-primary">
                    ₹{isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                  </span>
                  {plan.name !== 'Free Trial' && <span className="text-theme-tertiary text-xs">/mo</span>}
                </div>
              </div>

              <div className="flex-grow">
                <ul className="space-y-2 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-[11px] text-theme-secondary">
                      <Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => onSelectPlan && onSelectPlan(plan.name, isYearly ? plan.yearlyPrice : plan.monthlyPrice, isYearly ? 'yearly' : 'monthly')}
                className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all duration-300 ${
                  plan.popular || plan.name === 'Free Trial'
                    ? 'text-white hover:opacity-90'
                    : 'text-theme-primary bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
                style={(plan.popular || plan.name === 'Free Trial') ? { background: 'var(--accent-gradient)' } : {}}
              >
                {plan.name === 'Enterprise' ? 'Contact Sales' : (plan.name === 'Free Trial' ? 'Get 14-Day Trial' : 'Subscribe Now')}
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
