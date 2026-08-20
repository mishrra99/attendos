import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { 
  Users, 
  Settings, 
  LogOut, 
  Home, 
  ShieldCheck, 
  Menu, 
  X, 
  ChevronRight, 
  FileText, 
  Camera, 
  Sparkles, 
  Zap, 
  Lock 
} from 'lucide-react';
import toast from 'react-hot-toast';
import FaceScannerModal from '../ui/FaceScannerModal';
import Logo from '../ui/Logo';
import authStorage from '../../utils/authStorage';
import LiquidGlassPillSwitcher from '../ui/LiquidGlassPillSwitcher';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => {
    try {
      const u = authStorage.getItem('user');
      return u ? JSON.parse(u) : {};
    } catch (e) { return {}; }
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasFaceId, setHasFaceId] = useState(true);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [passInput, setPassInput] = useState('');

  const fetchFaceStatus = async () => {
    try {
      const token = authStorage.getItem('token');
      if (!token) return;
      const res = await fetch('/api/user/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setHasFaceId(!!data.data.hasFaceId);
      }
    } catch (e) { console.error('Face status fetch error', e); }
  };

  useEffect(() => {
    fetchFaceStatus();
  }, []);

  const handleEnrollFace = async (descriptor) => {
    const enrollToast = toast.loading('Saving Admin Face ID...');
    try {
      const res = await fetch('/api/user/face-descriptor', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authStorage.getItem('token')}`
        },
        body: JSON.stringify({ descriptor, password: passInput }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Admin Face ID enrolled successfully!', { id: enrollToast });
        setHasFaceId(true);
        setShowEnrollModal(false);
        setPassInput('');
      } else {
        toast.error(data.message || 'Face enrollment failed', { id: enrollToast });
      }
    } catch (err) {
      toast.error('Network error during face enrollment', { id: enrollToast });
    }
  };

  useEffect(() => {
    const handleUserUpdate = () => {
      try {
        const u = authStorage.getItem('user');
        setUser(u ? JSON.parse(u) : {});
      } catch (e) { setUser({}); }
    };

    window.addEventListener('user-updated', handleUserUpdate);
    window.addEventListener('storage', handleUserUpdate);

    return () => {
      window.removeEventListener('user-updated', handleUserUpdate);
      window.removeEventListener('storage', handleUserUpdate);
    };
  }, []);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.clear();
    toast.success('Logged out securely');
    setTimeout(() => {
      window.location.href = '/';
    }, 800);
  };

  const menuItems = [
    { icon: <Home size={18} />, label: 'Overview & Telemetry', path: '/admin/overview' },
    { icon: <Users size={18} />, label: 'User Directory', path: '/admin/users' },
    { icon: <FileText size={18} />, label: 'Content CMS', path: '/admin/cms' },
    { icon: <Settings size={18} />, label: 'System Settings', path: '/admin/settings' },
  ];

  const activeItem = menuItems.find(item => item.path === location.pathname) || menuItems[0];

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary font-inter relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="ambient-glow bg-cyan-500/10 top-0 left-0" />
      <div className="ambient-glow bg-indigo-500/10 bottom-0 right-0" />

      {/* Mobile Top Navigation Bar for Admin Dashboard */}
      <div className="lg:hidden sticky top-16 z-30 bg-theme-primary/95 backdrop-blur-xl border-b border-theme px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 text-xs font-bold transition-all active:scale-95"
          aria-label="Toggle Admin Navigation Sidebar"
        >
          <Menu size={16} />
          <span>Admin Menu</span>
        </button>
        <div className="flex items-center gap-2 text-xs text-theme-secondary font-medium">
          <span>Admin</span>
          <ChevronRight size={14} className="text-cyan-400" />
          <span className="text-cyan-400 font-bold">{activeItem.label}</span>
        </div>
      </div>

      {/* Overlay Backdrop for Mobile Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar Drawer with Liquid Glass Styling - Fixed and Stable */}
        <aside
          className={`
            fixed top-16 lg:top-20 bottom-0 left-0 z-40
            w-72 lg:w-64 bg-white/95 dark:bg-slate-950/85 backdrop-blur-2xl
            border-r border-theme flex flex-col justify-between
            transition-transform duration-300 ease-in-out
            shadow-xl lg:shadow-none
            ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <div className="overflow-y-auto">
            <div className="p-5 pb-4 flex items-center justify-between border-b border-theme">
              <NavLink to="/" className="flex items-center gap-2.5 group">
                <Logo size="small" />
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-cyan-400 bg-indigo-600/10 dark:bg-cyan-500/15 border border-indigo-600/20 dark:border-cyan-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Command Center
                </span>
              </NavLink>

              <button
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-xl text-theme-secondary hover:text-theme-primary hover:bg-slate-100 dark:hover:bg-white/10 transition-all"
                aria-label="Close Sidebar"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="px-3 py-5 space-y-1.5">
              {menuItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-4 py-2.5 rounded-full text-xs transition-all duration-200
                    ${isActive 
                      ? 'bg-indigo-600/10 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 border border-indigo-600/25 dark:border-cyan-500/30 shadow-md font-bold backdrop-blur-md' 
                      : 'text-theme-secondary hover:bg-slate-100 dark:hover:bg-white/5 hover:text-theme-primary font-medium'}
                  `}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="p-4 border-t border-theme bg-transparent">
            <button
              onClick={() => {
                if (hasFaceId) {
                  setShowPassModal(true);
                } else {
                  setShowEnrollModal(true);
                }
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-full bg-indigo-600/10 dark:bg-cyan-500/10 text-indigo-600 dark:text-cyan-400 hover:opacity-90 border border-indigo-600/20 dark:border-cyan-500/25 transition-all font-bold text-xs mb-3 shadow-sm"
            >
              <Camera size={14} />
              <span>{hasFaceId ? 'Update Admin Face ID' : 'Enroll Face ID 🤖'}</span>
            </button>

            {user?.email && (
              <div className="w-full p-2.5 bg-slate-100/90 dark:bg-white/5 rounded-2xl mb-3 border border-theme flex items-center gap-2.5 shadow-sm">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 dark:bg-cyan-500/20 text-indigo-600 dark:text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {(user?.name?.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase()}
                </div>
                <div className="overflow-hidden min-w-0">
                  <p className="text-xs font-bold text-theme-primary truncate">{user?.name || 'Administrator'}</p>
                  <p className="text-[10px] text-theme-tertiary truncate font-mono">{user?.email}</p>
                </div>
              </div>
            )}
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-red-500 hover:bg-red-500/10 transition-all font-bold text-xs"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Container */}
        <main className="flex-1 w-full min-w-0 lg:ml-64 p-4 sm:p-6 lg:p-8 relative z-10">
          {/* Top Liquid Glass Command Bar on Desktop */}
          <div className="hidden lg:flex items-center justify-between mb-8 pb-4 border-b border-theme">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-cyan-400 font-bold bg-indigo-600/10 dark:bg-cyan-500/10 border border-indigo-600/20 dark:border-cyan-500/20 px-3 py-1 rounded-full">
                Admin Command Center
              </span>
              <span className="text-xs text-theme-secondary font-medium">/ {activeItem.label}</span>
            </div>
            <LiquidGlassPillSwitcher
              items={menuItems.map(m => ({ id: m.path, label: m.label, icon: m.icon }))}
              activeId={location.pathname}
              onChange={(path) => navigate(path)}
              size="sm"
              id="admin-top-switcher"
            />
          </div>

          {!hasFaceId && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-5 rounded-2xl liquid-glass-card border border-cyan-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 flex-shrink-0">
                  <Camera size={20} />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-sm sm:text-base text-theme-primary flex items-center gap-2">
                    Admin Biometric Face ID
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">Action Needed</span>
                  </h4>
                  <p className="text-xs text-theme-secondary mt-0.5">Register your face descriptor for instant passwordless sign-in.</p>
                </div>
              </div>
              <button
                onClick={() => setShowEnrollModal(true)}
                className="btn-primary py-2 px-4 text-xs font-bold whitespace-nowrap shadow-lg shadow-cyan-500/20"
              >
                <Camera size={14} />
                <span>Register Face ID</span>
              </button>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {showPassModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="liquid-glass-card max-w-md w-full p-6 border-cyan-500/30 shadow-2xl">
            <h3 className="text-lg font-bold text-theme-primary mb-1 flex items-center gap-2">
              <Lock size={18} className="text-indigo-600 dark:text-cyan-400" />
              <span>Password Verification</span>
            </h3>
            <p className="text-xs text-theme-secondary mb-4">
              Enter your master admin password to authorize Face ID update:
            </p>
            <input
              type="password"
              placeholder="Admin password"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-theme outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-cyan-400 text-theme-primary mb-4 text-xs font-medium"
              value={passInput}
              onChange={e => setPassInput(e.target.value)}
            />
            <div className="flex gap-2.5 justify-end">
              <button
                onClick={() => setShowPassModal(false)}
                className="px-4 py-2 rounded-xl border border-theme text-theme-secondary hover:text-theme-primary text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!passInput) return toast.error('Password is required');
                  setShowPassModal(false);
                  setShowEnrollModal(true);
                }}
                className="btn-primary px-4 py-2 text-xs font-bold shadow-lg shadow-cyan-500/25"
              >
                Verify & Open Camera
              </button>
            </div>
          </div>
        </div>
      )}

      <FaceScannerModal
        isOpen={showEnrollModal}
        onClose={() => setShowEnrollModal(false)}
        onCapture={handleEnrollFace}
        mode="enroll"
        title="Enroll Admin Face ID 🤖"
        subtitle="Position your face in the camera frame to register Face ID"
      />
    </div>
  );
}
