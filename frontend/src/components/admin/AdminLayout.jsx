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
  FileText
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
          <Outlet />
        </main>
      </div>
    </div>
  );
}

