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
  Camera
} from 'lucide-react';
import toast from 'react-hot-toast';
import FaceScannerModal from '../ui/FaceScannerModal';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasFaceId, setHasFaceId] = useState(true);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [passInput, setPassInput] = useState('');

  const fetchFaceStatus = async () => {
    try {
      const token = localStorage.getItem('token');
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
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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
      setUser(JSON.parse(localStorage.getItem('user') || '{}'));
    };

    // Listen to purely custom local events and cross-tab storage events
    window.addEventListener('user-updated', handleUserUpdate);
    window.addEventListener('storage', handleUserUpdate);

    return () => {
      window.removeEventListener('user-updated', handleUserUpdate);
      window.removeEventListener('storage', handleUserUpdate);
    };
  }, []);

  // Auto-close sidebar on route change on mobile
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.clear();
    toast.success('Logged out securely');
    setTimeout(() => {
      window.location.href = '/';
    }, 1000);
  };

  const menuItems = [
    { icon: <Home size={20} />, label: 'Overview', path: '/admin/overview' },
    { icon: <Users size={20} />, label: 'User Management', path: '/admin/users' },
    { icon: <FileText size={20} />, label: 'Content CMS', path: '/admin/cms' },
    { icon: <Settings size={20} />, label: 'Admin Settings', path: '/admin/settings' },
  ];

  const activeItem = menuItems.find(item => item.path === location.pathname) || menuItems[0];

  return (
    <div className="min-h-screen bg-theme-primary text-theme-primary font-inter">
      {/* Mobile Top Navigation Bar for Admin Dashboard */}
      <div className="lg:hidden sticky top-16 z-30 bg-theme-primary/95 backdrop-blur-xl border-b border-theme px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 text-sm font-semibold transition-all active:scale-95"
          aria-label="Toggle Admin Navigation Sidebar"
        >
          <Menu size={18} />
          <span>Admin Menu</span>
        </button>
        <div className="flex items-center gap-2 text-xs text-theme-secondary font-medium">
          <span>Admin</span>
          <ChevronRight size={14} className="text-indigo-400" />
          <span className="text-indigo-400 font-bold">{activeItem.label}</span>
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
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Sidebar Drawer */}
        <aside
          className={`
            fixed lg:sticky top-16 lg:top-18 bottom-0 left-0 z-50 lg:z-30
            w-72 lg:w-64 bg-theme-primary/95 lg:bg-theme-primary/80 backdrop-blur-2xl
            border-r border-theme flex flex-col justify-between
            transition-transform duration-300 ease-in-out
            h-[calc(100vh-4rem)] lg:h-[calc(100vh-4.5rem)]
            ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <div>
            <div className="p-6 pb-4 flex items-center justify-between border-b lg:border-none border-theme">
              <NavLink to="/" className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 group-hover:scale-110 transition-transform">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <span className="text-xl font-bold text-theme-primary tracking-tight">AttendOS</span>
                  <span className="block text-sm font-medium text-indigo-400 -mt-1">Admin</span>
                </div>
              </NavLink>

              {/* Close Button for Mobile Drawer */}
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-2 rounded-xl text-theme-secondary hover:text-theme-primary hover:bg-white/10 transition-all"
                aria-label="Close Sidebar"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="px-4 py-6 space-y-2">
              {menuItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                    ${isActive 
                      ? 'bg-indigo-600/20 text-indigo-500 border border-indigo-500/20 shadow-inner font-semibold' 
                      : 'text-theme-secondary hover:bg-indigo-500/10 hover:text-indigo-500'}
                  `}
                >
                  {item.icon}
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="p-4 border-t border-theme bg-theme-primary/40">
            <button
              onClick={() => {
                if (hasFaceId) {
                  setShowPassModal(true);
                } else {
                  setShowEnrollModal(true);
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all font-semibold text-xs mb-3"
            >
              <Camera size={16} />
              <span>{hasFaceId ? 'Update Admin Face ID' : 'Set Up Admin Face ID 🤖'}</span>
            </button>

            {user?.email && (
              <div className="w-full p-3 bg-theme-primary/10 rounded-xl mb-3 border border-theme flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-500 flex items-center justify-center font-bold text-base flex-shrink-0">
                  {(user?.name?.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase()}
                </div>
                <div className="overflow-hidden min-w-0">
                  <p className="text-sm font-bold text-theme-primary truncate">{user?.name || 'Admin User'}</p>
                  <p className="text-xs text-theme-secondary truncate">{user?.email}</p>
                </div>
              </div>
            )}
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-500/10 transition-all font-medium text-sm"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Content Container */}
        <main className="flex-1 w-full min-w-0 p-4 sm:p-6 lg:p-10">
          {!hasFaceId && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-indigo-950/90 via-purple-950/80 to-slate-900/90 border border-indigo-500/40 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 flex-shrink-0">
                  <Camera size={24} />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-lg text-white flex items-center gap-2">
                    Admin Face ID Setup Required 🤖
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">Action Needed</span>
                  </h4>
                  <p className="text-sm text-slate-300">Set up your Admin Face ID now for 1-click passwordless login to AttendOS.</p>
                </div>
              </div>
              <button
                onClick={() => setShowEnrollModal(true)}
                className="py-3 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-90 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 whitespace-nowrap transition-all flex items-center gap-2"
              >
                <Camera size={16} />
                Set Up Admin Face ID Now
              </button>
            </motion.div>
          )}

          <Outlet />
        </main>
      </div>

      {showPassModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-card max-w-md w-full p-6 border-indigo-500/30">
            <h3 className="text-xl font-bold text-theme-primary mb-2 flex items-center gap-2">
              🔒 Password Required
            </h3>
            <p className="text-sm text-slate-300 mb-4">
              Enter your admin password to update your Face ID:
            </p>
            <input
              type="password"
              placeholder="Admin password"
              className="w-full px-4 py-3 rounded-xl bg-black/30 border border-theme outline-none focus:border-indigo-500 text-theme-primary mb-4 text-sm"
              value={passInput}
              onChange={e => setPassInput(e.target.value)}
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowPassModal(false)}
                className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!passInput) return toast.error('Password is required');
                  setShowPassModal(false);
                  setShowEnrollModal(true);
                }}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/30"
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

