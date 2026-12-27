import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Search, Home, CreditCard, LayoutDashboard, Settings, Users, LogOut, ShieldCheck } from 'lucide-react';
import { useSoundEffect } from '../../hooks/useSoundEffect';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { playSound } = useSoundEffect();

  let user = {};
  try {
    const userStr = localStorage.getItem('user');
    if (userStr && userStr !== 'undefined' && userStr !== 'null') {
      user = JSON.parse(userStr);
    }
  } catch (e) {
    console.error('Safe parsing failed in CommandPalette:', e);
  }
  const isAdmin = user?.role === 'admin';

  const commands = [
    { title: 'Home Page', icon: <Home size={18} />, route: '/' },
    { title: 'Pricing & Plans', icon: <CreditCard size={18} />, route: '/pricing', isAnchor: true },
    // Hide User Dashboard for Admins
    ...(!isAdmin ? [{ title: 'User Dashboard', icon: <LayoutDashboard size={18} />, route: '/dashboard' }] : []),
    { title: 'Admin Overview', icon: <ShieldCheck size={18} />, route: '/admin' },
    { title: 'Admin identity Settings', icon: <Settings size={18} />, route: '/admin/settings' },
    { title: 'Admin Users Manager', icon: <Users size={18} />, route: '/admin/users' },
  ];

  const filteredCommands = commands.filter(c => c.title.toLowerCase().includes(search.toLowerCase()));

  const handleExecute = (command) => {
    if (command.isAnchor) {
      if (window.location.pathname === '/') {
        document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/#pricing');
      }
    } else {
      navigate(command.route);
    }
    setIsOpen(false);
    setSearch('');
    playSound('success');
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Toggle on Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) playSound('pop');
          return !prev;
        });
      }
      
      if (!isOpen) return;

      // Navigation
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        playSound('click');
        setActiveIndex((prev) => (prev < filteredCommands.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        playSound('click');
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : prev));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[activeIndex]) {
          handleExecute(filteredCommands[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, activeIndex, navigate, playSound]);

  useEffect(() => {
    setActiveIndex(0);
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [search, isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="fixed inset-0 z-[99999] p-4 pt-[10vh] flex justify-center items-start bg-[#1c1b19]/45 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
        >
          <motion.div 
            className="w-full max-w-xl glass-card overflow-hidden border border-theme"
            initial={{ scale: 0.95, y: -20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: -20, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-theme flex items-center gap-3">
              <Search className="text-theme-secondary" size={20} />
              <input
                ref={inputRef}
                type="text"
                className="w-full bg-transparent outline-none text-theme-primary text-xl font-outfit"
                placeholder="Type a command or search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="text-xs font-mono font-medium text-theme-tertiary bg-[var(--surface-2)] dark:bg-white/10 px-2 py-1 rounded-full">ESC</span>
            </div>

            <div className="max-h-[300px] overflow-y-auto p-2">
              {filteredCommands.length > 0 ? (
                filteredCommands.map((command, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-colors ${
                      activeIndex === i ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'text-theme-secondary hover:bg-[var(--surface-2)]'
                    }`}
                    onClick={() => handleExecute(command)}
                    onMouseEnter={() => setActiveIndex(i)}
                  >
                    {command.icon}
                    <span className="font-medium text-theme-primary">{command.title}</span>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-theme-secondary">No commands found.</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
