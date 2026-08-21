import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  User, 
  Users,
  Trash2, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  ShieldAlert, 
  Smartphone, 
  Info, 
  X,
  Zap,
  ShieldCheck,
  Building,
  Key,
  Unlock,
  AlertCircle,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import authStorage from '../../utils/authStorage';
import LiquidGlassPillSwitcher from '../ui/LiquidGlassPillSwitcher';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } }
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [unlockedPasswords, setUnlockedPasswords] = useState({});
  const [renewModalUser, setRenewModalUser] = useState(null);
  const [selectedPlanType, setSelectedPlanType] = useState('enterprise');
  const [selectedBillingCycle, setSelectedBillingCycle] = useState('monthly');

  const fetchUsers = async () => {
    try {
      const token = authStorage.getItem('token');
      const res = await fetch('/api/admin/users/details', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to PERMANENTLY delete this user? This action cannot be undone.')) return;
    
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success('User deleted successfully');
        fetchUsers();
      } else {
        toast.error(data.message || 'Failed to delete user');
      }
    } catch (err) {
      toast.error('Delete request failed');
    }
  };

  const handleViewPassword = async (userId) => {
    try {
      const isAuthSupported = await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable();
      
      if (!isAuthSupported) {
        toast.error('Device authentication not supported on this device.');
        return;
      }

      const deviceId = btoa(navigator.userAgent + navigator.hardwareConcurrency);

      const res = await fetch('/api/admin/users/view-password', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ targetUserId: userId, deviceId })
      });

      const data = await res.json();
      if (data.success) {
        setUnlockedPasswords({ ...unlockedPasswords, [userId]: data.password });
        toast.success('Identity Verified. Password unlocked.');
      } else {
        toast.error(data.message || 'Verification failed');
      }
    } catch (err) {
      toast.error('Security check failed');
    }
  };

  const handleSubscriptionAction = async (userObj, subId, action, extraData = {}) => {
    const labels = { cancel: 'cancel', renew: 'renew', 'change-plan': 'change plan for' };
    if (action === 'cancel' && !window.confirm(`Are you sure you want to ${labels[action] || action} this subscription?`)) return;
    try {
      let endpoint = `/api/admin/subscriptions/${subId}/${action}`;
      let method = 'PATCH';
      let bodyData = extraData;

      if (!subId && (action === 'renew' || action === 'assign')) {
        endpoint = `/api/admin/subscriptions/assign-user`;
        method = 'POST';
        bodyData = {
          userId: userObj?.id,
          planType: extraData.planType || 'free_trial',
          billingCycle: extraData.billingCycle || 'monthly'
        };
      }

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`,
        },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Action successful');
        fetchUsers();
      } else {
        toast.error(data.message || 'Action failed');
      }
    } catch (err) {
      toast.error('Request failed');
    }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = u.email.toLowerCase().includes(search.toLowerCase()) || 
      u.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' ||
      u.Subscription?.status === filter ||
      u.Subscription?.planType === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-cyan-400 font-mono tracking-wider uppercase text-xs">
            <User size={14} />
            <span>Identity & Access Directory</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit tracking-tight">
            Organization User Directory
          </h2>
          <p className="text-xs sm:text-sm text-theme-secondary mt-0.5">
            Manage organization accounts, plan assignments, and provisioned portal credentials.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <LiquidGlassPillSwitcher
            items={[
              { id: 'all', label: 'All Users' },
              { id: 'active', label: 'Active Paid' },
              { id: 'trial', label: 'Free Trial' },
              { id: 'expired', label: 'Expired' },
            ]}
            activeId={['all', 'active', 'trial', 'expired'].includes(filter) ? filter : 'all'}
            onChange={(val) => setFilter(val)}
            size="sm"
            id="admin-users-filter-switcher"
          />
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={15} />
            <input 
              type="text"
              placeholder="Search by name or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-xs text-theme-primary placeholder:text-theme-muted sm:min-w-[220px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Users Table Card */}
      <div className="liquid-glass-card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-theme bg-slate-100/60 dark:bg-white/5">
              <th className="px-5 py-3 text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest">Organization / User</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest">Plan & Status</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest">Provisioned On</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-slate-100/70 dark:hover:bg-white/5 transition-colors group">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600/10 dark:bg-cyan-500/15 border border-indigo-600/25 dark:border-cyan-500/30 flex items-center justify-center text-indigo-600 dark:text-cyan-400 font-bold flex-shrink-0">
                      {(user.name?.charAt(0) || user.email?.charAt(0) || 'U').toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                      <div className="font-bold text-theme-primary font-outfit text-sm truncate">{user.name}</div>
                      <div className="text-theme-secondary font-mono text-[11px] truncate">{user.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-theme-primary font-outfit">{user.Subscription?.planName || 'No Plan'}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                        user.Subscription?.status === 'active' ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30' :
                        user.Subscription?.status === 'trial' ? 'bg-indigo-600/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 border border-indigo-600/25 dark:border-cyan-500/30' :
                        user.Subscription?.status === 'expired' ? 'bg-red-500/15 text-red-500 dark:text-red-400 border border-red-500/30' :
                        'bg-slate-500/15 text-slate-500 dark:text-slate-400 border border-slate-500/30'
                      }`}>
                        {user.Subscription?.status || 'none'}
                      </span>
                      {user.Subscription?.billingCycle && user.Subscription.billingCycle !== 'trial' && (
                        <span className="text-[10px] font-mono text-theme-tertiary capitalize">({user.Subscription.billingCycle})</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-theme-secondary font-mono text-[11px]">
                  {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => {
                        setRenewModalUser(user);
                        setSelectedPlanType(user.Subscription?.planType || 'free_trial');
                        setSelectedBillingCycle(user.Subscription?.billingCycle === 'yearly' ? 'yearly' : 'monthly');
                      }}
                      className="px-2.5 py-1 rounded-lg border border-indigo-600/30 dark:border-cyan-500/30 bg-indigo-600/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-300 text-xs font-semibold hover:opacity-80 transition-colors"
                    >
                      Assign Plan
                    </button>
                    {user.Subscription?.status === 'active' && (
                      <button
                        onClick={() => handleSubscriptionAction(user, user.Subscription.id, 'cancel')}
                        className="p-1 rounded-lg text-amber-400 hover:bg-amber-500/10 transition-colors"
                        title="Cancel Subscription"
                      >
                        <AlertCircle size={15} />
                      </button>
                    )}
                    <button
                      onClick={() => handleUnlockPassword(user.id)}
                      className="p-1 rounded-lg text-theme-tertiary hover:text-cyan-400 transition-colors"
                      title="Decrypt Credential"
                    >
                      <Unlock size={15} />
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id, user.name)}
                      className="p-1 rounded-lg text-theme-tertiary hover:text-red-400 transition-colors"
                      title="Purge User"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredUsers.length === 0 && !loading && (
          <div className="text-center py-12 text-theme-tertiary">
            <Users size={32} className="mx-auto mb-2 opacity-50" />
            <p className="font-mono text-xs uppercase tracking-widest">No matching user records found</p>
          </div>
        )}

        {loading && (
          <div className="text-center py-12 text-theme-tertiary">
            <Loader2 className="animate-spin mx-auto text-cyan-400" size={24} />
            <p className="mt-3 font-mono text-xs uppercase tracking-widest">Querying Directory...</p>
          </div>
        )}
      </div>

      {/* Unlocked Passwords Notification */}
      {unlockedPasswords && Object.keys(unlockedPasswords).map(uid => (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }}
          key={`detail-${uid}`}
          className="liquid-glass-card p-4 sm:p-5 border-cyan-500/30 shadow-xl flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Key size={18} />
            </div>
            <div>
              <h4 className="font-bold text-theme-primary text-xs uppercase tracking-tight">
                Decrypted Password for {users.find(u => u.id === uid)?.email}
              </h4>
              <p className="text-lg font-mono text-indigo-600 dark:text-cyan-300 select-all font-bold mt-0.5">{unlockedPasswords[uid]}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              const updated = { ...unlockedPasswords };
              delete updated[uid];
              setUnlockedPasswords(updated);
            }}
            className="p-1.5 rounded-lg text-theme-tertiary hover:text-theme-primary hover:bg-white/10 transition-colors"
          >
            <X size={16} />
          </button>
        </motion.div>
      ))}

      {/* Plan Assignment Modal */}
      {renewModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            className="liquid-glass-card max-w-md w-full p-6 relative border-cyan-500/30 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-extrabold text-theme-primary font-outfit">Assign / Renew Plan</h3>
              <button onClick={() => setRenewModalUser(null)} className="text-theme-tertiary hover:text-theme-primary"><X size={18} /></button>
            </div>
            <p className="text-xs text-theme-secondary mb-5">
              Select tier and billing cycle for <strong className="text-indigo-600 dark:text-cyan-400">{renewModalUser.email}</strong>.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-theme-tertiary font-mono font-bold mb-2">Select Tier</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'free_trial', label: 'Free Trial', desc: '7-Day Full Trial' },
                    { id: 'starter', label: 'Starter', desc: 'Up to 25 Users' },
                    { id: 'pro', label: 'Pro', desc: 'Up to 100 Users' },
                    { id: 'enterprise', label: 'Enterprise', desc: 'Unlimited Users' },
                  ].map(plan => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanType(plan.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        selectedPlanType === plan.id
                          ? 'border-indigo-600 dark:border-cyan-400 bg-indigo-600/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-300 font-bold'
                          : 'border-theme bg-slate-100/80 dark:bg-white/5 text-theme-secondary hover:bg-theme-secondary/20'
                      }`}
                    >
                      <div className="text-xs font-semibold">{plan.label}</div>
                      <div className="text-[10px] text-theme-tertiary">{plan.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-theme-tertiary font-mono font-bold mb-2">Billing Cycle</label>
                <div className="flex gap-2">
                  {['monthly', 'yearly'].map(cycle => (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setSelectedBillingCycle(cycle)}
                      className={`flex-1 py-2 rounded-xl border text-center text-xs font-bold capitalize transition-all ${
                        selectedBillingCycle === cycle
                          ? 'border-indigo-600 dark:border-cyan-400 bg-indigo-600/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-300'
                          : 'border-theme bg-slate-100/80 dark:bg-white/5 text-theme-secondary'
                      }`}
                    >
                      {cycle}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button 
                onClick={() => setRenewModalUser(null)} 
                className="flex-1 py-2 rounded-xl border border-theme text-theme-secondary hover:bg-white/5 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleSubscriptionAction(renewModalUser, renewModalUser.Subscription?.id, 'renew', {
                    planType: selectedPlanType,
                    billingCycle: selectedBillingCycle,
                  });
                  setRenewModalUser(null);
                }}
                className="btn-primary flex-1 py-2 text-xs font-bold shadow-lg shadow-cyan-500/25"
              >
                Apply & Save
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
