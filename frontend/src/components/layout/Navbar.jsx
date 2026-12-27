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
  { id: 'demo', label: 'Analytics', icon: BarChart3, href: '/#demo' },
  { id: 'terminal', label: 'Biometrics', icon: ScanFace, href: '/#terminal' },
  { id: 'features', label: 'Features', icon: Sparkles, href: '/#features' },
  { id: 'how-it-works', label: 'Workflow', icon: Layers, href: '/#how-it-works' },
  { id: 'security', label: 'Security', icon: ShieldCheck, href: '/#security' },
  { id: 'pricing', label: 'Pricing', icon: Zap, href: '/#pricing' },
  { id: 'faq', label: 'FAQ', icon: HelpCircle, href: '/#faq' },
  { id: 'contact', label: 'Contact', icon: Mail, href: '/#contact' },
]

// 5 core tabs matching exact WhatsApp iOS bottom dock proportions on mobile
const mobileDockItems = [
  { id: 'hero', label: 'Home', icon: Home, href: '/#hero' },
  { id: 'demo', label: 'Analytics', icon: BarChart3, href: '/#demo' },
  { id: 'features', label: 'Features', icon: Sparkles, href: '/#features' },
  { id: 'pricing', label: 'Pricing', icon: Zap, href: '/#pricing' },
  { id: 'contact', label: 'Contact', icon: Mail, href: '/#contact' },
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

  // Scroll spy with cached section offsets (ZERO DOM layout reads during scroll!)
  useEffect(() => {
    let sectionTops = []
    let ticking = false
    let cacheTimer = null

    const cacheSectionTops = () => {
      if (location.pathname !== '/') {
        sectionTops = []
        return
      }
      const next = []
      for (let i = 0; i < navItems.length; i++) {
        const el = document.getElementById(navItems[i].id)
        if (el) {
          next.push({ id: navItems[i].id, top: el.offsetTop })
        }
      }
      sectionTops = next
    }

    const scheduleCache = () => {
      clearTimeout(cacheTimer)
      cacheTimer = setTimeout(cacheSectionTops, 150)
    }

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current || ticking || location.pathname !== '/') return
      ticking = true
      window.requestAnimationFrame(() => {
        ticking = false
        if (isProgrammaticScrollRef.current) return
        if (!sectionTops.length) cacheSectionTops()
        const scrollPosition = window.scrollY + (window.innerHeight * 0.35)
        for (let i = sectionTops.length - 1; i >= 0; i--) {
          if (scrollPosition >= sectionTops[i].top) {
            const matchedId = sectionTops[i].id
            setActiveId(prev => (prev === matchedId ? prev : matchedId))
            break
          }
        }
      })
    }

    const handleUserInterrupt = () => {
      isProgrammaticScrollRef.current = false
    }

    cacheSectionTops()
    const ro = new ResizeObserver(scheduleCache)
    ro.observe(document.body)

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', scheduleCache, { passive: true })
    window.addEventListener('wheel', handleUserInterrupt, { passive: true })
    window.addEventListener('touchmove', handleUserInterrupt, { passive: true })
    loadUser()

    window.addEventListener('user-updated', loadUser)
    window.addEventListener('storage', loadUser)
    
    return () => {
      ro.disconnect()
      clearTimeout(cacheTimer)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', scheduleCache)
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
    <>
    <nav 
      className="fixed top-0 left-0 right-0 z-50 py-3 bg-[#e8e4dc]/68 dark:bg-[#22211f]/68 backdrop-blur-[12px] border-b border-[var(--border)] select-none pointer-events-none"
      id="main-navbar"
    >
      <div className="container-narrow mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Logo */}
        <Link to="/" id="navbar-logo" className="flex items-center gap-2 group pointer-events-auto">
          <Logo />
        </Link>

        {/* ── CENTER: EXACT 5-LAYER WHATSAPP LIQUID GLASS NAVIGATION ── */}
        <div className="hidden lg:flex items-center justify-center pointer-events-auto">
          <LiquidGlassNav 
            variant="desktop"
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
                className="btn-secondary text-xs py-2 px-4"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="btn-primary text-xs py-2.5 px-5" 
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
              className="px-3 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)] border border-[var(--border)] text-xs font-semibold flex items-center gap-1"
            >
              <User size={13} />
              <span>{user.role === 'admin' ? 'Admin' : 'Dash'}</span>
            </Link>
          ) : (
            <Link 
              to="/login" 
              className="px-3 py-1.5 rounded-full bg-[var(--ink)] text-[var(--surface-bright)] text-xs font-semibold flex items-center gap-1"
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </Link>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-full text-theme-primary bg-[var(--surface)] transition-colors border border-theme"
            style={{ boxShadow: 'var(--nm-out-sm)' }}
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
            className="lg:hidden bg-[var(--surface)] border-t border-theme mt-3 pointer-events-auto"
            style={{ boxShadow: 'var(--nm-out-lg)' }}
          >
            <div className="container-narrow mx-auto px-4 py-4 flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-sm font-medium text-theme-secondary hover:text-theme-primary py-2.5 px-3 rounded-xl hover:bg-[var(--surface-2)] transition-all flex items-center gap-2.5"
                  >
                    <Icon size={16} className="text-[var(--accent)]" />
                    <span>{item.label}</span>
                  </a>
                )
              })}
              
              {user ? (
                <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-theme">
                  <div className="px-3 py-2 rounded-xl bg-theme-secondary flex items-center gap-3 border border-theme">
                    <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-bold flex items-center justify-center text-xs">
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

      {/* ── MOBILE FLOATING WHATSAPP 5-LAYER LIQUID GLASS PILL DOCK (outside backdrop-filter nav!) ── */}
      {location.pathname === '/' && !mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-x-0 z-50 flex justify-center pointer-events-none"
          style={{ bottom: 'calc(18px + env(safe-area-inset-bottom, 0px) * 0.3)' }}
        >
          <div className="pointer-events-auto">
            <LiquidGlassNav
              variant="dock"
              items={mobileDockItems}
              activeId={
                mobileDockItems.some(i => i.id === activeId)
                  ? activeId
                  : activeId === 'terminal'
                    ? 'demo'
                    : activeId === 'how-it-works' || activeId === 'security'
                      ? 'features'
                      : activeId === 'faq'
                        ? 'pricing'
                        : 'hero'
              }
              onSelect={handleSelectNav}
              id="attendos-mobile-liquid-nav"
              fadeGradient={true}
            />
          </div>
        </div>
      )}
    </>
  )
}
