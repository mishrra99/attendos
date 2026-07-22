import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { 
  Users, 
  BarChart3, 
  Settings, 
  LogOut, 
  Home, 
  ShieldCheck 
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'));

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
    { icon: <Settings size={20} />, label: 'Admin Settings', path: '/admin/settings' },
  ];

  return (
    <div className="flex min-h-screen bg-theme-primary text-theme-primary font-inter pt-16 lg:pt-[72px]">
      {/* Sidebar */}
      <aside className="w-64 border-r border-theme bg-theme-primary/80 backdrop-blur-2xl flex flex-col fixed left-0 top-16 lg:top-[72px] bottom-0 z-[40]">
        <div className="p-8 pb-4">
          <NavLink to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 group-hover:scale-110 transition-transform">
              <ShieldCheck size={24} />
            </div>
            <div>
              <span className="text-xl font-bold text-theme-primary tracking-tight">AttendOS</span>
              <span className="block text-sm font-medium text-indigo-400 -mt-1">Admin</span>
            </div>
          </NavLink>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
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

        <div className="mt-auto flex flex-col items-center">
          {user?.email && (
            <div className="w-full p-4 mx-4 bg-theme-primary/5 rounded-2xl mb-4 border border-theme flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-500 flex items-center justify-center font-bold text-lg">
                {(user?.name?.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-theme-primary truncate">{user?.name || 'Admin User'}</p>
                <p className="text-xs text-theme-secondary truncate">{user?.email}</p>
              </div>
            </div>
          )}
          <div className="w-full p-4 border-t border-theme">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-500/10 transition-all font-medium"
          >
            <LogOut size={20} />
            Logout
          </button>
         </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-10">
        <Outlet />
      </main>
    </div>
  );
}
