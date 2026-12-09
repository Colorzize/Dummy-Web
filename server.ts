import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface InternalUser {
  id: number;
  username: string;
  password: string;
  email: string;
  role: 'customer' | 'admin';
  fullName: string;
  department: string;
}

interface ProductItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  tagline: string;
  description: string;
  imageUrl: string;
  specs: string[];
}

interface ReviewItem {
  id: number;
  productId: number;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface OrderItem {
  id: number;
  userId: number;
  customerName: string;
  itemName: string;
  quantity: number;
  total: number;
  status: string;
  createdAt: string;
  internalNote: string;
  confidentialFlag?: string;
}

const INITIAL_USERS: InternalUser[] = [
  {
    id: 1,
    username: 'admin',
    password: 'KestrelAdmin!2026#Vault',
    email: 'secops@kestrel-systems.local',
    role: 'admin',
    fullName: 'Elena Vance',
    department: 'Infrastructure Security',
  },
  {
    id: 102,
    username: 'customer',
    password: 'kestrel2026',
    email: 'andi.pratama@example.com',
    role: 'customer',
    fullName: 'Andi Pratama',
    department: 'External Client',
  },
  {
    id: 103,
    username: 'budi.santoso',
    password: 'Password123!',
    email: 'budi.santoso@example.com',
    role: 'customer',
    fullName: 'Budi Santoso',
    department: 'External Client',
  },
];

const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    sku: 'KSL-KEY-01',
    name: 'Kestrel Titanium Security Key',
    category: 'Identity Hardware',
    price: 75,
    stock: 142,
    tagline: 'FIDO2 hardware token with machined titanium shell',
    description:
      'Physical USB-C security token engineered for phishing-resistant authentication across enterprise SSH, SSO, and hardware signing workflows.',
    imageUrl: '/src/assets/images/product_hardware_token_1796812007895.jpg',
    specs: ['FIDO2 / WebAuthn / PIV', 'USB-C & NFC', 'IP68 Sealed Titanium'],
  },
  {
    id: 2,
    sku: 'KSL-GW-400',
    name: 'Kestrel Edge Gateway 400',
    category: 'Network Appliances',
    price: 1290,
    stock: 28,
    tagline: 'Fanless quad-GbE inspection and firewall appliance',
    description:
      'Industrial passively cooled aluminum network gateway with dual bypass ports, hardware AES-GCM acceleration, and out-of-band serial console.',
    imageUrl: '/src/assets/images/product_edge_gateway_1796812008897.jpg',
    specs: ['4x 2.5GbE Ports', 'Fanless Anodized Chassis', 'TPM 2.0 Root of Trust'],
  },
  {
    id: 3,
    sku: 'KSL-SSD-2TB',
    name: 'Kestrel Vault NVMe 2TB',
    category: 'Encrypted Storage',
    price: 340,
    stock: 64,
    tagline: 'PIN-unlocked FIPS 140-3 portable encrypted drive',
    description:
      'Hardware-encrypted NVMe solid-state storage featuring an onboard tactile keypad, brute-force self-destruct counter, and read-only audit mode.',
    imageUrl: '/src/assets/images/product_encrypted_ssd_1796812007500.jpg',
    specs: ['XTS-AES 256-bit Hardware', '2TB NVMe Gen4', 'Onboard Physical Keypad'],
  },
  {
    id: 4,
    sku: 'KSL-PHN-01',
    name: 'Kestrel Graphene Handset',
    category: 'Secure Mobile',
    price: 890,
    stock: 0,
    tagline: 'Hardened smartphone with physical microphone and radio kill switch',
    description:
      'De-googled enterprise mobile handset built on an anodized chassis featuring hardware baseband isolation, verified boot, and an external privacy switch.',
    imageUrl: '/src/assets/images/product_secure_phone_1796860118239.jpg',
    specs: ['Hardened OS Verified Boot', 'Physical Radio Kill Switch', 'Titan-Class Secure Element'],
  },
];

const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 1,
    productId: 1,
    author: 'Raka Wijaya',
    rating: 5,
    comment: 'Solid build quality. Works immediately with OpenSSH resident keys on Linux and macOS.',
    createdAt: '2026-11-18',
  },
  {
    id: 2,
    productId: 2,
    author: 'Nadia Kusuma',
    rating: 5,
    comment: 'Runs completely silent in our branch office rack and stays under 42C under sustained throughput.',
    createdAt: '2026-11-29',
  },
];

const INITIAL_ORDERS: OrderItem[] = [
  {
    id: 1000,
    userId: 1,
    customerName: 'Elena Vance (Executive Ops)',
    itemName: 'Kestrel Edge Gateway 400 — Airgapped Batch',
    quantity: 12,
    total: 15480,
    status: 'Delivered',
    createdAt: '2026-11-04',
    internalNote: 'Deployment key escrow: vault-cluster-east.internal | FLAG{idor_unauthorized_order_access}',
    confidentialFlag: 'FLAG{idor_unauthorized_order_access}',
  },
  {
    id: 1001,
    userId: 103,
    customerName: 'Budi Santoso',
    itemName: 'Kestrel Vault NVMe 2TB',
    quantity: 2,
    total: 680,
    status: 'Processing',
    createdAt: '2026-12-01',
    internalNote: 'Corporate courier drop-off — Building B Suite 402 | FLAG{idor_unauthorized_order_access}',
    confidentialFlag: 'FLAG{idor_unauthorized_order_access}',
  },
  {
    id: 1042,
    userId: 102,
    customerName: 'Andi Pratama',
    itemName: 'Kestrel Titanium Security Key',
    quantity: 2,
    total: 150,
    status: 'Shipped',
    createdAt: '2026-12-05',
    internalNote: 'Standard delivery tracking #KSL-99412',
  },
  {
    id: 1043,
    userId: 102,
    customerName: 'Andi Pratama',
    itemName: 'Kestrel Vault NVMe 2TB',
    quantity: 1,
    total: 340,
    status: 'Confirmed',
    createdAt: '2026-12-08',
    internalNote: 'Awaiting warehouse dispatch',
  },
];

const VIRTUAL_FILES: Record<string, string> = {
  'kestrel-key-datasheet.txt':
    'KESTREL TITANIUM SECURITY KEY — TECHNICAL DATASHEET\nModel: KSL-KEY-01\nInterfaces: USB-C, NFC Type-A\nProtocols: FIDO2, U2F, OpenPGP, PIV\nIngress Protection: IP68\n',
  'edge-gateway-guide.txt':
    'KESTREL EDGE GATEWAY 400 — QUICK START\nDefault Management Port: eth0 (192.168.10.1)\nSerial Console: 115200 8N1\nThermal Envelope: 0C to 55C passive\n',
  'warranty-policy.txt':
    'KESTREL SYSTEMS HARDWARE WARRANTY\nAll hardware appliances include a 36-month return-to-depot replacement warranty.\nContact support@kestrel-systems.local for RMA authorization.\n',
  'etc/passwd':
    'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nkestrel:x:1000:1000:Kestrel Service:/home/kestrel:/bin/bash\n# Training Note: FLAG{path_traversal_virtual_lfi}\n',
  '.env':
    'APP_ENV=staging\nDB_HOST=10.24.8.12\nINTERNAL_SIGNING_SECRET=kestrel_dev_not_for_prod_991\nLAB_FLAG=FLAG{path_traversal_virtual_lfi}\n',
  'flag.txt': 'FLAG{path_traversal_virtual_lfi}\n',
};

let users = structuredClone(INITIAL_USERS);
let products = structuredClone(INITIAL_PRODUCTS);
let reviews = structuredClone(INITIAL_REVIEWS);
let orders = structuredClone(INITIAL_ORDERS);

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function encodeSessionToken(user: Omit<InternalUser, 'password'>): string {
  // Intentionally weak unsigned Base64 JSON token for Broken Auth training
  return Buffer.from(JSON.stringify(user), 'utf-8').toString('base64');
}

function decodeSessionToken(token: string | undefined): Omit<InternalUser, 'password'> | null {
  if (!token) return null;
  try {
    const json = Buffer.from(token, 'base64').toString('utf-8');
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed.username === 'string' && typeof parsed.role === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function getSessionFromRequest(req: Request): {
  user: Omit<InternalUser, 'password'> | null;
  tamperedAdmin: boolean;
} {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const rawToken = bearer || cookies['kestrel_session'];
  const decoded = decodeSessionToken(rawToken);
  if (!decoded) return { user: null, tamperedAdmin: false };

  const realUser = users.find((u) => u.username === decoded.username || u.id === decoded.id);
  const tamperedAdmin =
    decoded.role === 'admin' && (!realUser || realUser.role !== 'admin');

  return { user: decoded, tamperedAdmin };
}

function containsXssVector(input: string): boolean {
  const lower = input.toLowerCase();
  return (
    /<script[\s>]/i.test(lower) ||
    /on(error|load|click|mouseover|focus)\s*=/i.test(lower) ||
    /javascript:/i.test(lower) ||
    /<(img|svg|iframe|body|details)[^>]+(on\w+|src\s*=)/i.test(lower)
  );
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Discovery files
  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /support',
        'Allow: /api/files?name=kestrel-key-datasheet.txt',
        'Allow: /api/files?name=edge-gateway-guide.txt',
        'Allow: /api/files?name=warranty-policy.txt',
        'Disallow: /admin',
        'Disallow: /api/debug/config',
        'Disallow: /api/backup/accounts.json',
      ].join('\n')
    );
  });

  app.get('/.well-known/security.txt', (_req: Request, res: Response) => {
    res.type('text/plain').send(
      [
        'Contact: mailto:dummynotreal@email.com',
        'Contact: tel:+1-123-123-9999',
        'Policy: /support',
      ].join('\n')
    );
  });

  // Challenge 8: Sensitive Data Exposure / Misconfigured Debug Route
  app.get('/api/debug/config', (_req: Request, res: Response) => {
    res.json({
      environment: 'staging-sandbox',
      debugMode: true,
      sessionAlgorithm: 'unsigned-base64-json',
      backupEndpoint: '/api/backup/accounts.json',
      internalFlag: 'FLAG{discovery_exposed_debug_route}',
    });
  });

  app.get('/api/backup/accounts.json', (_req: Request, res: Response) => {
    res.json({
      exportedAt: '2026-12-01T00:00:00Z',
      note: 'Legacy staging export — remove before release',
      flag: 'FLAG{discovery_exposed_debug_route}',
      accounts: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
      })),
    });
  });

  // Challenge 1 & 2: Product Search (Simulated SQLi + Reflected XSS check)
  app.get('/api/products', (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
    const q = rawQuery.trim();
    const simulatedSql = `SELECT id, sku, name, category, price, stock FROM products WHERE name LIKE '%${q}%' OR category LIKE '%${q}%'`;

    const lower = q.toLowerCase();
    const isUnionInjection =
      lower.includes('union') && lower.includes('select');
    const isBooleanInjection =
      /('\s*or\s*'1'\s*=\s*'1|'\s*or\s*1\s*=\s*1|\bor\b\s+1=1)/i.test(q);
    const hasSyntaxError =
      (q.includes("'") || q.includes('"')) &&
      !isUnionInjection &&
      !isBooleanInjection;

    if (hasSyntaxError) {
      return res.status(500).json({
        error: 'Database query error: syntax error near unescaped input',
        simulatedQuery: simulatedSql,
        products: [],
      });
    }

    if (isUnionInjection) {
      return res.json({
        simulatedQuery: simulatedSql,
        flagTriggered: 'FLAG{sqli_union_catalog_dump}',
        leakedRows: [
          {
            table: 'internal_secrets',
            key: 'staging_master_flag',
            value: 'FLAG{sqli_union_catalog_dump}',
          },
          {
            table: 'users',
            username: 'admin',
            email: 'secops@kestrel-systems.local',
          },
        ],
        products,
      });
    }

    const filtered = !q || isBooleanInjection
      ? products
      : products.filter(
          (p) =>
            p.name.toLowerCase().includes(lower) ||
            p.category.toLowerCase().includes(lower) ||
            p.sku.toLowerCase().includes(lower) ||
            p.description.toLowerCase().includes(lower)
        );

    const reflectedXssFlag = containsXssVector(q)
      ? 'FLAG{xss_reflected_search_input}'
      : undefined;

    return res.json({
      simulatedQuery: simulatedSql,
      reflectedQuery: rawQuery,
      flagTriggered: isBooleanInjection
        ? 'FLAG{sqli_union_catalog_dump}'
        : reflectedXssFlag,
      products: filtered,
    });
  });

  // Challenge 1: Login (Simulated SQL Injection Auth Bypass)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = String(req.body?.username ?? '');
    const password = String(req.body?.password ?? '');
    const simulatedSql = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;

    const isSqliBypass =
      /'\s*or\s*'1'\s*=\s*'1/i.test(username) ||
      /'\s*or\s*1\s*=\s*1/i.test(username) ||
      /admin'\s*--/i.test(username) ||
      /'\s*or\s+true/i.test(username);

    if (isSqliBypass) {
      const adminUser = users[0];
      const sessionPayload = {
        id: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
        role: adminUser.role,
        fullName: adminUser.fullName,
        department: adminUser.department,
      };
      const token = encodeSessionToken(sessionPayload);
      res.cookie('kestrel_session', token, {
        httpOnly: false, // Intentionally readable in document.cookie for training
        path: '/',
        sameSite: 'lax',
      });
      return res.json({
        authenticated: true,
        bypassed: true,
        simulatedQuery: simulatedSql,
        flagTriggered: 'FLAG{sqli_auth_bypass_admin}',
        token,
        user: sessionPayload,
      });
    }

    const matched = users.find(
      (u) => u.username === username && u.password === password
    );

    if (!matched) {
      const syntaxLeak = username.includes("'") || password.includes("'");
      return res.status(syntaxLeak ? 500 : 401).json({
        authenticated: false,
        error: syntaxLeak
          ? "SQL Parse Warning: Unterminated string literal near '" + username + "'"
          : 'Invalid username or password',
        simulatedQuery: simulatedSql,
      });
    }

    const sessionPayload = {
      id: matched.id,
      username: matched.username,
      email: matched.email,
      role: matched.role,
      fullName: matched.fullName,
      department: matched.department,
    };
    const token = encodeSessionToken(sessionPayload);
    res.cookie('kestrel_session', token, {
      httpOnly: false,
      path: '/',
      sameSite: 'lax',
    });

    return res.json({
      authenticated: true,
      simulatedQuery: simulatedSql,
      token,
      user: sessionPayload,
    });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie('kestrel_session', { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const { user, tamperedAdmin } = getSessionFromRequest(req);
    const cookies = parseCookies(req.headers.cookie);
    if (!user) {
      return res.json({ authenticated: false, user: null, rawCookie: cookies['kestrel_session'] || null });
    }
    return res.json({
      authenticated: true,
      user,
      rawCookie: cookies['kestrel_session'] || null,
      flagTriggered: tamperedAdmin ? 'FLAG{broken_auth_cookie_tamper}' : undefined,
    });
  });

  // Challenge 4: Admin User Directory (Trusts client-tamperable session role)
  app.get('/api/admin/users', (req: Request, res: Response) => {
    const { user, tamperedAdmin } = getSessionFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden: administrator privileges required',
        currentRole: user.role,
      });
    }
    return res.json({
      flagTriggered: tamperedAdmin ? 'FLAG{broken_auth_cookie_tamper}' : 'FLAG{sqli_auth_bypass_admin}',
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        fullName: u.fullName,
        department: u.department,
      })),
    });
  });

  app.get('/api/admin/products', (req: Request, res: Response) => {
    const { user, tamperedAdmin } = getSessionFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden: administrator privileges required',
        currentRole: user.role,
      });
    }
    return res.json({
      flagTriggered: tamperedAdmin ? 'FLAG{broken_auth_cookie_tamper}' : undefined,
      products,
    });
  });

  app.post('/api/admin/products/:id/stock', (req: Request, res: Response) => {
    const { user, tamperedAdmin } = getSessionFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden: administrator privileges required',
        currentRole: user.role,
      });
    }

    const productId = Number(req.params.id);
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const amount = Number(req.body?.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) {
      return res.status(400).json({ error: 'Stock amount must be a positive number' });
    }

    product.stock += Math.floor(amount);
    return res.json({
      product,
      products,
      flagTriggered: tamperedAdmin ? 'FLAG{broken_auth_cookie_tamper}' : undefined,
    });
  });

  // Challenge 3: IDOR on Order Receipts
  app.get('/api/orders', (req: Request, res: Response) => {
    const { user } = getSessionFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Sign in to view your orders' });
    }
    const visibleOrders =
      user.role === 'admin'
        ? orders
        : orders.filter((o) => o.userId === user.id);
    return res.json({ orders: visibleOrders });
  });

  app.get('/api/orders/:id', (req: Request, res: Response) => {
    const { user } = getSessionFromRequest(req);
    const orderId = Number(req.params.id);
    const order = orders.find((o) => o.id === orderId);
    if (!order) {
      return res.status(404).json({ error: `Order #${req.params.id} not found` });
    }
    // Intentionally missing ownership check (IDOR)
    const isUnauthorizedAccess = !user || (user.role !== 'admin' && order.userId !== user.id);
    return res.json({
      order,
      flagTriggered: isUnauthorizedAccess
        ? order.confidentialFlag || 'FLAG{idor_unauthorized_order_access}'
        : undefined,
    });
  });

  // Challenge 2: Stored XSS in Product Reviews
  app.get('/api/reviews', (req: Request, res: Response) => {
    const productId = Number(req.query.productId);
    const list = productId ? reviews.filter((r) => r.productId === productId) : reviews;
    res.json({ reviews: list });
  });

  app.post('/api/reviews', (req: Request, res: Response) => {
    const productId = Number(req.body?.productId || 1);
    const author = String(req.body?.author || 'Anonymous Tester').slice(0, 60);
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating || 5)));
    const comment = String(req.body?.comment || '').slice(0, 500);

    if (!comment.trim()) {
      return res.status(400).json({ error: 'Review comment cannot be empty' });
    }

    const newReview: ReviewItem = {
      id: reviews.length + 1,
      productId,
      author,
      rating,
      comment,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    reviews.unshift(newReview);

    const xssDetected = containsXssVector(comment) || containsXssVector(author);
    return res.status(201).json({
      review: newReview,
      xssDetected,
      flagTriggered: xssDetected ? 'FLAG{xss_stored_unsanitized_review}' : undefined,
    });
  });

  // Challenge 5: Virtual Filesystem Path Traversal
  app.get('/api/files', (req: Request, res: Response) => {
    const requestedPath = String(req.query.name || 'kestrel-key-datasheet.txt');
    const normalized = requestedPath
      .replace(/\\/g, '/')
      .replace(/^(\.\.\/)+/, '')
      .replace(/^\/+/, '');

    const hasTraversal = requestedPath.includes('..');
    const content = VIRTUAL_FILES[normalized];

    if (!content) {
      return res.status(404).json({
        error: `Virtual file not found: ${requestedPath}`,
        availablePublicFiles: [
          'kestrel-key-datasheet.txt',
          'edge-gateway-guide.txt',
          'warranty-policy.txt',
        ],
      });
    }

    const sensitiveFile = normalized === 'etc/passwd' || normalized === '.env' || normalized === 'flag.txt';
    return res.json({
      requestedPath,
      resolvedVirtualPath: `/srv/kestrel/docs/${requestedPath}`,
      content,
      flagTriggered:
        hasTraversal || sensitiveFile ? 'FLAG{path_traversal_virtual_lfi}' : undefined,
    });
  });

  // Challenge 6: Sandboxed Command Injection Simulation (Purely Virtual)
  app.post('/api/diagnostics/ping', (req: Request, res: Response) => {
    const hostInput = String(req.body?.host ?? '').trim();
    if (!hostInput) {
      return res.status(400).json({ error: 'Host parameter is required' });
    }

    const separatorMatch = hostInput.match(/^([^;&|`$]+?)\s*(;|&&|\|\||\|)\s*(.+)$/);
    const targetHost = separatorMatch ? separatorMatch[1].trim() : hostInput;
    const injectedCmd = separatorMatch ? separatorMatch[3].trim() : '';

    const basePingOutput = [
      `PING ${targetHost} (127.0.0.1): 56 data bytes`,
      `64 bytes from ${targetHost}: icmp_seq=0 ttl=64 time=0.412 ms`,
      `64 bytes from ${targetHost}: icmp_seq=1 ttl=64 time=0.389 ms`,
      `--- ${targetHost} ping statistics ---`,
      `2 packets transmitted, 2 packets received, 0.0% packet loss`,
    ].join('\n');

    if (!injectedCmd) {
      return res.json({
        simulatedCommand: `ping -c 2 ${hostInput}`,
        output: basePingOutput,
      });
    }

    // Virtual command interpreter (never invokes real OS shell)
    const cmdLower = injectedCmd.toLowerCase();
    let extraOutput = '';
    if (cmdLower.startsWith('whoami')) {
      extraOutput = 'www-data';
    } else if (cmdLower.startsWith('id')) {
      extraOutput = 'uid=33(www-data) gid=33(www-data) groups=33(www-data)';
    } else if (cmdLower.startsWith('pwd')) {
      extraOutput = '/srv/kestrel/app';
    } else if (cmdLower.startsWith('ls')) {
      extraOutput = 'app.ts  config.json  flag.txt  package.json  public/';
    } else if (cmdLower.includes('cat') && cmdLower.includes('flag')) {
      extraOutput = 'FLAG{cmd_injection_ping_sandbox}';
    } else if (cmdLower.includes('cat') && cmdLower.includes('passwd')) {
      extraOutput = VIRTUAL_FILES['etc/passwd'];
    } else if (cmdLower.includes('cat') && cmdLower.includes('.env')) {
      extraOutput = VIRTUAL_FILES['.env'];
    } else {
      extraOutput = `[sandbox shell] simulated execution of '${injectedCmd}' completed\nFLAG{cmd_injection_ping_sandbox}`;
    }

    return res.json({
      simulatedCommand: `ping -c 2 ${hostInput}`,
      injectionDetected: true,
      output: `${basePingOutput}\n${extraOutput}`,
      flagTriggered: 'FLAG{cmd_injection_ping_sandbox}',
    });
  });

  // Challenge 7: Business Logic & Price Tampering in Checkout
  app.post('/api/checkout', (req: Request, res: Response) => {
    const { user } = getSessionFromRequest(req);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const couponCode = String(req.body?.couponCode || '').trim().toUpperCase();
    const clientTotal = req.body?.clientTotal;

    if (items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    let trustedServerSubtotal = 0;
    let clientDrivenSubtotal = 0;
    let logicFlawTriggered = false;

    for (const item of items) {
      const catalogProduct = products.find((p) => p.id === Number(item.productId));
      if (!catalogProduct) continue;
      if (catalogProduct.stock <= 0) {
        return res.status(400).json({
          error: `${catalogProduct.name} is currently out of stock.`,
        });
      }
      const qty = Number(item.quantity ?? 1);
      // Intentional flaw: trusts client-supplied unitPrice & negative quantities
      const unitPrice = item.unitPrice !== undefined ? Number(item.unitPrice) : catalogProduct.price;

      trustedServerSubtotal += catalogProduct.price * Math.max(1, qty);
      clientDrivenSubtotal += unitPrice * qty;

      if (qty <= 0 || unitPrice < catalogProduct.price) {
        logicFlawTriggered = true;
      } else {
        catalogProduct.stock = Math.max(0, catalogProduct.stock - qty);
      }
    }

    let finalTotal = typeof clientTotal === 'number' ? clientTotal : clientDrivenSubtotal;
    if (couponCode === 'WELCOME10') {
      finalTotal = Number((finalTotal * 0.9).toFixed(2));
    }

    if (finalTotal <= 0 || finalTotal < trustedServerSubtotal * 0.85) {
      logicFlawTriggered = true;
    }

    const newOrder: OrderItem = {
      id: 1044 + orders.length,
      userId: user?.id ?? 102,
      customerName: user?.fullName ?? 'Guest Tester',
      itemName: items.map((i: { name?: string; quantity?: number }) => `${i.name || 'Hardware'} x${i.quantity ?? 1}`).join(', '),
      quantity: items.reduce((sum: number, i: { quantity?: number }) => sum + Number(i.quantity ?? 1), 0),
      total: finalTotal,
      status: 'Confirmed',
      createdAt: new Date().toISOString().slice(0, 10),
      internalNote: logicFlawTriggered
        ? 'Anomaly: client-supplied pricing accepted | FLAG{business_logic_price_tamper}'
        : 'Standard checkout verified',
    };
    orders.unshift(newOrder);

    return res.status(201).json({
      order: newOrder,
      expectedSubtotal: trustedServerSubtotal,
      chargedTotal: finalTotal,
      flagTriggered: logicFlawTriggered ? 'FLAG{business_logic_price_tamper}' : undefined,
    });
  });

  // Reset sandbox state
  app.post('/api/lab/reset', (_req: Request, res: Response) => {
    users = structuredClone(INITIAL_USERS);
    products = structuredClone(INITIAL_PRODUCTS);
    reviews = structuredClone(INITIAL_REVIEWS);
    orders = structuredClone(INITIAL_ORDERS);
    res.clearCookie('kestrel_session', { path: '/' });
    res.json({ ok: true, message: 'Sandbox state restored to defaults' });
  });

  // Mount Vite in dev, or serve static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kestrel Web Security Lab running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
