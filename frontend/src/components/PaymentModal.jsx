import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import authStorage from '../utils/authStorage'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, CreditCard, Shield, Check, Sparkles, Zap,
  Copy, Loader2, Lock, ArrowRight, ShieldCheck, Gift, CheckCircle2
} from 'lucide-react'
import { useSoundEffect } from '../hooks/useSoundEffect'

// Plan display names (matches backend canonical names)
const PLAN_DISPLAY = {
  'Free Trial':  { color: '#285d7c', icon: Gift, desc: '7-Day Full Premium Access' },
  'Starter':     { color: '#10b981', icon: Zap,  desc: 'Up to 25 Employees' },
  'Pro':         { color: '#c2512d', icon: Sparkles, desc: 'Up to 200 Employees + AI' },
  'Enterprise':  { color: '#f59e0b', icon: ShieldCheck, desc: 'Unlimited Scale' },
}

function PlanSummary({ planName, price, billing }) {
  const isTrial = planName === 'Free Trial'
  const planInfo = PLAN_DISPLAY[planName] || PLAN_DISPLAY['Pro']

  const displayBilling = () => {
    if (isTrial) return '7-Day Free Trial'
    if (billing === 'yearly') return `Billed Yearly (₹${price.toLocaleString('en-IN')})`
    return `Billed Monthly (₹${price.toLocaleString('en-IN')})`
  }

  return (
    <div className="h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
            <Zap size={18} className="text-white" />
          </div>
          <span className="font-outfit font-bold text-lg text-theme-primary">AttendOS</span>
        </div>

        <div className="mb-6">
          <span className="text-xs uppercase tracking-wider text-theme-tertiary font-semibold">Selected Plan</span>
          <h3 className="font-outfit text-2xl font-medium text-theme-primary mt-1 tracking-[-0.03em]">{planName}</h3>
          <p className="text-sm text-theme-secondary mt-1">{displayBilling()}</p>
          <p className="text-xs mt-1" style={{ color: planInfo.color }}>{planInfo.desc}</p>
        </div>

        <div className="space-y-3 mb-8">
          <div className="flex justify-between text-sm">
            <span className="text-theme-secondary">{planName} plan</span>
            <span className="text-theme-primary font-medium">
              {isTrial ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
            </span>
          </div>
          <div className="h-px" style={{ background: 'var(--border-primary)' }} />
          <div className="flex justify-between">
            <span className="text-sm font-semibold text-theme-primary">Total Due Now</span>
            <div className="text-right">
              <span className="text-xl font-bold gradient-text">
                {isTrial ? '₹0.00' : `₹${price.toLocaleString('en-IN')}`}
              </span>
              {isTrial && <span className="text-xs text-theme-tertiary block">(7-Day Free Trial)</span>}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-theme-tertiary font-semibold">What's included</span>
          {(isTrial
            ? ['7-Day Full Premium Access', 'No credit card required', 'All features unlocked', 'Cancel anytime']
            : billing === 'yearly'
              ? ['12 months of access', 'Save 20%+ vs monthly', 'Full platform access', 'Priority support']
              : ['Monthly billing', 'Full platform access', 'Cancel anytime', 'Email support']
          ).map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-theme-secondary">
              <Check size={14} style={{ color: 'var(--accent-primary)' }} />
              {f}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mt-8 text-xs text-theme-tertiary">
        <Lock size={12} />
        <span>{isTrial ? 'Secure — No card required' : 'Secure payment via Razorpay'}</span>
      </div>
    </div>
  )
}

function SuccessScreen({ credentials, planName, onClose }) {
  const [copied, setCopied] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const isExisting = credentials?.isExistingUser === true

  const handleCopy = () => {
    const text = `Email: ${credentials.email}\nPassword: ${credentials.password}`
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRedirect = async () => {
    setRedirecting(true)
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password
        })
      })
      const data = await res.json()
      if (res.ok) {
        localStorage.setItem('ams_token', data.token)
        localStorage.setItem('ams_user', JSON.stringify(data.user))
        window.location.href = '/portal'
      } else {
        window.location.href = '/dashboard'
      }
    } catch (e) {
      window.location.href = '/dashboard'
    }
  }

  return (
    <motion.div
      className="text-center py-8 px-6"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6 text-emerald-400">
        <ShieldCheck size={32} />
      </div>

      <h2 className="font-outfit text-2xl font-medium text-theme-primary mb-2 tracking-[-0.035em]">
        {isExisting ? 'Welcome Back! 🎉' : planName === 'Free Trial' ? 'Trial Activated! 🎉' : 'Subscription Active! 🎉'}
      </h2>
      <p className="text-theme-secondary text-sm mb-8 max-w-md mx-auto">
        {isExisting
          ? `Your ${planName} subscription is active! All your existing employee records, attendance data, and portal settings are preserved.`
          : planName === 'Free Trial'
            ? 'Your 7-day free trial is now active. Use the credentials below to access your portal.'
            : `Your ${planName} plan is ready. Use the credentials below to log in to your portal.`
        }
      </p>

      {/* Existing User View */}
      {isExisting ? (
        <div className="glass-card p-6 mb-8 text-left border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center gap-3 mb-3">
            <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0" />
            <span className="text-sm font-bold text-theme-primary">Existing Portal Account Linked</span>
          </div>
          <p className="text-xs text-theme-tertiary leading-relaxed mb-3">
            You are logged in with your original portal account. No new credentials needed — all your historical attendance, employee lists, and leaves remain intact.
          </p>
          <div className="p-3 rounded-xl bg-black/20 border border-white/5 font-mono text-xs text-theme-secondary">
            <span className="text-theme-tertiary">Registered Email:</span> {credentials?.email}
          </div>
        </div>
      ) : (
        /* New User View (Credentials Box) */
        <div className="glass-card p-6 mb-8 text-left relative group" style={{ borderStyle: 'dashed', borderColor: 'var(--border-primary)' }}>
          <div className="space-y-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-theme-tertiary font-bold">Portal Email</label>
              <div className="text-theme-primary font-mono text-sm break-all">{credentials?.email}</div>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-theme-tertiary font-bold">Portal Password</label>
              <div className="text-theme-primary font-mono text-sm">{credentials?.password}</div>
            </div>
          </div>
          <button
            onClick={handleCopy}
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-theme-secondary hover:text-theme-primary"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <button
          onClick={handleRedirect}
          disabled={redirecting}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3 font-bold"
        >
          {redirecting ? (
            <>
              <Loader2 className="animate-spin" size={16} />
              Opening Portal...
            </>
          ) : (
            <>
              Launch Attendance Portal
              <ArrowRight size={16} />
            </>
          )}
        </button>
        {!isExisting && (
          <p className="text-[10px] text-theme-tertiary italic">
            *You can change these credentials once you log in.
          </p>
        )}
      </div>
    </motion.div>
  )
}

// Trial Already Used Screen
function TrialUsedScreen({ onClose }) {
  return (
    <motion.div
      className="text-center py-12 px-6"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-6 text-amber-500">
        <Lock size={32} />
      </div>
      <h2 className="font-outfit text-2xl font-medium text-theme-primary mb-2 tracking-[-0.035em]">Trial Already Used</h2>
      <p className="text-theme-secondary text-sm mb-8 max-w-sm mx-auto">
        Each account can only claim the free trial once. Please subscribe to a paid plan to continue using AttendOS.
      </p>
      <button onClick={onClose} className="btn-primary w-full py-3">
        View Paid Plans
      </button>
    </motion.div>
  )
}

export default function PaymentModal({ isOpen, onClose, planName = 'Pro', price = 2399, billing = 'monthly', isTrial = false }) {
  const [loading, setLoading] = useState(false)
  const [subscriptionData, setSubscriptionData] = useState(null)
  const [error, setError] = useState(null)
  const [trialBlocked, setTrialBlocked] = useState(false)
  const isTrialPlan = planName === 'Free Trial' || isTrial
  const { playSound } = useSoundEffect()

  // Load Razorpay Script
  useEffect(() => {
    if (isOpen && !isTrialPlan) {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.body.appendChild(script)
    }
  }, [isOpen, isTrialPlan])

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setSubscriptionData(null)
      setError(null)
      setTrialBlocked(false)
    }
  }, [isOpen])

  const getAuthHeaders = () => {
    const token = authStorage.getItem('token')
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }

  const handleStartPayment = async () => {
    setLoading(true)
    setError(null)

    try {
      const billingCycle = billing === 'yearly' ? 'yearly' : (isTrialPlan ? 'trial' : 'monthly')

      // 1. Initiate via backend (auth required; trial-once enforced server-side)
      const res = await fetch('/api/payment/create-subscription', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ planName, billingCycle }),
      })

      const data = await res.json()

      if (!data.success) {
        if (data.code === 'TRIAL_ALREADY_USED') {
          setTrialBlocked(true)
          setLoading(false)
          return
        }
        throw new Error(data.message || 'Failed to initiate payment.')
      }

      // ── FREE TRIAL: No Razorpay needed ─────────────────────────────────────
      if (data.flow === 'trial') {
        const verifyRes = await fetch('/api/payment/verify-subscription', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            isTrial: true,
            planName,
            billingCycle: 'trial',
          }),
        })
        const verifyData = await verifyRes.json()
        if (verifyData.success) {
          setSubscriptionData({
            ...verifyData.credentials,
            isExistingUser: verifyData.isExistingUser === true,
          })
          playSound('success')
        } else {
          if (verifyData.code === 'TRIAL_ALREADY_USED') {
            setTrialBlocked(true)
          } else {
            throw new Error(verifyData.message || 'Trial activation failed.')
          }
        }
        setLoading(false)
        return
      }

      // ── DEMO MODE ───────────────────────────────────────────────────────────
      if (data.isDemo) {
        await new Promise(r => setTimeout(r, 1500))
        const verifyRes = await fetch('/api/payment/verify-subscription', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            razorpay_payment_id: 'pay_mock_' + Date.now(),
            isDemo: true,
            planName,
            billingCycle,
          }),
        })
        const verifyData = await verifyRes.json()
        if (verifyData.success) {
          setSubscriptionData({
            ...verifyData.credentials,
            isExistingUser: verifyData.isExistingUser === true,
          })
          playSound('success')
        } else {
          throw new Error(verifyData.message || 'Demo payment failed.')
        }
        setLoading(false)
        return
      }

      // ── REAL RAZORPAY ORDER ─────────────────────────────────────────────────
      const options = {
        key: data.key_id,
        amount: data.amount, // in paise, from server
        currency: 'INR',
        name: 'AttendOS',
        description: `${planName} — ${billingCycle === 'yearly' ? 'Annual' : 'Monthly'} Plan`,
        image: 'https://attendos.io/logo.png',
        order_id: data.order_id,
        handler: async function (response) {
          try {
            const verifyRes = await fetch('/api/payment/verify-subscription', {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                planName,
                billingCycle,
              }),
            })
            const verifyData = await verifyRes.json()
            if (verifyData.success) {
              setSubscriptionData({
                ...verifyData.credentials,
                isExistingUser: verifyData.isExistingUser === true,
              })
              playSound('success')
            } else {
              setError('Verification failed. Please contact support.')
            }
          } catch (err) {
            setError('Verification error. Please contact support.')
          }
          setLoading(false)
        },
        prefill: { name: '', email: '', contact: '' },
        theme: { color: '#c2512d' },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (response) {
        setError(response.error.description || 'Payment Failed')
        setLoading(false)
      })
      rzp.open()

    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  if (!isOpen) return null

  // Show trial-blocked screen if trial already used
  if (trialBlocked) {
    return (
      <AnimatePresence>
        <motion.div
          className="payment-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            padding: '16px',
          }}
        >
          <motion.div
            className="glass-card w-full relative"
            initial={{ scale: 0.9, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 40 }}
            style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.5)', maxWidth: '480px', margin: 'auto' }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-theme-secondary hover:text-theme-primary transition-colors"
            >
              <X size={16} />
            </button>
            <TrialUsedScreen onClose={onClose} />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    )
  }

  return (
    <AnimatePresence>
      <motion.div
        className="payment-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => { if (e.target === e.currentTarget && !subscriptionData) onClose() }}
        style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          padding: '16px',
          overflowY: 'auto',
        }}
      >
        <motion.div
          className="glass-card w-full relative"
          initial={{ scale: 0.9, opacity: 0, y: 40 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 40 }}
          style={{
            boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
            maxWidth: '900px',
            margin: 'auto',
          }}
        >
          {!subscriptionData && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-theme-secondary hover:text-theme-primary transition-colors"
            >
              <X size={16} />
            </button>
          )}

          {subscriptionData ? (
            <SuccessScreen credentials={subscriptionData} planName={planName} onClose={onClose} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              {/* Left: Plan Summary */}
              <div
                className="hidden md:block p-8"
                style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-primary)', borderRadius: '16px 0 0 16px' }}
              >
                <PlanSummary planName={planName} price={price} billing={billing} />
              </div>

              <div className="p-8 sm:p-12 flex flex-col justify-center items-center text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 sm:mb-6 text-indigo-500">
                  <CreditCard size={40} />
                </div>
                <h2 className="font-outfit text-xl sm:text-2xl font-medium text-theme-primary mb-2 tracking-[-0.035em]">
                  {isTrialPlan ? 'Activate 7-Day Free Trial' : 'Secure Payment Portal'}
                </h2>
                <p className="text-theme-secondary text-sm mb-6 sm:mb-8 max-w-xs">
                  {isTrialPlan
                    ? 'Get 7 days of full premium access, completely free. No credit card required.'
                    : `Pay ₹${price.toLocaleString('en-IN')} ${billing === 'yearly' ? 'for the full year' : 'for one month'} and get instant access.`
                  }
                </p>

                {error && (
                  <div className="mb-4 sm:mb-6 p-4 rounded-xl bg-red-500/10 text-red-500 text-xs font-medium border border-red-500/20 w-full">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleStartPayment}
                  disabled={loading}
                  className="btn-primary w-full py-3 sm:py-4 flex items-center justify-center gap-3 text-base sm:text-lg group"
                >
                  {loading ? (
                    <>
                      <Loader2 size={22} className="animate-spin" />
                      <span>{isTrialPlan ? 'Activating Trial...' : 'Opening Razorpay...'}</span>
                    </>
                  ) : (
                    <>
                      {isTrialPlan ? 'Activate Free Trial' : `Pay ₹${price.toLocaleString('en-IN')} Now`}
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
                <p className="mt-4 text-[10px] text-theme-tertiary flex items-center gap-1">
                  <Shield size={10} />
                  {isTrialPlan ? 'No payment info required' : 'Official Razorpay Secure Checkout • Payments in INR'}
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
