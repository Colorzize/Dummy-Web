import React, { useState, useEffect, useCallback } from 'react';
import {
  Terminal,
  ShieldAlert,
  Lock,
  Users,
  RefreshCw,
  Package,
  Plus,
} from 'lucide-react';
import { OrderRecord, Product, UserSession } from '../types';

interface PortalViewSharedProps {
  user: UserSession | null;
  labEnabled: boolean;
  apiFetch: (url: string, init?: RequestInit) => Promise<{ status: number; data: Record<string, unknown> }>;
  onFlagCaptured: (flag: string) => void;
  onOpenAuth: () => void;
}

/* ============================================================================
 * 1. ORDERS VIEW
 * ==========================================================================*/
export function OrdersView({
  user,
  apiFetch,
  onFlagCaptured,
  onOpenAuth,
  refreshKey,
}: PortalViewSharedProps & { refreshKey: number }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [lookupId, setLookupId] = useState('1042');
  const [lookedUpOrder, setLookedUpOrder] = useState<OrderRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadMyOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    const { status, data } = await apiFetch('/api/orders');
    if (status < 400 && Array.isArray(data.orders)) {
      setOrders(data.orders as OrderRecord[]);
    }
    setLoading(false);
  }, [user, apiFetch]);

  useEffect(() => {
    loadMyOrders();
  }, [loadMyOrders, refreshKey]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookedUpOrder(null);
    const { status, data } = await apiFetch(`/api/orders/${encodeURIComponent(lookupId.trim())}`);
    if (status >= 400) {
      setLookupError(String(data.error || 'Order not found'));
    } else if (data.order) {
      setLookedUpOrder(data.order as OrderRecord);
      if (typeof data.flagTriggered === 'string') {
        onFlagCaptured(data.flagTriggered);
      }
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-950">Orders & Invoice Lookup</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review your order history or verify an invoice by confirmation number
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Invoice Lookup</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter an order confirmation number to retrieve receipt status and delivery details.
            </p>
          </div>
          <form onSubmit={handleLookup} className="flex items-center gap-2">
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="e.g. 1042"
              aria-label="Order confirmation number"
              className="w-36 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Fetch Receipt
            </button>
          </form>
        </div>

        {lookupError && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            {lookupError}
          </p>
        )}

        {lookedUpOrder && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 font-mono">
                Order #{lookedUpOrder.id} · {lookedUpOrder.customerName}
              </span>
              <span className="text-slate-600 tabular-nums font-medium">
                ${lookedUpOrder.total.toLocaleString()} · {lookedUpOrder.status}
              </span>
            </div>
            <p className="text-slate-700">
              {lookedUpOrder.itemName} (Qty {lookedUpOrder.quantity}) — {lookedUpOrder.createdAt}
            </p>
            <p className="text-xs font-mono text-slate-600 bg-white p-2.5 rounded border border-slate-200">
              Fulfillment note: {lookedUpOrder.internalNote}
            </p>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Your Account Orders</h2>
          {user && (
            <button
              type="button"
              onClick={loadMyOrders}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          )}
        </div>

        {!user ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">Sign in to view orders tied to your account.</p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : loading ? (
          <div className="p-8 text-sm text-slate-500">Loading order history...</div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-sm text-slate-500">No orders found for this account.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3 font-medium">Order</th>
                  <th className="px-6 py-3 font-medium">Item</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-mono text-slate-900">#{order.id}</td>
                    <td className="px-6 py-3.5 text-slate-700">{order.itemName}</td>
                    <td className="px-6 py-3.5 text-slate-500 tabular-nums">{order.createdAt}</td>
                    <td className="px-6 py-3.5 text-slate-700">{order.status}</td>
                    <td className="px-6 py-3.5 text-right font-medium text-slate-900 tabular-nums">
                      ${order.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. DIAGNOSTICS VIEW
 * ==========================================================================*/
export function DiagnosticsView({
  apiFetch,
  onFlagCaptured,
}: Omit<PortalViewSharedProps, 'user' | 'onOpenAuth' | 'labEnabled'>) {
  const [host, setHost] = useState('127.0.0.1');
  const [output, setOutput] = useState<string>('');
  const [executedCmd, setExecutedCmd] = useState<string>('');
  const [running, setRunning] = useState(false);

  const handleRunPing = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    const { data } = await apiFetch('/api/diagnostics/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host }),
    });

    setExecutedCmd(String(data.simulatedCommand || ''));
    setOutput(String(data.output || data.error || 'No response'));
    if (typeof data.flagTriggered === 'string') {
      onFlagCaptured(data.flagTriggered);
    }
    setRunning(false);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-950">Network Diagnostics</h1>
        <p className="text-sm text-slate-500 mt-1">
          Check appliance reachability and latency using the gateway ICMP probe utility
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <form onSubmit={handleRunPing} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="ping-host" className="block text-xs font-medium text-slate-700 mb-1.5">
              Target IP or Hostname
            </label>
            <input
              id="ping-host"
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="e.g. 127.0.0.1 or gateway.kestrel.local"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>
          <div className="sm:self-end">
            <button
              type="submit"
              disabled={running}
              className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {running ? 'Running Probe...' : 'Run Ping Probe'}
            </button>
          </div>
        </form>

        <div className="bg-slate-950 text-slate-100 rounded-lg p-5 font-mono text-xs space-y-3 overflow-x-auto">
          <div className="flex items-center gap-2 text-slate-400 border-b border-slate-800 pb-2">
            <Terminal className="w-3.5 h-3.5" />
            <span>{executedCmd || 'ICMP Ping Utility'}</span>
          </div>
          <pre className="whitespace-pre-wrap leading-relaxed text-slate-200">
            {output || 'Enter a target IP address or hostname and run the probe to inspect latency.'}
          </pre>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ADMIN VIEW
 * ==========================================================================*/
export function AdminView({
  user,
  labEnabled,
  apiFetch,
  onFlagCaptured,
  onOpenAuth,
}: PortalViewSharedProps) {
  const [directory, setDirectory] = useState<UserSession[]>([]);
  const [inventory, setInventory] = useState<Product[]>([]);
  const [stockInputs, setStockInputs] = useState<Record<number, string>>({});
  const [stockNotice, setStockNotice] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const [{ status, data }, prodRes] = await Promise.all([
      apiFetch('/api/admin/users'),
      apiFetch('/api/admin/products'),
    ]);
    if (status >= 400) {
      setErrorMsg(String(data.error || 'Access denied'));
      setDirectory([]);
      setInventory([]);
    } else {
      if (Array.isArray(data.users)) {
        setDirectory(data.users as UserSession[]);
      }
      if (prodRes.status < 400 && Array.isArray(prodRes.data.products)) {
        const loaded = prodRes.data.products as Product[];
        setInventory(loaded);
        setStockInputs((prev) => {
          const next = { ...prev };
          for (const p of loaded) {
            if (!next[p.id]) next[p.id] = '10';
          }
          return next;
        });
      }
      if (typeof data.flagTriggered === 'string') {
        onFlagCaptured(data.flagTriggered);
        if (labEnabled) {
          setStatusMsg(`Admin directory unlocked — ${data.flagTriggered}`);
        }
      }
    }
  }, [apiFetch, onFlagCaptured, labEnabled]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory, user]);

  const handleAddStock = async (product: Product) => {
    setStockNotice(null);
    const amount = Number(stockInputs[product.id] || '0');
    const { status, data } = await apiFetch(`/api/admin/products/${product.id}/stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    if (status >= 400) {
      setStockNotice(String(data.error || 'Failed to update stock'));
    } else if (Array.isArray(data.products)) {
      setInventory(data.products as Product[]);
      const updated = data.product as Product;
      setStockNotice(
        `Added ${amount} units to ${updated.name} (new stock: ${updated.stock}).`
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Admin Console</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage hardware stock levels and inspect internal account records
          </p>
        </div>
        <button
          type="button"
          onClick={loadDirectory}
          className="px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer self-start"
        >
          Refresh Console
        </button>
      </div>

      {statusMsg && labEnabled && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 font-medium flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-500">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900">{errorMsg}</h2>
            <p className="text-sm text-slate-500">
              {user
                ? `Your active account role ("${user.role}") does not have permission to access administrator tools.`
                : 'Sign in with an administrator account to manage inventory and view the user registry.'}
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Inventory & Stock Management */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Package className="w-4 h-4 text-slate-500" />
                <span>Inventory &amp; Stock Management ({inventory.length})</span>
              </div>
              {stockNotice && (
                <span className="text-xs font-medium text-emerald-700">{stockNotice}</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3 font-medium">SKU</th>
                    <th className="px-6 py-3 font-medium">Product</th>
                    <th className="px-6 py-3 font-medium">Price</th>
                    <th className="px-6 py-3 font-medium">Current Stock</th>
                    <th className="px-6 py-3 font-medium text-right">Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {inventory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-mono text-slate-600">{item.sku}</td>
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.category}</div>
                      </td>
                      <td className="px-6 py-3.5 tabular-nums text-slate-700">
                        ${item.price.toLocaleString()}
                      </td>
                      <td className="px-6 py-3.5 tabular-nums">
                        {item.stock <= 0 ? (
                          <span className="text-red-700 font-semibold">0 · Out of Stock</span>
                        ) : (
                          <span className="text-slate-900 font-medium">{item.stock} units</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="number"
                            min={1}
                            max={9999}
                            value={stockInputs[item.id] ?? '10'}
                            onChange={(e) =>
                              setStockInputs((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            aria-label={`Quantity to add for ${item.name}`}
                            className="w-20 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg text-right"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddStock(item)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Stock
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Registered Accounts */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Users className="w-4 h-4 text-slate-500" />
              <span>Registered Accounts ({directory.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-6 py-3 font-medium">ID</th>
                    <th className="px-6 py-3 font-medium">Username</th>
                    <th className="px-6 py-3 font-medium">Full Name</th>
                    <th className="px-6 py-3 font-medium">Department</th>
                    <th className="px-6 py-3 font-medium">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {directory.map((acct) => (
                    <tr key={acct.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-mono text-slate-700 tabular-nums">{acct.id}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-900">{acct.username}</td>
                      <td className="px-6 py-3.5 text-slate-700">{acct.fullName}</td>
                      <td className="px-6 py-3.5 text-slate-500">{acct.department}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-900">{acct.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
