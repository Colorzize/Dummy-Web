import { useState, useCallback, useEffect } from 'react';
import { Flag, X } from 'lucide-react';
import { AppSection, HttpLogEntry, UserSession } from './types';
import { TopBar } from './components/TopBar';
import { CatalogView } from './components/CatalogView';
import {
  OrdersView,
  DiagnosticsView,
  AdminView,
} from './components/PortalViews';
import { GuideView } from './components/GuideView';
import { SupportPage } from './components/SupportPage';
import { AuthModal } from './components/AuthModal';
import { LabDrawer } from './components/LabDrawer';

const STORAGE_FLAGS_KEY = 'kestrel_lab_captured_flags';
const STORAGE_LAB_ENABLED_KEY = 'kestrel_lab_enabled';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('catalog');
  const [user, setUser] = useState<UserSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);

  const [labEnabled, setLabEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LAB_ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [capturedFlags, setCapturedFlags] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FLAGS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [toastFlag, setToastFlag] = useState<string | null>(null);
  const [httpLogs, setHttpLogs] = useState<HttpLogEntry[]>([]);

  const handleToggleLab = (enabled: boolean) => {
    setLabEnabled(enabled);
    if (!enabled) {
      setToastFlag(null);
    }
    try {
      localStorage.setItem(STORAGE_LAB_ENABLED_KEY, String(enabled));
    } catch {
      // Ignore storage quota errors
    }
  };

  const recordFlag = useCallback(
    (flag: string) => {
      if (!flag) return;
      setCapturedFlags((prev) => {
        if (prev.includes(flag)) return prev;
        const next = [...prev, flag];
        try {
          localStorage.setItem(STORAGE_FLAGS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        if (labEnabled) {
          setToastFlag(flag);
        }
        return next;
      });
    },
    [labEnabled]
  );

  useEffect(() => {
    if (!toastFlag) return;
    const timer = setTimeout(() => setToastFlag(null), 5000);
    return () => clearTimeout(timer);
  }, [toastFlag]);

  const apiFetch = useCallback(
    async (
      url: string,
      init?: RequestInit
    ): Promise<{ status: number; data: Record<string, unknown> }> => {
      const started = performance.now();
      const method = init?.method || 'GET';
      const requestBody = typeof init?.body === 'string' ? init.body : undefined;

      const res = await fetch(url, {
        ...init,
        credentials: 'include',
      });
      const durationMs = Math.round(performance.now() - started);

      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        data = {};
      }

      const flagTriggered =
        typeof data.flagTriggered === 'string' ? data.flagTriggered : undefined;
      if (flagTriggered) {
        recordFlag(flagTriggered);
      }

      const logEntry: HttpLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        method,
        url,
        status: res.status,
        durationMs,
        requestBody,
        responsePreview: JSON.stringify(data, null, 2).slice(0, 1200),
        flagTriggered,
      };
      setHttpLogs((prev) => [logEntry, ...prev].slice(0, 40));

      return { status: res.status, data };
    },
    [recordFlag]
  );

  const refreshSession = useCallback(async () => {
    const { data } = await apiFetch('/api/auth/me');
    if (data.authenticated && data.user) {
      setUser(data.user as UserSession);
    } else {
      setUser(null);
    }
  }, [apiFetch]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const handleResetSandbox = async () => {
    await apiFetch('/api/lab/reset', { method: 'POST' });
    setUser(null);
    setCapturedFlags([]);
    setHttpLogs([]);
    localStorage.removeItem(STORAGE_FLAGS_KEY);
    setOrdersRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
        {activeSection === 'catalog' && (
          <CatalogView
            user={user}
            labEnabled={labEnabled}
            apiFetch={apiFetch}
            onFlagCaptured={recordFlag}
            onOrderCreated={() => setOrdersRefreshKey((k) => k + 1)}
          />
        )}

        {activeSection === 'orders' && (
          <OrdersView
            user={user}
            labEnabled={labEnabled}
            apiFetch={apiFetch}
            onFlagCaptured={recordFlag}
            onOpenAuth={() => setAuthModalOpen(true)}
            refreshKey={ordersRefreshKey}
          />
        )}

        {activeSection === 'diagnostics' && (
          <DiagnosticsView apiFetch={apiFetch} onFlagCaptured={recordFlag} />
        )}

        {activeSection === 'admin' && (
          <AdminView
            user={user}
            labEnabled={labEnabled}
            apiFetch={apiFetch}
            onFlagCaptured={recordFlag}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeSection === 'guide' && (
          <GuideView
            labEnabled={labEnabled}
            onToggleLab={handleToggleLab}
            capturedFlags={capturedFlags}
            onNavigate={setActiveSection}
            onResetSandbox={handleResetSandbox}
          />
        )}

        {activeSection === 'support' && (
          <SupportPage
            apiFetch={apiFetch}
            onFlagCaptured={recordFlag}
            labEnabled={labEnabled}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Kestrel Hardware Systems · Enterprise Security Appliances</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setActiveSection('support');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-medium text-slate-700 hover:text-slate-950 transition-colors cursor-pointer"
            >
              Support
            </button>
            <a
              href="mailto:dummynotreal@email.com"
              className="hover:text-slate-900 transition-colors"
            >
              dummynotreal@email.com
            </a>
            <span className="tabular-nums">(123)123-9999</span>
          </div>
        </div>
      </footer>

      {/* Flag Captured Notification Banner (only visible when Security Lab is enabled) */}
      {labEnabled && toastFlag && (
        <div
          className="fixed bottom-16 right-5 z-50 max-w-sm bg-emerald-950 text-white border border-emerald-700 rounded-xl shadow-xl p-4 flex items-start gap-3"
          role="status"
        >
          <Flag className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-0.5">
            <p className="text-xs font-semibold text-emerald-200">Vulnerability Verified</p>
            <p className="text-xs font-mono break-all">{toastFlag}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastFlag(null)}
            className="text-emerald-300 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(loggedInUser, flag) => {
          setUser(loggedInUser);
          if (flag) recordFlag(flag);
        }}
        apiFetch={apiFetch}
      />

      {labEnabled && (
        <LabDrawer
          capturedFlags={capturedFlags}
          httpLogs={httpLogs}
          onNavigate={setActiveSection}
          onRefreshSession={refreshSession}
          onResetSandbox={handleResetSandbox}
          onClearLogs={() => setHttpLogs([])}
        />
      )}
    </div>
  );
}
