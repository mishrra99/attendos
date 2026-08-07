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
  Unlock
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
          password: form.newPassword // Backend uses 'password' for update
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Admin identity updated');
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
    const toastId = toast.loading('Registering hardware...');
    try {
      // Create a unique device fingerprint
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
        toast.success('Hardware Bound Successfully', { id: toastId });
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
    <div className="max-w-4xl">
      <div className="mb-6 sm:mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-theme-primary font-outfit uppercase tracking-tight">Admin System Settings</h2>
        <p className="text-sm sm:text-base text-theme-secondary mt-1">Configure your administrative identity and security protocols.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Profile Section */}
        <div className="md:col-span-2 space-y-6">
          <div className="glass-card p-8">
            <h4 className="text-lg font-bold text-theme-primary mb-6 flex items-center gap-2">
              <User size={18} className="text-indigo-400" />
              Administrative Identity
            </h4>
            
            <form onSubmit={handleUpdate} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Admin Display Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                    <input 
                      type="text"
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-transparent border border-theme outline-none focus:border-indigo-500 transition-all text-theme-primary"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">System Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                    <input 
                      type="email"
                      className="w-full pl-12 pr-4 py-3 rounded-xl bg-transparent border border-theme outline-none focus:border-indigo-500 transition-all text-theme-primary"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Change Secure Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                  <input 
                    type="password"
                    placeholder="Enter new password to change"
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-transparent border border-theme outline-none focus:border-indigo-500 transition-all text-theme-primary"
                    value={form.newPassword}
                    onChange={e => setForm({ ...form, newPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="pt-4">
                <button type="submit" disabled={loading} className="btn-primary w-full py-4 flex items-center justify-center gap-2">
                   <Save size={18} />
                   {loading ? 'Saving Changes...' : 'Synchronize Identity'}
                </button>
              </div>
            </form>
          </div>

          {/* Admin Face ID Management Card */}
          <div className="glass-card p-8 border-indigo-500/30 bg-gradient-to-br from-indigo-950/30 to-purple-950/20">
            <h4 className="text-lg font-bold text-theme-primary mb-2 flex items-center gap-2">
              <span className="text-2xl">🤖</span>
              Admin AI Face Recognition
            </h4>
            <p className="text-sm text-slate-300 mb-6">
              Enable passwordless 1-click login for your admin account using facial recognition.
            </p>
            <button
              onClick={() => {
                const el = document.querySelector('button:has(svg)');
                window.location.reload();
              }}
              className="py-3 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
            >
              📷 Open Admin Face ID Scanner
            </button>
          </div>
        </div>

        {/* Security / Device Section */}
        <div className="space-y-6">
          <div className="glass-card p-8 border-indigo-500/20 bg-indigo-500/5">
            <h4 className="text-lg font-bold text-theme-primary mb-4 flex items-center gap-2">
               <ShieldCheck size={18} className="text-indigo-400" />
               Hardware Lock
            </h4>
            <p className="text-sm text-slate-500 mb-6">
              Binding your admin session to this device allows you to decrypt user passwords via hardware verification.
            </p>
            <button 
               onClick={registerDevice}
               className="w-full py-3 px-4 rounded-xl border border-indigo-500/30 text-indigo-400 font-bold text-sm hover:bg-indigo-500/10 transition-all flex items-center justify-center gap-2"
            >
               <Smartphone size={16} />
               Register This Terminal
            </button>
            
            <hr className="border-white/10 my-6" />
            
            <form onSubmit={handleSetHardwarePassword} className="space-y-4 mb-6">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Set Hardware Reset Password</label>
              <div className="space-y-3">
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                  <input 
                    type="password"
                    placeholder="Current admin password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/20 border border-white/10 outline-none focus:border-indigo-500 transition-all text-sm text-theme-primary"
                    value={currentAdminPassword}
                    onChange={e => setCurrentAdminPassword(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                    <input 
                      type="password"
                      placeholder="New reset password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/20 border border-white/10 outline-none focus:border-indigo-500 transition-all text-sm text-theme-primary"
                      value={hardwarePassword}
                      onChange={e => setHardwarePassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold transition-all">
                    Set
                  </button>
                </div>
              </div>
            </form>

            <form onSubmit={handleResetHardwareLock} className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest block">Reset Hardware Binding</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Unlock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                  <input 
                    type="password"
                    placeholder="Enter reset password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/20 border border-white/10 outline-none focus:border-red-500 transition-all text-sm text-theme-primary"
                    value={resetPassword}
                    onChange={e => setResetPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-xl text-sm font-bold transition-all">
                  Reset Lock
                </button>
              </div>
            </form>
          </div>

          <div className="glass-card p-8 border-white/5">
             <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Current Protection</h4>
             <div className="space-y-4">
                <div className="flex items-center gap-3">
                   <CheckCircle2 size={16} className="text-emerald-500" />
                   <span className="text-sm text-slate-300">256-bit AES Active</span>
                </div>
                <div className="flex items-center gap-3">
                   <CheckCircle2 size={16} className="text-emerald-500" />
                   <span className="text-sm text-slate-300">Device ID Bound</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                   <HardDrive size={16} />
                   <span className="text-sm">Storage: PostgreSQL</span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
