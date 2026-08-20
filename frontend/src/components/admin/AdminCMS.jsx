import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Shield, Briefcase, Mail, Activity, Sparkles, Plus, Edit3, 
  Trash2, Save, CheckCircle2, History, AlertCircle, RefreshCw, Layers,
  ExternalLink, Inbox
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
        toast.success(`Published ${docType} v${legalForm.version}`);
        fetchLegalDoc(docType);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error('Publish failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-cyan-400 font-mono tracking-wider uppercase text-xs">
            <FileText size={14} />
            <span>Content Management System</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-theme-primary font-outfit tracking-tight">
            Dynamic Platform CMS
          </h2>
          <p className="text-xs sm:text-sm text-theme-secondary mt-0.5">
            Manage legal disclosures, contact inquiry inboxes, and career portal submissions.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-white/5 border border-theme w-fit">
        {[
          { id: 'legal', label: 'Legal & Policy Docs', icon: Shield },
          { id: 'contact', label: `Inquiries (${contactInbox.length})`, icon: Mail },
          { id: 'careers', label: `Careers (${applications.length})`, icon: Briefcase },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-lg shadow-cyan-500/10'
                  : 'text-theme-secondary hover:text-theme-primary hover:bg-white/5'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Legal Documents */}
      {activeTab === 'legal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 glass-card p-6 sm:p-8">
            <div className="flex items-center justify-between mb-5">
              <div className="flex gap-2">
                {[
                  { id: 'privacy', label: 'Privacy Policy' },
                  { id: 'terms', label: 'Terms of Service' },
                  { id: 'security', label: 'Security Whitepaper' },
                  { id: 'compliance', label: 'Compliance SLA' },
                ].map(d => (
                  <button
                    key={d.id}
                    onClick={() => setDocType(d.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      docType === d.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                        : 'bg-white/5 border border-theme text-theme-secondary hover:bg-white/10'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveLegal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Document Title</label>
                  <input
                    type="text"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-theme focus:ring-2 focus:ring-cyan-400 outline-none text-xs text-theme-primary"
                    value={legalForm.title}
                    onChange={e => setLegalForm({ ...legalForm, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Version Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2.1.0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-theme focus:ring-2 focus:ring-cyan-400 outline-none text-xs font-mono text-theme-primary"
                    value={legalForm.version}
                    onChange={e => setLegalForm({ ...legalForm, version: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-theme-primary mb-1.5 block">Markdown Content</label>
                <textarea
                  rows={14}
                  required
                  className="w-full p-4 rounded-xl bg-white/5 border border-theme focus:ring-2 focus:ring-cyan-400 outline-none text-xs font-mono text-theme-primary leading-relaxed resize-y"
                  value={legalForm.content}
                  onChange={e => setLegalForm({ ...legalForm, content: e.target.value })}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary py-2.5 px-5 text-xs font-bold shadow-lg shadow-cyan-500/25 flex items-center gap-2"
              >
                <Save size={14} />
                <span>{loading ? 'Publishing...' : 'Publish Update'}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-4 glass-card p-6">
            <h4 className="text-sm font-bold text-theme-primary font-outfit mb-4 flex items-center gap-2">
              <History size={16} className="text-cyan-400" />
              <span>Version History Log</span>
            </h4>
            <div className="space-y-3">
              {legalHistory.length > 0 ? (
                legalHistory.map((h, i) => (
                  <div key={i} className="p-3 rounded-xl border border-theme bg-white/5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-400 font-mono">v{h.version}</span>
                      <span className="text-[10px] text-theme-tertiary">
                        {new Date(h.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-theme-secondary text-[11px] mt-1">{h.title}</p>
                    <span className="text-[10px] text-theme-tertiary block mt-0.5">By {h.changedBy}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-theme-tertiary">No previous version revisions recorded.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Contact Inquiries */}
      {activeTab === 'contact' && (
        <div className="glass-card p-6 sm:p-8">
          <h4 className="text-lg font-bold text-theme-primary font-outfit mb-4 flex items-center gap-2">
            <Inbox size={18} className="text-cyan-400" />
            <span>Contact Form Inquiries</span>
          </h4>
          <div className="space-y-3">
            {contactInbox.length > 0 ? (
              contactInbox.map((msg, i) => (
                <div key={i} className="p-4 rounded-xl border border-theme bg-white/5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-theme-primary text-sm">{msg.name}</span>
                      <span className="text-xs font-mono text-cyan-400">&lt;{msg.email}&gt;</span>
                    </div>
                    <p className="text-xs text-theme-secondary mt-1.5 leading-relaxed">{msg.message}</p>
                  </div>
                  <span className="text-[10px] font-mono text-theme-tertiary whitespace-nowrap">
                    {new Date(msg.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-theme-tertiary text-xs">No inquiries submitted yet.</div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Careers */}
      {activeTab === 'careers' && (
        <div className="glass-card p-6 sm:p-8">
          <h4 className="text-lg font-bold text-theme-primary font-outfit mb-4 flex items-center gap-2">
            <Briefcase size={18} className="text-cyan-400" />
            <span>Job Applications</span>
          </h4>
          <div className="space-y-3">
            {applications.length > 0 ? (
              applications.map((app, i) => (
                <div key={i} className="p-4 rounded-xl border border-theme bg-white/5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-theme-primary text-sm">{app.fullName || app.name}</span>
                      <span className="text-xs font-mono text-cyan-400">{app.role || 'General Application'}</span>
                    </div>
                    <p className="text-xs text-theme-secondary mt-1.5 leading-relaxed">{app.coverLetter || app.notes}</p>
                  </div>
                  <span className="text-[10px] font-mono text-theme-tertiary whitespace-nowrap">
                    {new Date(app.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-theme-tertiary text-xs">No job applications submitted yet.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
