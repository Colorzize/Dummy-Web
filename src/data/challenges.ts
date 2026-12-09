import { LabChallenge } from '../types';

export const LAB_CHALLENGES: LabChallenge[] = [
  {
    id: 'FLAG{sqli_auth_bypass_admin}',
    number: '01',
    title: 'SQL Injection Authentication Bypass',
    category: 'Injection',
    difficulty: 'Beginner',
    targetSection: 'catalog',
    endpoint: 'POST /api/auth/login',
    summary:
      'The sign-in handler concatenates the username directly into a simulated SQL query without parameterization.',
    hint: 'Open Sign In and test a boolean tautology or SQL comment sequence in the username field.',
    sampleInput: "' OR '1'='1",
    remediation:
      'Use parameterized queries / prepared statements instead of string concatenation, and never return SQL syntax errors to clients.',
  },
  {
    id: 'FLAG{sqli_union_catalog_dump}',
    number: '02',
    title: 'Catalog Search SQL Union Dump',
    category: 'Injection',
    difficulty: 'Beginner',
    targetSection: 'catalog',
    endpoint: 'GET /api/products?q=...',
    summary:
      'The catalog search bar builds a LIKE query directly from user input, exposing database tables via UNION SELECT.',
    hint: 'Search for a single quote first to observe the SQL warning, then supply a UNION SELECT query.',
    sampleInput: "' UNION SELECT id, username, email FROM users --",
    remediation:
      'Bind search parameters using prepared statements and enforce strict allowlisted column selection.',
  },
  {
    id: 'FLAG{xss_stored_unsanitized_review}',
    number: '03',
    title: 'Stored XSS in Product Reviews',
    category: 'Cross-Site Scripting',
    difficulty: 'Beginner',
    targetSection: 'catalog',
    endpoint: 'POST /api/reviews',
    summary:
      'Customer product reviews are stored and echoed without HTML entity escaping or Content Security Policy.',
    hint: 'Open any product detail view and submit a review containing an inline HTML event handler or script tag.',
    sampleInput: '<img src=x onerror="alert(1)">',
    remediation:
      'Escape untrusted strings before rendering, avoid raw HTML injection, and enforce a strict Content-Security-Policy.',
  },
  {
    id: 'FLAG{idor_unauthorized_order_access}',
    number: '04',
    title: 'IDOR on Order Receipts',
    category: 'Broken Access Control',
    difficulty: 'Beginner',
    targetSection: 'orders',
    endpoint: 'GET /api/orders/:id',
    summary:
      'The order lookup endpoint fetches any order ID without verifying that the authenticated user owns that record.',
    hint: 'Sign in as the standard customer (orders 1042–1043), then look up sequential order IDs such as 1000 or 1001.',
    sampleInput: '1000',
    remediation:
      'Enforce server-side ownership checks (WHERE id = ? AND user_id = ?) and use non-sequential UUID identifiers.',
  },
  {
    id: 'FLAG{broken_auth_cookie_tamper}',
    number: '05',
    title: 'Unsigned Session Cookie Privilege Escalation',
    category: 'Authentication Failures',
    difficulty: 'Intermediate',
    targetSection: 'admin',
    endpoint: 'GET /api/admin/users',
    summary:
      'The kestrel_session cookie stores Base64-encoded JSON without an HMAC signature, allowing role tampering.',
    hint: 'Sign in as customer/kestrel2026, inspect the kestrel_session cookie in DevTools or the Cookie Lab tab, and change role to admin.',
    sampleInput: '{"role":"admin"}',
    remediation:
      'Sign session tokens server-side using HMAC/JWT with strong secrets, mark cookies HttpOnly, or store opaque session IDs in server memory.',
  },
  {
    id: 'FLAG{path_traversal_virtual_lfi}',
    number: '06',
    title: 'Path Traversal in Document Viewer',
    category: 'Access Control',
    difficulty: 'Intermediate',
    targetSection: 'support',
    endpoint: 'GET /api/files?name=...',
    summary:
      'The technical manual endpoint joins user-supplied filenames directly onto the virtual document directory.',
    hint: 'Find the public document download endpoint listed in /robots.txt or Network tab on Support, then pass dot-dot-slash traversal sequences in the name query parameter.',
    sampleInput: '../../etc/passwd',
    remediation:
      'Resolve canonical paths with path.resolve(), verify the path starts with the intended base directory, or map inputs via a static allowlist.',
  },
  {
    id: 'FLAG{cmd_injection_ping_sandbox}',
    number: '07',
    title: 'Command Injection in Network Diagnostics',
    category: 'Injection',
    difficulty: 'Intermediate',
    targetSection: 'diagnostics',
    endpoint: 'POST /api/diagnostics/ping',
    summary:
      'The ping utility passes raw hostnames to a simulated shell command parser without stripping command separators.',
    hint: 'Append a semicolon or && operator after an IP address to chain commands like whoami, ls, or cat flag.txt.',
    sampleInput: '127.0.0.1; cat flag.txt',
    remediation:
      'Validate hostnames against strict regex allowlists and invoke system binaries with argument arrays rather than shell interpolation.',
  },
  {
    id: 'FLAG{business_logic_price_tamper}',
    number: '08',
    title: 'Client-Side Price Manipulation at Checkout',
    category: 'Business Logic',
    difficulty: 'Intermediate',
    targetSection: 'catalog',
    endpoint: 'POST /api/checkout',
    summary:
      'The checkout API trusts unitPrice and clientTotal fields submitted in the request payload instead of recalculating from the catalog.',
    hint: 'Add an item to your cart, check out while intercepting POST /api/checkout via DevTools/proxy or curl, and modify unitPrice or quantity.',
    sampleInput: '{"items":[{"productId":2,"name":"Kestrel Edge Gateway 400","quantity":1,"unitPrice":1}]}',
    remediation:
      'Always compute totals, taxes, and coupon discounts exclusively on the server from authoritative catalog prices and positive integer quantities.',
  },
  {
    id: 'FLAG{discovery_exposed_debug_route}',
    number: '09',
    title: 'Sensitive Debug Endpoint Discovery',
    category: 'Security Misconfiguration',
    difficulty: 'Beginner',
    targetSection: 'guide',
    endpoint: 'GET /robots.txt -> /api/debug/config',
    summary:
      'Forgotten staging diagnostics and backup exports are listed in robots.txt and left publicly accessible.',
    hint: 'Check /robots.txt directly in the browser address bar or via curl to discover disallowed internal paths.',
    sampleInput: '/api/debug/config',
    remediation:
      'Remove debug routes and backup exports from production builds, and protect internal endpoints with authentication.',
  },
];
