import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import CommandPalette from './components/ui/CommandPalette'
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
import PaymentModal from './components/PaymentModal'
import StaticPage from './components/pages/StaticPage'
import DynamicFooterPage from './components/pages/DynamicFooterPage'
import Login from './components/pages/Login'
import Register from './components/pages/Register'
import Dashboard from './components/pages/Dashboard'
import AdminLayout from './components/admin/AdminLayout'
import AdminUsers from './components/admin/AdminUsers'
import AdminFinancials from './components/admin/AdminFinancials'
import AdminSettings from './components/admin/AdminSettings'
import AdminCMS from './components/admin/AdminCMS'
import AttendancePortal from './components/portal/AttendancePortal'
import { useSoundEffect } from './hooks/useSoundEffect'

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
      <div id="metrics"><LiveMetrics /></div>
      <div id="features"><Features /></div>
      <div id="terminal"><FaceRecognitionShowcase /></div>
      <div id="demo"><ProductDemo /></div>
      <div id="how-it-works"><HowItWorks /></div>
      <div id="security"><SecurityReliability /></div>
      <div id="pricing"><Pricing onSelectPlan={handleSelectPlan} /></div>
      <div id="contact"><ContactSection /></div>
      <div id="faq"><FAQ /></div>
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
      {!isPortal && <CommandPalette />}
      <Toaster 
        position="bottom-right"
        toastOptions={{
          className: 'glass-card text-theme-primary font-outfit border-white/10',
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            backdropFilter: 'blur(16px)',
          },
        }}
      />
      <Routes>
          <Route path="/portal/*" element={<AttendancePortal />} />
          <Route element={
            <Layout handleSelectPlan={handleSelectPlan}>
              <Outlet />
              <PaymentModal
                isOpen={paymentModal.isOpen}
                onClose={handleClosePayment}
                planName={paymentModal.planName}
                price={paymentModal.price}
                billing={paymentModal.billing}
                isTrial={paymentModal.isTrial}
              />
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
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppWithLocation />
      </BrowserRouter>
    </ThemeProvider>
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
