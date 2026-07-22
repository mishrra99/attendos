import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, LogIn, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(`Server returned non-JSON response (${res.status}). The backend might be down or misconfigured.`);
      }

      const data = await res.json();
      if (data.success) {
        toast.success('Welcome back!');
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(data.data.user));
        
        // Redirect based on role
        if (data.data.user.role === 'admin') {
          navigate('/admin/overview');
        } else {
          navigate('/dashboard');
        }
        window.location.reload(); // Refresh to update auth state
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      console.error('Login Fetch Error:', err);
      setError(err.message || 'Connection refused. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section-padding flex items-center justify-center min-h-[80vh]">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-8 sm:p-12 w-full max-w-md relative overflow-hidden"
      >
        <div className="absolute inset-0 opacity-5" style={{ background: 'var(--accent-gradient)' }} />
        
        <div className="relative z-10">
          <div className="text-center mb-10">
            <h1 className="font-outfit text-3xl font-bold text-theme-primary mb-2">Welcome Back</h1>
            <p className="text-theme-secondary text-sm">Access your AttendOS dashboard</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 text-red-500 text-xs flex items-center gap-2 border border-red-500/20">
              <AlertCircle size={14} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                <input 
                  type="email" required placeholder="name@company.com"
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary"
                  value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                <input 
                  type="password" required placeholder="••••••••"
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary"
                  value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})}
                />
              </div>
            </div>

            <button 
              disabled={loading}
              type="submit" 
              className="btn-primary w-full py-4 flex items-center justify-center gap-2 group"
              data-haptic="powerUp"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : (
                <>
                  Sign In
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-theme-secondary">
            Don't have an account? <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold tracking-wide">Register your company</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
