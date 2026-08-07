import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  AreaChart, Area, 
  BarChart, Bar, 
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend
} from 'recharts';
import { 
  IndianRupee, 
  TrendingUp, 
  Users, 
  ArrowUpRight, 
  ArrowDownRight,
  Activity,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from '../ui/Skeleton';
import authStorage from '../../utils/authStorage';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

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
      toast.error('Failed to load financial data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancials();
  }, []);

  if (loading) return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <div>
          <Skeleton className="h-10 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Skeleton className="h-[400px] w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    </div>
  );

  const pieData = data?.planStats?.map(p => ({ name: p.planName, value: parseInt(p.count) })) || [];
  const transformedChartData = data?.monthlyRevenue?.map(m => ({
    name: new Date(m.month).toLocaleDateString('en-US', { month: 'short' }),
    revenue: parseFloat(m.total)
  })) || [];

  return (
    <div className="space-y-6 sm:space-y-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-theme-primary font-outfit uppercase tracking-tight">Financial Intelligence</h2>
          <p className="text-sm sm:text-base text-theme-secondary mt-1">Real-time revenue tracking and subscription analytics.</p>
        </div>
        <div className="flex gap-4 w-full sm:w-auto">
          <div className="glass-card px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-4 border-emerald-500/20 bg-emerald-500/5 w-full sm:w-auto justify-between sm:justify-start">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
              <IndianRupee size={22} />
            </div>
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest">Global Revenue</p>
              <h4 className="text-xl sm:text-2xl font-bold text-theme-primary">₹{data?.totalRevenue?.toLocaleString()}</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Lifecycle Stats */}
      {subStats && (
        <div className="glass-card p-4 sm:p-6 border-indigo-500/10">
          <h4 className="text-xs sm:text-sm font-bold text-theme-tertiary uppercase tracking-widest mb-4 sm:mb-5">Subscription Lifecycle</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {[
              { label: 'Active', value: subStats.active, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
              { label: 'Trial', value: subStats.trial, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
              { label: 'Expired', value: subStats.expired, color: 'text-red-400', bg: 'bg-red-500/10' },
              { label: 'Cancelled', value: subStats.cancelled, color: 'text-slate-400', bg: 'bg-slate-500/10' },
              { label: 'Trials Used', value: subStats.trialUsed, color: 'text-amber-400', bg: 'bg-amber-500/10' },
            ].map((s, i) => (
              <div key={i} className={`rounded-xl p-3 sm:p-4 ${s.bg} flex flex-col gap-1`}>
                <span className={`text-xl sm:text-2xl font-bold font-outfit ${s.color}`}>{s.value ?? 0}</span>
                <span className="text-[10px] sm:text-xs font-semibold text-theme-tertiary uppercase tracking-wider">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hero Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          { icon: <Users size={20} />, label: 'Total Accounts', value: data?.stats?.totalUsers || 0, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
          { icon: <TrendingUp size={20} />, label: 'Active Subs', value: data?.stats?.activeSubs || 0, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { icon: <Activity size={20} />, label: 'Platform Usage', value: data?.stats?.activeSubs > 0 ? 'Active' : 'Idle', color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { icon: <Layers size={20} />, label: 'Avg Order', value: `₹${data?.stats?.avgOrder || 0}`, color: 'text-purple-400', bg: 'bg-purple-500/10' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-5 sm:p-6 border-white/5"
          >
            <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center mb-4`}>
              {stat.icon}
            </div>
            <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
            <h4 className="text-xl sm:text-2xl font-bold text-theme-primary mt-1">{stat.value}</h4>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 glass-card p-8">
          <h4 className="text-xl font-bold text-theme-primary font-outfit mb-8 flex items-center gap-2">
            Revenue Timeline
            <span className="text-xs font-normal text-slate-500">(Gantt Performance)</span>
          </h4>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={transformedChartData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plan Distribution */}
        <div className="glass-card p-8">
          <h4 className="text-xl font-bold text-theme-primary font-outfit mb-8">Plan Distribution</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-8 space-y-3">
             {pieData.map((p, i) => (
               <div key={i} className="flex justify-between items-center text-sm">
                 <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                   <span className="text-slate-400">{p.name}</span>
                 </div>
                 <span className="font-bold text-theme-primary">{p.value} users</span>
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* Custom Payment Timeline (Gantt-like) */}
      <div className="glass-card p-8">
        <h4 className="text-xl font-bold text-theme-primary font-outfit mb-8">System Payment History</h4>
        <div className="space-y-4">
          {transformedChartData.map((item, i) => (
             <div key={i} className="relative pl-10 pb-8 last:pb-0 group">
                {/* Vertical Line */}
                <div className="absolute left-[15px] top-6 bottom-0 w-[1px] bg-slate-800 group-last:bg-transparent"></div>
                {/* Node */}
                <div className="absolute left-0 top-1 w-8 h-8 rounded-full bg-slate-900 border-2 border-slate-800 flex items-center justify-center text-indigo-400 group-hover:border-indigo-500 transition-all">
                  {i + 1}
                </div>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/5 transition-all">
                   <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{item.name} Revenue Cycle</span>
                      <h5 className="text-lg font-bold text-theme-primary mt-1">Batch Settlement Triggered</h5>
                   </div>
                   <div className="text-right">
                      <div className="text-2xl font-bold text-indigo-400">₹{item.revenue.toLocaleString()}</div>
                      <div className="text-xs text-slate-500 font-medium">Auto-confirmed by Razorpay</div>
                   </div>
                </div>
             </div>
          ))}
        </div>
      </div>
    </div>
  );
}
