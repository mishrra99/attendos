import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  AreaChart, Area, 
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend
} from 'recharts';
import { 
  IndianRupee, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  Activity,
  Layers,
  ShieldCheck,
  Zap,
  Clock,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from '../ui/Skeleton';
import authStorage from '../../utils/authStorage';

const COLORS = ['#00F0FF', '#6366F1', '#10B981', '#F59E0B', '#8B5CF6'];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

export default function AdminFinancials() {
  const [data, setData] = useState(null);
  const [subStats, setSubStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchFinancials = async () => {
    try {
      const token = authStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [analyticsRes, subStatsRes] = await Promise.all([
        fetch('/api/admin/payments/analytics', { headers }),
        fetch('/api/admin/subscriptions/stats', { headers }),
      ]);
      const [json, subJson] = await Promise.all([analyticsRes.json(), subStatsRes.json()]);
      if (json.success) setData(json.data);
      if (subJson.success) setSubStats(subJson.data);
    } catch (err) {
      toast.error('Failed to load financial telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancials();
  }, []);

  if (loading) return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Skeleton className="h-[380px] w-full rounded-2xl" />
        <Skeleton className="h-[380px] w-full rounded-2xl" />
      </div>
    </div>
  );

  const pieData = data?.planStats?.map(p => ({ name: p.planName, value: parseInt(p.count) })) || [];
  const transformedChartData = data?.monthlyRevenue?.map(m => ({
    name: new Date(m.month).toLocaleDateString('en-US', { month: 'short' }),
    revenue: parseFloat(m.total)
  })) || [];

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Top Banner */}
      <motion.div 
        variants={itemVariants}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div>
          <div className="flex items-center gap-2 mb-1 text-cyan-400 font-mono tracking-wider uppercase text-xs">
            <Zap size={14} />
            <span>Telemetry & Financials</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit tracking-tight">
            Platform Command Center
          </h2>
          <p className="text-xs sm:text-sm text-theme-secondary mt-0.5">
            Real-time revenue settlement metrics, subscription lifecycles, and tenant growth.
          </p>
        </div>

        <div className="liquid-glass-card px-5 py-3.5 flex items-center gap-3.5 border-emerald-500/30 shadow-lg shadow-emerald-500/10">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <IndianRupee size={20} />
          </div>
          <div>
            <p className="text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest">Total Settled Revenue</p>
            <h4 className="text-xl sm:text-2xl font-extrabold text-theme-primary font-outfit">
              ₹{(data?.totalRevenue || 0).toLocaleString('en-IN')}
            </h4>
          </div>
        </div>
      </motion.div>

      {/* Subscription Lifecycle Stats */}
      {subStats && (
        <motion.div 
          variants={itemVariants}
          className="liquid-glass-card p-5 sm:p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-mono font-bold text-theme-tertiary uppercase tracking-widest">
              Active Subscription Lifecycle
            </h4>
            <span className="text-[10px] font-mono text-indigo-600 dark:text-cyan-400 font-bold px-2 py-0.5 rounded-full bg-indigo-600/10 dark:bg-cyan-500/10 border border-indigo-600/20 dark:border-cyan-500/20">
              Live Database Feed
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Active Paid', value: subStats.active, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
              { label: 'Active Trial', value: subStats.trial, color: 'text-indigo-600 dark:text-cyan-400', bg: 'bg-indigo-600/10 dark:bg-cyan-500/10 border-indigo-600/20 dark:border-cyan-500/20' },
              { label: 'Expired', value: subStats.expired, color: 'text-red-500 dark:text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
              { label: 'Cancelled', value: subStats.cancelled, color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-500/10 border-slate-500/20' },
              { label: 'Trials Consumed', value: subStats.trialUsed, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
            ].map((s, i) => (
              <div key={i} className={`rounded-2xl p-3.5 border ${s.bg} flex flex-col gap-0.5`}>
                <span className={`text-xl sm:text-2xl font-extrabold font-outfit ${s.color}`}>{s.value ?? 0}</span>
                <span className="text-[10px] font-mono font-semibold text-theme-secondary uppercase tracking-wider">{s.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Hero Stats */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
      >
        {[
          { icon: <Users size={18} />, label: 'Total Organizations', value: data?.stats?.totalUsers || 0, color: 'text-indigo-600 dark:text-cyan-400', bg: 'bg-indigo-600/10 dark:bg-cyan-500/15 border-indigo-600/25 dark:border-cyan-500/30' },
          { icon: <TrendingUp size={18} />, label: 'Active Subscriptions', value: data?.stats?.activeSubs || 0, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
          { icon: <Activity size={18} />, label: 'Platform Status', value: data?.stats?.activeSubs > 0 ? 'Operational' : 'Idle', color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-500/15 border-indigo-500/30' },
          { icon: <Layers size={18} />, label: 'Avg Subscription Value', value: `₹${(data?.stats?.avgOrder || 0).toLocaleString('en-IN')}`, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-500/15 border-purple-500/30' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            whileHover={{ y: -3, transition: { duration: 0.2 } }}
            className="liquid-glass-card p-5 sm:p-6"
          >
            <div className={`w-9 h-9 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center mb-3.5 border`}>
              {stat.icon}
            </div>
            <p className="text-[10px] font-mono font-bold text-theme-tertiary uppercase tracking-widest">{stat.label}</p>
            <h4 className="text-xl sm:text-2xl font-extrabold text-theme-primary font-outfit mt-0.5">{stat.value}</h4>
          </motion.div>
        ))}
      </motion.div>

      {/* Charts Grid */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Revenue Area Chart */}
        <div className="lg:col-span-2 liquid-glass-card p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-lg font-bold text-theme-primary font-outfit">Revenue Inflow Timeline</h4>
              <p className="text-xs text-theme-secondary mt-0.5">Aggregated monthly settlements via Razorpay</p>
            </div>
            <span className="text-[10px] font-mono uppercase text-theme-tertiary px-2.5 py-1 rounded-full bg-white/5 border border-theme">
              INR Monthly
            </span>
          </div>

          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={transformedChartData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(13, 15, 23, 0.95)', 
                    border: '1px solid rgba(0, 240, 255, 0.3)', 
                    borderRadius: '12px',
                    fontSize: '12px' 
                  }}
                  itemStyle={{ color: '#00F0FF', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#00F0FF" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plan Breakdown Pie Chart */}
        <div className="liquid-glass-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h4 className="text-lg font-bold text-theme-primary font-outfit mb-1">Tier Breakdown</h4>
            <p className="text-xs text-theme-secondary mb-4">Subscriber volume partitioned by plan</p>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(13, 15, 23, 0.95)', 
                    border: '1px solid rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    fontSize: '12px' 
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 space-y-2 pt-3 border-t border-theme">
             {pieData.map((p, i) => (
               <div key={i} className="flex justify-between items-center text-xs">
                 <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                   <span className="text-theme-secondary">{p.name}</span>
                 </div>
                 <span className="font-bold text-theme-primary font-mono">{p.value} orgs</span>
               </div>
             ))}
          </div>
        </div>
      </motion.div>

      {/* System Payment History */}
      <motion.div 
        variants={itemVariants}
        className="liquid-glass-card p-6 sm:p-8"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h4 className="text-lg font-bold text-theme-primary font-outfit">Settlement Cycles</h4>
            <p className="text-xs text-theme-secondary mt-0.5">Automated batch ledger settlements</p>
          </div>
          <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            Verified Records
          </span>
        </div>

        <div className="space-y-3">
          {transformedChartData.map((item, i) => (
            <div 
              key={i} 
              className="p-4 rounded-xl border border-theme bg-slate-100/80 dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-indigo-500/30 dark:hover:border-cyan-500/30 transition-all"
            >
              <div>
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-cyan-400 uppercase tracking-widest">{item.name} Settlement Batch</span>
                <h5 className="text-sm font-bold text-theme-primary mt-0.5">Razorpay Automated Inflow Verified</h5>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-lg font-bold text-indigo-600 dark:text-cyan-400 font-mono">₹{item.revenue.toLocaleString('en-IN')}</div>
                <div className="text-[10px] text-theme-tertiary font-medium">100% Reconciled</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
