import { useState } from 'react'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle, Sparkles, ScanFace, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import FaceScannerModal from '../ui/FaceScannerModal'
import authStorage from '../../utils/authStorage'
import Logo from '../ui/Logo'

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showFaceModal, setShowFaceModal] = useState(false)
  const navigate = useNavigate()

  const handleFaceLogin = async (descriptor) => {
    setLoading(true)
    setError('')
    const toastId = toast.loading('Authenticating with Face AI...')

    try {
      const res = await fetch('/api/face-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descriptor }),
      })

      const data = await res.json()
      if (data.success) {
        toast.success(data.message || 'Face matched! Welcome back.', { id: toastId })
        authStorage.setItem('token', data.data.token)
        authStorage.setItem('user', JSON.stringify(data.data.user))
        window.dispatchEvent(new Event('user-updated'))

        // Instant SPA transition based on role
        navigate(data.data.user.role === 'admin' ? '/admin/overview' : '/dashboard')
      } else {
        toast.error(data.message || 'Face recognition failed.', { id: toastId })
        setError(data.message || 'Face recognition failed. Please use email and password.')
      }
    } catch (err) {
      console.error('Face Login Error:', err)
      toast.error('Network error during face authentication.', { id: toastId })
      setError('Network error during face login.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/login', {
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
        toast.success('Welcome back!')
        authStorage.setItem('token', data.data.token)
        authStorage.setItem('user', JSON.stringify(data.data.user))
        window.dispatchEvent(new Event('user-updated'))
        
        // Instant SPA transition based on role
        navigate(data.data.user.role === 'admin' ? '/admin/overview' : '/dashboard')
      } else {
        setError(data.message || 'Login failed. Please check your credentials.')
      }
    } catch (err) {
      console.error('Login Fetch Error:', err)
      setError(err.message || 'Connection refused. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center section-padding relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="ambient-glow bg-cyan-500/15 top-[10%] left-[-10%]" />
      <div className="ambient-glow bg-indigo-500/15 bottom-[10%] right-[-10%]" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="liquid-glass-card p-8 sm:p-10 w-full max-w-md relative overflow-hidden shadow-2xl"
      >
        <div className="relative z-10">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Logo size="small" />
            </div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold text-theme-primary mb-1">
              Sign In to AttendOS
            </h1>
            <p className="text-theme-secondary text-xs sm:text-sm">
              Enter your credentials or use Biometric Face ID
            </p>
          </div>

          {/* AI Face Login Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowFaceModal(true)}
              type="button"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all group"
            >
              <ScanFace size={16} className="group-hover:scale-110 transition-transform" />
              <span>Authenticate with Biometric Face AI</span>
              <Sparkles size={14} className="text-cyan-200" />
            </button>
            <div className="relative flex py-4 items-center">
              <div className="flex-grow border-t border-theme"></div>
              <span className="flex-shrink mx-3 text-[10px] font-mono uppercase tracking-wider text-theme-tertiary">
                Or password login
              </span>
              <div className="flex-grow border-t border-theme"></div>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 text-red-400 text-xs flex items-center gap-2 border border-red-500/20">
              <AlertCircle size={15} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-theme-primary mb-1.5 block">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                <input 
                  type="email" 
                  required 
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 outline-none transition-all text-xs font-medium text-theme-primary placeholder:text-theme-muted"
                  value={formData.email} 
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-primary mb-1.5 block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                <input 
                  type={showPassword ? "text" : "password"} 
                  required 
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 outline-none transition-all text-xs font-medium text-theme-primary placeholder:text-theme-muted"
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
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-xs font-bold shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Platform</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-theme text-center">
            <p className="text-xs text-theme-secondary">
              Don't have an organization workspace?{' '}
              <Link to="/register" className="text-indigo-600 dark:text-cyan-400 font-bold hover:underline transition-colors">
                Start 7-Day Free Trial
              </Link>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Face Scanner Modal */}
      <FaceScannerModal
        isOpen={showFaceModal}
        onClose={() => setShowFaceModal(false)}
        onCapture={handleFaceLogin}
        mode="scan"
        title="AttendOS Face AI Login"
        subtitle="Align your face with the camera to authenticate"
      />
    </div>
  )
}
