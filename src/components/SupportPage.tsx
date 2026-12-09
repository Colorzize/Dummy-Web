import React, { useState } from 'react';
import { Mail, Phone, Clock, FileText, CheckCircle2 } from 'lucide-react';

interface SupportPageProps {
  apiFetch: (url: string, init?: RequestInit) => Promise<{ status: number; data: Record<string, unknown> }>;
  onFlagCaptured: (flag: string) => void;
  labEnabled: boolean;
}

const PUBLIC_DOCS = [
  {
    file: 'kestrel-key-datasheet.txt',
    title: 'Kestrel Titanium Security Key — Datasheet',
    meta: 'Hardware Spec · TXT',
  },
  {
    file: 'edge-gateway-guide.txt',
    title: 'Edge Gateway 400 — Deployment Guide',
    meta: 'Quick Start · TXT',
  },
  {
    file: 'warranty-policy.txt',
    title: 'Enterprise Hardware Warranty Policy',
    meta: 'RMA & Coverage · TXT',
  },
];

export function SupportPage({ apiFetch, onFlagCaptured }: SupportPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Hardware RMA & Warranty');
  const [message, setMessage] = useState('');
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const [selectedDocTitle, setSelectedDocTitle] = useState<string | null>(null);
  const [docContent, setDocContent] = useState<string>('');
  const [docError, setDocError] = useState<string | null>(null);

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    const ticketNum = `KSL-${Math.floor(10000 + Math.random() * 90000)}`;
    setSubmittedTicketId(ticketNum);
    setMessage('');
  };

  const handleOpenDocument = async (file: string, title: string) => {
    setDocError(null);
    setSelectedDocTitle(title);
    const { status, data } = await apiFetch(`/api/files?name=${encodeURIComponent(file)}`);
    if (status >= 400) {
      setDocError(String(data.error || 'Document unavailable'));
      setDocContent('');
    } else {
      setDocContent(String(data.content || ''));
      if (typeof data.flagTriggered === 'string') {
        onFlagCaptured(data.flagTriggered);
      }
    }
  };

  return (
    <div className="space-y-10">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-3xl font-bold text-slate-950 tracking-tight">Customer Support</h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Reach our hardware engineering desk for RMA requests, deployment assistance, or warranty
          documentation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Contact Info + Public Documentation */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-950">Direct Contact</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">Support Email</p>
                  <a
                    href="mailto:dummynotreal@email.com"
                    className="font-medium text-slate-900 hover:text-blue-700"
                  >
                    dummynotreal@email.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">Telephone Desk</p>
                  <a
                    href="tel:1231239999"
                    className="font-medium text-slate-900 tabular-nums hover:text-blue-700"
                  >
                    (123)123-9999
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">Operating Hours</p>
                  <p className="text-slate-700">Monday – Friday, 08:00 – 18:00 UTC</p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-950">Product Manuals</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Standard reference sheets for Kestrel hardware appliances
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {PUBLIC_DOCS.map((doc) => (
                <button
                  key={doc.file}
                  type="button"
                  onClick={() => handleOpenDocument(doc.file, doc.title)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                      <p className="text-xs text-slate-500">{doc.meta}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-700 shrink-0">View</span>
                </button>
              ))}
            </div>

            {selectedDocTitle && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-800">{selectedDocTitle}</p>
                {docError ? (
                  <p className="text-xs text-red-700">{docError}</p>
                ) : (
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 whitespace-pre-wrap overflow-x-auto">
                    {docContent}
                  </pre>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Support Ticket Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 lg:p-8 space-y-6 self-start">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Open a Support Ticket</h2>
            <p className="text-xs text-slate-500 mt-1">
              Submit your inquiry and our team will reply to your registered email address.
            </p>
          </div>

          {submittedTicketId && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Ticket {submittedTicketId} received</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Our support desk at dummynotreal@email.com has logged your request.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleTicketSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="support-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Andi Pratama"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>

              <div>
                <label htmlFor="support-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label htmlFor="support-topic" className="block text-xs font-medium text-slate-700 mb-1.5">
                Inquiry Category
              </label>
              <select
                id="support-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              >
                <option value="Hardware RMA & Warranty">Hardware RMA & Warranty</option>
                <option value="Edge Gateway Configuration">Edge Gateway Configuration</option>
                <option value="Order & Billing">Order & Billing</option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>

            <div>
              <label htmlFor="support-message" className="block text-xs font-medium text-slate-700 mb-1.5">
                Message
              </label>
              <textarea
                id="support-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your hardware serial number, order reference, or technical issue..."
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Send Message
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
