import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { User, CreditCard, Calendar, TrendingUp, Zap, Clock, ShieldCheck, X, Mail, Lock, Settings, FileText, CheckCircle2, Copy, ExternalLink, Eye, EyeOff, AlertTriangle, ArrowRight, Camera, History, ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Skeleton from '../ui/Skeleton';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useSoundEffect } from '../../hooks/useSoundEffect';
import FaceScannerModal from '../ui/FaceScannerModal';
import authStorage from '../../utils/authStorage';

export default function Dashboard() {
  const [currentUser, setCurrentUser] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showEnrollFaceModal, setShowEnrollFaceModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [showPortalPass, setShowPortalPass] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [passInput, setPassInput] = useState('');
  
  const { playSound } = useSoundEffect();
  
  const [stats, setStats] = useState({
    subscription: { planName: 'No Active Plan', planType: null, status: 'none', expiryDate: null, billingCycle: 'monthly' },
    totalSpent: 0,
    chartData: [],
    trialUsed: false,
    portal: { url: '', email: '', password: '' }
  });
  const [subHistory, setSubHistory] = useState([]);
  const [showFullHistory, setShowFullHistory] = useState(false);
  
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' });
  const [scheduleForm, setScheduleForm] = useState({ frequency: 'weekly', format: 'pdf' });
  
  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      const token = authStorage.getItem('token');
      if (!token) {
        setIsInitialLoading(false);
        return;
      }
      const [statsRes, historyRes] = await Promise.all([
        fetch('/api/user/stats', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/user/subscription-history', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      const data = await statsRes.json();
      if (data.success && data.data) {
        setStats(prev => ({
          ...prev,
          ...data.data,
          subscription: { ...prev.subscription, ...(data.data.subscription || {}) },
          portal: { ...prev.portal, ...(data.data.portal || {}) },
          chartData: data.data.chartData || [],
          totalSpent: data.data.totalSpent || 0,
          hasFaceId: !!data.data.hasFaceId
        }));
      }
      const histData = await historyRes.json();
      if (histData.success) setSubHistory(histData.data || []);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    try {
      const userStr = authStorage.getItem('user');
      if (!userStr || userStr === 'undefined') {
        navigate('/login');
      } else {
        const parsedUser = JSON.parse(userStr);
        if (parsedUser?.role === 'admin') {
          navigate('/admin/overview');
          return;
        }
        setCurrentUser(parsedUser);
        setProfileForm({ name: parsedUser?.name || '', email: parsedUser?.email || '', password: '' });
        fetchStats();
      }
    } catch (e) {
      console.error('User parse error:', e);
      localStorage.removeItem('user');
      navigate('/login');
    }
  }, [navigate]);

  const handlePortalAutoLogin = async (e) => {
    e.preventDefault();
    const loginToast = toast.loading('Authenticating portal session...');
    try {
      const token = authStorage.getItem('token');
      // 1. Try seamless SSO auto-login via main platform session
      if (token) {
        const ssoRes = await fetch('/api/auth/portal-sso', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        const ssoData = await ssoRes.json();
        if (ssoRes.ok && ssoData.token) {
          localStorage.setItem('ams_token', ssoData.token);
          localStorage.setItem('ams_user', JSON.stringify(ssoData.user));
          toast.success('Portal access granted!', { id: loginToast });
          playSound('success');
          window.open('/portal', '_blank');
          return;
        }
      }

      // 2. Fallback to password-based admin login if needed
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: stats.portal.email,
          password: stats.portal.password
        })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('ams_token', data.token);
        localStorage.setItem('ams_user', JSON.stringify(data.user));
        toast.success('Portal access granted!', { id: loginToast });
        playSound('success');
        window.open('/portal', '_blank');
      } else {
        toast.error(data.msg || 'Portal login failed', { id: loginToast });
      }
    } catch (err) {
      toast.error('Network error during portal access', { id: loginToast });
    }
  };

  if (isInitialLoading || !currentUser) return (
    <div className="section-padding container-narrow mx-auto min-h-screen pt-32 pb-20 space-y-12">
      <div className="flex flex-col md:flex-row justify-between gap-6">
        <div>
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-12 w-64 mb-2" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-12 w-32 rounded-xl" />
          <Skeleton className="h-12 w-32 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
      <Skeleton className="h-[400px] w-full" />
    </div>
  );

  // ── EXPIRED SUBSCRIPTION SCREEN ─────────────────────────────────────────
  // Block dashboard access entirely when subscription is expired or none.
  // User must renew to continue.
  const subStatus = stats?.subscription?.status;
  const isExpiredOrNone = subStatus === 'expired' || subStatus === 'cancelled';

  if (currentUser && isExpiredOrNone) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-primary)' }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card max-w-lg w-full p-10 text-center relative"
          style={{ boxShadow: '0 0 60px rgba(239,68,68,0.15)' }}
        >
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle size={36} className="text-red-400" />
          </div>
          <h1 className="font-outfit text-3xl font-bold text-theme-primary mb-3">
            {subStatus === 'cancelled' ? 'Subscription Cancelled' : 'Subscription Expired'}
          </h1>
          <p className="text-theme-secondary text-base mb-3">
            {subStatus === 'cancelled'
              ? 'Your subscription has been cancelled.'
              : `Your ${stats?.subscription?.planName || 'subscription'} expired on ${stats?.subscription?.expiryDate ? new Date(stats.subscription.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an earlier date'}.`
            }
          </p>
          <p className="text-theme-tertiary text-sm mb-8">
            Portal access has been disabled. Please renew your subscription to continue managing your attendance system.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => { navigate('/'); setTimeout(() => { document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }); }, 100); }}
              className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-base font-bold group"
            >
              Renew Subscription
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => { localStorage.clear(); navigate('/'); window.location.reload(); }}
              className="w-full py-3 rounded-xl border border-white/10 text-theme-secondary hover:text-theme-primary hover:bg-white/5 transition-all text-sm"
            >
              Sign Out
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Profile updated successfully');
        const updatedUser = { 
          ...(currentUser || {}), 
          ...(data.data?.user || {}) 
        };
        // Ensure we don't save 'undefined' into storage
        if (updatedUser && updatedUser.id) {
          authStorage.setItem('user', JSON.stringify(updatedUser));
          setCurrentUser(updatedUser);
        }
        setShowProfileModal(false);
        playSound('success');
      } else {
        toast.error(data.message || 'Update failed');
      }
    } catch (err) {
      toast.error('Network error.');
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollFace = async (descriptor, pass = passInput) => {
    const enrollToast = toast.loading('Saving Face ID...');
    try {
      const res = await fetch('/api/user/face-descriptor', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ descriptor, password: pass }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Face ID enrolled successfully!', { id: enrollToast });
        playSound('success');
        fetchStats();
      } else {
        toast.error(data.message || 'Face enrollment failed', { id: enrollToast });
      }
    } catch (err) {
      toast.error('Network error during face enrollment', { id: enrollToast });
    }
  };

  const handleScheduleReport = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/user/schedule', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify(scheduleForm),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setShowScheduleModal(false);
        fetchStats();
        playSound('success');
      } else {
        toast.error(data.message || 'Scheduling failed');
      }
    } catch (err) {
      toast.error('Network error.');
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    const reportToast = toast.loading('Generating premium invoice...');
    
    try {
      const doc = new jsPDF();
      
      doc.setFontSize(22);
      doc.setTextColor(99, 102, 241); 
      doc.text('AttendOS Billing Receipt', 14, 22);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
      doc.text(`Invoice ID: INV-${Math.floor(Math.random() * 900000) + 100000}`, 14, 35);

      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text('Bill To:', 14, 50);
      doc.setFontSize(10);
      doc.text(`Name: ${currentUser.name}`, 14, 56);
      doc.text(`Email: ${currentUser.email}`, 14, 61);
      
      doc.setFontSize(12);
      doc.text('Current Subscription:', 120, 50);
      doc.setFontSize(10);
      doc.text(`Plan: ${stats.subscription.planName}`, 120, 56);
      doc.text(`Status: ${stats.subscription.status.toUpperCase()}`, 120, 61);
      
      const actualPayments = stats.chartData.filter(d => d.amount > 0);
      if (actualPayments.length > 0) {
        autoTable(doc, {
          startY: 75,
          head: [['Date (Month)', 'Revenue Contribution', 'Status']],
          body: actualPayments.map(d => [d.name, `INR ${d.amount}`, 'Paid']),
          headStyles: { fillColor: [99, 102, 241] },
          alternateRowStyles: { fillColor: [248, 250, 252] },
        });
      } else {
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text('No transaction history found for this period.', 14, 80);
      }

      const finalY = actualPayments.length > 0 ? doc.lastAutoTable.finalY + 10 : 90;
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text(`Total Lifetime Spend: INR ${stats.totalSpent}`, 14, finalY);

      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text('This is a computer generated receipt. Thank you for using AttendOS.', 14, finalY + 20);

      doc.save(`AttendOS_Invoice_${currentUser.name.replace(/\s+/g, '_')}.pdf`);
      toast.success('Invoice downloaded!', { id: reportToast });
      playSound('success');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF', { id: reportToast });
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`, { icon: '📋' });
    playSound('click');
  };

  const recoilProps = {
    whileTap: { scale: 0.95, rotate: -1.5 },
    transition: { type: "spring", stiffness: 400, damping: 10 }
  };

  const daysLeft = stats?.subscription?.expiryDate 
    ? Math.max(0, Math.ceil((new Date(stats.subscription.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)))
    : 0;

  if (!currentUser) return null;

  return (
    <div className="section-padding container-narrow mx-auto min-h-screen pt-32 pb-20">
      {/* Face ID Prompt Banner if not enrolled */}
      {!stats?.hasFaceId && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-purple-950/70 to-slate-900/90 border border-indigo-500/40 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 flex-shrink-0">
              <Camera size={24} />
            </div>
            <div>
              <h4 className="font-outfit font-bold text-lg text-white flex items-center gap-2">
                Set Up Face ID for 1-Click Login 🤖
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">Recommended</span>
              </h4>
              <p className="text-sm text-slate-300">Log in to AttendOS instantly without typing passwords. Takes under 10 seconds.</p>
            </div>
          </div>
          <button
            onClick={() => setShowEnrollFaceModal(true)}
            className="py-3 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-90 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 whitespace-nowrap transition-all flex items-center gap-2"
          >
            <Camera size={16} />
            Set Up Face ID Now
          </button>
        </motion.div>
      )}

      <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-4 text-indigo-400 font-medium tracking-wide uppercase text-sm"
          >
            <ShieldCheck size={18} />
            Company Workspace
          </motion.div>
          <h1 className="font-outfit text-4xl sm:text-5xl font-bold text-theme-primary">
            Welcome, <span className="gradient-text">{currentUser.name || 'User'}</span>
          </h1>
          <p className="text-theme-secondary mt-2 text-lg">Manage your subscription and track your organization's growth.</p>
        </div>
        
        <div className="flex flex-wrap gap-4">
          <motion.button {...recoilProps} onClick={downloadReport} className="px-6 py-3 rounded-xl border border-white/10 text-theme-primary hover:bg-white/5 transition-all font-medium flex items-center gap-2">
            <FileText size={18} />
            Download
          </motion.button>
          <motion.button {...recoilProps} onClick={() => setShowScheduleModal(true)} className="btn-secondary flex items-center gap-2">
            <Calendar size={18} />
            Schedule
          </motion.button>
          <motion.button 
            {...recoilProps}
            onClick={() => { localStorage.clear(); navigate('/'); window.location.reload(); }}
            className="px-6 py-3 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all font-medium"
          >
            Sign Out
          </motion.button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-10 auto-rows-min">
        <motion.div layout className="md:col-span-5 glass-card p-8 group hover:border-indigo-500/30 transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <Zap size={24} />
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              stats?.subscription?.status === 'active' || stats?.subscription?.status === 'trial' 
              ? 'bg-green-500/10 text-green-400' 
              : stats?.subscription?.status === 'none'
              ? 'bg-slate-500/10 text-slate-400'
              : 'bg-red-500/10 text-red-400'
            }`}>
              {stats?.subscription?.status === 'none' ? 'NA' : (stats?.subscription?.status || 'NA')}
            </span>
          </div>
          <p className="text-theme-tertiary text-sm font-semibold uppercase tracking-widest mb-1">Current Plan</p>
          <h3 className="text-3xl font-bold text-theme-primary font-outfit">{stats?.subscription?.planName || 'No Active Plan'}</h3>
          {stats?.subscription?.billingCycle && stats?.subscription?.billingCycle !== 'trial' && (
            <p className="text-xs text-theme-tertiary mt-1 capitalize">
              Billed {stats.subscription.billingCycle}
            </p>
          )}
          <p className="text-theme-secondary text-sm mt-6 flex items-center gap-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
            <Clock size={16} />
            {stats?.subscription?.status === 'active' || stats?.subscription?.status === 'trial'
              ? (stats?.subscription?.expiryDate 
                  ? (daysLeft > 0 ? `Subscription expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` : 'Expiring today')
                  : 'Active Subscription — Full Access'
                )
              : 'No active subscription detected'
            }
          </p>
        </motion.div>

        <motion.div layout className="md:col-span-3 glass-card p-8 group hover:border-emerald-500/30 transition-all flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4">
              <CreditCard size={24} />
            </div>
            <p className="text-theme-tertiary text-xs font-semibold uppercase tracking-widest mb-1">Total Lifetime Spend</p>
            <h3 className="text-2xl font-bold text-theme-primary font-outfit">₹{(stats?.totalSpent || 0).toLocaleString()}</h3>
          </div>
          <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-tighter mt-4 flex items-center gap-1">
            <TrendingUp size={12} /> Live Billing
          </p>
        </motion.div>

        <motion.div layout className="md:col-span-4 glass-card p-8 group hover:border-amber-500/30 transition-all flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400">
              <User size={24} />
            </div>
          </div>
          <p className="text-theme-tertiary text-xs font-semibold uppercase tracking-widest mb-1">Authenticated Email</p>
          <h3 className="text-lg font-bold text-theme-primary font-outfit truncate">{currentUser?.email || ''}</h3>
          <motion.button 
            {...recoilProps}
            onClick={() => setShowProfileModal(true)}
            className="w-fit px-4 py-2 bg-indigo-500/10 text-indigo-400 text-xs font-bold rounded-lg hover:bg-indigo-500/20 mt-6 flex items-center gap-1.5 transition-all"
          >
            <Settings size={14} />
            Manage Account
          </motion.button>
        </motion.div>
      </div>

      {stats?.portal?.email && (
      <motion.div 
        layout
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 mb-6 border-indigo-500/10 hover:border-indigo-500/30 transition-all"
      >
        <div className="flex flex-col lg:flex-row gap-8 items-center text-center lg:text-left">
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-theme-primary font-outfit mb-2 flex items-center justify-center lg:justify-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <ShieldCheck className="text-indigo-400" size={20} />
              </div>
              Attendance Portal Access
            </h3>
            <p className="text-theme-secondary text-sm mb-6">Secured credentials for the MSsquare organization portal.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center justify-between group">
                <div className="text-left overflow-hidden">
                  <span className="text-[10px] uppercase text-theme-tertiary font-bold block mb-1">Portal User</span>
                  <span className="text-theme-primary font-mono text-sm block truncate">{stats?.portal?.email || ''}</span>
                </div>
                <motion.button {...recoilProps} onClick={() => copyToClipboard(stats?.portal?.email, 'Email')} className="p-2 hover:bg-indigo-500/10 rounded-lg text-theme-tertiary hover:text-indigo-400 transition-all">
                  <Copy size={16} />
                </motion.button>
              </div>

              <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center justify-between group">
                <div className="text-left overflow-hidden">
                  <span className="text-[10px] uppercase text-theme-tertiary font-bold block mb-1">Portal Pass</span>
                  <span className="text-theme-primary font-mono text-sm block">
                    {showPortalPass ? (stats?.portal?.password || '') : '••••••••••••'}
                  </span>
                </div>
                <div className="flex gap-1">
                  <motion.button {...recoilProps} onClick={() => setShowPortalPass(!showPortalPass)} className="p-2 hover:bg-white/10 rounded-lg text-theme-tertiary hover:text-indigo-400 transition-all">
                    {showPortalPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </motion.button>
                  <motion.button {...recoilProps} onClick={() => copyToClipboard(stats?.portal?.password, 'Password')} className="p-2 hover:bg-indigo-500/10 rounded-lg text-theme-tertiary hover:text-indigo-400 transition-all">
                    <Copy size={16} />
                  </motion.button>
                </div>
              </div>
            </div>
          </div>

          <motion.button 
            {...recoilProps}
            onClick={handlePortalAutoLogin}
            className="w-full lg:w-48 py-5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex flex-col items-center gap-2 transition-all shadow-xl shadow-indigo-600/20"
          >
            <Zap size={24} />
            Launch Portal
          </motion.button>
        </div>
      </motion.div>
      )}

      <div className="glass-card p-8 md:p-12 mb-10 relative overflow-hidden">
        <h3 className="text-xl font-bold text-theme-primary mb-8 font-outfit flex items-center gap-2">
          Payment Analytics
          <span className="text-xs font-normal text-theme-tertiary">(Last 6 Months)</span>
        </h3>
        <div className="h-[350px] w-full min-w-0">
          {(stats?.chartData?.length || 0) > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={stats.chartData}>
                <defs>
                  <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorAmt)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-theme-tertiary">
              No payment history found. Start your subscription to see analytics.
            </div>
          )}
        </div>
      </div>

      {/* ── Subscription History ────────────────────────────────── */}
      {subHistory.length > 0 && (
        <motion.div
          layout
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 mb-10"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-theme-primary font-outfit flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <History size={18} className="text-indigo-400" />
              </div>
              Subscription History
            </h3>
            {subHistory.length > 3 && (
              <button
                onClick={() => setShowFullHistory(v => !v)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
              >
                {showFullHistory ? <><ChevronUp size={14} /> Show Less</> : <><ChevronDown size={14} /> View All ({subHistory.length})</>}
              </button>
            )}
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-white/5" />

            <div className="space-y-3">
              {(showFullHistory ? subHistory : subHistory.slice(0, 3)).map((sub, i) => {
                const isPlan = sub.status === 'active' || sub.status === 'trial';
                const isCancelled = sub.status === 'cancelled';
                const isExpired = sub.status === 'expired';
                const planColors = {
                  free_trial: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                  starter: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                  pro: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
                  enterprise: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
                };
                const dotColor = isPlan ? 'bg-emerald-500' : isCancelled ? 'bg-slate-500' : 'bg-red-400';
                const statusBadge = {
                  active: 'bg-emerald-500/10 text-emerald-400',
                  trial: 'bg-amber-500/10 text-amber-400',
                  cancelled: 'bg-slate-500/10 text-slate-400',
                  expired: 'bg-red-500/10 text-red-400',
                }[sub.status] || 'bg-slate-500/10 text-slate-400';

                const activatedOn = sub.activationDate || sub.createdAt;
                const expiresOn = sub.expiryDate;

                return (
                  <motion.div
                    key={sub.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-4 pl-1"
                  >
                    {/* dot */}
                    <div className="relative flex-shrink-0 mt-3">
                      <div className={`w-5 h-5 rounded-full border-2 border-slate-900 ${i === 0 ? dotColor : 'bg-slate-700'} ${i === 0 ? 'shadow-lg shadow-emerald-500/20' : ''}`} />
                    </div>

                    {/* card */}
                    <div className={`flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border bg-white/[0.02] hover:bg-white/[0.04] transition-all ${i === 0 ? (planColors[sub.planType] || 'border-white/10') : 'border-white/5'}`}>
                      <div className="flex items-center gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-theme-primary text-sm">{sub.planName || 'Unknown Plan'}</span>
                            {sub.billingCycle && sub.billingCycle !== 'trial' && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-theme-tertiary capitalize border border-white/5">
                                {sub.billingCycle}
                              </span>
                            )}
                            {i === 0 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 font-bold">Current</span>}
                          </div>
                          <div className="flex items-center gap-3 mt-1 flex-wrap">
                            {activatedOn && (
                              <span className="text-[11px] text-theme-tertiary flex items-center gap-1">
                                <Calendar size={10} />
                                Activated: {new Date(activatedOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            )}
                            {expiresOn && (
                              <span className="text-[11px] text-theme-tertiary flex items-center gap-1">
                                <Clock size={10} />
                                {sub.status === 'expired' || sub.status === 'cancelled' ? 'Expired' : 'Expires'}:{' '}
                                {new Date(expiresOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className={`text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-wider whitespace-nowrap self-start sm:self-center ${statusBadge}`}>
                        {sub.status}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {createPortal(
        <AnimatePresence>
          {showProfileModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowProfileModal(false)} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
              <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="glass-card max-w-md w-full p-8 sm:p-10 relative z-[100000] border-white/10 overflow-hidden" >
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-400 via-transparent to-transparent pointer-events-none" />
                <button onClick={() => setShowProfileModal(false)} className="absolute top-6 right-6 text-theme-tertiary hover:text-theme-primary transition-colors z-10" > <X size={20} /> </button>
                
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold text-theme-primary font-outfit mb-2">Edit Profile</h3>
                  <p className="text-theme-secondary text-sm mb-6">Update your account details and password.</p>
                  <form onSubmit={handleUpdateProfile} className="space-y-5">
                    <div>
                      <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                        <input type="text" required className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                        <input type="email" required className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary" value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
                        <input type="password" placeholder="Leave blank to keep current" className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:ring-2 ring-indigo-500 outline-none transition-all text-theme-primary placeholder-white/20" value={profileForm.password} onChange={e => setProfileForm({...profileForm, password: e.target.value})} />
                      </div>
                    </div>
                    <div className="pt-2 border-t border-white/10">
                      <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-2 block">Face AI Authentication</label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileModal(false);
                          setShowEnrollFaceModal(true);
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 hover:from-indigo-500/30 border border-indigo-500/30 text-indigo-300 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                      >
                        <Camera size={16} />
                        <span>Enroll / Update Face ID 🤖</span>
                      </button>
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full py-4 mt-2 font-bold group flex justify-center items-center gap-2" {...recoilProps}>
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                </div>
              </motion.div>
            </div>
          )}

          {showScheduleModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowScheduleModal(false)} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
              <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="glass-card max-w-md w-full p-8 sm:p-10 relative z-[100000] border-white/10" >
                <button onClick={() => setShowScheduleModal(false)} className="absolute top-6 right-6 text-theme-tertiary hover:text-theme-primary transition-colors z-10" > <X size={20} /> </button>
                <h3 className="text-2xl font-bold text-theme-primary font-outfit mb-6">Schedule Report</h3>
                <form onSubmit={handleScheduleReport} className="space-y-6">
                  <div>
                    <label className="text-xs font-semibold text-theme-tertiary uppercase tracking-wider mb-4 block">Frequency</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['daily', 'weekly'].map(freq => (
                        <button key={freq} type="button" onClick={() => setScheduleForm({...scheduleForm, frequency: freq})} className={`py-3 rounded-xl border text-sm font-semibold capitalize transition-all ${scheduleForm.frequency === freq ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400' : 'border-white/10 bg-white/5 text-theme-tertiary hover:bg-white/10'}`} >{freq}</button>
                      ))}
                    </div>
                  </div>
                  <motion.button {...recoilProps} type="submit" disabled={loading} className="btn-primary w-full py-4 flex items-center justify-center gap-2 group">{loading ? 'Processing...' : 'Confirm Schedule'}</motion.button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Face Scanner Enrollment Modal */}
      <FaceScannerModal
        isOpen={showEnrollFaceModal}
        onClose={() => setShowEnrollFaceModal(false)}
        onCapture={handleEnrollFace}
        mode="enroll"
        title="Enroll Face ID 🤖"
        subtitle="Position your face in the frame to register Face AI Login"
      />
    </div>
  );
}
