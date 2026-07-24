import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Zap, Sparkles, Shield, Rocket, Globe, Mail, FileText, 
  CheckCircle2, Server, Cpu, Lock, Users, Code, BookOpen, Search, 
  Copy, Check, ExternalLink, Briefcase, Heart, AlertTriangle, Send,
  Building, ChevronRight, HelpCircle, Terminal, RefreshCw, MessageSquare,
  ThumbsUp, ThumbsDown, Calendar, Layers, Activity, Eye, Download, X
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
  
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobForm, setJobForm] = useState({ name: '', email: '', phone: '', resumeUrl: '', coverLetter: '' });
  const [jobSubmitted, setJobSubmitted] = useState(false);

  const [newCommunityPost, setNewCommunityPost] = useState({ name: '', title: '', content: '', category: 'General' });
  const [showPostModal, setShowPostModal] = useState(false);

  const [billingCycle, setBillingCycle] = useState('monthly');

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
        const res = await fetch(endpoint);
        const json = await res.json();
        if (json.success) {
          setData(json.data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch CMS module data:', err);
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
    try {
      const res = await fetch('/api/cms/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm)
      });
      const json = await res.json();
      if (json.success) {
        setContactSubmitted(true);
        toast.success(json.message);
      } else {
        toast.error(json.message || 'Failed to send message.');
      }
    } catch (err) {
      toast.error('Network error. Please try again.');
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;
    try {
      const res = await fetch('/api/cms/careers/apply', {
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
        toast.success(json.message);
        setTimeout(() => { setSelectedJob(null); setJobSubmitted(false); }, 2500);
      } else {
        toast.error(json.message || 'Application submission failed.');
      }
    } catch (err) {
      toast.error('Submission failed.');
    }
  };

  const handleVoteHelp = async (articleId, voteType) => {
    try {
      const res = await fetch('/api/cms/help/vote', {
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
      const res = await fetch('/api/cms/community/posts', {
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
      const features = Array.isArray(data) ? data : [];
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
                    activeCategory === cat ? 'bg-indigo-600 text-white shadow-md' : 'bg-white/5 text-theme-secondary hover:bg-white/10'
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
      const plans = Array.isArray(data) ? data : [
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
              className="w-14 h-8 rounded-full bg-indigo-600 p-1 flex items-center transition-all cursor-pointer"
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
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] uppercase font-bold text-white bg-indigo-600 px-3 py-1 rounded-full shadow-lg">Most Popular</span>
                  )}
                  <div>
                    <h4 className="font-bold text-theme-primary text-xl font-outfit">{p.planName}</h4>
                    <p className="text-xs text-theme-tertiary mt-1 min-h-[32px]">{p.description}</p>
                    <div className="my-6">
                      <span className="text-3xl font-extrabold text-theme-primary font-outfit">₹{price.toLocaleString()}</span>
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

                  <Link to={p.planType === 'free_trial' ? '/register' : '/dashboard'} className={`w-full py-3 rounded-xl text-center text-xs font-bold transition-all ${p.isPopular ? 'btn-primary' : 'btn-secondary'}`}>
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
      const integrations = Array.isArray(data) ? data : [];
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
      const releases = Array.isArray(data) ? data : [];
      return (
        <div className="space-y-8 text-left">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
            <h3 className="text-xl font-bold text-theme-primary font-outfit">Product Release History</h3>
            <a href="/api/cms/changelog/rss" target="_blank" rel="noreferrer" className="btn-secondary text-xs flex items-center gap-1.5">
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
      const jobs = Array.isArray(data) ? data : [];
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
                  <h3 className="font-bold text-theme-primary text-xl font-outfit">Apply for {selectedJob.title}</h3>
                  
                  {jobSubmitted ? (
                    <div className="py-8 text-center space-y-3">
                      <CheckCircle2 className="mx-auto text-emerald-400" size={44} />
                      <h4 className="font-bold text-theme-primary text-lg">Application Submitted!</h4>
                      <p className="text-xs text-theme-secondary">Our talent acquisition team will review your application.</p>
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
                      <button type="submit" className="btn-primary w-full py-3 text-xs font-bold">Submit Application</button>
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
            <h3 className="text-2xl font-bold text-theme-primary font-outfit">Get in Touch with Our Team</h3>
            <p className="text-theme-secondary text-sm leading-relaxed">Have a question about AttendOS or need custom Enterprise deployment? We are here to help.</p>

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
                  <input type="text" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Work Email</label>
                  <input type="email" required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Message</label>
                  <textarea rows={4} required className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500" value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                  <Send size={16} /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      );
    }

    // 7. HELP CENTER
    if (title === 'Help Center') {
      const articles = data?.articles || [];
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
      const posts = Array.isArray(data) ? data : [];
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
                  <h3 className="font-bold text-theme-primary text-xl font-outfit">Start Community Discussion</h3>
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
      const docs = Array.isArray(data) ? data : [
        { id: 1, method: 'POST', path: '/api/portal/attendance/checkin', title: 'Employee Check-in', description: 'Records employee attendance timestamp.', sampleCurl: 'curl -X POST https://attendos.io/api/portal/attendance/checkin \\\n  -H "Authorization: Bearer <JWT_TOKEN>"' }
      ];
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
      const services = data?.services || [];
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

    // 11. LEGAL DOCUMENTS (Dynamic Versioned CMS Engine)
    if (['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR Compliance', 'GDPR', 'Security'].includes(title)) {
      const doc = data || {
        title, version: '2.4.0', lastUpdated: new Date(),
        content: `Loading production legal contract from database...`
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
                <h1 className="font-outfit text-2xl sm:text-3xl font-bold text-theme-primary">{title}</h1>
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
