import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, X, User, LogOut, LogIn, Sparkles, ArrowRight,
  ScanFace, Layers, BarChart3, ShieldCheck, Zap, Mail, HelpCircle,
  Home
} from 'lucide-react'
import ThemeToggle from '../ThemeToggle'
import toast from 'react-hot-toast'
import Logo from '../ui/Logo'
import authStorage from '../../utils/authStorage'
import LiquidGlassNav from '../ui/LiquidGlassNav'

const navItems = [
  { id: 'hero', label: 'Home', icon: Home, href: '/#hero' },
  { id: 'features', label: 'Features', icon: Sparkles, href: '/#features' },
  { id: 'terminal', label: 'Biometrics', icon: ScanFace, href: '/#terminal' },
  { id: 'how-it-works', label: 'Workflow', icon: Layers, href: '/#how-it-works' },
  { id: 'demo', label: 'Analytics', icon: BarChart3, href: '/#demo' },
  { id: 'security', label: 'Security', icon: ShieldCheck, href: '/#security' },
  { id: 'pricing', label: 'Pricing', icon: Zap, href: '/#pricing' },
  { id: 'contact', label: 'Contact', icon: Mail, href: '/#contact' },
  { id: 'faq', label: 'FAQ', icon: HelpCircle, href: '/#faq' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [activeId, setActiveId] = useState('hero')
  
  const isProgrammaticScrollRef = useRef(false)
  const scrollTimeoutRef = useRef(null)

  const loadUser = () => {
    const storedUser = authStorage.getItem('user')
    try {
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        setUser(JSON.parse(storedUser))
      } else {
        setUser(null)
      }
    } catch (e) {
      authStorage.removeItem('user')
      setUser(null)
    }
  }

  // Scroll spy to sync active section
  useEffect(() => {
    const handleScroll = () => {
      // Don't interrupt programmatic smooth click glide
      if (isProgrammaticScrollRef.current) return

      if (location.pathname === '/') {
        const scrollPosition = window.scrollY + (window.innerHeight * 0.35)
        for (let i = navItems.length - 1; i >= 0; i--) {
          const item = navItems[i]
          const el = document.getElementById(item.id)
          if (el) {
            const top = el.offsetTop
            if (scrollPosition >= top) {
              setActiveId(item.id)
              break
            }
          }
        }
      }
    }

    const handleUserInterrupt = () => {
      isProgrammaticScrollRef.current = false
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('wheel', handleUserInterrupt, { passive: true })
    window.addEventListener('touchmove', handleUserInterrupt, { passive: true })
    loadUser()

    window.addEventListener('user-updated', loadUser)
    window.addEventListener('storage', loadUser)
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('wheel', handleUserInterrupt)
      window.removeEventListener('touchmove', handleUserInterrupt)
      window.removeEventListener('user-updated', loadUser)
      window.removeEventListener('storage', loadUser)
      clearTimeout(scrollTimeoutRef.current)
    }
  }, [location.pathname])

  // Sync hash
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '')
      if (navItems.some(i => i.id === targetId)) {
        setActiveId(targetId)
      }
    }
  }, [location.hash])

  const handleSelectNav = useCallback((item) => {
    setActiveId(item.id)
    isProgrammaticScrollRef.current = true
    clearTimeout(scrollTimeoutRef.current)
    scrollTimeoutRef.current = setTimeout(() => {
      isProgrammaticScrollRef.current = false
    }, 1800)
  }, [])

  const handleLogout = () => {
    authStorage.clear()
    setUser(null)
    window.dispatchEvent(new Event('user-updated'))
    toast.success('Logged out securely')
    setMobileMenuOpen(false)
    navigate('/login')
  }

  return (
    <nav 
      className="fixed top-0 left-0 right-0 z-50 py-3 bg-transparent select-none pointer-events-none"
      id="main-navbar"
    >
      <div className="container-narrow mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Logo */}
        <Link to="/" id="navbar-logo" className="flex items-center gap-2 group pointer-events-auto">
          <Logo />
        </Link>

        {/* ── CENTER: REFERENCE LIQUID GLASS NAVIGATION ── */}
        <div className="hidden lg:flex items-center justify-center pointer-events-auto">
          <LiquidGlassNav 
            items={navItems}
            activeId={activeId}
            onSelect={handleSelectNav}
            id="attendos-main-liquid-nav"
          />
        </div>

        {/* Right: Actions & Theme Toggle */}
        <div className="hidden lg:flex items-center gap-3 pointer-events-auto">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-2.5">
              <Link 
                to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
                className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <User size={14} />
                <span>{user.role === 'admin' ? 'Admin Portal' : 'Dashboard'}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link 
                to="/login" 
                className="text-xs font-semibold text-theme-secondary hover:text-theme-primary px-3.5 py-2 rounded-xl hover:bg-theme-secondary transition-colors glass border border-theme"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="btn-primary text-xs py-2 px-4 shadow-lg shadow-cyan-500/20" 
                id="navbar-cta"
              >
                <span>Get Started</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Actions */}
        <div className="flex lg:hidden items-center gap-2 pointer-events-auto">
          <ThemeToggle />
          
          {user ? (
            <Link 
              to={user.role === 'admin' ? '/admin/overview' : '/dashboard'} 
              className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-bold flex items-center gap-1"
            >
              <User size={13} />
              <span>{user.role === 'admin' ? 'Admin' : 'Dash'}</span>
            </Link>
          ) : (
            <Link 
              to="/login" 
              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </Link>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-theme-secondary hover:text-theme-primary hover:bg-theme-secondary transition-colors glass border border-theme"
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
            className="lg:hidden glass border-t border-theme mt-3 pointer-events-auto shadow-2xl"
          >
            <div className="container-narrow mx-auto px-4 py-4 flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-sm font-medium text-theme-secondary hover:text-theme-primary py-2 px-3 rounded-lg hover:bg-theme-secondary transition-all flex items-center gap-2"
                  >
                    <Icon size={16} className="text-cyan-400" />
                    <span>{item.label}</span>
                  </a>
                )
              })}
              
              {user ? (
                <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-theme">
                  <div className="px-3 py-2 rounded-xl bg-theme-secondary flex items-center gap-3 border border-theme">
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
                    className="btn-primary text-xs py-2.5 justify-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User size={14} />
                    <span>{user.role === 'admin' ? 'Go to Admin Portal' : 'Go to Dashboard'}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                  >
                    <LogOut size={14} />
                    <span>Logout Account</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-theme">
                  <Link 
                    to="/login" 
                    className="btn-secondary text-xs py-2.5 justify-center text-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link 
                    to="/register" 
                    className="btn-primary text-xs py-2.5 justify-center text-center" 
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Get Started Free
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
