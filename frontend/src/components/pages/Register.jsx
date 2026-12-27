import { useState } from 'react'
import { motion } from 'framer-motion'
import { Building, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle, CheckCircle2, ShieldCheck, Zap, Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import authStorage from '../../utils/authStorage'
import Logo from '../ui/Logo'

export default function Register() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/register-company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const contentType = res.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(`Server returned non-JSON response (${res.status}).`)
      }

      const data = await res.json()
      if (data.success) {
        toast.success('Registration successful!')
        authStorage.setItem('token', data.data.token)
        authStorage.setItem('user', JSON.stringify(data.data.user))
        navigate('/dashboard')
        window.location.reload()
      } else {
        setError(data.message || 'Registration failed. Please try again.')
      }
    } catch (err) {
      console.error('Registration Fetch Error:', err)
      setError(err.message || 'Connection refused. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center section-padding relative overflow-hidden">
      {/* Soft Warm Ambient Halo */}
      <div className="ambient-glow bg-[#c2512d]/14 top-[10%] left-[-10%]" />
      <div className="ambient-glow bg-[#246353]/14 bottom-[10%] right-[-10%]" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-card p-8 sm:p-10 w-full max-w-2xl relative overflow-hidden rounded-[30px]"
      >
        <div className="relative z-10">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Logo size="small" />
            </div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-semibold text-theme-primary mb-1 tracking-[-0.03em]">
              Create Organization Workspace
            </h1>
            <p className="text-theme-secondary text-xs sm:text-sm">
              Deploy biometric workforce management in minutes with zero setup friction
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Form Side */}
            <div className="md:col-span-7">
              {error && (
                <div className="mb-4 p-3.5 rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs flex items-center gap-2 border border-[var(--border)]">
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">
                    Organization / Company Name *
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                    <input 
                      type="text" 
                      required 
                      placeholder="e.g. Acme Tech Solutions"
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-medium nm-input"
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">
                    Administrator Work Email *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                    <input 
                      type="email" 
                      required 
                      placeholder="admin@company.com"
                      className="w-full pl-10 pr-4 py-2.5 text-xs font-medium nm-input"
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">
                    Master Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      required 
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 text-xs font-medium nm-input"
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-tertiary hover:text-theme-primary transition-colors"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <button 
                  disabled={loading}
                  type="submit" 
                  className="btn-primary w-full py-3 text-xs justify-center mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Provisioning workspace...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Free Workspace</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Architecture Highlights Side */}
            <div className="md:col-span-5 space-y-3.5 border-t md:border-t-0 md:border-l border-theme pt-4 md:pt-0 md:pl-6">
              <div className="nm-inset p-3.5 rounded-2xl">
                <div className="flex items-center gap-2 text-[var(--accent-ink)] text-xs font-semibold mb-1">
                  <Zap size={14} />
                  <span>7-Day Free Trial</span>
                </div>
                <p className="text-[11px] text-theme-secondary leading-relaxed">
                  Full access to AI Face Biometrics and analytics. No credit card required.
                </p>
              </div>

              <div className="nm-inset p-3.5 rounded-2xl">
                <div className="flex items-center gap-2 text-[var(--ochre)] text-xs font-semibold mb-1">
                  <ShieldCheck size={14} />
                  <span>Zero Hardware Needed</span>
                </div>
                <p className="text-[11px] text-theme-secondary leading-relaxed">
                  Deploy instantly via browser on any iPad, tablet, laptop, or mobile smartphone.
                </p>
              </div>

              <div className="nm-inset p-3.5 rounded-2xl">
                <div className="flex items-center gap-2 text-[var(--sage)] text-xs font-semibold mb-1">
                  <Sparkles size={14} />
                  <span>Automated Shift Crons</span>
                </div>
                <p className="text-[11px] text-theme-secondary leading-relaxed">
                  Background workers automatically track grace periods and mark late/absent statuses.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-theme-secondary">
            Already have a workspace?{' '}
            <Link to="/login" className="text-[var(--accent-ink)] font-semibold hover:underline transition-colors">
              Sign in to your account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
