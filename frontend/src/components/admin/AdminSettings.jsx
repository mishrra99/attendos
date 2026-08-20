import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Mail, 
  Lock, 
  ShieldCheck, 
  Save, 
  Smartphone,
  CheckCircle2,
  HardDrive,
  Key,
  Unlock,
  Camera,
  ShieldAlert,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import authStorage from '../../utils/authStorage';

export default function AdminSettings() {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    currentPassword: '',
    newPassword: '',
  });
  const [hardwarePassword, setHardwarePassword] = useState('');
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [resetPassword, setResetPassword] = useState('');

  useEffect(() => {
    try {
      const uStr = authStorage.getItem('user');
      const user = uStr ? JSON.parse(uStr) : null;
      if (user) {
        setAdmin(user);
        setForm(prev => ({ ...prev, name: user.name, email: user.email }));
      }
    } catch (e) {}
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.newPassword
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Admin identity updated successfully');
        const updated = { ...admin, name: form.name, email: form.email };
        localStorage.setItem('user', JSON.stringify(updated));
        window.dispatchEvent(new Event('user-updated'));
        setAdmin(updated);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error('Update failed');
    } finally {
      setLoading(false);
    }
  };

  const registerDevice = async () => {
    const toastId = toast.loading('Registering hardware terminal...');
    try {
      const deviceId = btoa(navigator.userAgent + navigator.hardwareConcurrency);
      
      const res = await fetch('/api/admin/register-device', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ deviceId })
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success('Hardware Terminal Bound Successfully', { id: toastId });
      } else {
        toast.error(data.message || 'Registration failed', { id: toastId });
      }
    } catch (err) {
      console.error('Terminal Registration Error:', err);
      toast.error(err.message || 'Security error', { id: toastId });
    }
  };

  const handleSetHardwarePassword = async (e) => {
    e.preventDefault();
    if (!currentAdminPassword) return toast.error('Current admin password is required');
    if (!hardwarePassword) return toast.error('New hardware password is required');
    const toastId = toast.loading('Setting hardware reset password...');
    try {
      const res = await fetch('/api/admin/set-hardware-password', {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ password: hardwarePassword, currentPassword: currentAdminPassword })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message, { id: toastId });
        setHardwarePassword('');
        setCurrentAdminPassword('');
      } else {
        toast.error(data.message, { id: toastId });
      }
    } catch (err) {
      toast.error('Failed to set hardware reset password', { id: toastId });
    }
  };

  const handleResetHardwareLock = async (e) => {
    e.preventDefault();
    if (!resetPassword) return toast.error('Password is required');
    const toastId = toast.loading('Resetting hardware lock...');
    try {
      const res = await fetch('/api/admin/reset-hardware-lock', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ password: resetPassword })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message, { id: toastId });
        setResetPassword('');
      } else {
        toast.error(data.message, { id: toastId });
      }
    } catch (err) {
      toast.error('Failed to reset hardware lock', { id: toastId });
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1 text-cyan-400 font-mono tracking-wider uppercase text-xs">
          <ShieldCheck size={14} />
          <span>System & Hardware Protocols</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit tracking-tight">
          Admin System Security & Identity
        </h2>
        <p className="text-xs sm:text-sm text-theme-secondary mt-0.5">
          Configure administrative identity, passwordless biometric access, and cryptographic hardware locks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Section */}
        <div className="lg:col-span-2 space-y-6">
          <div className="liquid-glass-card p-6 sm:p-8">
            <h4 className="text-sm font-bold text-theme-primary font-outfit mb-5 flex items-center gap-2">
              <User size={16} className="text-indigo-600 dark:text-cyan-400" />
              <span>Administrative Identity Credentials</span>
            </h4>
            
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Admin Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={15} />
                    <input 
                      type="text"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Admin Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={15} />
                    <input 
                      type="email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Change Master Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={15} />
                  <input 
                    type="password"
                    placeholder="Enter new password to change"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary placeholder:text-theme-muted"
                    value={form.newPassword}
                    onChange={e => setForm({ ...form, newPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="pt-2">
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="btn-primary w-full py-3 text-xs font-bold shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
                >
                  <Save size={14} />
                  <span>{loading ? 'Saving Changes...' : 'Synchronize Identity'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Security / Device Section */}
        <div className="space-y-6">
          <div className="liquid-glass-card p-6 sm:p-7 border-cyan-500/20">
            <h4 className="text-sm font-bold text-theme-primary font-outfit mb-2 flex items-center gap-2">
              <ShieldCheck size={16} className="text-indigo-600 dark:text-cyan-400" />
              <span>Hardware Terminal Lock</span>
            </h4>
            <p className="text-xs text-theme-secondary mb-4 leading-relaxed">
              Binding your admin session to this device allows cryptographic decryption of user credentials.
            </p>
            <button 
              onClick={registerDevice}
              className="w-full py-2.5 px-4 rounded-xl border border-indigo-600/30 dark:border-cyan-500/30 text-indigo-600 dark:text-cyan-300 font-bold text-xs hover:bg-indigo-600/10 dark:hover:bg-cyan-500/10 transition-all flex items-center justify-center gap-2"
            >
              <Smartphone size={14} />
              <span>Register This Terminal</span>
            </button>
            
            <hr className="border-theme my-5" />
            
            <form onSubmit={handleSetHardwarePassword} className="space-y-3 mb-5">
              <label className="text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-wider block">Set Hardware Reset Key</label>
              <input 
                type="password"
                placeholder="Current admin password"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary"
                value={currentAdminPassword}
                onChange={e => setCurrentAdminPassword(e.target.value)}
              />
              <div className="flex gap-2">
                <input 
                  type="password"
                  placeholder="New reset key"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary"
                  value={hardwarePassword}
                  onChange={e => setHardwarePassword(e.target.value)}
                />
                <button type="submit" className="px-3.5 py-2 bg-indigo-600 dark:bg-cyan-500 hover:opacity-90 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-all">
                  Set
                </button>
              </div>
            </form>

            <form onSubmit={handleResetHardwareLock} className="space-y-2">
              <label className="text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-wider block">Reset Hardware Binding</label>
              <div className="flex gap-2">
                <input 
                  type="password"
                  placeholder="Enter reset key"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-red-400 text-xs text-theme-primary"
                  value={resetPassword}
                  onChange={e => setResetPassword(e.target.value)}
                />
                <button type="submit" className="px-3.5 py-2 bg-red-500/20 hover:bg-red-500 text-red-500 dark:text-red-400 hover:text-white rounded-xl text-xs font-bold transition-all">
                  Reset
                </button>
              </div>
            </form>
          </div>

          <div className="liquid-glass-card p-6">
            <h4 className="text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest mb-3.5">Active Security Stack</h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span className="text-theme-secondary font-medium">AES-256 Vector Encryption</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span className="text-theme-secondary font-medium">Hardware Biometric Binding</span>
              </div>
              <div className="flex items-center gap-2.5 text-theme-tertiary">
                <HardDrive size={14} />
                <span className="font-mono text-[11px]">Storage: PostgreSQL 16</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
