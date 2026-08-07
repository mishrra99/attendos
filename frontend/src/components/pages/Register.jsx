import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Building, ArrowRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import authStorage from '../../utils/authStorage';

export default function Register() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/register-company', {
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
        toast.success('Registration successful!');
        authStorage.setItem('token', data.data.token);
        authStorage.setItem('user', JSON.stringify(data.data.user));
        navigate('/dashboard');
        window.location.reload();
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      console.error('Registration Fetch Error:', err);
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
        className="glass-card p-8 sm:p-12 w-full max-w-xl relative overflow-hidden"
      >
        <div className="absolute inset-0 opacity-5" style={{ background: 'var(--accent-gradient)' }} />
        
        <div className="relative z-10">
          <div className="text-center mb-10">
            <h1 className="font-outfit text-3xl font-bold text-theme-primary mb-2">Register Company</h1>
            <p className="text-theme-secondary text-sm text-balance">Join 500+ companies managing attendance with AI efficiency</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Form Side */}
            <div className="space-y-6">
              {error && (
                <div className="p-4 rounded-xl bg-red-500/10 text-red-500 text-xs flex items-center gap-2 border border-red-500/20">
                  <AlertCircle size={14} />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Company Name</label>
                  <div className="relative">
                    <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                    <input 
                      type="text" required placeholder="Acme Inc."
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary"
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Admin Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                    <input 
                      type="email" required placeholder="admin@company.com"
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
                      Create Account
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Info Side */}
            <div className="hidden md:flex flex-col justify-center space-y-6">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <CheckCircle2 className="text-indigo-400 mb-3" size={24} />
                <h3 className="font-bold text-theme-primary text-sm mb-1">Set up in minutes</h3>
                <p className="text-theme-secondary text-xs leading-relaxed">Simply register your company and invite your team to start tracking.</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <CheckCircle2 className="text-indigo-400 mb-3" size={24} />
                <h3 className="font-bold text-theme-primary text-sm mb-1">Scale with ease</h3>
                <p className="text-theme-secondary text-xs leading-relaxed">Whether you have 5 or 5,000 employees, AttendOS grows with you.</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <CheckCircle2 className="text-indigo-400 mb-3" size={24} />
                <h3 className="font-bold text-theme-primary text-sm mb-1">Enterprise Security</h3>
                <p className="text-theme-secondary text-xs leading-relaxed">Your data is encrypted and saved in our secure PostgreSQL servers.</p>
              </div>
            </div>
          </div>

          <p className="mt-10 text-center text-sm text-theme-secondary">
            Already have an account? <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold tracking-wide">Sign in to dashboard</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
