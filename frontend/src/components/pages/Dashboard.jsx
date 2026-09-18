import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  User, CreditCard, Calendar, TrendingUp, Zap, Clock, ShieldCheck, 
  X, Mail, Lock, Settings, FileText, CheckCircle2, Copy, Eye, EyeOff, 
  AlertTriangle, ArrowRight, Camera, History, ChevronDown, ChevronUp,
  Sparkles, Check, Download, Shield, ExternalLink
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Skeleton from '../ui/Skeleton';
import { useSoundEffect } from '../../hooks/useSoundEffect';
import FaceScannerModal from '../ui/FaceScannerModal';
import authStorage from '../../utils/authStorage';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] } }
};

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

  const handleSignOut = () => {
    authStorage.clear();
    sessionStorage.clear();
    localStorage.clear();
    setCurrentUser(null);
    window.dispatchEvent(new Event('user-updated'));
    toast.success('Signed out securely');
    navigate('/login');
  };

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

  const subStatus = stats?.subscription?.status;
  const isExpiredOrNone = subStatus === 'expired' || subStatus === 'cancelled';

  if (currentUser && isExpiredOrNone) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
        <div className="ambient-glow bg-red-500/10 top-1/4 left-1/4" />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="glass-card max-w-lg w-full p-10 text-center relative z-10 border border-red-500/20"
          style={{ boxShadow: '0 20px 60px rgba(239,68,68,0.15)' }}
        >
          <div className="w-20 h-20 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle size={36} className="text-red-400" />
          </div>
          <h1 className="font-outfit text-3xl font-extrabold text-theme-primary mb-3">
            {subStatus === 'cancelled' ? 'Subscription Cancelled' : 'Subscription Expired'}
          </h1>
          <p className="text-theme-secondary text-sm mb-3">
            {subStatus === 'cancelled'
              ? 'Your subscription has been cancelled.'
              : `Your ${stats?.subscription?.planName || 'subscription'} expired on ${stats?.subscription?.expiryDate ? new Date(stats.subscription.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an earlier date'}.`
            }
          </p>
          <p className="text-theme-tertiary text-xs mb-8">
            Portal access has been temporarily suspended. Renew to unlock your biometric workforce terminal.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => { navigate('/'); setTimeout(() => { document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }); }, 100); }}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-bold group shadow-lg shadow-cyan-500/20"
            >
              <span>Renew Subscription</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl border border-theme text-theme-secondary hover:text-theme-primary hover:bg-white/5 transition-all text-xs font-semibold"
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
    const enrollToast = toast.loading('Saving Face ID descriptor...');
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
        toast.success(data.message || 'Face ID registered successfully!', { id: enrollToast });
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

  const downloadReport = async () => {
    const reportToast = toast.loading('Generating invoice receipt...');
    try {
      const [{ jsPDF }, autoTableModule] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.setTextColor(0, 240, 255); 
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
          headStyles: { fillColor: [79, 70, 229] },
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
      doc.text('This is an official computer-generated receipt from AttendOS.', 14, finalY + 20);

      doc.save(`AttendOS_Invoice_${currentUser.name.replace(/\s+/g, '_')}.pdf`);
      toast.success('Invoice downloaded successfully!', { id: reportToast });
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

  const daysLeft = stats?.subscription?.expiryDate 
    ? Math.max(0, Math.ceil((new Date(stats.subscription.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)))
    : 0;

  if (!currentUser) return null;

  return (
    <div className="section-padding container-narrow mx-auto min-h-screen pt-28 pb-20 relative overflow-hidden">
      {/* Dynamic ambient backlighting */}
      <div className="ambient-glow bg-cyan-500/10 top-[5%] left-[-5%]" />
      <div className="ambient-glow bg-indigo-500/10 bottom-[10%] right-[-5%]" />

      {/* Face ID Prompt Banner if not enrolled */}
      {!stats?.hasFaceId && (
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 p-5 sm:p-6 rounded-2xl liquid-glass-card border border-indigo-500/20 dark:border-cyan-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl relative overflow-hidden"
        >
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 flex-shrink-0">
              <Camera size={20} />
            </div>
            <div>
              <h4 className="font-outfit font-bold text-base sm:text-lg text-theme-primary flex items-center gap-2">
                Enable Instant Face ID Sign-In
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase bg-indigo-600/10 dark:bg-cyan-400/20 text-indigo-600 dark:text-cyan-300 border border-indigo-600/20 dark:border-cyan-400/30">
                  Recommended
                </span>
              </h4>
              <p className="text-xs text-theme-secondary mt-0.5">
                Log into your AttendOS dashboard instantly using biometric neural landmark scanning.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowEnrollFaceModal(true)}
            className="btn-primary py-2.5 px-5 text-xs whitespace-nowrap relative z-10 shadow-lg shadow-cyan-500/20"
          >
            <Camera size={14} />
            <span>Set Up Face ID</span>
          </button>
        </motion.div>
      )}

      {/* Top Header */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div>
          <div className="flex items-center gap-2 mb-2 text-indigo-600 dark:text-cyan-400 font-mono tracking-wider uppercase text-xs">
            <ShieldCheck size={16} />
            <span>Organization Workspace</span>
          </div>
          <h1 className="font-outfit text-3xl sm:text-5xl font-extrabold text-theme-primary tracking-tight">
            Welcome back, <span className="gradient-text">{currentUser.name || 'Admin'}</span>
          </h1>
          <p className="text-theme-secondary mt-2 text-sm sm:text-base">
            Live subscription telemetry and portal administration.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={downloadReport} 
            className="btn-secondary py-2.5 px-4 text-xs font-semibold"
          >
            <Download size={14} />
            <span>Invoice PDF</span>
          </button>
          <button 
            onClick={() => setShowScheduleModal(true)} 
            className="btn-secondary py-2.5 px-4 text-xs font-semibold"
          >
            <Calendar size={14} />
            <span>Schedule</span>
          </button>
          <button 
            onClick={handleSignOut}
            className="py-2.5 px-4 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all text-xs font-semibold"
          >
            Sign Out
          </button>
        </div>
      </motion.div>

      {/* KPI Cards Grid */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-8"
      >
        {/* Card 1: Subscription Plan */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          className="md:col-span-5 liquid-glass-card p-6 sm:p-7 relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Zap size={20} />
            </div>
            <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
              stats?.subscription?.status === 'active' || stats?.subscription?.status === 'trial' 
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
              : stats?.subscription?.status === 'none'
              ? 'bg-slate-500/15 text-slate-400 border border-slate-500/30'
              : 'bg-red-500/15 text-red-400 border border-red-500/30'
            }`}>
              {stats?.subscription?.status === 'none' ? 'NO PLAN' : (stats?.subscription?.status || 'ACTIVE')}
            </span>
          </div>
          <p className="text-theme-tertiary text-xs font-mono uppercase tracking-widest mb-1">Current Tier</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit">
            {stats?.subscription?.planName || 'No Active Plan'}
          </h3>
          {stats?.subscription?.billingCycle && stats?.subscription?.billingCycle !== 'trial' && (
            <p className="text-xs text-theme-secondary mt-1 capitalize font-medium">
              Billed {stats.subscription.billingCycle}
            </p>
          )}
          <div className="mt-5 p-3 rounded-xl bg-slate-900/40 border border-theme flex items-center gap-2 text-xs text-theme-secondary">
            <Clock size={15} className="text-cyan-400 flex-shrink-0" />
            <span>
              {stats?.subscription?.status === 'active' || stats?.subscription?.status === 'trial'
                ? (stats?.subscription?.expiryDate 
                    ? (daysLeft > 0 ? `Subscription active • ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining` : 'Expiring today')
                    : 'Active Subscription — Full Platform Access'
                  )
                : 'No active subscription detected'
              }
            </span>
          </div>
        </motion.div>

        {/* Card 2: Total Spent */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          className="md:col-span-3 liquid-glass-card p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <CreditCard size={20} />
            </div>
            <p className="text-theme-tertiary text-xs font-mono uppercase tracking-widest mb-1">Lifetime Spend</p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit">
              ₹{(stats?.totalSpent || 0).toLocaleString('en-IN')}
            </h3>
          </div>
          <div className="text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wider mt-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>Razorpay Verified</span>
          </div>
        </motion.div>

        {/* Card 3: Account Credentials */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          className="md:col-span-4 liquid-glass-card p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
              <User size={20} />
            </div>
            <p className="text-theme-tertiary text-xs font-mono uppercase tracking-widest mb-1">Admin Account</p>
            <h3 className="text-base sm:text-lg font-bold text-theme-primary font-outfit truncate">
              {currentUser?.email || ''}
            </h3>
          </div>
          <button 
            onClick={() => setShowProfileModal(true)}
            className="w-fit px-3.5 py-2 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 border border-indigo-500/30 text-xs font-bold rounded-xl mt-4 flex items-center gap-1.5 transition-all"
          >
            <Settings size={13} />
            <span>Account Settings</span>
          </button>
        </motion.div>
      </motion.div>

      {/* Attendance Portal Quick Access Banner */}
      {stats?.portal?.email && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="liquid-glass-card p-6 sm:p-8 mb-8 border-cyan-500/30 shadow-2xl relative overflow-hidden"
        >
          <div className="flex flex-col lg:flex-row gap-6 items-center text-center lg:text-left">
            <div className="flex-1">
              <h3 className="text-xl sm:text-2xl font-extrabold text-theme-primary font-outfit mb-1 flex items-center justify-center lg:justify-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <ShieldCheck size={18} />
                </div>
                <span>Attendance Portal Access Credentials</span>
              </h3>
              <p className="text-theme-secondary text-xs sm:text-sm mb-5">
                Dedicated credentials provisioned for your organization's attendance portal.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="bg-slate-900/40 p-3.5 rounded-xl border border-theme flex items-center justify-between">
                  <div className="text-left overflow-hidden">
                    <span className="text-[10px] uppercase text-theme-tertiary font-mono font-bold block mb-0.5">Portal Email</span>
                    <span className="text-theme-primary font-mono text-xs block truncate">{stats?.portal?.email || ''}</span>
                  </div>
                  <button 
                    onClick={() => copyToClipboard(stats?.portal?.email, 'Email')} 
                    className="p-1.5 hover:bg-white/10 rounded-lg text-theme-tertiary hover:text-cyan-400 transition-colors"
                  >
                    <Copy size={15} />
                  </button>
                </div>

                <div className="bg-slate-900/40 p-3.5 rounded-xl border border-theme flex items-center justify-between">
                  <div className="text-left overflow-hidden">
                    <span className="text-[10px] uppercase text-theme-tertiary font-mono font-bold block mb-0.5">Portal Password</span>
                    <span className="text-theme-primary font-mono text-xs block">
                      {showPortalPass ? (stats?.portal?.password || '') : '••••••••••••'}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => setShowPortalPass(!showPortalPass)} 
                      className="p-1.5 hover:bg-white/10 rounded-lg text-theme-tertiary hover:text-cyan-400 transition-colors"
                    >
                      {showPortalPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button 
                      onClick={() => copyToClipboard(stats?.portal?.password, 'Password')} 
                      className="p-1.5 hover:bg-white/10 rounded-lg text-theme-tertiary hover:text-cyan-400 transition-colors"
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={handlePortalAutoLogin}
              className="btn-primary w-full lg:w-48 py-4 px-6 rounded-2xl flex flex-col items-center gap-1 text-xs font-bold shadow-xl shadow-cyan-500/25"
            >
              <Zap size={22} className="animate-pulse" />
              <span>Launch Attendance Portal</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* Revenue / Payment Chart */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="liquid-glass-card p-6 sm:p-8 mb-8"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-theme-primary font-outfit">
              Payment & Subscription Analytics
            </h3>
            <p className="text-xs text-theme-secondary mt-0.5 font-medium">
              Verified transaction history over the last 6 months
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100/80 dark:bg-white/5 border border-theme text-theme-tertiary">
            Real Billing Records
          </span>
        </div>

        <div className="h-[280px] sm:h-[320px] w-full min-w-0">
          {(stats?.chartData?.length || 0) > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={stats.chartData}>
                <defs>
                  <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(13, 15, 23, 0.95)', 
                    border: '1px solid rgba(0, 240, 255, 0.3)', 
                    borderRadius: '14px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: '#00F0FF', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#00F0FF" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAmt)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-theme-tertiary text-xs gap-2">
              <Clock size={24} className="opacity-40" />
              <span>No transactions recorded yet. Active subscriptions will appear here automatically.</span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Subscription History Timeline */}
      {subHistory.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card p-6 sm:p-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg sm:text-xl font-extrabold text-theme-primary font-outfit flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <History size={16} />
              </div>
              <span>Subscription Log</span>
            </h3>
            {subHistory.length > 3 && (
              <button
                onClick={() => setShowFullHistory(v => !v)}
                className="text-xs text-indigo-600 dark:text-cyan-400 hover:opacity-80 font-bold flex items-center gap-1 transition-colors"
              >
                {showFullHistory ? <><ChevronUp size={14} /> Show Less</> : <><ChevronDown size={14} /> View All ({subHistory.length})</>}
              </button>
            )}
          </div>

          <div className="space-y-3">
            {(showFullHistory ? subHistory : subHistory.slice(0, 3)).map((sub, i) => {
              const isPlan = sub.status === 'active' || sub.status === 'trial';
              const activatedOn = sub.activationDate || sub.createdAt;
              const expiresOn = sub.expiryDate;

              return (
                <div 
                  key={sub.id || i}
                  className="p-4 rounded-xl border border-theme bg-slate-100/80 dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-cyan-500/30 transition-all"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-theme-primary text-sm font-outfit">{sub.planName || 'Plan'}</span>
                      {sub.billingCycle && (
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-slate-100/80 dark:bg-white/5 border border-theme text-theme-tertiary">
                          {sub.billingCycle}
                        </span>
                      )}
                      {i === 0 && (
                        <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-600/10 dark:bg-cyan-400/20 text-indigo-600 dark:text-cyan-300 border border-indigo-600/25 dark:border-cyan-400/30">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-theme-secondary mt-1">
                      {activatedOn && (
                        <span>Activated: {new Date(activatedOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      )}
                      {expiresOn && (
                        <span>Expires: {new Date(expiresOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      )}
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full self-start sm:self-center ${
                    isPlan ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30' : 'bg-slate-500/15 text-slate-500 dark:text-slate-400 border border-slate-500/30'
                  }`}>
                    {sub.status}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Modals */}
      {createPortal(
        <AnimatePresence>
          {showProfileModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowProfileModal(false)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="liquid-glass-card max-w-md w-full p-6 sm:p-8 relative z-[100000] border-cyan-500/30 shadow-2xl overflow-hidden" >
                <button onClick={() => setShowProfileModal(false)} className="absolute top-5 right-5 text-theme-tertiary hover:text-theme-primary transition-colors z-10" > <X size={18} /> </button>
                
                <h3 className="text-xl font-extrabold text-theme-primary font-outfit mb-1">Edit Admin Profile</h3>
                <p className="text-theme-secondary text-xs mb-5">Update your administrator account details.</p>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="text" required className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 outline-none transition-all text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="email" required className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 outline-none transition-all text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="password" placeholder="Leave blank to keep unchanged" className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 outline-none transition-all text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.password} onChange={e => setProfileForm({...profileForm, password: e.target.value})} />
                    </div>
                  </div>
                  <div className="pt-2 border-t border-theme">
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Biometric Face ID</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileModal(false);
                        setShowEnrollFaceModal(true);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600/10 dark:bg-cyan-500/10 hover:opacity-90 border border-indigo-600/25 dark:border-cyan-500/30 text-indigo-600 dark:text-cyan-300 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <Camera size={15} />
                      <span>Re-Enroll Biometric Face ID</span>
                    </button>
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2 text-xs font-bold shadow-lg shadow-cyan-500/25">
                    {loading ? 'Saving Changes...' : 'Save Profile Changes'}
                  </button>
                </form>
              </motion.div>
            </div>
          )}

          {showScheduleModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowScheduleModal(false)} className="absolute inset-0 bg-black/80 backdrop-blur-md" />
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="liquid-glass-card max-w-md w-full p-6 sm:p-8 relative z-[100000] border-cyan-500/30" >
                <button onClick={() => setShowScheduleModal(false)} className="absolute top-5 right-5 text-theme-tertiary hover:text-theme-primary transition-colors z-10" > <X size={18} /> </button>
                <h3 className="text-xl font-extrabold text-theme-primary font-outfit mb-1">Schedule Automated Reports</h3>
                <p className="text-theme-secondary text-xs mb-5">Receive PDF attendance and invoice reports directly in your inbox.</p>
                <form onSubmit={handleScheduleReport} className="space-y-5">
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-2 block">Delivery Frequency</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['daily', 'weekly'].map(freq => (
                        <button 
                          key={freq} 
                          type="button" 
                          onClick={() => setScheduleForm({...scheduleForm, frequency: freq})} 
                          className={`py-2.5 rounded-xl border text-xs font-bold capitalize transition-all ${scheduleForm.frequency === freq ? 'border-indigo-600 dark:border-cyan-400 bg-indigo-600/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-300' : 'border-theme bg-slate-100/80 dark:bg-white/5 text-theme-secondary hover:bg-theme-secondary/20'}`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-xs font-bold shadow-lg shadow-cyan-500/25">
                    {loading ? 'Scheduling...' : 'Save Schedule Settings'}
                  </button>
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
        title="Enroll Biometric Face ID"
        subtitle="Align your face with the camera to register 1-click login"
      />
    </div>
  );
}
