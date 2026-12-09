import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { UserSession } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: UserSession, flagTriggered?: string) => void;
  apiFetch: (url: string, init?: RequestInit) => Promise<{ status: number; data: Record<string, unknown> }>;
}

export function AuthModal({ open, onClose, onSuccess, apiFetch }: AuthModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sqlTrace, setSqlTrace] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSqlTrace(null);

    try {
      const { status, data } = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (typeof data.simulatedQuery === 'string') {
        setSqlTrace(data.simulatedQuery);
      }

      if (status >= 400 || !data.authenticated) {
        setErrorMsg(String(data.error || 'Authentication failed'));
      } else {
        onSuccess(
          data.user as UserSession,
          typeof data.flagTriggered === 'string' ? data.flagTriggered : undefined
        );
        onClose();
      }
    } catch {
      setErrorMsg('Network error reaching authentication endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const fillCustomerDemo = () => {
    setUsername('customer');
    setPassword('kestrel2026');
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="auth-modal-title" className="text-lg font-semibold text-slate-900">
            Sign In to Kestrel Portal
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 mb-1.5">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div className="space-y-1">
                <p className="font-medium">{errorMsg}</p>
                {sqlTrace && (
                  <pre className="font-mono text-[11px] bg-white/80 p-2 rounded border border-red-100 overflow-x-auto whitespace-pre-wrap">
                    {sqlTrace}
                  </pre>
                )}
              </div>
            </div>
          )}

          <div className="pt-1 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={fillCustomerDemo}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Use demo customer account
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Demo credentials: <code className="font-mono text-slate-700">customer</code> /{' '}
              <code className="font-mono text-slate-700">kestrel2026</code>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
