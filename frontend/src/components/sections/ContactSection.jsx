import { useState } from 'react'
import { motion } from 'framer-motion'
import { Mail, MessageSquare, Send, CheckCircle2, Clock, MapPin, Sparkles, AlertCircle, Loader2 } from 'lucide-react'

export default function ContactSection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: '',
  })
  const [status, setStatus] = useState('idle') // idle, loading, success, error
  const [statusMessage, setStatusMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.email || !formData.message) return

    setStatus('loading')
    setStatusMessage('')

    try {
      const isLocal = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1')
      const apiUrl = isLocal ? '/api/cms/contact' : 'https://attendos-backend.onrender.com/api/cms/contact'

      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        setStatus('success')
        setStatusMessage(data.message || 'Thank you! Your message has been routed to our team.')
        setFormData({ name: '', email: '', subject: 'General Inquiry', message: '' })
      } else {
        setStatus('error')
        setStatusMessage(data.message || 'Could not send message. Please try again.')
      }
    } catch (err) {
      setStatus('error')
      setStatusMessage('Network connection failed. Please email us directly at shreymishra084@gmail.com')
    }

    setTimeout(() => {
      setStatus('idle')
    }, 8000)
  }

  return (
    <section className="section-padding relative overflow-hidden bg-theme-secondary/20" id="contact">
      {/* Background Ambient Glow */}
      <div className="ambient-glow bg-cyan-500/10 top-1/2 left-[-10%]" />
      <div className="ambient-glow bg-indigo-500/10 bottom-[-5%] right-[-10%]" />

      <div className="container-narrow mx-auto relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Contact Info */}
          <div className="lg:col-span-5 text-left">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
              Get in Touch
            </span>
            <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-6 tracking-tight">
              Have questions? <br />
              <span className="gradient-text">Let's talk.</span>
            </h2>
            <p className="text-theme-secondary text-base leading-relaxed mb-8">
              Whether you need assistance sizing a deployment, require custom hardware integration, or want to schedule a technical walkthrough — our engineering team is here to assist.
            </p>

            <div className="space-y-4">
              <div className="glass-card p-4 rounded-xl border border-theme flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center flex-shrink-0">
                  <Mail size={18} />
                </div>
                <div>
                  <div className="text-xs text-theme-tertiary">Direct Email</div>
                  <a href="mailto:shreymishra084@gmail.com" className="text-sm font-semibold text-theme-primary hover:text-cyan-400 transition-colors">
                    shreymishra084@gmail.com
                  </a>
                </div>
              </div>

              <div className="glass-card p-4 rounded-xl border border-theme flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <div className="text-xs text-theme-tertiary">Support Hours</div>
                  <div className="text-sm font-semibold text-theme-primary">
                    Monday – Friday, 9:00 AM – 6:00 PM IST
                  </div>
                </div>
              </div>

              <div className="glass-card p-4 rounded-xl border border-theme flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <Sparkles size={18} />
                </div>
                <div>
                  <div className="text-xs text-theme-tertiary">Response Time</div>
                  <div className="text-sm font-semibold text-theme-primary">
                    Average response within 2 business hours
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="glass-card p-6 sm:p-8 rounded-2xl border border-theme shadow-2xl">
              <h3 className="font-outfit text-xl font-bold text-theme-primary mb-2">
                Send a Message to Support
              </h3>
              <p className="text-xs text-theme-secondary mb-6">
                Fill out the details below and our team will get back to you directly.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-theme-primary mb-1.5">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 transition-all bg-theme-primary border border-theme text-theme-primary focus:ring-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-theme-primary mb-1.5">
                      Business Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="name@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 transition-all bg-theme-primary border border-theme text-theme-primary focus:ring-cyan-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-theme-primary mb-1.5">
                    Inquiry Topic
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 transition-all bg-theme-primary border border-theme text-theme-primary focus:ring-cyan-400"
                  >
                    <option value="General Inquiry">General Product Inquiry</option>
                    <option value="Enterprise Sales">Enterprise Deployment & Pricing</option>
                    <option value="Technical Support">Technical Support & Integrations</option>
                    <option value="Security & Compliance">Security & Biometric Compliance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-theme-primary mb-1.5">
                    Your Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe your organization requirements, workforce size, or question..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 transition-all bg-theme-primary border border-theme text-theme-primary focus:ring-cyan-400 resize-none leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="btn-primary w-full py-3.5 text-xs font-bold shadow-xl shadow-cyan-500/25 justify-center"
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      <span>Send Direct Message</span>
                    </>
                  )}
                </button>

                {/* Status Banners */}
                {status === 'success' && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                    <CheckCircle2 size={16} className="flex-shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}
                {status === 'error' && (
                  <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle size={16} className="flex-shrink-0" />
                    <span>{statusMessage}</span>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
