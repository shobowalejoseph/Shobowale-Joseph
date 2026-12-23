import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  where,
} from 'firebase/firestore';
import {
  type CartItem,
  CURRENT_TERMS_VERSION,
  type ImageKey,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Part,
  type PartCategory,
  type TermsAcceptance,
  VALIDATION,
} from '../types';
import { db, handleFirestoreError, isAdminUser, OperationType } from './firebase';
import { STARTER_PARTS } from './seedData';

export async function fetchUserTermsAcceptance(uid: string): Promise<TermsAcceptance | null> {
  const path = `termsAcceptances/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'termsAcceptances', uid));
    if (!snap.exists()) return null;
    return snap.data() as TermsAcceptance;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function acceptUserTerms(user: User): Promise<TermsAcceptance> {
  if (!user.emailVerified || !user.email) {
    throw new Error('A verified Google account is required to accept Terms & Conditions.');
  }
  const ref = doc(db, 'termsAcceptances', user.uid);
  const userName = (user.displayName?.trim() || user.email.split('@')[0] || 'Customer').slice(0, 80);
  const userEmail = user.email.slice(0, 120);
  const path = `termsAcceptances/${user.uid}`;

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        userName,
        termsVersion: CURRENT_TERMS_VERSION,
        acceptedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: user.uid,
        userName,
        userEmail,
        termsVersion: CURRENT_TERMS_VERSION,
        accepted: true,
        acceptedAt: serverTimestamp(),
      });
    }
    const fresh = await getDoc(ref);
    return fresh.data() as TermsAcceptance;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned || `id-${Date.now()}`;
}

function makeOrderNumber(): string {
  const n = Math.floor(100000 + Math.random() * 899999);
  return `SB-${n}`;
}

function getActorLabel(user: User): string {
  const raw = user.displayName?.trim() || user.email?.split('@')[0] || 'Operator';
  const safe = raw.length < VALIDATION.actorLabelMin ? 'Customer' : raw;
  return safe.slice(0, VALIDATION.actorLabelMax);
}

export async function seedStarterCatalog(user: User): Promise<number> {
  if (!isAdminUser(user)) {
    throw new Error('Only warehouse administrators can initialize the starter catalog.');
  }

  const existingSnap = await getDocs(
    query(collection(db, 'parts'), where('stock', '>=', 0), limit(150))
  ).catch((error) => handleFirestoreError(error, OperationType.LIST, 'parts'));

  const existingIds = new Set(existingSnap.docs.map((d) => d.id));
  const missing = STARTER_PARTS.filter((p) => !existingIds.has(p.id));
  if (missing.length === 0) return 0;

  const batch = writeBatch(db);
  const now = serverTimestamp();
  const actorLabel = getActorLabel(user);

  for (const part of missing) {
    const partRef = doc(db, 'parts', part.id);
    const payload: Record<string, unknown> = {
      sku: part.sku,
      name: part.name,
      brand: part.brand,
      category: part.category,
      priceCents: part.priceCents,
      stock: part.stock,
      reserved: part.reserved,
      lowStockThreshold: part.lowStockThreshold,
      warehouseBin: part.warehouseBin,
      summary: part.summary,
      specs: part.specs,
      imageKey: part.imageKey,
      createdAt: now,
      updatedAt: now,
    };
    if (part.restockEta) {
      payload.restockEta = part.restockEta;
    }
    batch.set(partRef, payload);

    if (part.stock > 0) {
      const movRef = doc(db, 'stockMovements', sanitizeId(`seed-${part.id}-${Date.now()}`));
      batch.set(movRef, {
        partId: part.id,
        sku: part.sku,
        partName: part.name,
        type: 'seed',
        delta: part.stock,
        resultingStock: part.stock,
        reference: 'INIT-CATALOG',
        actorId: user.uid,
        actorLabel,
        createdAt: now,
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'parts');
  }
  return missing.length;
}

export async function syncStarterCatalogPrices(user: User): Promise<number> {
  if (!isAdminUser(user)) {
    throw new Error('Only warehouse administrators can sync catalog prices.');
  }

  const existingSnap = await getDocs(
    query(collection(db, 'parts'), where('stock', '>=', 0), limit(150))
  ).catch((error) => handleFirestoreError(error, OperationType.LIST, 'parts'));

  const targetById = new Map(STARTER_PARTS.map((p) => [p.id, p]));
  const updates = existingSnap.docs.filter((d) => {
    const target = targetById.get(d.id);
    if (!target) return false;
    return (d.data().priceCents as number) !== target.priceCents;
  });

  if (updates.length === 0) return 0;

  const batch = writeBatch(db);
  const now = serverTimestamp();

  for (const snap of updates) {
    const target = targetById.get(snap.id);
    if (!target) continue;
    batch.update(doc(db, 'parts', snap.id), {
      priceCents: target.priceCents,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'parts');
  }
  return updates.length;
}

export interface PlaceOrderInput {
  recipientName: string;
  shippingAddress: string;
  notes: string;
  shippingCents?: number;
  paymentSummary?: string;
}

export interface PlacedOrderReceipt {
  orderId: string;
  orderNumber: string;
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  paymentSummary?: string;
}

export async function placeOrder(
  user: User,
  cartItems: CartItem[],
  input: PlaceOrderInput
): Promise<PlacedOrderReceipt> {
  if (!user.emailVerified || !user.email) {
    throw new Error('A verified Google account is required to place orders.');
  }
  if (cartItems.length === 0) {
    throw new Error('Your order list is empty.');
  }

  const recipientName = input.recipientName.trim().slice(0, VALIDATION.recipientMax);
  const shippingAddress = input.shippingAddress.trim().slice(0, VALIDATION.addressMax);
  const notes = input.notes.trim().slice(0, VALIDATION.notesMax);

  if (recipientName.length < VALIDATION.recipientMin) {
    throw new Error('Please enter a recipient name (at least 2 characters).');
  }
  if (shippingAddress.length < VALIDATION.addressMin) {
    throw new Error('Please enter a complete shipping address.');
  }

  const orderId = sanitizeId(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const orderNumber = makeOrderNumber();
  const actorLabel = getActorLabel(user);
  const now = serverTimestamp();

  try {
    return await runTransaction(db, async (tx) => {
      // Read phase: fetch all live part docs inside the transaction
      const partSnapshots = await Promise.all(
        cartItems.map(async (ci) => {
          const ref = doc(db, 'parts', ci.partId);
          const snap = await tx.get(ref);
          if (!snap.exists()) {
            throw new Error('One of the parts in your order is no longer available.');
          }
          const data = snap.data() as Omit<Part, 'id'>;
          if (ci.quantity < 1 || ci.quantity > VALIDATION.itemQtyMax) {
            throw new Error(`Invalid quantity requested for ${data.name}.`);
          }
          if (data.stock < ci.quantity) {
            throw new Error(
              `Insufficient live stock for ${data.name} (${data.stock} remaining).`
            );
          }
          return { ref, data, id: snap.id, quantity: ci.quantity };
        })
      );

      let itemCount = 0;
      let subtotalCents = 0;

      for (const entry of partSnapshots) {
        itemCount += entry.quantity;
        subtotalCents += entry.data.priceCents * entry.quantity;
      }

      const rawShipping = Number(input.shippingCents ?? 0);
      const shippingCents = Number.isFinite(rawShipping)
        ? Math.min(50000, Math.max(0, Math.round(rawShipping)))
        : 0;
      const totalCents = subtotalCents + shippingCents;

      // Write phase: order header
      const orderRef = doc(db, 'orders', orderId);
      tx.set(orderRef, {
        orderNumber,
        buyerId: user.uid,
        buyerEmail: user.email,
        recipientName,
        shippingAddress,
        status: 'confirmed',
        itemCount,
        subtotalCents,
        shippingCents,
        totalCents,
        notes,
        createdAt: now,
        updatedAt: now,
      });

      // Write phase: order line items + atomic stock reserve + movement ledger
      partSnapshots.forEach((entry, idx) => {
        const nextStock = entry.data.stock - entry.quantity;
        const nextReserved = entry.data.reserved + entry.quantity;

        tx.update(entry.ref, {
          stock: nextStock,
          reserved: nextReserved,
          updatedAt: now,
        });

        const itemRef = doc(db, 'orders', orderId, 'items', sanitizeId(`item-${idx}-${entry.id}`));
        tx.set(itemRef, {
          partId: entry.id,
          sku: entry.data.sku,
          name: entry.data.name,
          unitPriceCents: entry.data.priceCents,
          quantity: entry.quantity,
          lineTotalCents: entry.data.priceCents * entry.quantity,
          createdAt: now,
        });

        const movRef = doc(
          db,
          'stockMovements',
          sanitizeId(`res-${orderNumber}-${idx}-${Date.now()}`)
        );
        tx.set(movRef, {
          partId: entry.id,
          sku: entry.data.sku,
          partName: entry.data.name,
          type: 'order_reserve',
          delta: -entry.quantity,
          resultingStock: nextStock,
          reference: orderNumber,
          actorId: user.uid,
          actorLabel,
          createdAt: now,
        });
      });

      return {
        orderId,
        orderNumber,
        itemCount,
        subtotalCents,
        shippingCents,
        totalCents,
        paymentSummary: input.paymentSummary,
      };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Insufficient live stock') ||
        error.message.includes('no longer available') ||
        error.message.includes('Invalid quantity'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
}

export async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders', orderId, 'items'), limit(50)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `orders/${orderId}/items`);
  }
}

export async function adjustPartStock(
  user: User,
  part: Part,
  type: 'restock' | 'adjustment',
  delta: number,
  reference: string
): Promise<number> {
  if (!isAdminUser(user)) {
    throw new Error('Only administrators can adjust warehouse stock.');
  }
  if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > VALIDATION.deltaMax) {
    throw new Error(`Delta must be a non-zero integer within ±${VALIDATION.deltaMax}.`);
  }
  const cleanRef = reference.trim().slice(0, VALIDATION.referenceMax);
  if (cleanRef.length < VALIDATION.referenceMin) {
    throw new Error('Please enter a short reference note or PO number.');
  }

  const actorLabel = getActorLabel(user);
  const now = serverTimestamp();
  const partRef = doc(db, 'parts', part.id);
  const movRef = doc(db, 'stockMovements', sanitizeId(`${type}-${part.id}-${Date.now()}`));

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(partRef);
      if (!snap.exists()) {
        throw new Error('Part not found.');
      }
      const current = snap.data() as Omit<Part, 'id'>;
      const nextStock = current.stock + delta;
      if (nextStock < 0 || nextStock > VALIDATION.stockMax) {
        throw new Error(`Resulting stock must be between 0 and ${VALIDATION.stockMax}.`);
      }

      tx.update(partRef, {
        stock: nextStock,
        updatedAt: now,
      });

      tx.set(movRef, {
        partId: part.id,
        sku: current.sku,
        partName: current.name,
        type,
        delta,
        resultingStock: nextStock,
        reference: cleanRef,
        actorId: user.uid,
        actorLabel,
        createdAt: now,
      });

      return nextStock;
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Resulting stock') || error.message.includes('Part not found'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `parts/${part.id}`);
  }
}

export interface PartFormInput {
  sku: string;
  name: string;
  brand: string;
  category: PartCategory;
  priceCents: number;
  stock: number;
  lowStockThreshold: number;
  warehouseBin: string;
  summary: string;
  specs: string;
  restockEta: string;
  imageKey: ImageKey;
}

export async function createPart(user: User, input: PartFormInput): Promise<string> {
  if (!isAdminUser(user)) {
    throw new Error('Only administrators can add new parts.');
  }
  const sku = input.sku.trim().toUpperCase().slice(0, VALIDATION.skuMax);
  if (!VALIDATION.skuRegex.test(sku) || sku.length < VALIDATION.skuMin) {
    throw new Error('SKU must be 3–32 uppercase letters, digits, or hyphens.');
  }

  const partId = sanitizeId(sku.toLowerCase());
  const now = serverTimestamp();
  const actorLabel = getActorLabel(user);
  const batch = writeBatch(db);

  const payload: Record<string, unknown> = {
    sku,
    name: input.name.trim().slice(0, VALIDATION.nameMax),
    brand: input.brand.trim().slice(0, VALIDATION.brandMax),
    category: input.category,
    priceCents: Math.round(input.priceCents),
    stock: Math.round(input.stock),
    reserved: 0,
    lowStockThreshold: Math.round(input.lowStockThreshold),
    warehouseBin: input.warehouseBin.trim().toUpperCase().slice(0, VALIDATION.binMax),
    summary: input.summary.trim().slice(0, VALIDATION.summaryMax),
    specs: input.specs.trim().slice(0, VALIDATION.specsMax),
    imageKey: input.imageKey,
    createdAt: now,
    updatedAt: now,
  };
  if (input.restockEta.trim()) {
    payload.restockEta = input.restockEta.trim().slice(0, VALIDATION.etaMax);
  }

  batch.set(doc(db, 'parts', partId), payload);

  if (input.stock > 0) {
    batch.set(doc(db, 'stockMovements', sanitizeId(`new-${partId}-${Date.now()}`)), {
      partId,
      sku,
      partName: payload.name,
      type: 'restock',
      delta: Math.round(input.stock),
      resultingStock: Math.round(input.stock),
      reference: 'NEW-SKU',
      actorId: user.uid,
      actorLabel,
      createdAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `parts/${partId}`);
  }
  return partId;
}

export async function updatePartDetails(
  user: User,
  partId: string,
  input: Omit<PartFormInput, 'stock'>
): Promise<void> {
  if (!isAdminUser(user)) {
    throw new Error('Only administrators can edit parts.');
  }
  const sku = input.sku.trim().toUpperCase().slice(0, VALIDATION.skuMax);
  if (!VALIDATION.skuRegex.test(sku) || sku.length < VALIDATION.skuMin) {
    throw new Error('SKU must be 3–32 uppercase letters, digits, or hyphens.');
  }

  const partRef = doc(db, 'parts', partId);
  const batch = writeBatch(db);
  const updateData: Record<string, unknown> = {
    sku,
    name: input.name.trim().slice(0, VALIDATION.nameMax),
    brand: input.brand.trim().slice(0, VALIDATION.brandMax),
    category: input.category,
    priceCents: Math.round(input.priceCents),
    lowStockThreshold: Math.round(input.lowStockThreshold),
    warehouseBin: input.warehouseBin.trim().toUpperCase().slice(0, VALIDATION.binMax),
    summary: input.summary.trim().slice(0, VALIDATION.summaryMax),
    specs: input.specs.trim().slice(0, VALIDATION.specsMax),
    restockEta: input.restockEta.trim().slice(0, VALIDATION.etaMax),
    imageKey: input.imageKey,
    updatedAt: serverTimestamp(),
  };

  batch.update(partRef, updateData);
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `parts/${partId}`);
  }
}

export async function deletePart(partId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'parts', partId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `parts/${partId}`);
  }
}

export async function updateOrderStatus(
  user: User,
  order: Order,
  nextStatus: OrderStatus,
  orderItems: OrderItem[]
): Promise<void> {
  const admin = isAdminUser(user);
  const orderRef = doc(db, 'orders', order.id);
  const now = serverTimestamp();
  const actorLabel = getActorLabel(user);

  if (!admin) {
    if (order.buyerId !== user.uid || order.status !== 'confirmed' || nextStatus !== 'cancelled') {
      throw new Error('You can only cancel orders that are still confirmed.');
    }
    try {
      await runTransaction(db, async (tx) => {
        tx.update(orderRef, { status: 'cancelled', updatedAt: now });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
    return;
  }

  // Admin status update with atomic reservation release/fulfillment
  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Order not found.');
      const current = orderSnap.data() as Omit<Order, 'id'>;

      const releasingToStock =
        current.status !== 'cancelled' &&
        current.status !== 'delivered' &&
        nextStatus === 'cancelled';
      const fulfillingOrder =
        current.status !== 'delivered' &&
        current.status !== 'cancelled' &&
        nextStatus === 'delivered';

      const partReads =
        releasingToStock || fulfillingOrder
          ? await Promise.all(
              orderItems.map(async (item) => {
                const ref = doc(db, 'parts', item.partId);
                const snap = await tx.get(ref);
                return { ref, snap, item };
              })
            )
          : [];

      tx.update(orderRef, { status: nextStatus, updatedAt: now });

      for (const entry of partReads) {
        if (!entry.snap.exists()) continue;
        const partData = entry.snap.data() as Omit<Part, 'id'>;
        const qty = entry.item.quantity;

        if (releasingToStock) {
          const nextReserved = Math.max(0, partData.reserved - qty);
          const nextStock = partData.stock + qty;
          tx.update(entry.ref, {
            stock: nextStock,
            reserved: nextReserved,
            updatedAt: now,
          });
          tx.set(
            doc(
              db,
              'stockMovements',
              sanitizeId(`rel-${order.orderNumber}-${entry.item.partId}-${Date.now()}`)
            ),
            {
              partId: entry.item.partId,
              sku: partData.sku,
              partName: partData.name,
              type: 'order_release',
              delta: qty,
              resultingStock: nextStock,
              reference: order.orderNumber,
              actorId: user.uid,
              actorLabel,
              createdAt: now,
            }
          );
        } else if (fulfillingOrder) {
          const nextReserved = Math.max(0, partData.reserved - qty);
          tx.update(entry.ref, {
            reserved: nextReserved,
            updatedAt: now,
          });
          tx.set(
            doc(
              db,
              'stockMovements',
              sanitizeId(`ful-${order.orderNumber}-${entry.item.partId}-${Date.now()}`)
            ),
            {
              partId: entry.item.partId,
              sku: partData.sku,
              partName: partData.name,
              type: 'order_fulfill',
              delta: -qty,
              resultingStock: partData.stock,
              reference: order.orderNumber,
              actorId: user.uid,
              actorLabel,
              createdAt: now,
            }
          );
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}
