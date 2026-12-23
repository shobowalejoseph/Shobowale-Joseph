import { Timestamp } from 'firebase/firestore';

export type PartCategory =
  | 'Laptop'
  | 'Desktop'
  | 'Monitor'
  | 'Phone'
  | 'Audio'
  | 'Printer'
  | 'Flash Drive'
  | 'Mouse'
  | 'GPU'
  | 'CPU'
  | 'Motherboard'
  | 'Memory'
  | 'Storage'
  | 'PSU'
  | 'Cooling'
  | 'Case';

export type ImageKey =
  | 'laptop_ultrabook'
  | 'laptop_gaming'
  | 'laptop_workstation'
  | 'laptop_convertible'
  | 'laptop_macbook'
  | 'laptop_hp'
  | 'laptop_dell'
  | 'laptop_acer'
  | 'desktop'
  | 'desktop_mini'
  | 'monitor'
  | 'phone_iphone'
  | 'phone_samsung'
  | 'phone_tecno'
  | 'phone_itel'
  | 'phone_redmi'
  | 'audio_zealot'
  | 'audio_speaker'
  | 'audio_earpod'
  | 'audio_headset'
  | 'printer_laser'
  | 'printer_inkjet'
  | 'flash_drive'
  | 'mouse'
  | 'gpu'
  | 'cpu'
  | 'motherboard'
  | 'memory'
  | 'storage'
  | 'psu'
  | 'cooling'
  | 'case';

export type OrderStatus =
  | 'confirmed'
  | 'picking'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type MovementType =
  | 'restock'
  | 'order_reserve'
  | 'order_fulfill'
  | 'order_release'
  | 'adjustment'
  | 'seed';

export interface Part {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: PartCategory;
  priceCents: number;
  stock: number;
  reserved: number;
  lowStockThreshold: number;
  warehouseBin: string;
  summary: string;
  specs: string;
  restockEta?: string;
  imageKey: ImageKey;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerEmail: string;
  recipientName: string;
  shippingAddress: string;
  status: OrderStatus;
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface OrderItem {
  id: string;
  partId: string;
  sku: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  createdAt: Timestamp | null;
}

export interface StockMovement {
  id: string;
  partId: string;
  sku: string;
  partName: string;
  type: MovementType;
  delta: number;
  resultingStock: number;
  reference: string;
  actorId: string;
  actorLabel: string;
  createdAt: Timestamp | null;
}

export interface CartItem {
  partId: string;
  quantity: number;
}

export interface TermsAcceptance {
  userId: string;
  userName: string;
  userEmail: string;
  termsVersion: string;
  accepted: boolean;
  acceptedAt: Timestamp | null;
}

export type ActiveView = 'catalog' | 'orders' | 'inventory' | 'movements' | 'terms';

export const ADMIN_EMAIL = 'shobowalejoseph7@gmail.com';
export const CURRENT_TERMS_VERSION = 'AD-TC-2026-12';

export const PART_CATEGORIES: PartCategory[] = [
  'Laptop',
  'Desktop',
  'Monitor',
  'Phone',
  'Audio',
  'Printer',
  'Flash Drive',
  'Mouse',
  'GPU',
  'CPU',
  'Motherboard',
  'Memory',
  'Storage',
  'PSU',
  'Cooling',
  'Case',
];

// Verbatim blueprint constraints for validation synchronicity
export const VALIDATION = {
  skuRegex: /^[A-Z0-9-]+$/,
  orderNumberRegex: /^SB-[0-9]{4,8}$/,
  idRegex: /^[a-zA-Z0-9_-]+$/,
  skuMin: 3,
  skuMax: 32,
  nameMin: 2,
  nameMax: 100,
  brandMin: 2,
  brandMax: 48,
  binMin: 2,
  binMax: 24,
  summaryMin: 4,
  summaryMax: 240,
  specsMin: 2,
  specsMax: 200,
  etaMax: 32,
  recipientMin: 2,
  recipientMax: 80,
  addressMin: 5,
  addressMax: 200,
  notesMax: 240,
  referenceMin: 2,
  referenceMax: 80,
  actorLabelMin: 2,
  actorLabelMax: 60,
  priceMinCents: 100,
  priceMaxCents: 10000000,
  stockMax: 100000,
  thresholdMax: 10000,
  deltaMax: 10000,
  itemQtyMax: 100,
} as const;

export const USD_TO_NGN = 1600;

export function centsToNaira(cents: number): number {
  return Math.round((cents / 100) * USD_TO_NGN);
}

export function nairaToCents(naira: number): number {
  return Math.round((naira / USD_TO_NGN) * 100);
}

export function formatCurrency(cents: number): string {
  const naira = centsToNaira(cents);
  return `₦${naira.toLocaleString('en-NG')}`;
}

export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export type StockHealth = 'in_stock' | 'low_stock' | 'out_of_stock';

export function getStockHealth(part: Pick<Part, 'stock' | 'lowStockThreshold'>): StockHealth {
  if (part.stock <= 0) return 'out_of_stock';
  if (part.stock <= part.lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

export function getStockHealthLabel(health: StockHealth): string {
  switch (health) {
    case 'out_of_stock':
      return 'Out of Stock';
    case 'low_stock':
      return 'Low Stock';
    default:
      return 'In Stock';
  }
}

export function getStockHealthColor(health: StockHealth): string {
  switch (health) {
    case 'out_of_stock':
      return 'text-[#B91C1C]';
    case 'low_stock':
      return 'text-[#B45309]';
    default:
      return 'text-[#047857]';
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmed';
    case 'picking':
      return 'Picking';
    case 'shipped':
      return 'Shipped';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function getOrderStatusColor(status: OrderStatus): string {
  switch (status) {
    case 'confirmed':
      return 'text-[#1D4ED8]';
    case 'picking':
      return 'text-[#B45309]';
    case 'shipped':
      return 'text-[#0F766E]';
    case 'delivered':
      return 'text-[#047857]';
    case 'cancelled':
      return 'text-[#B91C1C]';
  }
}

export function getMovementTypeLabel(type: MovementType): string {
  switch (type) {
    case 'restock':
      return 'Restock';
    case 'order_reserve':
      return 'Order Reserve';
    case 'order_fulfill':
      return 'Order Fulfilled';
    case 'order_release':
      return 'Stock Released';
    case 'adjustment':
      return 'Adjustment';
    case 'seed':
      return 'Initial Load';
  }
}
