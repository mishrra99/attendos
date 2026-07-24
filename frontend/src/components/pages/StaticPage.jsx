import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Zap, Sparkles, Shield, Rocket, Globe, Mail, FileText, 
  CheckCircle2, Server, Cpu, Lock, Users, Code, BookOpen, Search, 
  Copy, Check, ExternalLink, Briefcase, Heart, AlertTriangle, Send,
  Building, ChevronRight, HelpCircle, Terminal, RefreshCw, MessageSquare
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function StaticPage({ title }) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '', subject: 'General Query' });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFaq, setActiveFaq] = useState(null);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success('Code snippet copied to clipboard');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSubmitted(true);
    toast.success('Thank you! Your message has been sent to our support team.');
  };

  // Render specific content depending on the page title/route
  const renderPageContent = () => {
    switch (title) {
      case 'Privacy Policy':
        return (
          <div className="space-y-8 text-left">
            <div className="p-6 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <p className="text-sm font-semibold text-indigo-400">Effective Date: January 1, 2026 • Version 2.4</p>
              <p className="text-sm text-theme-secondary mt-1">AttendOS is committed to protecting your organizational data and individual privacy.</p>
            </div>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">1. Information We Collect</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                When you use AttendOS, we collect information required to deliver intelligent workforce management services. This includes company contact details, employee names, email addresses, department assignments, and biometric mathematical hashes used for face recognition verification.
              </p>
              <ul className="list-disc pl-5 text-sm text-theme-secondary space-y-2">
                <li><strong>Biometric Data:</strong> Face recognition data is stored exclusively as non-reversible mathematical vector embeddings (hashes). Original facial photos are processed locally and never stored unencrypted.</li>
                <li><strong>Log & Device Data:</strong> IP addresses, browser user-agents, hardware fingerprints (for hardware binding security), and clock-in timestamp telemetry.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">2. How We Use Information</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                We use collected information solely for verifying attendance, calculating shift hours, providing analytics dashboards, detecting fraudulent check-ins, and delivering system status alerts. We never sell or monetize user data to third parties.
              </p>
            </section>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">3. Security & Data Retention</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                All data in transit is encrypted using TLS 1.3, and data at rest is encrypted using AES-256 bit encryption. Customer data is retained for the duration of your active subscription and permanently deleted 30 days after account termination.
              </p>
            </section>
          </div>
        );

      case 'Terms of Service':
        return (
          <div className="space-y-8 text-left">
            <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-sm font-semibold text-indigo-400">Last Updated: January 2026</p>
              <p className="text-sm text-theme-secondary mt-1">Please read these Master Terms of Service carefully before subscribing to AttendOS.</p>
            </div>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">1. Acceptance of Terms</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                By creating an AttendOS account or purchasing a subscription plan (Starter, Pro, or Enterprise), you agree to be bound by these Terms of Service and all applicable data compliance laws.
              </p>
            </section>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">2. Service Level Agreement (SLA)</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                AttendOS guarantees a 99.9% uptime SLA for all Pro and Enterprise subscribers. In the event of unscheduled downtime exceeding 0.1% in a billing period, eligible accounts may request service credits.
              </p>
            </section>

            <section className="space-y-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">3. Plan Tier Limits & Usage</h3>
              <p className="text-theme-secondary text-sm leading-relaxed">
                Each subscription plan grants access to specific employee limits and feature tiers (e.g. 25 employees for Starter, 200 for Pro). Exceeding employee thresholds requires upgrading to the corresponding plan tier.
              </p>
            </section>
          </div>
        );

      case 'Cookie Policy':
        return (
          <div className="space-y-8 text-left">
            <p className="text-theme-secondary text-sm leading-relaxed">
              AttendOS uses essential session cookies and local storage tokens to maintain authenticated sessions and preserve UI preferences (such as Dark/Light theme selection).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-bold text-theme-primary mb-2 text-sm">Essential Cookies</h4>
                <p className="text-xs text-theme-secondary">Required for secure authentication JWT tokens, CSRF protection, and keeping your session logged in.</p>
              </div>
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <h4 className="font-bold text-theme-primary mb-2 text-sm">Preference Storage</h4>
                <p className="text-xs text-theme-secondary">Stores your preferred visual theme (dark or light mode) and sidebar state locally in your browser.</p>
              </div>
            </div>
          </div>
        );

      case 'GDPR Compliance':
      case 'GDPR':
        return (
          <div className="space-y-8 text-left">
            <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
              <h4 className="font-bold text-emerald-400 text-lg mb-1">EU GDPR & Data Protection Standard</h4>
              <p className="text-xs text-theme-secondary">AttendOS complies with European General Data Protection Regulation (GDPR) standards for all tenant accounts worldwide.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { title: 'Right to Access', desc: 'Admins and employees can export complete data records in JSON and CSV formats at any time.' },
                { title: 'Right to Erasure (Forgotten)', desc: 'Upon employee termination or account deletion, all associated biometric embeddings are permanently erased.' },
                { title: 'Data Processing Agreement', desc: 'Standard DPAs with EU Model Clauses are included in all Enterprise contracts.' },
                { title: 'Data Protection Officer', desc: 'Direct contact with our DPO team at dpo@attendos.io for data compliance inquiries.' },
              ].map((item, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/5">
                  <h4 className="font-bold text-theme-primary mb-2">{item.title}</h4>
                  <p className="text-xs text-theme-secondary leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Security':
        return (
          <div className="space-y-8 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: <Lock className="text-indigo-400" size={24} />, title: '256-Bit AES Encryption', detail: 'Data at rest and in transit' },
                { icon: <Server className="text-emerald-400" size={24} />, title: 'Hardware Binding', detail: 'Terminal fingerprint lock' },
                { icon: <Shield className="text-purple-400" size={24} />, title: 'SOC 2 Type II Aligned', detail: 'Audited cloud infrastructure' },
              ].map((card, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/10 text-center">
                  <div className="mx-auto w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-3">{card.icon}</div>
                  <h4 className="font-bold text-theme-primary text-sm">{card.title}</h4>
                  <p className="text-xs text-theme-tertiary mt-1">{card.detail}</p>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3">
              <h4 className="font-bold text-theme-primary text-base">Responsible Vulnerability Disclosure</h4>
              <p className="text-xs text-theme-secondary leading-relaxed">
                We take security bugs seriously. If you discover a potential vulnerability in AttendOS, please report it to security@attendos.io. We review reports within 24 hours.
              </p>
            </div>
          </div>
        );

      case 'About Us':
        return (
          <div className="space-y-10 text-left">
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-theme-primary font-outfit">Reimagining Workforce Intelligence</h3>
              <p className="text-theme-secondary text-base leading-relaxed">
                AttendOS was founded with a clear mission: replace slow, error-prone punch cards and manual spreadsheets with an automated, AI-driven workforce operating system.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { number: '2,500+', label: 'Active Organizations' },
                { number: '500k+', label: 'Daily Check-ins' },
                { number: '99.98%', label: 'System Uptime' },
                { number: '< 0.3s', label: 'AI Match Latency' },
              ].map((stat, i) => (
                <div key={i} className="p-5 rounded-2xl glass-card border border-white/10 text-center">
                  <div className="text-2xl font-extrabold text-indigo-400 font-outfit">{stat.number}</div>
                  <div className="text-xs text-theme-tertiary mt-1">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <h4 className="text-lg font-bold text-theme-primary font-outfit">Our Core Engineering Values</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                  <h5 className="font-bold text-theme-primary mb-1">Sub-Second Speed</h5>
                  <p className="text-xs text-theme-secondary">Facial recognition and check-in APIs process in under 300 milliseconds.</p>
                </div>
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                  <h5 className="font-bold text-theme-primary mb-1">Zero Trust Security</h5>
                  <p className="text-xs text-theme-secondary">Hardware bound terminal access and hardware encrypted password credentials.</p>
                </div>
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                  <h5 className="font-bold text-theme-primary mb-1">Developer First</h5>
                  <p className="text-xs text-theme-secondary">Clean REST APIs, webhooks, and predictable JSON payloads for all tenants.</p>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Careers':
        return (
          <div className="space-y-8 text-left">
            <div>
              <h3 className="text-2xl font-bold text-theme-primary font-outfit mb-2">Build the Future of HR Tech</h3>
              <p className="text-theme-secondary text-sm">We are a fast-growing, remote-first team building state-of-the-art attendance automation.</p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {[
                { role: 'Senior Full-Stack Engineer (React & Node.js)', type: 'Full-Time • Remote', dept: 'Engineering' },
                { role: 'AI Computer Vision Specialist (PyTorch / ONNX)', type: 'Full-Time • Remote', dept: 'AI Lab' },
                { role: 'Product Marketing Manager', type: 'Full-Time • Remote / Hybrid', dept: 'Growth' },
                { role: 'Customer Success Specialist (Enterprise)', type: 'Full-Time • Remote', dept: 'Operations' },
              ].map((job, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-500/30 transition-all">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 mb-2 inline-block">{job.dept}</span>
                    <h4 className="font-bold text-theme-primary text-base">{job.role}</h4>
                    <p className="text-xs text-theme-tertiary mt-1">{job.type}</p>
                  </div>
                  <button 
                    onClick={() => toast.success(`Application form opened for ${job.role}`)} 
                    className="btn-primary text-xs whitespace-nowrap"
                  >
                    Apply Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Blog':
        return (
          <div className="space-y-8 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { title: 'How AI Face Recognition Replaces Legacy Punch Cards', date: 'Jan 20, 2026', readTime: '5 min read', desc: 'Discover how computer vision models reduce buddy punching and cut attendance processing time by 90%.' },
                { title: 'Scaling Attendance Data Pipelines for 100,000+ Workers', date: 'Jan 12, 2026', readTime: '8 min read', desc: 'An engineering deep dive into real-time PostgreSQL database indexing and WebSocket updates.' },
                { title: 'Hardware Binding Security: Protecting Admin Terminals', date: 'Jan 05, 2026', readTime: '4 min read', desc: 'Why hardware-verified terminal fingerprinting is critical for enterprise access control.' },
                { title: '5 HR Metrics Every Executive Should Track in 2026', date: 'Dec 28, 2025', readTime: '6 min read', desc: 'From attendance velocity to shift absenteeism rates, here are the key operational signals.' },
              ].map((article, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/10 flex flex-col justify-between hover:border-indigo-500/30 transition-all group">
                  <div>
                    <div className="flex items-center gap-3 text-xs text-theme-tertiary mb-3">
                      <span>{article.date}</span>
                      <span>•</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h4 className="font-bold text-theme-primary text-base mb-2 group-hover:text-indigo-400 transition-colors">{article.title}</h4>
                    <p className="text-xs text-theme-secondary leading-relaxed">{article.desc}</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/5 text-xs font-semibold text-indigo-400 flex items-center gap-1">
                    Read Article <ChevronRight size={14} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Press Kit':
        return (
          <div className="space-y-8 text-left">
            <p className="text-theme-secondary text-sm">Download official AttendOS logos, brand guidelines, and media assets for publications.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl glass-card border border-white/10">
                <h4 className="font-bold text-theme-primary mb-2">Logo Pack (PNG, SVG, EPS)</h4>
                <p className="text-xs text-theme-tertiary mb-4">Includes high-resolution light and dark logo variations.</p>
                <button onClick={() => toast.success('Brand Assets package download started')} className="btn-secondary text-xs w-full">Download Logo Assets</button>
              </div>
              <div className="p-6 rounded-2xl glass-card border border-white/10">
                <h4 className="font-bold text-theme-primary mb-2">Brand Palette & Guidelines</h4>
                <p className="text-xs text-theme-tertiary mb-4">Official hex codes (#6366F1 Indigo, #0F172A Slate) and typography guidelines.</p>
                <button onClick={() => toast.success('Brand Guidelines PDF downloaded')} className="btn-secondary text-xs w-full">Download Guidelines</button>
              </div>
            </div>
          </div>
        );

      case 'Contact Us':
      case 'Contact':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-theme-primary font-outfit">Get in Touch with Our Team</h3>
              <p className="text-theme-secondary text-sm">Have a question about AttendOS or need custom Enterprise deployment? We are here to help.</p>

              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
                  <Mail className="text-indigo-400" size={20} />
                  <div>
                    <p className="text-xs text-theme-tertiary">Support Email</p>
                    <p className="text-sm font-bold text-theme-primary">support@attendos.io</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
                  <Building className="text-emerald-400" size={20} />
                  <div>
                    <p className="text-xs text-theme-tertiary">Sales & Enterprise</p>
                    <p className="text-sm font-bold text-theme-primary">sales@attendos.io</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-white/10">
              {contactSubmitted ? (
                <div className="py-12 text-center space-y-3">
                  <CheckCircle2 className="mx-auto text-emerald-400" size={48} />
                  <h4 className="font-bold text-theme-primary text-xl">Message Sent!</h4>
                  <p className="text-xs text-theme-secondary">Our customer success team will respond within 2 business hours.</p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Your Name</label>
                    <input 
                      type="text" required 
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
                      value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Work Email</label>
                    <input 
                      type="email" required 
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
                      value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Message</label>
                    <textarea 
                      rows={4} required 
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
                      value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                    <Send size={16} />
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        );

      case 'Help Center':
        return (
          <div className="space-y-8 text-left">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={20} />
              <input 
                type="text"
                placeholder="Search knowledge base articles & FAQs..."
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-theme-primary outline-none focus:border-indigo-500"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-theme-primary text-lg">Frequently Asked Questions</h4>
              {[
                { q: 'How do I setup AI Face Recognition for check-ins?', a: 'Navigate to your Admin Portal > Employee Enrollment, click "Add Face Profile" and capture 3 quick camera angles for the employee.' },
                { q: 'What happens if an employee loses device access?', a: 'Admins can click "Reset Device Binding" in the Admin Portal under User Management to allow the employee to log in on a new device.' },
                { q: 'How does the Starter vs Pro plan limit work?', a: 'Starter plan supports up to 25 active employees. Pro plan supports up to 200 employees with full AI face recognition.' },
                { q: 'Can I export attendance logs for payroll processing?', a: 'Yes! Navigate to Attendance Portal > Export Reports to generate CSV or PDF summary reports.' },
              ].map((faq, i) => (
                <div key={i} className="p-5 rounded-2xl glass-card border border-white/10 cursor-pointer" onClick={() => setActiveFaq(activeFaq === i ? null : i)}>
                  <div className="flex justify-between items-center font-bold text-theme-primary text-sm">
                    <span>{faq.q}</span>
                    <span className="text-indigo-400">{activeFaq === i ? '-' : '+'}</span>
                  </div>
                  {activeFaq === i && (
                    <p className="mt-3 text-xs text-theme-secondary leading-relaxed pt-3 border-t border-white/5">{faq.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case 'Community':
        return (
          <div className="space-y-8 text-left">
            <p className="text-theme-secondary text-sm">Join over 10,000+ HR tech engineers and workforce leaders in the official AttendOS community.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="p-6 rounded-2xl glass-card border border-white/10 text-center block hover:border-indigo-500 transition-all">
                <Code className="mx-auto text-indigo-400 mb-3" size={32} />
                <h4 className="font-bold text-theme-primary text-sm">GitHub Discussions</h4>
                <p className="text-xs text-theme-tertiary mt-1">Open-source SDKs & feature requests</p>
              </a>
              <a href="#" onClick={(e) => { e.preventDefault(); toast.success('Joining AttendOS Discord server...'); }} className="p-6 rounded-2xl glass-card border border-white/10 text-center block hover:border-indigo-500 transition-all">
                <MessageSquare className="mx-auto text-emerald-400 mb-3" size={32} />
                <h4 className="font-bold text-theme-primary text-sm">Discord Server</h4>
                <p className="text-xs text-theme-tertiary mt-1">Real-time support & discussions</p>
              </a>
              <a href="#" onClick={(e) => { e.preventDefault(); toast.success('Redirecting to Webinars schedule'); }} className="p-6 rounded-2xl glass-card border border-white/10 text-center block hover:border-indigo-500 transition-all">
                <Users className="mx-auto text-purple-400 mb-3" size={32} />
                <h4 className="font-bold text-theme-primary text-sm">Monthly Webinars</h4>
                <p className="text-xs text-theme-tertiary mt-1">Live Q&A with core engineers</p>
              </a>
            </div>
          </div>
        );

      case 'API Reference':
        return (
          <div className="space-y-8 text-left">
            <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
              <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider">REST API v1.0 • Bearer JWT Auth</p>
              <p className="text-xs text-theme-secondary mt-1">Integrate attendance logging and employee sync directly into your custom ERP or HRMS software.</p>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-theme-primary text-sm font-mono">POST /api/portal/attendance/checkin</h4>
                <button onClick={() => handleCopy(`curl -X POST https://attendos.io/api/portal/attendance/checkin \\
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \\
  -H "Content-Type: application/json" \\
  -d '{"employeeId": "EMP101", "checkIn": "09:00"}'`)} className="btn-secondary text-xs flex items-center gap-1.5">
                  {copiedCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  Copy cURL
                </button>
              </div>

              <pre className="p-5 rounded-2xl bg-slate-950 border border-white/10 text-xs font-mono text-indigo-300 overflow-x-auto">
{`// Sample Response Payload (200 OK)
{
  "success": true,
  "data": {
    "id": "att_9x2k7a1",
    "employeeId": "EMP101",
    "employeeName": "Sarah Chen",
    "status": "Present",
    "checkIn": "09:00",
    "timestamp": "2026-07-24T09:00:00.000Z"
  }
}`}
              </pre>
            </div>
          </div>
        );

      case 'Status Page':
        return (
          <div className="space-y-8 text-left">
            <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                <div>
                  <h4 className="font-bold text-emerald-400 text-base">All Systems Operational</h4>
                  <p className="text-xs text-theme-secondary">Global uptime: 99.98% over the past 90 days.</p>
                </div>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-500/20 px-3 py-1 rounded-full font-bold">100% HEALTH</span>
            </div>

            <div className="space-y-3">
              {[
                { service: 'Authentication & JWT Gateways', status: 'Operational', latency: '42ms' },
                { service: 'AI Face Vision Inference Engine', status: 'Operational', latency: '128ms' },
                { service: 'PostgreSQL Primary Cluster', status: 'Operational', latency: '18ms' },
                { service: 'Webhook & Notification Dispatcher', status: 'Operational', latency: '65ms' },
              ].map((sys, i) => (
                <div key={i} className="p-4 rounded-xl glass-card border border-white/5 flex items-center justify-between text-xs">
                  <span className="font-bold text-theme-primary">{sys.service}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-theme-tertiary font-mono">{sys.latency}</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 size={14} /> {sys.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Partners':
        return (
          <div className="space-y-8 text-left">
            <div>
              <h3 className="text-2xl font-bold text-theme-primary font-outfit mb-2">Grow with the AttendOS Partner Network</h3>
              <p className="text-theme-secondary text-sm">Empower your clients with state-of-the-art attendance automation while earning revenue share.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl glass-card border border-white/10 space-y-3">
                <h4 className="font-bold text-theme-primary text-base">System Integrators</h4>
                <p className="text-xs text-theme-secondary">Integrate AttendOS biometric hardware and APIs into enterprise client environments with custom revenue share.</p>
                <button onClick={() => toast.success('Partner application form opened')} className="btn-primary text-xs w-full">Join as Integrator</button>
              </div>
              <div className="p-6 rounded-2xl glass-card border border-white/10 space-y-3">
                <h4 className="font-bold text-theme-primary text-base">Reseller Partners</h4>
                <p className="text-xs text-theme-secondary">Bundle AttendOS subscriptions with your existing HR consulting or software solutions.</p>
                <button onClick={() => toast.success('Partner application form opened')} className="btn-secondary text-xs w-full">Join as Reseller</button>
              </div>
            </div>
          </div>
        );

      case 'Integrations':
        return (
          <div className="space-y-8 text-left">
            <p className="text-theme-secondary text-sm">Connect AttendOS effortlessly with the tools your team already uses every day.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { name: 'Slack Integration', desc: 'Instant shift check-in notifications and daily attendance summaries directly in Slack channels.' },
                { name: 'WhatsApp Business API', desc: 'Automated leave requests and attendance alerts sent to employee WhatsApp numbers.' },
                { name: 'Zapier & Make', desc: 'Connect attendance triggers to over 5,000+ cloud apps with zero-code webhooks.' },
                { name: 'Razorpay Payroll', desc: 'Automated monthly working hours and attendance data sync for instant salary processing.' },
                { name: 'Google Workspace', desc: 'Single Sign-On (SSO) and Google Calendar sync for approved employee leaves.' },
                { name: 'Biometric Terminals', desc: 'Direct TCP/IP hardware integration with ZK-Teco, ESSL, and Matrix biometric readers.' },
              ].map((item, i) => (
                <div key={i} className="p-5 rounded-2xl glass-card border border-white/10 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-theme-primary text-sm mb-2">{item.name}</h4>
                    <p className="text-xs text-theme-secondary leading-relaxed">{item.desc}</p>
                  </div>
                  <button onClick={() => toast.success(`${item.name} integration guide loaded`)} className="mt-4 btn-secondary text-xs w-full">Connect</button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Changelog':
        return (
          <div className="space-y-8 text-left">
            <div className="space-y-6">
              {[
                { ver: 'v2.4.0', date: 'January 24, 2026', highlights: ['Mobile Responsive Navigation Sidebar Drawer with slide-out animation', 'Direct Header Quick Login & Logout Access across landing pages', 'Real-time WebSocket connection stability enhancements'] },
                { ver: 'v2.3.0', date: 'January 10, 2026', highlights: ['New Financial Intelligence Gantt timeline for revenue analytics', 'Hardware Lock Terminal Fingerprinting for password decryption security', 'Subscription lifecycle tracking (Active, Trial, Expired, Cancelled)'] },
                { ver: 'v2.1.0', date: 'December 20, 2025', highlights: ['AI Computer Vision Model upgrade reducing face match latency to < 300ms', 'Multi-tenant database isolation for enterprise portal users'] },
              ].map((log, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-indigo-400 font-mono">{log.ver}</span>
                    <span className="text-xs text-theme-tertiary">{log.date}</span>
                  </div>
                  <ul className="list-disc pl-5 text-xs text-theme-secondary space-y-1.5">
                    {log.highlights.map((h, idx) => <li key={idx}>{h}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Documentation':
      case 'Docs':
        return (
          <div className="space-y-8 text-left">
            <p className="text-theme-secondary text-sm">Everything you need to set up, deploy, and master AttendOS in your organization.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: 'Step 1: Admin Account Setup', desc: 'Creating your tenant workspace, setting up organization name, and configuring shift timings.' },
                { title: 'Step 2: Employee Enrollment', desc: 'Adding employee records manually or via CSV import, and assigning initial passwords.' },
                { title: 'Step 3: Biometric & AI Calibration', desc: 'Configuring camera feeds, face enrollment embeddings, and device hardware binding.' },
                { title: 'Step 4: Automated Payroll Export', desc: 'Setting up shift rules, late check-in penalties, and exporting monthly report sheets.' },
              ].map((doc, i) => (
                <div key={i} className="p-6 rounded-2xl glass-card border border-white/10 hover:border-indigo-500/30 transition-all">
                  <h4 className="font-bold text-theme-primary text-base mb-2">{doc.title}</h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mb-4">{doc.desc}</p>
                  <button onClick={() => toast.success(`Opening documentation guide: ${doc.title}`)} className="text-xs font-semibold text-indigo-400 flex items-center gap-1">Read Guide <ChevronRight size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return (
          <div className="space-y-4 text-theme-secondary text-lg mb-10 leading-relaxed">
            <p>
              Welcome to the official <strong>{title}</strong> section of AttendOS.
            </p>
            <p className="text-base opacity-80">
              For any urgent assistance or customized requests, please contact our support team at support@attendos.io.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="section-padding container-narrow mx-auto min-h-[70vh] flex flex-col justify-center py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-card p-6 sm:p-12 relative overflow-hidden max-w-4xl mx-auto w-full"
      >
        <div className="absolute inset-0 opacity-5"
             style={{ background: 'var(--accent-gradient)' }} />
        
        <div className="relative z-10 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg"
                   style={{ background: 'var(--accent-gradient)' }}>
                <Zap size={24} />
              </div>
              <div>
                <h1 className="font-outfit text-2xl sm:text-3xl font-bold text-theme-primary">
                  {title}
                </h1>
                <p className="text-xs text-theme-tertiary mt-0.5">AttendOS Knowledge & Information Center</p>
              </div>
            </div>

            <Link to="/" className="btn-secondary text-xs flex items-center gap-2">
              <ArrowLeft size={16} />
              Back to Home
            </Link>
          </div>

          {/* Dynamic Content */}
          {renderPageContent()}

          {/* Page Footer Navigation */}
          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-theme-tertiary">
            <span>© {new Date().getFullYear()} AttendOS Enterprise. All rights reserved.</span>
            <div className="flex gap-4 font-medium text-indigo-400">
              <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
              <Link to="/terms" className="hover:underline">Terms of Service</Link>
              <Link to="/contact" className="hover:underline">Support</Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
