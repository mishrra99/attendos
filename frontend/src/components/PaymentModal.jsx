import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, CreditCard, Shield, Check, Sparkles, Zap, 
  Copy, ExternalLink, Loader2, Lock, ArrowRight, ShieldCheck
} from 'lucide-react'
import { useSoundEffect } from '../hooks/useSoundEffect'

const PORTAL_URL = 'https://mssquare-attendance.vercel.app/'

function PlanSummary({ planName, price, billing }) {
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
          <h3 className="font-outfit text-2xl font-bold text-theme-primary mt-1">{planName}</h3>
          <p className="text-sm text-theme-secondary mt-1">Billed {billing}</p>
        </div>

        <div className="space-y-3 mb-8">
          <div className="flex justify-between text-sm">
            <span className="text-theme-secondary">{planName} plan</span>
            <span className="text-theme-primary font-medium">${price}/mo</span>
          </div>
          <div className="h-px" style={{ background: 'var(--border-primary)' }} />
          <div className="flex justify-between">
            <span className="text-sm font-semibold text-theme-primary">Total Due Now</span>
            <div className="text-right">
              <span className="text-xl font-bold gradient-text">$0.00</span>
              <span className="text-xs text-theme-tertiary block">(14-Day Free Trial)</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-theme-tertiary font-semibold">What's included</span>
          {['14-Day Free Trial', 'Autopay after trial', 'Full platform access', 'Cancel anytime'].map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-theme-secondary">
              <Check size={14} style={{ color: 'var(--accent-primary)' }} />
              {f}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mt-8 text-xs text-theme-tertiary">
        <Lock size={12} />
        <span>Secure subscription via Razorpay</span>
      </div>
    </div>
  )
}

function SuccessScreen({ credentials, onClose }) {
  const [copied, setCopied] = useState(false)
  const [redirecting, setRedirecting] = useState(false)

  const handleCopy = () => {
    const text = `Email: ${credentials.email}\nPassword: ${credentials.password}`
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRedirect = async () => {
    setRedirecting(true)
    try {
      // ─── SEAMLESS AUTO-LOGIN ─────────────────────────────────────────────
      // We automatically log them into the portal using the temp credentials
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password
        })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('ams_token', data.token);
        localStorage.setItem('ams_user', JSON.stringify(data.user));
        window.location.href = '/portal';
      } else {
        // Fallback to manual login if auto-login fails
        window.location.href = '/portal';
      }
    } catch (e) {
      window.location.href = '/portal';
    }
  }

  return (
    <motion.div
      className="text-center py-8 px-6"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6 text-green-500">
        <ShieldCheck size={32} />
      </div>

      <h2 className="font-outfit text-2xl font-bold text-theme-primary mb-2">Subscription Active! 🎉</h2>
      <p className="text-theme-secondary text-sm mb-8">
        Your Pro account is ready. Use the temporary credentials below to log in to your portal.
      </p>

      {/* Credentials Box */}
      <div className="glass-card p-6 mb-8 text-left relative group border-dashed" style={{ borderStyle: 'dashed' }}>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] uppercase tracking-widest text-theme-tertiary font-bold">Temporary Email</label>
            <div className="text-theme-primary font-mono text-sm break-all">{credentials?.email}</div>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest text-theme-tertiary font-bold">Temporary Password</label>
            <div className="text-theme-primary font-mono text-sm">{credentials?.password}</div>
          </div>
        </div>
        <button 
          onClick={handleCopy}
          className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-theme-secondary hover:text-theme-primary"
        >
          {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={handleRedirect}
          disabled={redirecting}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3"
        >
          {redirecting ? (
            <>
              <Loader2 className="animate-spin" size={16} />
              Finalizing Setup...
            </>
          ) : (
            <>
              Launch Attendance Portal
              <ArrowRight size={16} />
            </>
          )}
        </button>
        <p className="text-[10px] text-theme-tertiary italic">
          *You can change these credentials once you log in.
        </p>
      </div>
    </motion.div>
  )
}

export default function PaymentModal({ isOpen, onClose, planName = 'Pro', price = 29, billing = 'monthly' }) {
  const [loading, setLoading] = useState(false)
  const [subscriptionData, setSubscriptionData] = useState(null)
  const [error, setError] = useState(null)
  const isTrial = planName === 'Free Trial'

  // Load Razorpay Script
  useEffect(() => {
    if (isOpen) {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.body.appendChild(script)
    }
  }, [isOpen])

  const handleStartTrial = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // 1. Initiate Payment on Backend
      const res = await fetch('/api/payment/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planName, billing, price }),
      })
      
      const data = await res.json()
      if (!data.success) throw new Error(data.message)

      // Handle Demo Mode
      if (data.isDemo) {
        setLoading(true)
        await new Promise(r => setTimeout(r, 1500))
        const userStr = localStorage.getItem('user');
        const user = userStr ? JSON.parse(userStr) : null;

        const verifyRes = await fetch('/api/payment/verify-subscription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            razorpay_payment_id: 'pay_mock_' + Date.now(),
            userId: user?.id,
            planName: planName,
            amount: price * 100
          }),
        })
        const verifyData = await verifyRes.json()
        if (verifyData.success) {
          setSubscriptionData(verifyData.credentials)
        }
        setLoading(false)
        return
      }

      // 2. Configure Razorpay Options based on Flow (Subscription or Order)
      const options = {
        key: data.key_id,
        name: 'AttendOS',
        description: isTrial ? `${planName} - Trial Access` : `${planName} - Direct Access`,
        image: 'https://attendos.io/logo.png',
        handler: async function (response) {
          // Get current user ID from localStorage
          const userStr = localStorage.getItem('user');
          const user = userStr ? JSON.parse(userStr) : null;

          const verifyRes = await fetch('/api/payment/verify-subscription', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id || null,
              razorpay_order_id: response.razorpay_order_id || null,
              razorpay_signature: response.razorpay_signature,
              userId: user?.id,
              planName: planName,
              amount: price * 100 // Convert to paise
            }),
          })
          
          const verifyData = await verifyRes.json()
          if (verifyData.success) {
            setSubscriptionData(verifyData.credentials)
          } else {
            setError('Verification failed. Please contact support.')
          }
          setLoading(false)
        },
        prefill: { name: '', email: '', contact: '' },
        theme: { color: '#6366f1' }
      }

      // Add flow-specific ID
      if (data.flow === 'subscription') {
        options.subscription_id = data.subscription_id
      } else {
        options.order_id = data.order_id
        options.amount = data.amount
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (response) {
        setError(response.error.description || 'Payment Failed')
      })
      rzp.open()
      
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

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
            <SuccessScreen credentials={subscriptionData} onClose={onClose} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              {/* Left: Plan Summary — mobile pe hidden, desktop pe show */}
              <div 
                className="hidden md:block p-8" 
                style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-primary)', borderRadius: '16px 0 0 16px' }}
              >
                <PlanSummary planName={planName} price={price} billing={billing} isTrial={isTrial} />
              </div>

              <div className="p-8 sm:p-12 flex flex-col justify-center items-center text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 sm:mb-6 text-indigo-500">
                  <CreditCard size={32} className="sm:hidden" />
                  <CreditCard size={40} className="hidden sm:block" />
                </div>
                <h2 className="font-outfit text-xl sm:text-2xl font-bold text-theme-primary mb-2">
                  {isTrial ? 'Setup Trial Subscription' : 'Secure Payment Portal'}
                </h2>
                <p className="text-theme-secondary text-sm mb-6 sm:mb-8 max-w-xs">
                  {isTrial 
                    ? 'Start your 14-day trial. Your payment method will be used for automatic renewal after the trial.'
                    : 'Get instant access to your portal after a secure one-time payment.'
                  }
                </p>

                {error && (
                  <div className="mb-4 sm:mb-6 p-4 rounded-xl bg-red-500/10 text-red-500 text-xs font-medium border border-red-500/20 w-full">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleStartTrial}
                  disabled={loading}
                  className="btn-primary w-full py-3 sm:py-4 flex items-center justify-center gap-3 text-base sm:text-lg group"
                >
                  {loading ? (
                    <>
                      <Loader2 size={22} className="animate-spin" />
                      <span>Opening Razorpay...</span>
                    </>
                  ) : (
                    <>
                      {isTrial ? 'Get Trial Now' : `Pay ₹${price} Now`}
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
                <p className="mt-4 text-[10px] text-theme-tertiary flex items-center gap-1">
                  <Shield size={10} />
                  Official Razorpay Secure Checkout
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
