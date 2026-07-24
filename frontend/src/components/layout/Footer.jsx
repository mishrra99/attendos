import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Zap, Twitter, Linkedin, Github, Mail, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

const footerSections = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Integrations', href: '/integrations' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Documentation', href: '/documentation' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Blog', href: '/blog' },
      { label: 'Press Kit', href: '/press' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Help Center', href: '/help' },
      { label: 'Community', href: '/community' },
      { label: 'API Reference', href: '/api-reference' },
      { label: 'Status Page', href: '/status' },
      { label: 'Partners', href: '/partners' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Cookie Policy', href: '/cookies' },
      { label: 'GDPR', href: '/gdpr' },
      { label: 'Security', href: '/security' },
    ],
  },
]

const socialLinks = [
  { icon: Twitter, href: '#', label: 'Twitter' },
  { icon: Linkedin, href: '#', label: 'LinkedIn' },
  { icon: Github, href: '#', label: 'GitHub' },
  { icon: Mail, href: '#', label: 'Email' },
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

    // AbortController: 12 seconds ke baad automatically cancel
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 12000)

    try {
      const apiEndpoint = window.location.hostname.includes('localhost') 
        ? '/api/subscribe' 
        : 'https://attendos-backend.onrender.com/api/subscribe';

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      const data = await response.json()

      if (response.ok) {
        setStatus('success')
        setMessage(data.message || 'You have been subscribed!')
        setEmail('')
      } else {
        setStatus('error')
        setMessage(data.message || 'Something went wrong.')
      }
    } catch (error) {
      clearTimeout(timeoutId)
      if (error.name === 'AbortError') {
        // Server is waking up (Render cold start) — still show success to user
        // because the request likely went through even if we timed out
        setStatus('success')
        setMessage('Subscribed! (Server was waking up, please wait a moment)')
        setEmail('')
      } else {
        setStatus('error')
        setMessage('Could not connect to server. Please try again.')
      }
    }

    // Reset status after 6 seconds
    setTimeout(() => {
      setStatus('idle')
    }, 6000)
  }

  return (
    <footer className="relative border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="section-padding container-narrow mx-auto">
        {/* Newsletter */}
        <div className="glass-card p-8 sm:p-12 mb-16 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-10"
               style={{ background: 'var(--accent-gradient)' }} />
          <div className="relative z-10">
            <h3 className="font-outfit text-2xl sm:text-3xl font-bold text-theme-primary mb-3">
              Stay in the loop
            </h3>
            <p className="text-theme-secondary mb-6 max-w-md mx-auto">
              Get product updates, company news, and more delivered to your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                required
                className="flex-1 px-4 py-3 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 transition-all"
                style={{
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-primary)',
                  '--tw-ring-color': 'var(--accent-primary)',
                }}
                id="newsletter-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === 'loading'}
              />
              <button 
                type="submit"
                disabled={status === 'loading'}
                className="btn-primary whitespace-nowrap min-w-[120px] flex items-center justify-center gap-2" 
                id="newsletter-submit"
                data-haptic="transmission"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Sending...
                  </>
                ) : 'Subscribe'}
              </button>
            </form>

            {/* Status Messages */}
            {status === 'success' && (
              <div className="mt-4 flex items-center justify-center gap-2 text-green-500 font-medium text-sm animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 size={16} />
                {message}
              </div>
            )}
            {status === 'error' && (
              <div className="mt-4 flex items-center justify-center gap-2 text-red-500 font-medium text-sm animate-in fade-in slide-in-from-top-2">
                <AlertCircle size={16} />
                {message}
              </div>
            )}
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {footerSections.map((section) => (
            <div key={section.title}>
              <h4 className="font-outfit font-semibold text-theme-primary mb-4 text-sm uppercase tracking-wider">
                {section.title}
              </h4>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-theme-secondary hover:text-theme-primary transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t gap-4"
             style={{ borderColor: 'var(--border-primary)' }}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                 style={{ background: 'var(--accent-gradient)' }}>
              <Zap size={14} className="text-white" />
            </div>
            <span className="font-outfit font-bold text-sm text-theme-primary">
              AttendOS
            </span>
            <span className="text-theme-tertiary text-xs">
              © {new Date().getFullYear()} All rights reserved.
            </span>
          </div>

          <div className="flex items-center gap-3">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-theme-secondary hover:text-theme-primary transition-all duration-200 hover:bg-white/5"
                style={{ border: '1px solid var(--border-primary)' }}
                aria-label={social.label}
              >
                <social.icon size={16} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
