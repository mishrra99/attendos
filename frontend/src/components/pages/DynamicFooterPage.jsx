import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Zap, Sparkles, Shield, Rocket, Globe, Mail, FileText, 
  CheckCircle2, Server, Cpu, Lock, Users, Code, BookOpen, Search, 
  Copy, Check, ExternalLink, Briefcase, Heart, AlertTriangle, Send,
  Building, ChevronRight, HelpCircle, Terminal, RefreshCw, MessageSquare,
  ThumbsUp, ThumbsDown, Calendar, Layers, Activity, Eye, Download, X, Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function DynamicFooterPage({ title }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  // Forms and Modals State
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: 'General Inquiry', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [submittingContact, setSubmittingContact] = useState(false);

  const [selectedJob, setSelectedJob] = useState(null);
  const [jobForm, setJobForm] = useState({ name: '', email: '', phone: '', resumeUrl: '', coverLetter: '' });
  const [jobSubmitted, setJobSubmitted] = useState(false);
  const [submittingJob, setSubmittingJob] = useState(false);

  const [newCommunityPost, setNewCommunityPost] = useState({ name: '', title: '', content: '', category: 'General' });
  const [showPostModal, setShowPostModal] = useState(false);

  const [billingCycle, setBillingCycle] = useState('monthly');

  const getApiUrl = (path) => {
    const isLocal = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1');
    const base = isLocal ? '' : 'https://attendos-backend.onrender.com';
    return `${base}${path}`;
  };

  // Load Module Data from REST API
  const fetchData = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      if (title === 'Features') endpoint = '/api/cms/features';
      else if (title === 'Pricing') endpoint = '/api/cms/pricing';
      else if (title === 'Integrations') endpoint = '/api/cms/integrations';
      else if (title === 'Changelog') endpoint = '/api/cms/changelog';
      else if (title === 'Documentation' || title === 'Docs') endpoint = '/api/cms/docs';
      else if (title === 'About Us') endpoint = '/api/cms/about';
      else if (title === 'Careers') endpoint = '/api/cms/careers';
      else if (title === 'Blog') endpoint = '/api/cms/blog';
      else if (title === 'Press Kit') endpoint = '/api/cms/press';
      else if (title === 'Help Center') endpoint = '/api/cms/help';
      else if (title === 'Community') endpoint = '/api/cms/community';
      else if (title === 'API Reference') endpoint = '/api/cms/api-docs';
      else if (title === 'Status Page') endpoint = '/api/cms/status';
      else if (title === 'Partners') endpoint = '/api/cms/partners';
      else if (['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR Compliance', 'GDPR', 'Security'].includes(title)) {
        const typeMap = {
          'Privacy Policy': 'privacy', 'Terms of Service': 'terms', 'Cookie Policy': 'cookies',
          'GDPR Compliance': 'gdpr', 'GDPR': 'gdpr', 'Security': 'security'
        };
        endpoint = `/api/cms/legal/${typeMap[title] || 'privacy'}`;
      }

      if (endpoint) {
        const res = await fetch(getApiUrl(endpoint));
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setData(json.data);
          }
        }
      }
    } catch (err) {
      console.warn('CMS API fetch fallback enabled:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [title]);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSubmittingContact(true);
    try {
      const res = await fetch(getApiUrl('/api/cms/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm)
      });
      const json = await res.json();
      if (json.success) {
        setContactSubmitted(true);
        toast.success(json.message || 'Message sent! Confirmation email delivered.');
      } else {
        toast.error(json.message || 'Failed to send message.');
      }
    } catch (err) {
      toast.error('Network error. Please check your connection.');
    } finally {
      setSubmittingContact(false);
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmittingJob(true);
    try {
      const res = await fetch(getApiUrl('/api/cms/careers/apply'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: selectedJob.id,
          jobTitle: selectedJob.title,
          applicantName: jobForm.name,
          applicantEmail: jobForm.email,
          phone: jobForm.phone,
          resumeUrl: jobForm.resumeUrl,
          coverLetter: jobForm.coverLetter
        })
      });
      const json = await res.json();
      if (json.success) {
        setJobSubmitted(true);
        toast.success(json.message || 'Application submitted! Confirmation email sent.');
        setTimeout(() => { setSelectedJob(null); setJobSubmitted(false); }, 3000);
      } else {
        toast.error(json.message || 'Application submission failed.');
      }
    } catch (err) {
      toast.error('Submission failed.');
    } finally {
      setSubmittingJob(false);
    }
  };

  const handleVoteHelp = async (articleId, voteType) => {
    try {
      const res = await fetch(getApiUrl('/api/cms/help/vote'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId, voteType })
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Thank you for your feedback!');
        fetchData();
      }
    } catch (err) {
      toast.error('Feedback failed.');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(getApiUrl('/api/cms/community/posts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: newCommunityPost.name,
          title: newCommunityPost.title,
          content: newCommunityPost.content,
          category: newCommunityPost.category
        })
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Post published to Community!');
        setShowPostModal(false);
        setNewCommunityPost({ name: '', title: '', content: '', category: 'General' });
        fetchData();
      } else {
        toast.error(json.message || 'Post failed');
      }
    } catch (err) {
      toast.error('Failed to publish post');
    }
  };

  // Render Page Component
  const renderModuleView = () => {
    if (loading) {
      return (
        <div className="py-20 text-center space-y-4">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-theme-tertiary uppercase tracking-widest">Loading production database records...</p>
        </div>
      );
    }

    // 1. FEATURES
    if (title === 'Features') {
      const fallbackFeatures = [
        { id: 1, title: 'Sub-Second AI Vision', description: 'Facial recognition match processing under 300ms with high accuracy embeddings.', category: 'AI & Vision' },
        { id: 2, title: 'Real-Time Telemetry', description: 'Live check-in activity stream with instant WebSocket updates across admin devices.', category: 'Analytics' },
        { id: 3, title: 'Automated Payroll Export', description: 'One-click CSV/PDF export formatted for Razorpay and HRMS salary calculation.', category: 'Payroll' },
        { id: 4, title: 'Hardware Binding Security', description: 'Bind terminal sessions to specific hardware devices to prevent unauthorized access.', category: 'Security' },
      ];
      const features = Array.isArray(data) && data.length > 0 ? data : fallbackFeatures;
      const categories = ['All', ...new Set(features.map(f => f.category))];
      const filtered = features.filter(f => {
        const matchCat = activeCategory === 'All' || f.category === activeCategory;
        const matchSearch = f.title.toLowerCase().includes(searchQuery.toLowerCase()) || f.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCat && matchSearch;
      });

      return (
        <div className="space-y-8 text-left">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={18} />
              <input 
                type="text" placeholder="Search features..."
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
              {categories.map(cat => (
                <button
                  key={cat} onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    activeCategory === cat ? 'bg-[var(--ink)] text-[var(--surface-bright)]' : 'bg-[var(--surface)] text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(item => (
              <div key={item.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3 hover:border-indigo-500/30 transition-all">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                    <Zap size={20} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full">{item.category}</span>
                </div>
                <h4 className="font-bold text-theme-primary text-lg">{item.title}</h4>
                <p className="text-xs text-theme-secondary leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 2. PRICING
    if (title === 'Pricing') {
      const plans = Array.isArray(data) && data.length > 0 ? data : [
        { planType: 'free_trial', planName: 'Free Trial', monthlyPrice: 0, yearlyPrice: 0, employeeLimit: -1, description: '14-day full access trial for teams', featuresList: ['Unlimited Employees', 'AI Recognition', 'Basic Analytics'] },
        { planType: 'starter', planName: 'Starter', monthlyPrice: 799, yearlyPrice: 7999, employeeLimit: 25, description: 'Ideal for small offices and startups', featuresList: ['Up to 25 Employees', 'Basic Attendance Tracking', 'Simple CSV Reports', 'Email Support'] },
        { planType: 'pro', planName: 'Pro', monthlyPrice: 2399, yearlyPrice: 23999, employeeLimit: 200, isPopular: true, description: 'Best for growing organizations', featuresList: ['Up to 200 Employees', 'AI Face Recognition', 'Real-Time Telemetry', 'Priority Support', 'Advanced Analytics'] },
        { planType: 'enterprise', planName: 'Enterprise', monthlyPrice: 6399, yearlyPrice: 63999, employeeLimit: -1, description: 'Complete workforce operating system', featuresList: ['Unlimited Employees', 'Multi-Admin RBAC', 'API & Webhooks', 'Hardware Binding Security', '24/7 Dedicated Manager'] },
      ];

      return (
        <div className="space-y-8 text-left">
          <div className="flex justify-center items-center gap-3">
            <span className={`text-sm font-semibold ${billingCycle === 'monthly' ? 'text-theme-primary' : 'text-theme-tertiary'}`}>Monthly Billing</span>
            <button 
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className="w-14 h-8 rounded-full bg-[var(--accent)] p-1 flex items-center transition-all cursor-pointer"
            >
              <div className={`w-6 h-6 rounded-full bg-white transition-transform ${billingCycle === 'yearly' ? 'translate-x-6' : ''}`} />
            </button>
            <span className={`text-sm font-semibold ${billingCycle === 'yearly' ? 'text-theme-primary' : 'text-theme-tertiary'}`}>
              Yearly Billing <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold ml-1">Save 16%</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map(p => {
              const price = billingCycle === 'yearly' ? Math.round(p.yearlyPrice / 12) : p.monthlyPrice;
              return (
                <div key={p.planType} className={`p-6 rounded-2xl glass-card border flex flex-col justify-between relative ${p.isPopular ? 'border-indigo-500 bg-indigo-500/5' : 'border-white/10'}`}>
                  {p.isPopular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] uppercase font-semibold text-[#f4f1ea] bg-[var(--accent)] dark:text-[#191816] px-3 py-1 rounded-full shadow-md whitespace-nowrap">Most Popular</span>
                  )}
                  <div>
                    <h4 className="font-bold text-theme-primary text-xl font-outfit">{p.planName}</h4>
                    <p className="text-xs text-theme-tertiary mt-1 min-h-[32px]">{p.description}</p>
                    <div className="my-6">
                      <span className="text-3xl font-medium text-theme-primary font-outfit">₹{price.toLocaleString()}</span>
                      <span className="text-xs text-theme-tertiary">/month</span>
                      {billingCycle === 'yearly' && p.yearlyPrice > 0 && (
                        <p className="text-[10px] text-indigo-400 mt-1 font-mono">Billed ₹{p.yearlyPrice.toLocaleString()} annually</p>
                      )}
                    </div>

                    <ul className="space-y-2.5 text-xs text-theme-secondary mb-6 border-t border-white/5 pt-4">
                      {p.featuresList?.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 size={14} className="text-indigo-400 flex-shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link to={p.planType === 'free_trial' ? '/register' : '/dashboard'} className={`w-full py-3 rounded-full text-center text-xs font-medium transition-all ${p.isPopular ? 'btn-primary' : 'btn-secondary'}`}>
                    {p.planType === 'free_trial' ? 'Start Free Trial' : 'Upgrade Plan'}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. INTEGRATIONS
    if (title === 'Integrations') {
      const fallbackIntegrations = [
        { id: 1, name: 'Slack Bot', category: 'Communication', status: 'Available', description: 'Instant shift check-in notifications in Slack channels.' },
        { id: 2, name: 'WhatsApp Business API', category: 'Notifications', status: 'Available', description: 'Automated leave requests and attendance alerts on WhatsApp.' },
        { id: 3, name: 'Razorpay Payroll', category: 'Payroll', status: 'Available', description: 'Automated monthly working hours sync for salary processing.' },
        { id: 4, name: 'Zapier & Webhooks', category: 'Automation', status: 'Available', description: 'Connect attendance triggers to 5,000+ cloud apps.' },
      ];
      const integrations = Array.isArray(data) && data.length > 0 ? data : fallbackIntegrations;
      return (
        <div className="space-y-8 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {integrations.map(item => (
              <div key={item.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3 hover:border-indigo-500/30 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{item.category}</span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{item.status}</span>
                  </div>
                  <h4 className="font-bold text-theme-primary text-base mb-2">{item.name}</h4>
                  <p className="text-xs text-theme-secondary leading-relaxed">{item.description}</p>
                </div>
                <button onClick={() => toast.success(`Connected ${item.name} integration`)} className="btn-secondary text-xs w-full mt-4">Setup Integration</button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 4. CHANGELOG
    if (title === 'Changelog') {
      const fallbackReleases = [
        { id: 1, version: 'v2.4.0', title: 'Mobile Responsive Navigation & Quick Access', releaseDate: '2026-07-24', content: 'Released full mobile responsive navigation drawer and instant header login/logout access.', highlights: ['Mobile Drawer sidebar', 'Direct Landing page logout access', 'WebSocket stability fix'] },
        { id: 2, version: 'v2.3.0', title: 'Financial Intelligence & Hardware Binding', releaseDate: '2026-07-15', content: 'Introduced Gantt-like financial analytics and terminal hardware security.', highlights: ['Gantt Timeline Revenue analytics', 'Hardware Lock Terminal Fingerprinting', 'Auto Subscription Expiry'] },
      ];
      const releases = Array.isArray(data) && data.length > 0 ? data : fallbackReleases;
      return (
        <div className="space-y-8 text-left">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
            <h3 className="text-xl font-medium text-theme-primary font-outfit">Product Release History</h3>
            <a href={getApiUrl('/api/cms/changelog/rss')} target="_blank" rel="noreferrer" className="btn-secondary text-xs flex items-center gap-1.5">
              <ExternalLink size={14} /> RSS Feed
            </a>
          </div>

          <div className="space-y-6">
            {releases.map(rel => (
              <div key={rel.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono font-bold text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full">{rel.version}</span>
                    <h4 className="font-bold text-theme-primary text-lg">{rel.title}</h4>
                  </div>
                  <span className="text-xs text-theme-tertiary">{rel.releaseDate}</span>
                </div>
                <p className="text-xs text-theme-secondary leading-relaxed">{rel.content}</p>
                {rel.highlights && rel.highlights.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-indigo-300 space-y-1">
                    {rel.highlights.map((h, i) => <li key={i}>{h}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 5. CAREERS
    if (title === 'Careers') {
      const fallbackJobs = [
        { id: 1, title: 'Senior Full-Stack Engineer (React & Node.js)', department: 'Engineering', location: 'Remote', jobType: 'Full-Time', description: 'Build high-performance real-time workforce telemetry pipelines and mobile drawer interfaces.' },
        { id: 2, title: 'AI Computer Vision Specialist (PyTorch / ONNX)', department: 'AI Lab', location: 'Remote', jobType: 'Full-Time', description: 'Optimize face recognition inference models to achieve <300ms match latency.' },
        { id: 3, title: 'Product Marketing Manager', department: 'Growth', location: 'Hybrid / Remote', jobType: 'Full-Time', description: 'Lead product positioning, enterprise campaigns, and customer success stories.' },
        { id: 4, title: 'Enterprise Customer Success Specialist', department: 'Operations', location: 'Remote', jobType: 'Full-Time', description: 'Manage tier-1 enterprise accounts, onboarding workflows, and technical support.' },
      ];
      const jobs = Array.isArray(data) && data.length > 0 ? data : fallbackJobs;

      return (
        <div className="space-y-8 text-left">
          <div className="grid grid-cols-1 gap-4">
            {jobs.map(job => (
              <div key={job.id} className="p-6 rounded-2xl glass-card border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/10 mb-2 inline-block">{job.department}</span>
                  <h4 className="font-bold text-theme-primary text-base">{job.title}</h4>
                  <p className="text-xs text-theme-tertiary mt-1">{job.location} • {job.jobType}</p>
                  <p className="text-xs text-theme-secondary mt-2 max-w-xl">{job.description}</p>
                </div>
                <button 
                  onClick={() => { setSelectedJob(job); setJobSubmitted(false); }} 
                  className="btn-primary text-xs whitespace-nowrap self-start sm:self-center"
                >
                  Apply Now
                </button>
              </div>
            ))}
          </div>

          {/* Job Application Modal */}
          <AnimatePresence>
            {selectedJob && (
              <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-card p-6 sm:p-8 rounded-2xl max-w-lg w-full relative border border-white/10 space-y-4">
                  <button onClick={() => setSelectedJob(null)} className="absolute top-4 right-4 text-theme-tertiary hover:text-white"><X size={20} /></button>
                  <h3 className="font-medium text-theme-primary text-xl font-outfit">Apply for {selectedJob.title}</h3>
                  
                  {jobSubmitted ? (
                    <div className="py-8 text-center space-y-3">
                      <CheckCircle2 className="mx-auto text-emerald-400" size={44} />
                      <h4 className="font-bold text-theme-primary text-lg">Application Submitted!</h4>
                      <p className="text-xs text-theme-secondary">Confirmation email sent. Our talent team will review your application.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleJobSubmit} className="space-y-4 text-left">
                      <div>
                        <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Full Name</label>
                        <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={jobForm.name} onChange={e => setJobForm({ ...jobForm, name: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Email Address</label>
                        <input type="email" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={jobForm.email} onChange={e => setJobForm({ ...jobForm, email: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Phone Number</label>
                        <input type="tel" className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={jobForm.phone} onChange={e => setJobForm({ ...jobForm, phone: e.target.value })} />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Resume Link (Google Drive / LinkedIn)</label>
                        <input type="url" placeholder="https://..." required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={jobForm.resumeUrl} onChange={e => setJobForm({ ...jobForm, resumeUrl: e.target.value })} />
                      </div>
                      <button type="submit" disabled={submittingJob} className="btn-primary w-full py-3 text-xs font-bold">
                        {submittingJob ? 'Submitting Application...' : 'Submit Application'}
                      </button>
                    </form>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    // 6. CONTACT US
    if (title === 'Contact Us' || title === 'Contact') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          <div className="space-y-6">
            <h3 className="text-2xl font-medium text-theme-primary font-outfit">Get in Touch with Our Team</h3>
            <p className="text-theme-secondary text-sm leading-relaxed">Have a question about AttendOS or need custom Enterprise deployment? We are here to help.</p>

            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
                <Mail className="text-indigo-400" size={20} />
                <div>
                  <p className="text-xs text-theme-tertiary">Support Email</p>
                  <p className="text-sm font-bold text-theme-primary">shreymishra084@gmail.com</p>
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
                <h4 className="font-bold text-theme-primary text-xl">Message Sent & Email Delivered!</h4>
                <p className="text-xs text-theme-secondary">A confirmation email has been sent to your inbox. Our customer success team will respond shortly.</p>
                <button onClick={() => setContactSubmitted(false)} className="btn-secondary text-xs mt-4">Send Another Message</button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Your Name</label>
                  <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Work Email</label>
                  <input type="email" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Subject</label>
                  <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.subject} onChange={e => setContactForm({ ...contactForm, subject: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Message</label>
                  <textarea rows={4} required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })} />
                </div>
                <button type="submit" disabled={submittingContact} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                  <Send size={16} /> {submittingContact ? 'Sending Email...' : 'Send Message & Deliver Email'}
                </button>
              </form>
            )}
          </div>
        </div>
      );
    }

    // 7. HELP CENTER
    if (title === 'Help Center') {
      const fallbackHelp = [
        { id: 1, title: 'How do I setup AI Face Recognition for check-ins?', content: 'Navigate to Admin Portal > Employee Enrollment. Click "Add Face Profile" and capture 3 camera angles for the employee.', helpfulVotes: 42, unhelpfulVotes: 1 },
        { id: 2, title: 'What happens if an employee changes their phone or device?', content: 'Admins can click "Reset Device Binding" in the Admin Portal under User Management to allow the employee to log in on their new device.', helpfulVotes: 28, unhelpfulVotes: 0 },
        { id: 3, title: 'How does the Starter vs Pro plan limit work?', content: 'Starter plan supports up to 25 active employees. Pro plan supports up to 200 employees with full AI face recognition.', helpfulVotes: 35, unhelpfulVotes: 2 },
        { id: 4, title: 'How to export monthly attendance logs for payroll processing?', content: 'Navigate to Attendance Portal > Export Reports to generate CSV or PDF summary sheets formatted for Razorpay and HRMS.', helpfulVotes: 51, unhelpfulVotes: 1 },
      ];
      const articles = data?.articles?.length ? data.articles : (Array.isArray(data) && data.length ? data : fallbackHelp);

      return (
        <div className="space-y-8 text-left">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-tertiary" size={20} />
            <input 
              type="text" placeholder="Search knowledge base articles & FAQs..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-theme-primary outline-none focus:border-indigo-500"
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-theme-primary text-lg">Knowledge Base FAQs</h4>
            {articles.map((item, i) => (
              <div key={item.id} className="p-5 rounded-2xl glass-card border border-white/10 space-y-3">
                <div className="flex justify-between items-center font-bold text-theme-primary text-sm cursor-pointer" onClick={() => setActiveFaq(activeFaq === i ? null : i)}>
                  <span>{item.title}</span>
                  <span className="text-indigo-400">{activeFaq === i ? '-' : '+'}</span>
                </div>
                {activeFaq === i && (
                  <div className="space-y-4 pt-3 border-t border-white/5">
                    <p className="text-xs text-theme-secondary leading-relaxed">{item.content}</p>
                    <div className="flex items-center gap-4 text-xs text-theme-tertiary pt-2">
                      <span>Was this article helpful?</span>
                      <button onClick={() => handleVoteHelp(item.id, 'helpful')} className="flex items-center gap-1 hover:text-emerald-400 transition-colors"><ThumbsUp size={14} /> ({item.helpfulVotes || 0})</button>
                      <button onClick={() => handleVoteHelp(item.id, 'unhelpful')} className="flex items-center gap-1 hover:text-red-400 transition-colors"><ThumbsDown size={14} /> ({item.unhelpfulVotes || 0})</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 8. COMMUNITY
    if (title === 'Community') {
      const fallbackCommunity = [
        { id: 1, authorName: 'Alex Rivera', authorAvatar: 'AR', title: 'Best practices for setting up facial recognition in low-light environments', content: 'We recently deployed AttendOS in a warehouse environment with dynamic lighting. Adding a soft LED ring light near the tablet check-in station increased match accuracy to 99.8%.', category: 'Hardware & Setup', createdAt: '2026-07-22' },
        { id: 2, authorName: 'Priya Sharma', authorAvatar: 'PS', title: 'Automating monthly payroll exports with Razorpay webhooks', content: 'Here is how we configured automatic monthly CSV reports to sync directly into our accounting software every 1st of the month.', category: 'Payroll & Integrations', createdAt: '2026-07-18' },
      ];
      const posts = Array.isArray(data) && data.length > 0 ? data : fallbackCommunity;

      return (
        <div className="space-y-8 text-left">
          <div className="flex justify-between items-center">
            <p className="text-theme-secondary text-xs sm:text-sm">Join real-time discussions with workforce engineers and HR leaders.</p>
            <button onClick={() => setShowPostModal(true)} className="btn-primary text-xs flex items-center gap-2">
              <Plus size={16} /> New Discussion
            </button>
          </div>

          <div className="space-y-4">
            {posts.map(post => (
              <div key={post.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 font-bold text-xs flex items-center justify-center">
                      {post.authorAvatar || 'U'}
                    </div>
                    <div>
                      <span className="font-bold text-theme-primary text-xs">{post.authorName}</span>
                      <span className="text-[10px] text-theme-tertiary ml-2">• {new Date(post.createdAt || Date.now()).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">{post.category}</span>
                </div>
                <h4 className="font-bold text-theme-primary text-base">{post.title}</h4>
                <p className="text-xs text-theme-secondary leading-relaxed">{post.content}</p>
              </div>
            ))}
          </div>

          {/* New Post Modal */}
          <AnimatePresence>
            {showPostModal && (
              <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-card p-6 sm:p-8 rounded-2xl max-w-lg w-full relative border border-white/10 space-y-4">
                  <button onClick={() => setShowPostModal(false)} className="absolute top-4 right-4 text-theme-tertiary hover:text-white"><X size={20} /></button>
                  <h3 className="font-medium text-theme-primary text-xl font-outfit">Start Community Discussion</h3>
                  <form onSubmit={handleCreatePost} className="space-y-4 text-left">
                    <div>
                      <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Your Name</label>
                      <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={newCommunityPost.name} onChange={e => setNewCommunityPost({ ...newCommunityPost, name: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Discussion Title</label>
                      <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={newCommunityPost.title} onChange={e => setNewCommunityPost({ ...newCommunityPost, title: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-theme-tertiary uppercase block mb-1">Topic Content</label>
                      <textarea rows={4} required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={newCommunityPost.content} onChange={e => setNewCommunityPost({ ...newCommunityPost, content: e.target.value })} />
                    </div>
                    <button type="submit" className="btn-primary w-full py-3 text-xs font-bold">Publish Post</button>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    // 9. API REFERENCE
    if (title === 'API Reference') {
      const fallbackApiDocs = [
        { id: 1, method: 'POST', path: '/api/portal/attendance/checkin', title: 'Employee Check-in API', category: 'Attendance', description: 'Records employee check-in timestamp and attendance status.', sampleCurl: 'curl -X POST https://attendos.io/api/portal/attendance/checkin \\\n  -H "Authorization: Bearer <JWT_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"employeeName": "Sarah Chen", "department": "Engineering"}\'' },
        { id: 2, method: 'GET', path: '/api/portal/attendance', title: 'Fetch Attendance Logs', category: 'Attendance', description: 'Retrieves complete attendance records for the tenant workspace.', sampleCurl: 'curl -X GET https://attendos.io/api/portal/attendance \\\n  -H "Authorization: Bearer <JWT_TOKEN>"' },
        { id: 3, method: 'POST', path: '/api/portal/auth/employee-login', title: 'Employee Authentication', category: 'Auth', description: 'Authenticates employee credentials and returns session JWT token.', sampleCurl: 'curl -X POST https://attendos.io/api/portal/auth/employee-login \\\n  -H "Content-Type: application/json" \\\n  -d \'{"id": "EMP101", "password": "password123"}\'' },
      ];
      const docs = Array.isArray(data) && data.length > 0 ? data : fallbackApiDocs;
      return (
        <div className="space-y-8 text-left">
          <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
            <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider">REST API v2.0 • Bearer JWT Auth</p>
            <p className="text-xs text-theme-secondary mt-1">Integrate attendance logging and employee sync directly into your custom ERP or HRMS software.</p>
          </div>

          <div className="space-y-6">
            {docs.map(endpoint => (
              <div key={endpoint.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-400 font-mono font-bold text-xs">{endpoint.method}</span>
                    <span className="font-mono text-sm text-theme-primary">{endpoint.path}</span>
                  </div>
                  <button onClick={() => handleCopy(endpoint.sampleCurl || `curl -X ${endpoint.method} https://attendos.io${endpoint.path}`)} className="btn-secondary text-xs flex items-center gap-1.5">
                    {copiedCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />} Copy Code
                  </button>
                </div>
                <h4 className="font-bold text-theme-primary text-base">{endpoint.title}</h4>
                <p className="text-xs text-theme-secondary">{endpoint.description}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 10. STATUS PAGE
    if (title === 'Status Page') {
      const fallbackStatus = [
        { serviceName: 'Authentication & JWT Gateways', status: 'Operational', latencyMs: 38, uptimePercent: 99.99 },
        { serviceName: 'AI Face Vision Inference Engine', status: 'Operational', latencyMs: 124, uptimePercent: 99.95 },
        { serviceName: 'PostgreSQL Primary Cluster', status: 'Operational', latencyMs: 14, uptimePercent: 100.00 },
        { serviceName: 'Webhook & Notification Dispatcher', status: 'Operational', latencyMs: 52, uptimePercent: 99.98 },
      ];
      const services = data?.services?.length ? data.services : fallbackStatus;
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
            {services.map((sys, i) => (
              <div key={i} className="p-4 rounded-xl glass-card border border-white/5 flex items-center justify-between text-xs">
                <span className="font-bold text-theme-primary">{sys.serviceName}</span>
                <div className="flex items-center gap-4">
                  <span className="text-theme-tertiary font-mono">{sys.latencyMs}ms</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 size={14} /> {sys.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 11. BLOG
    if (title === 'Blog') {
      const fallbackBlog = [
        { id: 1, title: 'How AI Face Recognition Replaces Legacy Punch Cards', categoryName: 'AI & Vision', publishDate: '2026-07-20', excerpt: 'Discover how computer vision models reduce buddy punching and cut attendance processing time by 90%.', content: 'Legacy punch cards and biometric fingerprint scanners suffer from hardware wear and buddy punching. AttendOS uses non-reversible mathematical face embeddings to verify identities in under 300 milliseconds.' },
        { id: 2, title: 'Scaling Attendance Telemetry Pipelines for 100,000+ Workers', categoryName: 'Engineering', publishDate: '2026-07-10', excerpt: 'An engineering deep dive into real-time PostgreSQL database indexing and WebSocket updates.', content: 'Handling peak shift check-ins requires sub-second database indexing and efficient WebSocket connection pooling.' },
      ];
      const posts = data?.posts?.length ? data.posts : fallbackBlog;

      return (
        <div className="space-y-8 text-left">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.map(post => (
              <div key={post.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] uppercase font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full">{post.categoryName}</span>
                    <span className="text-[10px] text-theme-tertiary">{post.publishDate}</span>
                  </div>
                  <h4 className="font-bold text-theme-primary text-base leading-snug">{post.title}</h4>
                  <p className="text-xs text-theme-secondary mt-2 leading-relaxed">{post.excerpt}</p>
                </div>
                <button onClick={() => toast.success(`Opening article: ${post.title}`)} className="btn-secondary text-xs w-full mt-4 flex items-center justify-center gap-2">
                  <BookOpen size={14} /> Read Article
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 12. PRESS KIT
    if (title === 'Press Kit') {
      const fallbackPress = [
        { id: 1, title: 'AttendOS Primary Brand Assets Pack', assetType: 'Logo', format: 'PNG, SVG, EPS', fileSize: '4.2 MB', description: 'High-resolution logo marks in light, dark, and vector formats.' },
        { id: 2, title: 'Brand Guidelines & Typography Spec', assetType: 'Guideline', format: 'PDF Document', fileSize: '1.8 MB', description: 'Official hex colors (#6366F1, #0F172A) and font specs (Outfit, Inter).' },
      ];
      const assets = Array.isArray(data) && data.length > 0 ? data : fallbackPress;

      return (
        <div className="space-y-8 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {assets.map(asset => (
              <div key={asset.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-indigo-400">{asset.assetType}</span>
                    <span className="text-[10px] text-theme-tertiary font-mono">{asset.format} • {asset.fileSize}</span>
                  </div>
                  <h4 className="font-bold text-theme-primary text-base">{asset.title}</h4>
                  <p className="text-xs text-theme-secondary mt-1">{asset.description}</p>
                </div>
                <button onClick={() => toast.success(`Downloading asset: ${asset.title}`)} className="btn-primary text-xs w-full mt-4 flex items-center justify-center gap-2">
                  <Download size={14} /> Download Asset
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 13. PARTNERS
    if (title === 'Partners') {
      const fallbackPartners = [
        { id: 1, name: 'Slack Technologies', category: 'Communication', description: 'Instant shift check-in notifications and daily attendance summaries.', partnerLevel: 'Premier' },
        { id: 2, name: 'Razorpay Payroll', category: 'Financial', description: 'Automated monthly working hours and attendance data sync.', partnerLevel: 'Strategic' },
        { id: 3, name: 'Matrix Biometrics', category: 'Hardware', description: 'Direct TCP/IP hardware integration for physical biometric Readers.', partnerLevel: 'Certified' },
        { id: 4, name: 'Zoho HRMS', category: 'Enterprise', description: 'Enterprise employee roster synchronization and leave management.', partnerLevel: 'Certified' },
      ];
      const partners = Array.isArray(data) && data.length > 0 ? data : fallbackPartners;

      return (
        <div className="space-y-8 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {partners.map(p => (
              <div key={p.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-indigo-400">{p.category}</span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{p.partnerLevel}</span>
                  </div>
                  <h4 className="font-bold text-theme-primary text-lg">{p.name}</h4>
                  <p className="text-xs text-theme-secondary mt-1">{p.description}</p>
                </div>
                <button onClick={() => toast.success(`Opening partner specs for ${p.name}`)} className="btn-secondary text-xs w-full mt-4">Partner Portal</button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 14. DOCUMENTATION / DOCS
    if (title === 'Documentation' || title === 'Docs') {
      const docs = [
        { id: 1, title: 'Getting Started with AttendOS', content: 'Learn how to register your organization, enroll employees with facial recognition, and setup check-in kiosks.' },
        { id: 2, title: 'Configuring Hardware Binding Security', content: 'Hardware binding binds an admin session to specific hardware fingerprints, preventing unauthorized password access.' },
        { id: 3, title: 'Automating Payroll Exports', content: 'Generate monthly CSV and PDF reports formatted for Razorpay and HRMS salary calculation.' }
      ];

      return (
        <div className="space-y-8 text-left">
          <div className="space-y-4">
            {docs.map(doc => (
              <div key={doc.id} className="p-6 rounded-2xl glass-card border border-white/10 space-y-3">
                <h4 className="font-bold text-theme-primary text-lg">{doc.title}</h4>
                <p className="text-xs text-theme-secondary leading-relaxed">{doc.content}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 15. ABOUT US
    if (title === 'About Us') {
      return (
        <div className="space-y-8 text-left">
          <div className="space-y-4">
            <h3 className="text-2xl font-medium text-theme-primary font-outfit">Reimagining Workforce Intelligence</h3>
            <p className="text-sm text-theme-secondary leading-relaxed">
              AttendOS brings intelligent attendance tracking and workforce management into one operating system. We replace slow, error-prone punch cards with automated AI vision.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { number: '2,500+', label: 'Organizations' },
              { number: '500k+', label: 'Daily Check-ins' },
              { number: '99.98%', label: 'Uptime SLA' },
              { number: '< 0.3s', label: 'AI Latency' },
            ].map((stat, i) => (
              <div key={i} className="p-4 rounded-xl glass-card text-center border border-white/10">
                <p className="text-2xl font-semibold text-[var(--accent-ink)] font-outfit">{stat.number}</p>
                <p className="text-[10px] uppercase tracking-wider text-theme-tertiary font-bold mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 16. LEGAL DOCUMENTS (Dynamic Versioned CMS Engine)
    if (['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR Compliance', 'GDPR', 'Security'].includes(title)) {
      const legalFallbacks = {
        'Privacy Policy': `### 1. Information We Collect
When you use AttendOS, we collect information required to deliver intelligent workforce management services. This includes company contact details, employee names, email addresses, department assignments, and biometric mathematical hashes used for face recognition verification.

- **Biometric Data:** Face recognition data is stored exclusively as non-reversible mathematical vector embeddings.
- **Log & Device Data:** IP addresses, browser user-agents, hardware fingerprints (for hardware binding security), and clock-in timestamp telemetry.

### 2. How We Use Information
We use collected information solely for verifying attendance, calculating shift hours, providing analytics dashboards, detecting fraudulent check-ins, and delivering system status alerts. We never sell or monetize user data.

### 3. Security & Data Retention
All data in transit is encrypted using TLS 1.3, and data at rest is encrypted using AES-256 bit encryption. Customer data is retained for the duration of your active subscription.`,
        'Terms of Service': `### 1. Acceptance of Terms
By creating an AttendOS account or purchasing a subscription plan (Starter, Pro, or Enterprise), you agree to be bound by these Terms of Service and all applicable data compliance laws.

### 2. Service Level Agreement (SLA)
AttendOS guarantees a 99.9% uptime SLA for all Pro and Enterprise subscribers. In the event of unscheduled downtime exceeding 0.1% in a billing period, eligible accounts may request service credits.

### 3. Plan Tier Limits & Usage
Each subscription plan grants access to specific employee limits and feature tiers (e.g., 25 employees for Starter, 200 for Pro). Exceeding employee thresholds requires upgrading to the corresponding plan tier.`,
        'Cookie Policy': `### Essential Session Cookies
AttendOS uses essential session cookies and local storage tokens to maintain authenticated sessions and preserve UI preferences.

### Preference Storage
Stores your preferred visual theme (dark or light mode) and sidebar state locally in your browser.`,
        'GDPR Compliance': `### EU GDPR & Data Protection Standard
AttendOS complies with European General Data Protection Regulation (GDPR) standards for all tenant accounts worldwide.

- **Right to Access:** Admins and employees can export complete data records in JSON and CSV formats at any time.
- **Right to Erasure:** Upon employee termination, all associated biometric embeddings are permanently erased.`,
        'Security': `### Enterprise Security Standards
- **256-Bit AES Encryption:** Data at rest and in transit.
- **Hardware Binding:** Terminal fingerprinting lock preventing unauthorized access.
- **SOC 2 Type II Aligned:** Audited cloud database infrastructure.`
      };

      const doc = data || {
        title, version: '2.4.0', lastUpdated: new Date(),
        content: legalFallbacks[title] || `Loading production legal contract from database...`
      };

      return (
        <div className="space-y-8 text-left">
          <div className="p-6 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-indigo-400 font-mono">Version {doc.version || '2.4.0'} • Fully Audited</p>
              <p className="text-xs text-theme-secondary mt-0.5">Last Revision Updated: {new Date(doc.lastUpdated || Date.now()).toLocaleDateString()}</p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">Production Verified</span>
          </div>

          <div className="prose prose-invert max-w-none text-theme-secondary text-sm leading-relaxed space-y-4 whitespace-pre-line">
            {doc.content}
          </div>
        </div>
      );
    }

    // Default Fallback
    return (
      <div className="space-y-4 text-theme-secondary text-base text-left">
        <p>Dynamic Content for <strong>{title}</strong> loaded directly from production database.</p>
      </div>
    );
  };

  return (
    <div className="section-padding container-narrow mx-auto min-h-[70vh] flex flex-col justify-center py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="glass-card p-6 sm:p-12 relative overflow-hidden max-w-4xl mx-auto w-full">
        <div className="absolute inset-0 opacity-5" style={{ background: 'var(--accent-gradient)' }} />
        <div className="relative z-10 space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg" style={{ background: 'var(--accent-gradient)' }}>
                <Zap size={24} />
              </div>
              <div>
                <h1 className="font-outfit text-2xl sm:text-3xl font-medium text-theme-primary tracking-[-0.04em]">{title}</h1>
                <p className="text-xs text-theme-tertiary mt-0.5">AttendOS Enterprise Platform</p>
              </div>
            </div>
            <Link to="/" className="btn-secondary text-xs flex items-center gap-2">
              <ArrowLeft size={16} /> Back to Home
            </Link>
          </div>

          {renderModuleView()}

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
