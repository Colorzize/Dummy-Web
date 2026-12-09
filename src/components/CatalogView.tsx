import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ShoppingBag,
  X,
  Plus,
  Minus,
  Star,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { Product, Review, UserSession } from '../types';

interface CartItem {
  product: Product;
  quantity: number;
  customUnitPrice?: number;
}

interface CatalogViewProps {
  user: UserSession | null;
  labEnabled: boolean;
  apiFetch: (url: string, init?: RequestInit) => Promise<{ status: number; data: Record<string, unknown> }>;
  onFlagCaptured: (flag: string) => void;
  onOrderCreated: () => void;
}

export function CatalogView({
  user,
  labEnabled,
  apiFetch,
  onFlagCaptured,
  onOrderCreated,
}: CatalogViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [simulatedSql, setSimulatedSql] = useState<string | null>(null);
  const [leakedRows, setLeakedRows] = useState<Array<Record<string, unknown>>>([]);
  const [reflectedNotice, setReflectedNotice] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewAuthor, setReviewAuthor] = useState(user?.fullName || '');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedProductImgs, setFailedProductImgs] = useState<Record<number, boolean>>({});

  const fetchProducts = useCallback(
    async (query: string) => {
      setLoading(true);
      setSqlError(null);
      setLeakedRows([]);
      setReflectedNotice(null);

      try {
        const url = query
          ? `/api/products?q=${encodeURIComponent(query)}`
          : '/api/products';
        const { status, data } = await apiFetch(url);

        if (typeof data.simulatedQuery === 'string') {
          setSimulatedSql(data.simulatedQuery);
        }

        if (status >= 400) {
          setSqlError(String(data.error || 'Search query failed'));
          setProducts([]);
        } else {
          setProducts(Array.isArray(data.products) ? (data.products as Product[]) : []);
          if (Array.isArray(data.leakedRows)) {
            setLeakedRows(data.leakedRows as Array<Record<string, unknown>>);
          }
          if (typeof data.reflectedQuery === 'string' && data.reflectedQuery.length > 0) {
            setReflectedNotice(data.reflectedQuery);
          }
          if (typeof data.flagTriggered === 'string') {
            onFlagCaptured(data.flagTriggered);
          }
        }
      } catch {
        setSqlError('Failed to connect to catalog API.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, onFlagCaptured]
  );

  useEffect(() => {
    fetchProducts('');
  }, [fetchProducts]);

  useEffect(() => {
    if (user?.fullName && !reviewAuthor) {
      setReviewAuthor(user.fullName);
    }
  }, [user, reviewAuthor]);

  const openProductDetail = async (product: Product) => {
    setSelectedProduct(product);
    setReviewStatus(null);
    const { data } = await apiFetch(`/api/reviews?productId=${product.id}`);
    setReviews(Array.isArray(data.reviews) ? (data.reviews as Review[]) : []);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(searchQuery);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setReviewStatus(null);

    const { status, data } = await apiFetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: selectedProduct.id,
        author: reviewAuthor || 'Anonymous',
        rating: reviewRating,
        comment: reviewComment,
      }),
    });

    if (status < 400 && data.review) {
      setReviews((prev) => [data.review as Review, ...prev]);
      setReviewComment('');
      if (data.xssDetected && typeof data.flagTriggered === 'string') {
        onFlagCaptured(data.flagTriggered);
        setReviewStatus(
          labEnabled
            ? `Unsanitized script payload detected in stored review — ${data.flagTriggered}`
            : 'Review published to catalog.'
        );
      } else {
        setReviewStatus('Review published to catalog.');
      }
    }
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCheckoutMessage(null);
  };

  const updateCartItem = (productId: number, patch: Partial<CartItem>) => {
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, ...patch } : item))
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const cartSubtotal = cart.reduce((sum, item) => {
    const unit = item.customUnitPrice ?? item.product.price;
    return sum + unit * item.quantity;
  }, 0);

  const effectiveTotal =
    couponCode.trim().toUpperCase() === 'WELCOME10'
      ? Number((cartSubtotal * 0.9).toFixed(2))
      : cartSubtotal;

  const handleCheckout = async () => {
    setCheckoutMessage(null);
    const payload = {
      couponCode,
      clientTotal: effectiveTotal,
      items: cart.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        unitPrice: item.customUnitPrice ?? item.product.price,
      })),
    };

    const { status, data } = await apiFetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (status < 400 && data.order) {
      const created = data.order as { id: number; total: number };
      if (typeof data.flagTriggered === 'string') {
        onFlagCaptured(data.flagTriggered);
        setCheckoutMessage(
          labEnabled
            ? `Order #${created.id} accepted at $${created.total}. Server trusted modified pricing (${data.flagTriggered}).`
            : `Order #${created.id} confirmed — Total $${created.total}.`
        );
      } else {
        setCheckoutMessage(`Order #${created.id} confirmed — Total $${created.total}.`);
      }
      setCart([]);
      onOrderCreated();
    }
  };

  const scrollToCatalog = () => {
    document.getElementById('hardware-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const totalCartItems = cart.reduce((acc, i) => acc + Math.max(0, i.quantity), 0);

  return (
    <div className="space-y-12">
      {/* Split Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-center space-y-6">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            Kestrel Hardware Systems · Enterprise Security Appliances
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-950 text-balance leading-[1.12]">
            Infrastructure hardware built for zero-trust teams.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            Browse FIDO2 authentication tokens, passively cooled edge gateways, and FIPS-validated
            encrypted storage engineered for enterprise infrastructure and branch deployments.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="px-6 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Browse Hardware
            </button>
            <span className="text-xs text-slate-500">
              4 hardware appliances · Ships within 24 hours
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[280px] bg-slate-100">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_kestrel_hardware_1796812007775.jpg"
              alt="Kestrel enterprise server rack and hardware appliances"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-500 bg-slate-100">
              <Cpu className="w-10 h-10 mb-3 text-slate-400" />
              <span className="text-sm font-medium">Kestrel Server Appliance Rack</span>
            </div>
          )}
        </div>
      </section>

      {/* Catalog Toolbar + Search */}
      <section id="hardware-catalog" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">Hardware Catalog</h2>
            <p className="text-sm text-slate-500 mt-1">
              Search appliances by SKU, model, or category
            </p>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search appliances by model or SKU..."
                  aria-label="Search hardware catalog"
                  className="w-64 sm:w-80 pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Search
              </button>
            </form>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">Cart ({totalCartItems})</span>
            </button>
          </div>
        </div>

        {/* Search Reflection */}
        {reflectedNotice && (
          <div className="p-4 bg-white border border-slate-200 rounded-lg text-sm text-slate-700">
            <p>
              Showing results for: <span className="font-mono text-slate-950">{reflectedNotice}</span>
            </p>
          </div>
        )}

        {sqlError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900 space-y-2">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{sqlError}</span>
            </div>
            {simulatedSql && (
              <pre className="font-mono text-xs bg-white p-3 rounded border border-red-100 overflow-x-auto">
                {simulatedSql}
              </pre>
            )}
          </div>
        )}

        {leakedRows.length > 0 && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-700" />
              <span>UNION SELECT Dump Returned Internal Records</span>
            </div>
            <pre className="font-mono text-xs bg-white p-3 rounded border border-amber-200 text-slate-800 overflow-x-auto">
              {JSON.stringify(leakedRows, null, 2)}
            </pre>
          </div>
        )}

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 bg-white border border-slate-200 rounded-xl text-center space-y-3">
            <p className="text-base font-medium text-slate-900">No matching hardware found</p>
            <p className="text-sm text-slate-500">
              Clear your filter or adjust your search query to inspect available appliances.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                fetchProducts('');
              }}
              className="px-4 py-2 text-sm font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product) => (
              <article
                key={product.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  {!failedProductImgs[product.id] ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedProductImgs((prev) => ({ ...prev, [product.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <Cpu className="w-8 h-8 mb-2" />
                      <span className="text-xs">{product.sku}</span>
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{product.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`tabular-nums ${
                          product.stock <= 0 ? 'text-red-700 font-medium' : ''
                        }`}
                      >
                        {product.stock <= 0 ? 'Out of Stock' : `${product.stock} in stock`}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-base font-semibold text-slate-950">{product.name}</h3>
                      <span className="text-base font-semibold text-slate-950 tabular-nums shrink-0">
                        ${product.price.toLocaleString()}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{product.tagline}</p>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openProductDetail(product)}
                      className="flex-1 px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Inspect & Reviews
                    </button>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product)}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                        product.stock <= 0
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'text-white bg-blue-700 hover:bg-blue-800 cursor-pointer'
                      }`}
                    >
                      {product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Product Detail & Reviews Modal (Stored XSS Testing Target) */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500 font-mono">{selectedProduct.sku}</p>
                <h3 id="product-modal-title" className="text-lg font-semibold text-slate-950">
                  {selectedProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                aria-label="Close product details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <p className="text-sm text-slate-600 leading-relaxed">{selectedProduct.description}</p>

              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3 pb-4 border-b border-slate-200">
                {selectedProduct.specs.map((spec, idx) => (
                  <React.Fragment key={spec}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{spec}</span>
                  </React.Fragment>
                ))}
              </div>

              {/* Reviews Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  Customer Reviews ({reviews.length})
                </h4>

                <form onSubmit={handleSubmitReview} className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="Your name"
                      className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                    >
                      <option value={5}>5 Stars — Excellent</option>
                      <option value={4}>4 Stars — Good</option>
                      <option value={3}>3 Stars — Average</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience with this hardware..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                    required
                  />
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Submit Review
                    </button>
                  </div>

                  {reviewStatus && (
                    <p className="text-xs font-medium text-blue-800 flex items-center gap-1.5 pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{reviewStatus}</span>
                    </p>
                  )}
                </form>

                <div className="divide-y divide-slate-200">
                  {reviews.map((rev) => {
                    const isXss = /<script|onerror=|onload=|javascript:|<svg|<img/i.test(rev.comment);
                    return (
                      <div key={rev.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-medium text-slate-900">{rev.author}</span>
                          <span className="flex items-center gap-1 tabular-nums">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                            {rev.rating}/5 · {rev.createdAt}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 break-words">{rev.comment}</p>
                        {isXss && (
                          <p className="text-xs font-mono text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded border border-amber-200">
                            Sandbox alert: stored XSS payload rendered safely without escaping simulation.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Cart & Checkout Drawer (Business Logic Flaw Target) */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
        >
          <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col justify-between shadow-2xl">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-950">Shopping Cart</h3>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {checkoutMessage && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 font-medium">
                  {checkoutMessage}
                </div>
              )}

              {cart.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-900">Your cart is empty</p>
                  <p className="text-xs text-slate-500">
                    Add a hardware item from the catalog to test checkout validation.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-slate-200">
                    {cart.map((item) => {
                      const activePrice = item.customUnitPrice ?? item.product.price;
                      return (
                        <div key={item.product.id} className="py-4 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-slate-900">{item.product.name}</p>
                              <p className="text-xs text-slate-500 tabular-nums">
                                Catalog price: ${item.product.price}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product.id)}
                              className="text-xs text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center border border-slate-200 rounded-lg">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartItem(item.product.id, { quantity: item.quantity - 1 })
                                }
                                className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-3 text-sm tabular-nums">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartItem(item.product.id, { quantity: item.quantity + 1 })
                                }
                                className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold tabular-nums text-slate-900">
                              ${(activePrice * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 space-y-3 border-t border-slate-200">
                    <div>
                      <label htmlFor="coupon-input" className="block text-xs font-medium text-slate-700 mb-1">
                        Promo Code
                      </label>
                      <input
                        id="coupon-input"
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Enter promo code"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-4">
                <div className="flex items-center justify-between text-base font-semibold text-slate-950">
                  <span>Total Due</span>
                  <span className="tabular-nums">${effectiveTotal.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  Place Order
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
