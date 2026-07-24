import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Zap, User, LogOut, LogIn } from 'lucide-react'
import ThemeToggle from '../ThemeToggle'
import toast from 'react-hot-toast'

const navLinks = [
  { label: 'Features', href: '/#features' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Demo', href: '/#demo' },
  { label: 'FAQ', href: '/#faq' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState(null)

  const loadUser = () => {
    const storedUser = localStorage.getItem('user')
    try {
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        setUser(JSON.parse(storedUser))
      } else {
        setUser(null)
      }
    } catch (e) {
      console.error('Safe parsing failed in Navbar:', e);
      localStorage.removeItem('user');
      setUser(null)
    }
  }

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    
    loadUser()

    // Listen for login/logout updates across components & tabs
    window.addEventListener('user-updated', loadUser)
    window.addEventListener('storage', loadUser)
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('user-updated', loadUser)
      window.removeEventListener('storage', loadUser)
    }
  }, [])

  const handleLogout = () => {
    localStorage.clear()
    setUser(null)
    window.dispatchEvent(new Event('user-updated'))
    toast.success('Logged out securely')
    setMobileMenuOpen(false)
    navigate('/login')
  }

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 100, damping: 20 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'glass shadow-lg'
          : 'bg-transparent'
      }`}
      id="main-navbar"
    >
      <div className="container-narrow mx-auto flex items-center justify-between h-16 lg:h-18 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group" id="navbar-logo">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ background: 'var(--accent-gradient)' }}>
            <Zap size={18} className="text-white" />
          </div>
          <span className="font-outfit font-bold text-xl tracking-tight text-theme-primary">
            Attend<span className="gradient-text">OS</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden lg:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-theme-secondary hover:text-theme-primary transition-colors duration-200 relative group"
            >
              {link.label}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 rounded-full group-hover:w-full transition-all duration-300"
                    style={{ background: 'var(--accent-gradient)' }} />
            </a>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-4">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-3">
              <Link to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} className="btn-primary text-sm flex items-center gap-2">
                <User size={16} />
                {user.role === 'admin' ? 'Admin Portal' : 'Dashboard'}
              </Link>
              <button
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-sm font-semibold transition-all flex items-center gap-1.5"
                title="Logout"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="text-sm font-medium text-theme-secondary hover:text-theme-primary transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-sm" id="navbar-cta">
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Direct Quick Access Buttons (Visible directly on phone screen without opening nav drawer) */}
        <div className="flex lg:hidden items-center gap-2">
          <ThemeToggle />
          
          {user ? (
            <div className="flex items-center gap-1.5">
              <Link 
                to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-bold flex items-center gap-1"
              >
                <User size={14} />
                <span>{user.role === 'admin' ? 'Admin' : 'Dash'}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 text-xs font-bold flex items-center gap-1"
                title="Quick Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <Link 
              to="/login" 
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-indigo-600/30"
            >
              <LogIn size={14} />
              <span>Login</span>
            </Link>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-theme-secondary hover:text-theme-primary transition-colors"
            id="mobile-menu-toggle"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden glass border-t"
            style={{ borderColor: 'var(--border-primary)' }}
          >
            <div className="container-narrow mx-auto px-4 py-4 flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium text-theme-secondary hover:text-theme-primary py-2.5 px-3 rounded-lg hover:bg-white/5 transition-all"
                >
                  {link.label}
                </a>
              ))}
              {user ? (
                <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-white/10">
                  <div className="px-3 py-2 rounded-lg bg-white/5 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center text-xs">
                      {(user?.name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-xs font-bold text-theme-primary truncate">{user?.name || 'User'}</p>
                      <p className="text-[10px] text-theme-secondary truncate">{user?.email}</p>
                    </div>
                  </div>
                  <Link 
                    to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                    className="btn-primary text-sm flex items-center justify-center gap-2" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User size={16} />
                    {user.role === 'admin' ? 'Go to Admin Portal' : 'Go to Dashboard'}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 text-sm font-semibold transition-all flex items-center justify-center gap-2"
                  >
                    <LogOut size={16} />
                    <span>Logout Account</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-white/10">
                  <Link to="/login" className="text-sm font-medium text-theme-secondary text-center py-2.5 rounded-lg border border-white/10 hover:bg-white/5" onClick={() => setMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary text-sm text-center" onClick={() => setMobileMenuOpen(false)}>
                    Get Started Free
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}

