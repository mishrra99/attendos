import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Zap, User } from 'lucide-react'
import ThemeToggle from '../ThemeToggle'

const navLinks = [
  { label: 'Features', href: '/#features' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Demo', href: '/#demo' },
  { label: 'FAQ', href: '/#faq' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    
    const storedUser = localStorage.getItem('user')
    try {
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        setUser(JSON.parse(storedUser))
      }
    } catch (e) {
      console.error('Safe parsing failed in Navbar:', e);
      localStorage.removeItem('user');
    }
    
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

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
            <Link to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} className="btn-primary text-sm flex items-center gap-2">
              <User size={16} />
              {user.role === 'admin' ? 'Admin Portal' : 'Dashboard'}
            </Link>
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

        {/* Mobile Menu Button */}
        <div className="flex lg:hidden items-center gap-3">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-theme-secondary hover:text-theme-primary transition-colors"
            id="mobile-menu-toggle"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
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
                <Link to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} className="btn-primary text-sm flex items-center justify-center gap-2 relative z-10 overflow-hidden group shadow-lg shadow-indigo-500/20" onClick={() => setMobileMenuOpen(false)}>
                  <span className="relative z-10 flex items-center gap-2">
                    <User size={16} />
                    {user.role === 'admin' ? 'Admin Portal' : 'Dashboard'}
                  </span>
                </Link>
              ) : (
                <div className="flex flex-col gap-2 mt-2">
                  <Link to="/login" className="text-sm font-medium text-theme-secondary text-center py-2" onClick={() => setMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary text-sm text-center" onClick={() => setMobileMenuOpen(false)}>
                    Get Started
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
