import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  X,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { LAB_CHALLENGES } from '../data/challenges';
import { AppSection, HttpLogEntry } from '../types';

interface LabDrawerProps {
  capturedFlags: string[];
  httpLogs: HttpLogEntry[];
  onNavigate: (section: AppSection) => void;
  onRefreshSession: () => Promise<void>;
  onResetSandbox: () => Promise<void>;
  onClearLogs: () => void;
}

type LabTab = 'challenges' | 'inspector' | 'cookie';

function readCookieValue(name: string): string {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : '';
}

export function LabDrawer({
  capturedFlags,
  httpLogs,
  onNavigate,
  onRefreshSession,
  onResetSandbox,
  onClearLogs,
}: LabDrawerProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LabTab>('challenges');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [rawCookie, setRawCookie] = useState('');
  const [decodedJson, setDecodedJson] = useState('');
  const [cookieStatus, setCookieStatus] = useState<string | null>(null);

  const syncCookieFromBrowser = () => {
    const val = readCookieValue('kestrel_session');
    setRawCookie(val);
    if (!val) {
      setDecodedJson('');
      return;
    }
    try {
      const text = atob(val);
      const formatted = JSON.stringify(JSON.parse(text), null, 2);
      setDecodedJson(formatted);
    } catch {
      setDecodedJson(val);
    }
  };

  useEffect(() => {
    if (open && activeTab === 'cookie') {
      syncCookieFromBrowser();
    }
  }, [open, activeTab]);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const applyEditedCookie = async () => {
    setCookieStatus(null);
    try {
      const parsed = JSON.parse(decodedJson);
      const encoded = btoa(JSON.stringify(parsed));
      document.cookie = `kestrel_session=${encodeURIComponent(encoded)}; path=/; SameSite=Lax`;
      setRawCookie(encoded);
      await onRefreshSession();
      setCookieStatus('Updated kestrel_session cookie and refreshed session.');
    } catch {
      setCookieStatus('Invalid JSON — check syntax before applying.');
    }
  };

  return (
    <>
      {/* Floating compact trigger button */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg shadow-lg border border-slate-700 flex items-center gap-2.5 cursor-pointer transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span className="whitespace-nowrap">
            Security Lab ·{' '}
            <span className="font-mono tabular-nums">
              {capturedFlags.length}/{LAB_CHALLENGES.length}
            </span>{' '}
            Flags
          </span>
        </button>
      </div>

      {/* Slide-over Lab Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Security Testing Lab Drawer"
        >
          <div className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  Security Testing Lab & Inspector
                </h2>
                <p className="text-xs text-slate-500">
                  {capturedFlags.length} of {LAB_CHALLENGES.length} vulnerabilities verified in this
                  sandbox
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetSandbox}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                  aria-label="Close Security Lab"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Segmented Tab Bar */}
            <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-1">
              {(
                [
                  { id: 'challenges', label: `Challenges (${capturedFlags.length}/${LAB_CHALLENGES.length})` },
                  { id: 'inspector', label: `HTTP Inspector (${httpLogs.length})` },
                  { id: 'cookie', label: 'Cookie & Token Lab' },
                ] as { id: LabTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-950 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'challenges' && (
                <div className="space-y-3">
                  {LAB_CHALLENGES.map((ch) => {
                    const solved = capturedFlags.includes(ch.id);
                    const isExpanded = expandedId === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`border rounded-xl overflow-hidden ${
                          solved ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="p-4 flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                              <span className="font-mono">{ch.number}.</span>
                              <span>{ch.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{ch.difficulty}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  solved ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                                }
                              >
                                {solved ? 'Captured' : 'Open'}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-slate-950">{ch.title}</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">{ch.summary}</p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onNavigate(ch.targetSection);
                                setOpen(false);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              Target
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : ch.id)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                              aria-label="Toggle challenge hint"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 border-t border-slate-200/80 bg-slate-50/70 space-y-3 text-xs">
                            <div>
                              <span className="font-semibold text-slate-800">Endpoint: </span>
                              <code className="font-mono text-slate-700">{ch.endpoint}</code>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-800">Hint: </span>
                              <span className="text-slate-600">{ch.hint}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2.5">
                              <code className="font-mono text-[11px] text-slate-900 break-all">
                                {ch.sampleInput}
                              </code>
                              <button
                                type="button"
                                onClick={() => handleCopy(ch.id, ch.sampleInput)}
                                className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                {copiedKey === ch.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-700" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="text-slate-600">
                              <span className="font-semibold text-slate-800">Remediation: </span>
                              {ch.remediation}
                            </div>
                            {solved && (
                              <div className="font-mono text-emerald-800 font-medium">
                                Flag: {ch.id}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'inspector' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">
                      Live trace of API requests made during this testing session
                    </p>
                    {httpLogs.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearLogs}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Clear logs
                      </button>
                    )}
                  </div>

                  {httpLogs.length === 0 ? (
                    <div className="p-8 text-center border border-slate-200 rounded-xl text-xs text-slate-500">
                      No API calls captured yet. Interact with Search, Sign In, Orders, or Diagnostics.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {httpLogs.map((log) => (
                        <div
                          key={log.id}
                          className="border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-slate-900">{log.method}</span>
                              <span className="text-slate-700 truncate">{log.url}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <span
                                className={
                                  log.status >= 400
                                    ? 'text-red-700 font-semibold'
                                    : 'text-emerald-700 font-semibold'
                                }
                              >
                                {log.status}
                              </span>
                              <span className="text-slate-400">{log.durationMs}ms</span>
                            </div>
                          </div>

                          {log.flagTriggered && (
                            <div className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded font-mono text-emerald-800 font-medium">
                              Triggered: {log.flagTriggered}
                            </div>
                          )}

                          {log.requestBody && (
                            <pre className="bg-slate-50 p-2 rounded border border-slate-200 font-mono text-[11px] overflow-x-auto text-slate-700">
                              Request: {log.requestBody}
                            </pre>
                          )}

                          <pre className="bg-slate-950 text-slate-100 p-2.5 rounded font-mono text-[11px] overflow-x-auto max-h-40">
                            {log.responsePreview}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'cookie' && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Active <code className="font-mono">kestrel_session</code> Cookie
                      </h3>
                      <button
                        type="button"
                        onClick={syncCookieFromBrowser}
                        className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        Reload from browser
                      </button>
                    </div>
                    <p className="text-xs text-slate-600">
                      Sign in with <code className="font-mono">customer / kestrel2026</code> first,
                      then edit the decoded JSON payload below (for example changing{' '}
                      <code className="font-mono">&quot;role&quot;: &quot;admin&quot;</code>) and
                      apply it to test broken session verification.
                    </p>
                  </div>

                  {!rawCookie ? (
                    <div className="p-6 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                      No <code className="font-mono">kestrel_session</code> cookie is currently set.
                      Sign in first to inspect the session token.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Raw Base64 Cookie Value
                        </label>
                        <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-lg font-mono text-[11px] break-all text-slate-700">
                          {rawCookie}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="cookie-json-editor"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Decoded Payload (Editable)
                        </label>
                        <textarea
                          id="cookie-json-editor"
                          rows={8}
                          value={decodedJson}
                          onChange={(e) => setDecodedJson(e.target.value)}
                          className="w-full p-3 font-mono text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={applyEditedCookie}
                          className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Encode & Apply Cookie
                        </button>
                        {cookieStatus && (
                          <span className="text-xs text-slate-700 font-medium">{cookieStatus}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Test with external CLI tools (curl)
                    </h4>
                    <pre className="p-3 bg-slate-950 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto">
                      {`curl -s "${window.location.origin}/api/orders/1000"`}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
