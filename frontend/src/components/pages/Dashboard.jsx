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
import { useTheme } from '../../hooks/useTheme';
import FaceScannerModal from '../ui/FaceScannerModal';
import authStorage from '../../utils/authStorage';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 260, damping: 24 }
  }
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
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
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
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden" style={{ background: 'var(--bg)' }}>
        <div className="ambient-glow top-1/4 left-1/4" style={{ background: 'rgba(188,67,61,0.12)' }} />
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="glass-card max-w-lg w-full p-10 text-center relative z-10"
          style={{ borderColor: 'rgba(188,67,61,0.28)' }}
        >
          <div className="w-20 h-20 rounded-2xl nm-inset flex items-center justify-center mx-auto mb-6" style={{ color: 'var(--danger-ink)' }}>
            <AlertTriangle size={34} />
          </div>
          <h1 className="font-outfit text-3xl font-semibold text-theme-primary mb-3 tracking-[-0.04em]">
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
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-medium group"
            >
              <span>Renew Subscription</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={handleSignOut}
              className="btn-secondary w-full py-3 text-xs font-semibold"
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
      doc.setTextColor(194, 81, 45);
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
          headStyles: { fillColor: [194, 81, 45] },
          alternateRowStyles: { fillColor: [241, 237, 230] },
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

  const isSubActive = stats?.subscription?.status === 'active' || stats?.subscription?.status === 'trial';
  const totalCycleDays = stats?.subscription?.billingCycle === 'yearly' ? 365 : stats?.subscription?.billingCycle === 'trial' ? 14 : 30;
  const remainingPct = stats?.subscription?.expiryDate
    ? Math.max(4, Math.min(100, Math.round((daysLeft / totalCycleDays) * 100)))
    : (isSubActive ? 100 : 0);

  const chartAxisColor = isDark ? '#b0aa9f' : '#5c574f';
  const chartGridColor = isDark ? 'rgba(245,242,235,0.08)' : 'rgba(30,29,26,0.08)';
  const chartAccent = isDark ? '#e58362' : '#cd633f';
  const chartSage = isDark ? '#64c6ad' : '#2d7d69';

  const sparkAmounts = (stats?.chartData || []).slice(-6).map(d => Number(d.amount) || 0);
  const sparkMax = Math.max(...sparkAmounts, 1);
  const sparkPoints = sparkAmounts.length > 1
    ? sparkAmounts.map((v, idx) => `${Math.round((idx / (sparkAmounts.length - 1)) * 84)},${Math.round(24 - (v / sparkMax) * 18)}`).join(' ')
    : '0,20 20,16 42,18 64,10 84,6';

  if (!currentUser) return null;

  return (
    <div className="section-padding container-narrow mx-auto min-h-screen pt-28 pb-24 relative overflow-hidden">
      {/* Subtle warm ceramic / sage ambient wash */}
      <div className="ambient-glow top-[4%] left-[-6%]" style={{ background: 'var(--accent)', opacity: isDark ? 0.10 : 0.08 }} />
      <div className="ambient-glow bottom-[8%] right-[-6%]" style={{ background: 'var(--sage)', opacity: isDark ? 0.10 : 0.08 }} />

      {/* ── TOP WORKSPACE COMMAND HEADER ── */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 24 }}
        className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
      >
        <div>
          <div className="inline-flex items-center gap-2.5 mb-3 px-3 py-1.5 rounded-full nm-inset">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: 'var(--sage)' }} />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: 'var(--sage)' }} />
            </span>
            <span className="font-mono tracking-[0.14em] uppercase text-[10px] font-semibold" style={{ color: 'var(--ink-2)' }}>
              Organization Workspace
            </span>
          </div>
          <h1 className="font-outfit text-3xl sm:text-5xl font-semibold text-theme-primary tracking-[-0.045em] leading-[1.06]">
            Welcome back, <span className="gradient-text">{currentUser.name || 'Admin'}</span>
          </h1>
          <p className="text-theme-secondary mt-2.5 text-sm sm:text-base max-w-xl">
            Live subscription telemetry, portal launch controls, and verified billing records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={downloadReport}
            className="btn-secondary py-2.5 px-4 text-xs font-semibold"
          >
            <Download size={14} />
            <span>Invoice PDF</span>
          </motion.button>
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowScheduleModal(true)}
            className="btn-secondary py-2.5 px-4 text-xs font-semibold"
          >
            <Calendar size={14} />
            <span>Schedule</span>
          </motion.button>
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleSignOut}
            className="py-2.5 px-4 rounded-full text-xs font-semibold transition-all cursor-pointer"
            style={{
              background: isDark ? 'rgba(242,142,136,0.12)' : 'rgba(188,67,61,0.09)',
              border: `1px solid ${isDark ? 'rgba(242,142,136,0.28)' : 'rgba(188,67,61,0.22)'}`,
              color: 'var(--danger-ink)'
            }}
          >
            Sign Out
          </motion.button>
        </div>
      </motion.div>

      {/* ── FACE ID ENROLLMENT CALLOUT (if not enrolled) ── */}
      {!stats?.hasFaceId && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 p-5 sm:p-6 rounded-[24px] glass-card flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden"
          style={{ borderColor: isDark ? 'rgba(229,131,98,0.28)' : 'rgba(205,99,63,0.24)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div className="relative w-12 h-12 rounded-2xl nm-inset flex items-center justify-center flex-shrink-0" style={{ color: 'var(--accent)' }}>
              <span className="absolute inset-0 rounded-2xl border opacity-40 animate-ping" style={{ borderColor: 'var(--accent)' }} />
              <Camera size={20} className="relative z-10" />
            </div>
            <div>
              <h4 className="font-outfit font-semibold text-base sm:text-lg text-theme-primary flex flex-wrap items-center gap-2">
                Enable Instant Face ID Sign-In
                <span className="chip text-[9px] uppercase">Recommended</span>
              </h4>
              <p className="text-xs text-theme-secondary mt-0.5">
                Log into your AttendOS dashboard instantly using biometric neural landmark scanning.
              </p>
            </div>
          </div>
          <motion.button
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowEnrollFaceModal(true)}
            className="btn-primary py-2.5 px-5 text-xs whitespace-nowrap relative z-10"
          >
            <Camera size={14} />
            <span>Set Up Face ID</span>
          </motion.button>
        </motion.div>
      )}

      {/* ── BENTO BAND 1: PORTAL LAUNCHPAD (7) + TIER & ACCOUNT STACK (5) ── */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6"
      >
        {/* LEFT (7 cols): ATTENDANCE PORTAL COMMAND CONSOLE */}
        <motion.div
          variants={itemVariants}
          whileHover={{ y: -4, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
          className="lg:col-span-7 rounded-[28px] p-6 sm:p-8 relative overflow-hidden flex flex-col justify-between min-h-[300px]"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, #2e2622 0%, #242320 55%, #1d2c27 100%)'
              : 'linear-gradient(135deg, #df8a68 0%, #cd6944 50%, #3a8572 100%)',
            border: isDark ? '1px solid rgba(245,242,235,0.10)' : '1px solid rgba(255,255,255,0.34)',
            boxShadow: isDark
              ? '12px 12px 28px #141311, -8px -8px 20px #33312d'
              : '12px 12px 28px rgba(176,162,148,0.45), -8px -8px 20px rgba(255,255,255,0.75)'
          }}
        >
          {/* Counter-rotating Orbital Motion Graphics */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 opacity-30"
          >
            <g className="animate-spin-slow" style={{ transformOrigin: '120px 120px' }}>
              <circle cx="120" cy="120" r="96" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="6 8" />
              <circle cx="216" cy="120" r="4.5" fill="#ffffff" />
            </g>
            <g className="animate-spin-reverse-slow" style={{ transformOrigin: '120px 120px' }}>
              <circle cx="120" cy="120" r="64" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="3 7" opacity="0.7" />
              <circle cx="120" cy="56" r="3" fill="#fff3e0" />
            </g>
          </svg>
          <div className="pointer-events-none absolute -left-16 -bottom-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/18 backdrop-blur-md border border-white/25 flex items-center justify-center text-white">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/80 font-semibold">
                    Attendance Portal
                  </p>
                  <h2 className="font-outfit text-xl sm:text-2xl font-semibold text-white tracking-[-0.03em]">
                    {stats?.portal?.email ? 'Quick Launch & Credentials' : 'Organization Command Hub'}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/16 border border-white/25 text-[10px] font-mono uppercase tracking-wider text-white font-semibold backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />
                SSO Ready
              </span>
            </div>

            <p className="text-white/82 text-xs sm:text-sm max-w-lg mb-6 leading-relaxed">
              {stats?.portal?.email
                ? "Dedicated admin credentials provisioned for your organization's live attendance terminal."
                : 'Your workspace is provisioned. Manage billing, automated reports, and biometric security from this hub.'}
            </p>

            {stats?.portal?.email && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
                <div className="p-3.5 rounded-2xl bg-black/18 backdrop-blur-md border border-white/20 flex items-center justify-between gap-2">
                  <div className="text-left overflow-hidden">
                    <span className="text-[10px] uppercase text-white/70 font-mono font-bold block mb-0.5">Portal Email</span>
                    <span className="text-white font-mono text-xs block truncate">{stats?.portal?.email || ''}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(stats?.portal?.email, 'Email')}
                    className="p-2 hover:bg-white/15 rounded-xl text-white/80 hover:text-white transition-colors cursor-pointer"
                    title="Copy Email"
                  >
                    <Copy size={14} />
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/18 backdrop-blur-md border border-white/20 flex items-center justify-between gap-2">
                  <div className="text-left overflow-hidden">
                    <span className="text-[10px] uppercase text-white/70 font-mono font-bold block mb-0.5">Portal Password</span>
                    <span className="text-white font-mono text-xs block">
                      {showPortalPass ? (stats?.portal?.password || '') : '••••••••••••'}
                    </span>
                  </div>
                  <div className="flex gap-0.5">
                    <button
                      onClick={() => setShowPortalPass(!showPortalPass)}
                      className="p-2 hover:bg-white/15 rounded-xl text-white/80 hover:text-white transition-colors cursor-pointer"
                      title={showPortalPass ? 'Hide Password' : 'Show Password'}
                    >
                      {showPortalPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      onClick={() => copyToClipboard(stats?.portal?.password, 'Password')}
                      className="p-2 hover:bg-white/15 rounded-xl text-white/80 hover:text-white transition-colors cursor-pointer"
                      title="Copy Password"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 text-white/85 text-xs font-medium">
              <Sparkles size={15} />
              <span>1-click encrypted session handoff</span>
            </div>

            {stats?.portal?.email ? (
              <motion.button
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={handlePortalAutoLogin}
                className="px-6 py-3 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all shadow-lg"
                style={{
                  background: isDark ? 'var(--accent)' : '#faf8f4',
                  color: isDark ? '#ffffff' : '#9c3f20'
                }}
              >
                <Zap size={16} />
                <span>Launch Attendance Portal</span>
                <ArrowRight size={15} />
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowProfileModal(true)}
                className="px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 cursor-pointer bg-white/20 text-white border border-white/30"
              >
                <Settings size={15} />
                <span>Manage Workspace</span>
              </motion.button>
            )}
          </div>
        </motion.div>

        {/* RIGHT (5 cols): TIER + SPEND + ADMIN ACCOUNT STACK */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Current Tier Card */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
            className="glass-card p-6 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-2xl nm-inset flex items-center justify-center" style={{ color: 'var(--accent)' }}>
                <Zap size={20} />
              </div>
              <span
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border"
                style={
                  isSubActive
                    ? { background: isDark ? 'rgba(100,198,173,0.14)' : 'rgba(45,125,105,0.11)', color: chartSage, borderColor: isDark ? 'rgba(100,198,173,0.32)' : 'rgba(45,125,105,0.26)' }
                    : stats?.subscription?.status === 'none'
                      ? { background: 'var(--surface-2)', color: 'var(--muted)', borderColor: 'var(--line)' }
                      : { background: isDark ? 'rgba(242,142,136,0.14)' : 'rgba(188,67,61,0.10)', color: 'var(--danger-ink)', borderColor: isDark ? 'rgba(242,142,136,0.30)' : 'rgba(188,67,61,0.24)' }
                }
              >
                {stats?.subscription?.status === 'none' ? 'NO PLAN' : (stats?.subscription?.status || 'ACTIVE')}
              </span>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-theme-tertiary text-[10px] font-mono uppercase tracking-[0.14em] mb-1">Current Tier</p>
                <h3 className="text-2xl sm:text-[28px] font-semibold text-theme-primary font-outfit tracking-[-0.03em] leading-none">
                  {stats?.subscription?.planName || 'No Active Plan'}
                </h3>
                {stats?.subscription?.billingCycle && stats?.subscription?.billingCycle !== 'trial' && (
                  <p className="text-xs text-theme-secondary mt-1.5 capitalize font-medium">
                    Billed {stats.subscription.billingCycle}
                  </p>
                )}
              </div>
              {isSubActive && stats?.subscription?.expiryDate && (
                <div className="text-right font-mono">
                  <div className="text-xl font-bold leading-none" style={{ color: 'var(--accent)' }}>{daysLeft}</div>
                  <div className="text-[9px] uppercase tracking-wider text-theme-tertiary mt-1">days left</div>
                </div>
              )}
            </div>

            <div className="mt-4">
              <div className="h-2.5 rounded-full nm-inset overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${remainingPct}%` }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${chartAccent}, ${chartSage})` }}
                />
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-[11px] text-theme-secondary">
                <Clock size={13} style={{ color: 'var(--accent)' }} className="flex-shrink-0" />
                <span className="truncate">
                  {isSubActive
                    ? (stats?.subscription?.expiryDate
                        ? (daysLeft > 0 ? `Active • ${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining` : 'Expiring today')
                        : 'Active Subscription — Full Platform Access')
                    : 'No active subscription detected'}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Mini 2-col KPI Sub-Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1">
            {/* Lifetime Spend */}
            <motion.div
              variants={itemVariants}
              whileHover={{ y: -4, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
              className="glass-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl nm-inset flex items-center justify-center" style={{ color: chartSage }}>
                    <CreditCard size={18} />
                  </div>
                  {/* Animated rising sparkline */}
                  <svg width="68" height="26" viewBox="0 0 84 26" className="overflow-visible">
                    <motion.polyline
                      fill="none"
                      stroke={chartSage}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparkPoints}
                      initial={{ pathLength: 0, opacity: 0.2 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 1.1, ease: 'easeOut', delay: 0.3 }}
                    />
                  </svg>
                </div>
                <p className="text-theme-tertiary text-[10px] font-mono uppercase tracking-[0.14em] mb-1">Lifetime Spend</p>
                <h3 className="text-2xl font-semibold text-theme-primary font-outfit tracking-[-0.03em]">
                  ₹{(stats?.totalSpent || 0).toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider mt-4 flex items-center gap-1.5" style={{ color: chartSage }}>
                <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ background: chartSage }} />
                <span>Razorpay Verified</span>
              </div>
            </motion.div>

            {/* Admin Account */}
            <motion.div
              variants={itemVariants}
              whileHover={{ y: -4, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
              className="glass-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl nm-inset flex items-center justify-center mb-3" style={{ color: 'var(--accent)' }}>
                  <User size={18} />
                </div>
                <p className="text-theme-tertiary text-[10px] font-mono uppercase tracking-[0.14em] mb-1">Admin Account</p>
                <h3 className="text-sm font-semibold text-theme-primary font-outfit truncate" title={currentUser?.email || ''}>
                  {currentUser?.email || ''}
                </h3>
              </div>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowProfileModal(true)}
                className="btn-secondary w-full py-2 px-3 text-[11px] font-semibold mt-4 justify-center"
              >
                <Settings size={13} />
                <span>Account Settings</span>
              </motion.button>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* ── BENTO BAND 2: ANALYTICS CHART (8) + SUBSCRIPTION LOG (4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Payment & Subscription Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`${subHistory.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} glass-card p-6 sm:p-8 flex flex-col`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-lg sm:text-xl font-semibold text-theme-primary font-outfit tracking-[-0.025em]">
                Payment & Subscription Analytics
              </h3>
              <p className="text-xs text-theme-secondary mt-0.5 font-medium">
                Verified transaction history over the last 6 months
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-full nm-inset text-theme-secondary font-semibold">
              Real Billing Records
            </span>
          </div>

          <div className="h-[280px] sm:h-[310px] w-full min-w-0 flex-1">
            {(stats?.chartData?.length || 0) > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={stats.chartData}>
                  <defs>
                    <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartAccent} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={chartAccent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={chartAxisColor} fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke={chartAxisColor} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#282724' : '#f1ede6',
                      border: `1px solid ${isDark ? 'rgba(229,131,98,0.34)' : 'rgba(205,99,63,0.28)'}`,
                      borderRadius: '16px',
                      boxShadow: isDark ? '8px 8px 20px rgba(0,0,0,0.45)' : '8px 8px 20px rgba(176,170,158,0.38)',
                      fontSize: '12px',
                      color: isDark ? '#f5f2eb' : '#1e1d1a'
                    }}
                    labelStyle={{ color: isDark ? '#d9d3c8' : '#44403a', fontWeight: 700, marginBottom: '4px' }}
                    itemStyle={{ color: chartAccent, fontWeight: 700 }}
                  />
                  <Area type="monotone" dataKey="amount" stroke={chartAccent} strokeWidth={2.5} fillOpacity={1} fill="url(#colorAmt)" activeDot={{ r: 5, fill: chartAccent, stroke: isDark ? '#282724' : '#f1ede6', strokeWidth: 2 }} />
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

        {/* Subscription Log Vertical Timeline */}
        {subHistory.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4 glass-card p-6 flex flex-col"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-theme-primary font-outfit flex items-center gap-2.5 tracking-[-0.02em]">
                <div className="w-9 h-9 rounded-xl nm-inset flex items-center justify-center" style={{ color: 'var(--accent)' }}>
                  <History size={16} />
                </div>
                <span>Subscription Log</span>
              </h3>
              {subHistory.length > 3 && (
                <button
                  onClick={() => setShowFullHistory(v => !v)}
                  className="text-[11px] font-bold flex items-center gap-1 transition-opacity hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--accent-ink)' }}
                >
                  {showFullHistory ? <><ChevronUp size={13} /> Less</> : <><ChevronDown size={13} /> All ({subHistory.length})</>}
                </button>
              )}
            </div>

            <div className="relative pl-5 space-y-3 flex-1">
              {/* Vertical timeline rail */}
              <div className="absolute left-[7px] top-2 bottom-2 w-px" style={{ background: 'var(--line)' }} />

              {(showFullHistory ? subHistory : subHistory.slice(0, 3)).map((sub, i) => {
                const isPlan = sub.status === 'active' || sub.status === 'trial';
                const activatedOn = sub.activationDate || sub.createdAt;
                const expiresOn = sub.expiryDate;

                return (
                  <motion.div
                    key={sub.id || i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 * i, duration: 0.3 }}
                    className="relative p-3.5 rounded-2xl nm-inset transition-all"
                  >
                    <span
                      className="absolute -left-[18px] top-5 w-2.5 h-2.5 rounded-full border-2"
                      style={{
                        background: isPlan ? chartSage : 'var(--muted)',
                        borderColor: isDark ? '#282724' : '#f1ede6'
                      }}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-theme-primary text-sm font-outfit truncate">{sub.planName || 'Plan'}</span>
                          {i === 0 && <span className="chip text-[9px] uppercase">Active</span>}
                        </div>
                        {sub.billingCycle && (
                          <span className="text-[10px] font-mono uppercase text-theme-tertiary block mt-0.5">
                            {sub.billingCycle}
                          </span>
                        )}
                      </div>
                      <span
                        className="text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border flex-shrink-0"
                        style={
                          isPlan
                            ? { background: isDark ? 'rgba(100,198,173,0.14)' : 'rgba(45,125,105,0.10)', color: chartSage, borderColor: isDark ? 'rgba(100,198,173,0.28)' : 'rgba(45,125,105,0.22)' }
                            : { background: 'var(--surface)', color: 'var(--muted)', borderColor: 'var(--line)' }
                        }
                      >
                        {sub.status}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 text-[10px] text-theme-secondary mt-2 font-mono">
                      {activatedOn && (
                        <span>Activated: {new Date(activatedOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      )}
                      {expiresOn && (
                        <span>Expires: {new Date(expiresOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Modals */}
      {createPortal(
        <AnimatePresence>
          {showProfileModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowProfileModal(false)} className="absolute inset-0 bg-black/55 backdrop-blur-md" />
              <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                className="glass-card max-w-md w-full p-6 sm:p-8 relative z-[100000] overflow-hidden"
                style={{ boxShadow: '0 28px 64px rgba(0,0,0,0.28)' }}
              >
                <button onClick={() => setShowProfileModal(false)} className="absolute top-5 right-5 text-theme-tertiary hover:text-theme-primary transition-colors z-10 cursor-pointer">
                  <X size={18} />
                </button>

                <h3 className="text-xl font-semibold text-theme-primary font-outfit mb-1 tracking-[-0.02em]">Edit Admin Profile</h3>
                <p className="text-theme-secondary text-xs mb-5">Update your administrator account details.</p>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="text" required className="nm-input w-full pl-10 pr-4 py-2.5 text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="email" required className="nm-input w-full pl-10 pr-4 py-2.5 text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-tertiary" size={16} />
                      <input type="password" placeholder="Leave blank to keep unchanged" className="nm-input w-full pl-10 pr-4 py-2.5 text-xs text-theme-primary placeholder:text-theme-muted" value={profileForm.password} onChange={e => setProfileForm({...profileForm, password: e.target.value})} />
                    </div>
                  </div>
                  <div className="pt-3 border-t border-theme">
                    <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Biometric Face ID</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileModal(false);
                        setShowEnrollFaceModal(true);
                      }}
                      className="btn-secondary w-full py-2.5 px-4 text-xs font-semibold flex items-center justify-center gap-2"
                    >
                      <Camera size={15} />
                      <span>Re-Enroll Biometric Face ID</span>
                    </button>
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2 text-xs font-semibold">
                    {loading ? 'Saving Changes...' : 'Save Profile Changes'}
                  </button>
                </form>
              </motion.div>
            </div>
          )}

          {showScheduleModal && (
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowScheduleModal(false)} className="absolute inset-0 bg-black/55 backdrop-blur-md" />
              <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                className="glass-card max-w-md w-full p-6 sm:p-8 relative z-[100000]"
                style={{ boxShadow: '0 28px 64px rgba(0,0,0,0.28)' }}
              >
                <button onClick={() => setShowScheduleModal(false)} className="absolute top-5 right-5 text-theme-tertiary hover:text-theme-primary transition-colors z-10 cursor-pointer">
                  <X size={18} />
                </button>
                <h3 className="text-xl font-semibold text-theme-primary font-outfit mb-1 tracking-[-0.02em]">Schedule Automated Reports</h3>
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
                          className={`py-2.5 rounded-full border text-xs font-semibold capitalize transition-all cursor-pointer ${scheduleForm.frequency === freq ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-theme bg-[var(--surface-2)] text-theme-secondary hover:text-theme-primary'}`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-xs font-semibold">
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
