import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, Shield, Briefcase, Mail, Activity, Sparkles, Plus, Edit3, 
  Trash2, Save, CheckCircle2, History, AlertCircle, RefreshCw, Layers
} from 'lucide-react';
import toast from 'react-hot-toast';
import authStorage from '../../utils/authStorage';

export default function AdminCMS() {
  const [activeTab, setActiveTab] = useState('legal');
  const [loading, setLoading] = useState(false);

  // Legal CMS State
  const [docType, setDocType] = useState('privacy');
  const [legalForm, setLegalForm] = useState({ title: '', content: '', version: '' });
  const [legalHistory, setLegalHistory] = useState([]);

  // Contact Submissions State
  const [contactInbox, setContactInbox] = useState([]);
  
  // Job Applications State
  const [applications, setApplications] = useState([]);

  // Fetch Legal Document Data
  const fetchLegalDoc = async (type) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cms/legal/${type}`);
      const data = await res.json();
      if (data.success && data.data) {
        setLegalForm({ title: data.data.title, content: data.data.content, version: data.data.version });
      }

      const histRes = await fetch(`/api/cms/legal/${type}/history`);
      const histData = await histRes.json();
      if (histData.success) {
        setLegalHistory(histData.data);
      }
    } catch (err) {
      toast.error('Failed to load legal document data');
    } finally {
      setLoading(false);
    }
  };
  // Fetch Contact Messages
  const fetchContactInbox = async () => {
    try {
      const token = authStorage.getItem('token');
      const res = await fetch('/api/cms/admin/contact-inbox', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setContactInbox(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch Job Applications
  const fetchApplications = async () => {
    try {
      const token = authStorage.getItem('token');
      const res = await fetch('/api/cms/admin/job-applications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setApplications(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'legal') fetchLegalDoc(docType);
    if (activeTab === 'contact') fetchContactInbox();
    if (activeTab === 'careers') fetchApplications();
  }, [activeTab, docType]);

  const handleSaveLegal = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = authStorage.getItem('token');
      const res = await fetch('/api/cms/admin/legal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          docType,
          title: legalForm.title,
          content: legalForm.content,
          version: legalForm.version,
          changedBy: 'Admin User'
        })
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Published & Versioned ${legalForm.title}`);
        fetchLegalDoc(docType);
      } else {
        toast.error(data.message || 'Save failed');
      }
    } catch (err) {
      toast.error('Failed to publish legal document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-theme-primary font-outfit uppercase tracking-tight">Content CMS & Legal Manager</h2>
        <p className="text-theme-secondary mt-1">Manage database-driven content, version control, contact submissions, and job applications.</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-3 border-b border-white/10 pb-4">
        {[
          { id: 'legal', label: 'Legal CMS & Versioning', icon: Shield },
          { id: 'contact', label: 'Contact Messages', icon: Mail },
          { id: 'careers', label: 'Job Applications', icon: Briefcase },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                  : 'bg-white/5 text-theme-secondary hover:bg-white/10 hover:text-theme-primary'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Legal CMS & Version Control */}
      {activeTab === 'legal' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h3 className="text-xl font-bold text-theme-primary font-outfit">Document Editor</h3>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
              >
                <option value="privacy">Privacy Policy</option>
                <option value="terms">Terms of Service</option>
                <option value="cookies">Cookie Policy</option>
                <option value="gdpr">GDPR Compliance</option>
                <option value="security">Security Standards</option>
              </select>
            </div>

            <form onSubmit={handleSaveLegal} className="space-y-5">
              <div>
                <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Document Title</label>
                <input 
                  type="text" required
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500"
                  value={legalForm.title}
                  onChange={(e) => setLegalForm({ ...legalForm, title: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Version Release (e.g. 2.4.0)</label>
                <input 
                  type="text" required
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500 font-mono"
                  value={legalForm.version}
                  onChange={(e) => setLegalForm({ ...legalForm, version: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-theme-tertiary uppercase tracking-wider block mb-1">Document Body (Markdown Supported)</label>
                <textarea 
                  rows={12} required
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-theme-primary text-sm outline-none focus:border-indigo-500 font-mono leading-relaxed"
                  value={legalForm.content}
                  onChange={(e) => setLegalForm({ ...legalForm, content: e.target.value })}
                />
              </div>

              <button 
                type="submit" disabled={loading}
                className="btn-primary w-full py-3.5 flex items-center justify-center gap-2"
              >
                <Save size={18} />
                {loading ? 'Publishing Version...' : 'Publish & Create Version Record'}
              </button>
            </form>
          </div>

          {/* History Sidebar */}
          <div className="glass-card p-6 space-y-4">
            <h4 className="font-bold text-theme-primary text-base flex items-center gap-2">
              <History size={18} className="text-indigo-400" />
              Version History
            </h4>
            <div className="space-y-3">
              {legalHistory.length === 0 ? (
                <p className="text-xs text-theme-tertiary">No previous revision records found.</p>
              ) : (
                legalHistory.map((item) => (
                  <div key={item.id} className="p-3.5 rounded-xl bg-white/5 border border-white/5 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-indigo-400">{item.version}</span>
                      <span className="text-[10px] text-theme-tertiary">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-theme-secondary font-medium truncate">{item.title}</p>
                    <p className="text-[10px] text-slate-500">Archived by {item.changedBy}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Contact Messages Inbox */}
      {activeTab === 'contact' && (
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-xl font-bold text-theme-primary font-outfit mb-4">Submitted Contact Form Messages</h3>
          <div className="space-y-3">
            {contactInbox.length === 0 ? (
              <p className="text-xs text-theme-tertiary p-8 text-center">No contact submissions found in database.</p>
            ) : (
              contactInbox.map((item) => (
                <div key={item.id} className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2">
                    <div>
                      <span className="font-bold text-theme-primary text-sm">{item.name}</span>
                      <span className="text-xs text-theme-tertiary ml-2">({item.email})</span>
                    </div>
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full w-fit">{new Date(item.submittedAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs font-bold text-indigo-300">Subject: {item.subject}</p>
                  <p className="text-xs text-theme-secondary leading-relaxed bg-black/20 p-3 rounded-xl">{item.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Careers & Applications */}
      {activeTab === 'careers' && (
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-xl font-bold text-theme-primary font-outfit mb-4">Job Candidate Applications</h3>
          <div className="space-y-3">
            {applications.length === 0 ? (
              <p className="text-xs text-theme-tertiary p-8 text-center">No candidate applications received yet.</p>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2">
                    <div>
                      <span className="font-bold text-theme-primary text-sm">{app.applicantName}</span>
                      <span className="text-xs text-theme-tertiary ml-2">({app.applicantEmail})</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full uppercase w-fit">{app.status}</span>
                  </div>
                  <p className="text-xs font-bold text-indigo-400">Position Applied: {app.jobTitle}</p>
                  {app.coverLetter && (
                    <p className="text-xs text-theme-secondary leading-relaxed bg-black/20 p-3 rounded-xl">{app.coverLetter}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
