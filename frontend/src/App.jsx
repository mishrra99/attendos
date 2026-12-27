import { useState, useEffect, lazy, Suspense } from 'react'
import { Toaster } from 'react-hot-toast'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import PageTransition from './components/layout/PageTransition'
import HolographicHUD from './components/ui/HolographicHUD'
import { BrowserRouter, Routes, Route, useLocation, Outlet, Navigate } from 'react-router-dom'
import { ThemeProvider } from './hooks/useTheme'
import Layout from './components/layout/Layout'
import Hero from './components/sections/Hero'
import LiveMetrics from './components/sections/LiveMetrics'
import Features from './components/sections/Features'
import FaceRecognitionShowcase from './components/sections/FaceRecognitionShowcase'
import ProductDemo from './components/sections/ProductDemo'
import HowItWorks from './components/sections/HowItWorks'
import SecurityReliability from './components/sections/SecurityReliability'
import Pricing from './components/sections/Pricing'
import ContactSection from './components/sections/ContactSection'
import FAQ from './components/sections/FAQ'
import { useSoundEffect } from './hooks/useSoundEffect'

// Lazy-loaded heavy route chunks for instant initial paint
const AttendancePortal = lazy(() => import('./components/portal/AttendancePortal'))
const Dashboard = lazy(() => import('./components/pages/Dashboard'))
const Login = lazy(() => import('./components/pages/Login'))
const Register = lazy(() => import('./components/pages/Register'))
const DynamicFooterPage = lazy(() => import('./components/pages/DynamicFooterPage'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const AdminUsers = lazy(() => import('./components/admin/AdminUsers'))
const AdminFinancials = lazy(() => import('./components/admin/AdminFinancials'))
const AdminSettings = lazy(() => import('./components/admin/AdminSettings'))
const AdminCMS = lazy(() => import('./components/admin/AdminCMS'))
const PaymentModal = lazy(() => import('./components/PaymentModal'))
const CommandPalette = lazy(() => import('./components/ui/CommandPalette'))

function RouteFallback() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 14 }}>
      <div style={{ width: 34, height: 34, borderRadius: '50%', border: '3px solid var(--accent-soft)', borderTopColor: 'var(--accent)', animation: 'spin 0.7s linear infinite' }} />
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary, #94a3b8)', letterSpacing: '0.04em' }}>Loading...</span>
    </div>
  )
}

// Scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function HomePage({ handleSelectPlan }) {
  const { hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''))
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      }
    }
  }, [hash])

  return (
    <>
      <div id="hero"><Hero /></div>
      <div id="demo"><ProductDemo /></div>
      <div id="metrics"><LiveMetrics /></div>
      <div id="terminal"><FaceRecognitionShowcase /></div>
      <div id="features"><Features /></div>
      <div id="how-it-works"><HowItWorks /></div>
      <div id="security"><SecurityReliability /></div>
      <div id="pricing"><Pricing onSelectPlan={handleSelectPlan} /></div>
      <div id="faq"><FAQ /></div>
      <div id="contact"><ContactSection /></div>
    </>
  )
}

function AppContent() {
  const location = useLocation()
  const [paymentModal, setPaymentModal] = useState({
    isOpen: false,
    planName: '',
    price: 0,
    billing: 'monthly',
    isTrial: false
  })

  const { playSound } = useSoundEffect()
  
  useEffect(() => {
    const handleGlobalClick = (e) => {
      const target = e.target.closest('button, a, [role="button"]')
      if (!target) return

      const manualSound = target.getAttribute('data-haptic')
      if (manualSound) {
        playSound(manualSound)
        return
      }

      const text = target.textContent?.toLowerCase() || ''
      const isNav = target.tagName === 'A' || target.closest('nav')
      const isDestructive = text.includes('logout') || text.includes('delete') || text.includes('remove')
      const isSuccess = text.includes('save') || text.includes('success') || text.includes('checkout') || text.includes('pay')

      if (isDestructive) {
        playSound('warning')
      } else if (isSuccess) {
        playSound('success')
      } else if (isNav) {
        playSound('nav')
      } else {
        playSound('click')
      }
    }
    window.addEventListener('click', handleGlobalClick)
    return () => window.removeEventListener('click', handleGlobalClick)
  }, [playSound])

  const handleSelectPlan = (plan, price, billing, isTrial = false) => {
    setPaymentModal({
      isOpen: true,
      planName: plan,
      price,
      billing,
      isTrial
    })
  }

  const handleClosePayment = () => {
    setPaymentModal(prev => ({ ...prev, isOpen: false }))
  }

  const isPortal = location.pathname.startsWith('/portal')

  return (
    <>
      <ScrollToTop />
      {!isPortal && (
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      )}
      <Toaster 
        position="bottom-right"
        toastOptions={{
          className: 'glass-card text-theme-primary font-inter border-theme',
          style: {
            background: 'var(--surface-bright)',
            color: 'var(--ink)',
            boxShadow: 'var(--nm-out)',
          },
        }}
      />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
            <Route path="/portal/*" element={<AttendancePortal />} />
            <Route element={
              <Layout handleSelectPlan={handleSelectPlan}>
                <Outlet />
                {paymentModal.isOpen && (
                  <Suspense fallback={null}>
                    <PaymentModal
                      isOpen={paymentModal.isOpen}
                      onClose={handleClosePayment}
                      planName={paymentModal.planName}
                      price={paymentModal.price}
                      billing={paymentModal.billing}
                      isTrial={paymentModal.isTrial}
                    />
                  </Suspense>
                )}
              </Layout>
            }>
              <Route path="/" element={<HomePage handleSelectPlan={handleSelectPlan} />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              
              {/* Footer Pages */}
              <Route path="/features" element={<DynamicFooterPage title="Features" />} />
              <Route path="/pricing" element={<DynamicFooterPage title="Pricing" />} />
              <Route path="/integrations" element={<DynamicFooterPage title="Integrations" />} />
              <Route path="/changelog" element={<DynamicFooterPage title="Changelog" />} />
              <Route path="/docs" element={<DynamicFooterPage title="Documentation" />} />
              <Route path="/documentation" element={<DynamicFooterPage title="Documentation" />} />
              
              <Route path="/about" element={<DynamicFooterPage title="About Us" />} />
              <Route path="/careers" element={<DynamicFooterPage title="Careers" />} />
              <Route path="/blog" element={<DynamicFooterPage title="Blog" />} />
              <Route path="/press" element={<DynamicFooterPage title="Press Kit" />} />
              <Route path="/contact" element={<DynamicFooterPage title="Contact Us" />} />
              
              <Route path="/help" element={<DynamicFooterPage title="Help Center" />} />
              <Route path="/community" element={<DynamicFooterPage title="Community" />} />
              <Route path="/api-reference" element={<DynamicFooterPage title="API Reference" />} />
              <Route path="/status" element={<DynamicFooterPage title="Status Page" />} />
              <Route path="/partners" element={<DynamicFooterPage title="Partners" />} />
              
              <Route path="/privacy" element={<DynamicFooterPage title="Privacy Policy" />} />
              <Route path="/terms" element={<DynamicFooterPage title="Terms of Service" />} />
              <Route path="/cookies" element={<DynamicFooterPage title="Cookie Policy" />} />
              <Route path="/gdpr" element={<DynamicFooterPage title="GDPR Compliance" />} />
              <Route path="/security" element={<DynamicFooterPage title="Security" />} />

              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminFinancials />} />
                <Route path="overview" element={<AdminFinancials />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="cms" element={<AdminCMS />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
      </Suspense>
    </>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <BrowserRouter>
          <AppWithLocation />
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  )
}

function AppWithLocation() {
  const location = useLocation()
  const isPortal = location.pathname.startsWith('/portal')
  return (
    <>
      {!isPortal && <HolographicHUD />}
      <AppContent />
    </>
  )
}
