export type AppSection = 'catalog' | 'orders' | 'diagnostics' | 'admin' | 'guide' | 'support';

export interface Product {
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

export interface Review {
  id: number;
  productId: number;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UserSession {
  id: number;
  username: string;
  email: string;
  role: 'customer' | 'admin';
  fullName: string;
  department: string;
}

export interface OrderRecord {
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

export interface LabChallenge {
  id: string;
  number: string;
  title: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  targetSection: AppSection;
  endpoint: string;
  summary: string;
  hint: string;
  sampleInput: string;
  remediation: string;
}

export interface HttpLogEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  requestBody?: string;
  responsePreview: string;
  flagTriggered?: string;
}
