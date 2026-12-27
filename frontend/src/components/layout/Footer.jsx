import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Twitter, Linkedin, Github, Mail, Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'
import Logo from '../ui/Logo'

const footerSections = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/#features' },
      { label: 'Pricing', href: '/#pricing' },
      { label: 'Biometrics', href: '/#terminal' },
      { label: 'Analytics Demo', href: '/#demo' },
      { label: 'Security SLA', href: '/#security' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About AttendOS', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Blog & Updates', href: '/blog' },
      { label: 'Contact Support', href: '/#contact' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Help Center', href: '/help' },
      { label: 'FAQ', href: '/#faq' },
      { label: 'API Telemetry', href: '/#metrics' },
      { label: 'System Status', href: '/status' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Cookie Policy', href: '/cookies' },
      { label: 'Security Whitepaper', href: '/security' },
    ],
  },
]

const socialLinks = [
  { icon: Twitter, href: 'https://twitter.com/attendos_io', label: 'Twitter' },
  { icon: Linkedin, href: 'https://linkedin.com/company/attendos', label: 'LinkedIn' },
  { icon: Github, href: 'https://github.com/mishrra99', label: 'GitHub' },
  { icon: Mail, href: 'mailto:shreymishra084@gmail.com', label: 'Email' },
]

export default function Footer() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle, loading, success, error
  const [message, setMessage] = useState('')
  const location = useLocation()

  // Do not render the public footer on admin pages
  if (location.pathname.startsWith('/admin')) {
    return null
  }

  const handleSubscribe = async (e) => {
    e.preventDefault()
    if (!email) return

    setStatus('loading')
    setMessage('')

    try {
      const isLocal = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1')
      const apiEndpoint = isLocal ? '/api/subscribe' : 'https://attendos-backend.onrender.com/api/subscribe'

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setStatus('success')
        setMessage(data.message || 'You have been subscribed to AttendOS updates!')
        setEmail('')
      } else {
        setStatus('error')
        setMessage(data.message || 'Something went wrong. Please check your email address.')
      }
    } catch (error) {
      setStatus('error')
      setMessage('Could not connect to server. Please try again.')
    }

    // Reset status message after 6 seconds
    setTimeout(() => {
      setStatus('idle')
    }, 6000)
  }

  return (
    <footer className="relative border-t border-theme bg-theme-secondary/60 pt-16 pb-12 overflow-hidden">
      <div className="container-narrow mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Newsletter Box */}
        <div className="dark-panel p-8 sm:p-12 mb-16 relative overflow-hidden text-center">
          <div className="max-w-xl mx-auto relative z-10">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-mono font-medium uppercase tracking-wider mb-3 bg-white/10 border border-white/15 text-[#f49b7d]">
              AttendOS Dispatch
            </span>
            <h3 className="font-outfit text-2xl sm:text-3xl font-semibold text-[#f4f1ea] mb-3">
              Stay ahead in workforce intelligence
            </h3>
            <p className="text-[#d6d0c5] text-xs sm:text-sm mb-6 leading-relaxed">
              Receive release notes, security advisories, and workforce optimization best practices. Zero spam, unsubscribe anytime.
            </p>

            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your work email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === 'loading'}
                className="flex-1 px-4 py-3 rounded-full text-xs font-medium focus:outline-none focus:ring-2 transition-all bg-white/10 border border-white/20 text-[#f4f1ea] placeholder:text-[#ada79c] focus:ring-[#e0714d]"
                id="newsletter-email"
              />
              <button 
                type="submit"
                disabled={status === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e0714d] text-[#191816] hover:bg-[#ea8360] text-xs font-semibold py-3 px-6 whitespace-nowrap transition-colors" 
                id="newsletter-submit"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Subscribing...</span>
                  </>
                ) : (
                  <>
                    <span>Subscribe</span>
                    <ArrowRight size={13} />
                  </>
                )}
              </button>
            </form>

            {/* Status Messages */}
            {status === 'success' && (
              <div className="mt-4 flex items-center justify-center gap-2 text-emerald-400 font-semibold text-xs animate-in fade-in">
                <CheckCircle2 size={16} />
                <span>{message}</span>
              </div>
            )}
            {status === 'error' && (
              <div className="mt-4 flex items-center justify-center gap-2 text-red-400 font-semibold text-xs animate-in fade-in">
                <AlertCircle size={16} />
                <span>{message}</span>
              </div>
            )}
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {footerSections.map((section) => (
            <div key={section.title}>
              <h4 className="font-outfit font-semibold text-theme-primary mb-4 text-xs uppercase tracking-wider">
                {section.title}
              </h4>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-xs text-theme-secondary hover:text-[var(--accent-ink)] transition-colors duration-200"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-theme gap-4">
          <div className="flex items-center gap-3">
            <Logo size="small" />
            <span className="text-theme-tertiary text-xs">
              © {new Date().getFullYear()} AttendOS Technologies Inc. All rights reserved.
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[var(--surface)] border border-theme flex items-center justify-center text-theme-secondary hover:text-[var(--accent)] transition-all"
                style={{ boxShadow: 'var(--nm-out-sm)' }}
                aria-label={social.label}
              >
                <social.icon size={15} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
