import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { ArrowRight, Headphones, Monitor, Search, Smartphone } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { InventoryView } from './components/InventoryView';
import { MovementsView } from './components/MovementsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersView } from './components/OrdersView';
import { PartDetailDrawer } from './components/PartDetailDrawer';
import { APP_BG_SETUP_SRC, PartMedia } from './components/PartMedia';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TermsAcceptanceModal } from './components/TermsAcceptanceModal';
import { AD_TECH_LOGO_SRC, TermsView } from './components/TermsView';
import {
  auth,
  db,
  handleFirestoreError,
  isAdminUser,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  acceptUserTerms,
  fetchUserTermsAcceptance,
  seedStarterCatalog,
  syncStarterCatalogPrices,
} from './lib/inventoryService';
import { STARTER_PARTS } from './lib/seedData';
import {
  type ActiveView,
  type CartItem,
  CURRENT_TERMS_VERSION,
  formatCurrency,
  getStockHealth,
  getStockHealthColor,
  getStockHealthLabel,
  type Order,
  type Part,
  PART_CATEGORIES,
  type PartCategory,
  type StockMovement,
  type TermsAcceptance,
} from './types';

const CART_STORAGE_KEY = 'siliconbench_cart_v1';
const ADEOLA_SHOWROOM_HERO_SRC = '/assets/aistudio/image_bb2f61e6.png';

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is CartItem =>
        typeof x === 'object' &&
        x !== null &&
        typeof (x as CartItem).partId === 'string' &&
        typeof (x as CartItem).quantity === 'number' &&
        (x as CartItem).quantity > 0
    );
  } catch {
    return [];
  }
}

function SiliconBenchApp() {
  const [activeView, setActiveView] = useState<ActiveView>('catalog');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [parts, setParts] = useState<Part[]>([]);
  const [partsLoading, setPartsLoading] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(readInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'All' | PartCategory>('All');
  const [laptopTypeFilter, setLaptopTypeFilter] = useState<
    'All' | 'Ultrabook' | 'Gaming' | 'Workstation' | '2-in-1 Convertible' | 'Business'
  >('All');
  const [laptopBrandFilter, setLaptopBrandFilter] = useState<
    'All' | 'HP' | 'Dell' | 'Apple' | 'Acer' | 'Lenovo' | 'ASUS'
  >('All');
  const [phoneBrandFilter, setPhoneBrandFilter] = useState<
    'All' | 'iPhone' | 'Samsung' | 'Tecno' | 'Itel' | 'Redmi'
  >('All');
  const [monitorBrandFilter, setMonitorBrandFilter] = useState<
    'All' | 'HP' | 'Dell' | 'Acer' | 'LG' | 'Samsung' | 'ASUS' | 'Hisense'
  >('All');
  const [audioBrandFilter, setAudioBrandFilter] = useState<
    'All' | 'Zealot' | 'Apple' | 'JBL' | 'Oraimo' | 'Redmi' | 'Sony'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'stock_desc'>(
    'featured'
  );
  const [inStockOnly, setInStockOnly] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [syncingPrices, setSyncingPrices] = useState(false);
  const [termsAcceptance, setTermsAcceptance] = useState<TermsAcceptance | null>(null);
  const [needsTermsModal, setNeedsTermsModal] = useState(false);
  const [acceptingTerms, setAcceptingTerms] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const catalogSectionRef = useRef<HTMLElement | null>(null);

  const isAdmin = isAdminUser(user);
  const uid = user?.uid ?? null;

  function showToast(message: string) {
    setToast(message);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist cart draft in localStorage only
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota failures
    }
  }, [cart]);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setTermsAcceptance(null);
        setNeedsTermsModal(false);
        setTermsError(null);
      }
    });
    return unsubscribe;
  }, []);

  // Check per-user Terms & Conditions acceptance right after sign-in
  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;
    void fetchUserTermsAcceptance(uid)
      .then((record) => {
        if (cancelled) return;
        if (record && record.accepted && record.termsVersion === CURRENT_TERMS_VERSION) {
          setTermsAcceptance(record);
          setNeedsTermsModal(false);
        } else {
          setTermsAcceptance(null);
          setNeedsTermsModal(true);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setTermsAcceptance(null);
        setNeedsTermsModal(true);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  // Live catalog subscription (public zero-PII collection, bound with where + limit)
  useEffect(() => {
    const path = 'parts';
    const q = query(collection(db, path), where('stock', '>=', 0), limit(150));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: Part[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Part, 'id'>),
        }));
        setParts(rows);
        setPartsLoading(false);
      },
      (error) => {
        setPartsLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, []);

  // Orders live subscription (gated on authReady + uid + active view to preserve quota)
  useEffect(() => {
    if (!authReady || !uid || activeView !== 'orders') {
      if (!uid) setOrders([]);
      return;
    }
    setOrdersLoading(true);
    const path = 'orders';
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('buyerId', '==', uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Order, 'id'>),
          }))
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setOrders(rows);
        setOrdersLoading(false);
      },
      (error) => {
        setOrdersLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid, isAdmin, activeView]);

  // Stock movements live subscription (gated on authReady + uid + active view)
  useEffect(() => {
    if (!authReady || !uid || activeView !== 'movements') {
      if (!uid) setMovements([]);
      return;
    }
    setMovementsLoading(true);
    const path = 'stockMovements';
    const q = isAdmin
      ? query(collection(db, path), limit(60))
      : query(collection(db, path), where('actorId', '==', uid), limit(60));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StockMovement, 'id'>),
          }))
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setMovements(rows);
        setMovementsLoading(false);
      },
      (error) => {
        setMovementsLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid, isAdmin, activeView]);

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? null,
    [parts, selectedPartId]
  );

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = parts.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (categoryFilter === 'Laptop' && laptopTypeFilter !== 'All') {
        const hay = `${p.name} ${p.specs} ${p.summary}`.toLowerCase();
        if (!hay.includes(laptopTypeFilter.toLowerCase())) return false;
      }
      if (categoryFilter === 'Laptop' && laptopBrandFilter !== 'All') {
        if (p.brand.toLowerCase() !== laptopBrandFilter.toLowerCase()) return false;
      }
      if (categoryFilter === 'Phone' && phoneBrandFilter !== 'All') {
        if (p.brand.toLowerCase() !== phoneBrandFilter.toLowerCase()) return false;
      }
      if (categoryFilter === 'Monitor' && monitorBrandFilter !== 'All') {
        if (p.brand.toLowerCase() !== monitorBrandFilter.toLowerCase()) return false;
      }
      if (categoryFilter === 'Audio' && audioBrandFilter !== 'All') {
        if (p.brand.toLowerCase() !== audioBrandFilter.toLowerCase()) return false;
      }
      if (inStockOnly && p.stock <= 0) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.specs.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceCents - b.priceCents;
      if (sortBy === 'price_desc') return b.priceCents - a.priceCents;
      if (sortBy === 'stock_desc') return b.stock - a.stock;
      return a.category.localeCompare(b.category) || a.priceCents - b.priceCents;
    });
  }, [parts, categoryFilter, laptopTypeFilter, laptopBrandFilter, phoneBrandFilter, monitorBrandFilter, audioBrandFilter, inStockOnly, searchQuery, sortBy]);

  const missingStarterCount = useMemo(() => {
    const existingIds = new Set(parts.map((p) => p.id));
    return STARTER_PARTS.filter((sp) => !existingIds.has(sp.id)).length;
  }, [parts]);

  const priceMismatchCount = useMemo(() => {
    const targetById = new Map(STARTER_PARTS.map((sp) => [sp.id, sp.priceCents]));
    return parts.filter((p) => {
      const target = targetById.get(p.id);
      return target !== undefined && p.priceCents !== target;
    }).length;
  }, [parts]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const summaryMetrics = useMemo(() => {
    const totalAvailable = parts.reduce((sum, p) => sum + p.stock, 0);
    const totalReserved = parts.reduce((sum, p) => sum + p.reserved, 0);
    const lowStock = parts.filter((p) => getStockHealth(p) !== 'in_stock').length;
    return {
      skuCount: parts.length,
      totalAvailable,
      totalReserved,
      lowStock,
    };
  }, [parts]);

  async function handleSignIn() {
    try {
      await signInWithGoogle();
      showToast('Signed in with Google');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled');
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setOrders([]);
    setMovements([]);
    setTermsAcceptance(null);
    setNeedsTermsModal(false);
    setTermsError(null);
    showToast('Signed out');
  }

  async function handleAcceptTerms() {
    if (!user) return;
    setAcceptingTerms(true);
    setTermsError(null);
    try {
      const saved = await acceptUserTerms(user);
      setTermsAcceptance(saved);
      setNeedsTermsModal(false);
      showToast('Terms & Conditions accepted');
    } catch (err) {
      setTermsError(
        err instanceof Error ? err.message : 'Unable to save your Terms & Conditions agreement.'
      );
    } finally {
      setAcceptingTerms(false);
    }
  }

  function handleAddToCart(part: Part, quantity: number) {
    if (part.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.partId === part.id);
      if (existing) {
        const nextQty = Math.min(part.stock, existing.quantity + quantity);
        return prev.map((c) => (c.partId === part.id ? { ...c, quantity: nextQty } : c));
      }
      return [...prev, { partId: part.id, quantity: Math.min(part.stock, quantity) }];
    });
    showToast(`Added ${quantity} × ${part.name}`);
  }

  function handleUpdateCartQty(partId: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.partId !== partId));
      return;
    }
    const part = parts.find((p) => p.id === partId);
    const maxQty = part ? Math.max(1, part.stock) : qty;
    setCart((prev) =>
      prev.map((c) => (c.partId === partId ? { ...c, quantity: Math.min(maxQty, qty) } : c))
    );
  }

  async function handleSeedFromCatalog() {
    if (!user) {
      await handleSignIn();
      return;
    }
    setSeeding(true);
    try {
      const loaded = await seedStarterCatalog(user);
      showToast(
        loaded > 0 ? `Initialized ${loaded} parts with live stock` : 'Catalog already populated'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load starter catalog');
    } finally {
      setSeeding(false);
    }
  }

  async function handleSyncPrices() {
    if (!user) {
      await handleSignIn();
      return;
    }
    setSyncingPrices(true);
    try {
      const updated = await syncStarterCatalogPrices(user);
      showToast(
        updated > 0
          ? `Updated ${updated} product price${updated === 1 ? '' : 's'} to Jumia/Temu rates`
          : 'All prices are already up to date'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sync catalog prices');
    } finally {
      setSyncingPrices(false);
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col text-[#0B2246]">
      {/* Full-app Curved Ultrawide Monitor Background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-br from-[#EFF5FC] via-[#E1ECFA] to-[#CFE0F5]"
      >
        <img
          src={APP_BG_SETUP_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain object-center opacity-22 mix-blend-multiply scale-105"
        />
        <div className="absolute inset-0 bg-[#E6F0FC]/55 backdrop-blur-[1.5px]" />
      </div>

      <Header
        activeView={activeView}
        activeCategory={categoryFilter}
        onSelectView={(view) => {
          setActiveView(view);
        }}
        onSelectCategory={(cat) => {
          setActiveView('catalog');
          setCategoryFilter(cat);
          setLaptopTypeFilter('All');
          setLaptopBrandFilter('All');
          setPhoneBrandFilter('All');
          setMonitorBrandFilter('All');
          setAudioBrandFilter('All');
          if (cat !== 'All') {
            window.setTimeout(() => {
              catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 50);
          }
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'catalog' && (
          <>
            {/* Storefront Showroom Hero Banner */}
            <section className="border-b border-[#CBD9EC]">
              <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-5 pb-6 lg:pt-6 lg:pb-8">
                <div className="rounded-xl overflow-hidden border border-[#CBD9EC] bg-white shadow-[0_18px_42px_rgba(11,34,70,0.12)]">
                  {/* Unobstructed Showroom Photo */}
                  <div className="relative w-full aspect-[16/9] max-h-[560px] bg-gradient-to-br from-[#0B2246] via-[#123266] to-[#1D4ED8] overflow-hidden">
                    {!heroImgFailed ? (
                      <img
                        src={ADEOLA_SHOWROOM_HERO_SRC}
                        alt="Adeola Technologies blue-lit showroom displaying a desktop monitor, keyboard, PC tower, headphones, Lenovo laptop, and phones and laptops on backlit shelves"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                        <div className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                          Adeola Technologies
                        </div>
                        <div className="mt-2 text-sm text-[#BFDBFE]">
                          Innovate · Connect · Grow
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Clean Attached Showroom Action Bar */}
                  <div className="px-6 py-5 sm:px-8 sm:py-6 bg-white/95 border-t border-[#CBD9EC] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-1.5 max-w-2xl">
                      <h1 className="font-display text-[clamp(1.45rem,2.4vw,2rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#0B2246] text-balance">
                        Laptops, phones, monitors &amp; parts in live stock.
                      </h1>
                      <p className="text-sm text-[#3A547A] leading-relaxed">
                        Shop HP, Dell, Lenovo &amp; MacBook laptops, Samsung S8–S24 Ultra &amp;
                        iPhone, Zealot Bluetooth audio, monitors &amp; accessories in Naira.
                      </p>
                      <div className="pt-0.5 text-xs text-[#3A547A] flex flex-wrap items-center gap-2">
                        {!authReady ? (
                          <span>Checking account…</span>
                        ) : user ? (
                          <>
                            <span>
                              Signed in as{' '}
                              <span className="font-medium text-[#0B2246]">
                                {user.displayName || user.email}
                              </span>
                              {isAdmin ? ' · Warehouse Admin' : ' · Buyer'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => void handleSignOut()}
                              className="text-[#0B2246] underline underline-offset-2 hover:text-[#1D4ED8] cursor-pointer"
                            >
                              Sign out
                            </button>
                          </>
                        ) : (
                          <>
                            <span>Sign in to reserve stock and track orders.</span>
                            <button
                              type="button"
                              onClick={() => void handleSignIn()}
                              className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer"
                            >
                              Sign in with Google
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        Browse catalog
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveView('inventory')}
                        className="px-4 py-2.5 text-sm font-medium text-[#0B2246] bg-[#EFF5FC] border border-[#CBD9EC] hover:bg-[#E1ECFA] rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        Inventory desk
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full-Width Live Stock Summary Strip */}
            <section className="border-b border-[#CBD9EC] bg-white/85 backdrop-blur-sm">
              <div className="max-w-[1360px] mx-auto px-6 py-5 grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-xs text-[#3A547A]">Tracked SKUs</div>
                  <div className="mt-1 font-mono-num text-xl font-semibold text-[#0B2246]">
                    {summaryMetrics.skuCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3A547A]">Available to order</div>
                  <div className="mt-1 font-mono-num text-xl font-semibold text-[#047857]">
                    {summaryMetrics.totalAvailable} units
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3A547A]">Reserved in fulfillment</div>
                  <div className="mt-1 font-mono-num text-xl font-semibold text-[#0B2246]">
                    {summaryMetrics.totalReserved} units
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3A547A]">Low or depleted</div>
                  <div className="mt-1 font-mono-num text-xl font-semibold text-[#B45309]">
                    {summaryMetrics.lowStock} SKUs
                  </div>
                </div>
              </div>
            </section>

            {/* Catalog Section */}
            <section
              ref={catalogSectionRef}
              id="catalog"
              className="max-w-[1360px] mx-auto px-6 py-10 space-y-6"
            >
              <div className="space-y-3">
                {/* Category Filter Segmented Control */}
                <div className="flex items-center gap-1 p-1 bg-[#E5EEF9] rounded-md overflow-x-auto">
                  {(['All', ...PART_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat);
                        if (cat !== 'Laptop') {
                          setLaptopTypeFilter('All');
                          setLaptopBrandFilter('All');
                        }
                        if (cat !== 'Phone') {
                          setPhoneBrandFilter('All');
                        }
                        if (cat !== 'Monitor') {
                          setMonitorBrandFilter('All');
                        }
                        if (cat !== 'Audio') {
                          setAudioBrandFilter('All');
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(17,24,39,0.06)]'
                          : 'text-[#3A547A] hover:text-[#0B2246]'
                      }`}
                    >
                      {cat === 'Monitor' && <Monitor className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />}
                      {cat === 'Phone' && <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />}
                      {cat === 'Audio' && <Headphones className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />}
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Laptop Brand & Sub-Type Filters */}
                {categoryFilter === 'Laptop' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[#3A547A] mr-1">Brand:</span>
                      {(
                        [
                          ['All', 'All brands'],
                          ['HP', 'HP'],
                          ['Dell', 'Dell'],
                          ['Apple', 'MacBook'],
                          ['Acer', 'Acer'],
                          ['Lenovo', 'Lenovo'],
                          ['ASUS', 'ASUS'],
                        ] as const
                      ).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setLaptopBrandFilter(value)}
                          className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                            laptopBrandFilter === value
                              ? 'border-[#1D4ED8] bg-white text-[#1D4ED8] font-medium'
                              : 'border-[#CBD9EC] bg-white text-[#3A547A] hover:text-[#0B2246]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[#3A547A] mr-1">Laptop type:</span>
                      {(
                        [
                          'All',
                          'Ultrabook',
                          'Gaming',
                          'Workstation',
                          '2-in-1 Convertible',
                          'Business',
                        ] as const
                      ).map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => setLaptopTypeFilter(sub)}
                          className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                            laptopTypeFilter === sub
                              ? 'border-[#1D4ED8] bg-white text-[#1D4ED8] font-medium'
                              : 'border-[#CBD9EC] bg-white text-[#3A547A] hover:text-[#0B2246]'
                          }`}
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phone Brand Filter */}
                {categoryFilter === 'Phone' && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#3A547A] mr-1">Brand:</span>
                    {(
                      [
                        ['All', 'All brands'],
                        ['Samsung', 'Samsung'],
                        ['iPhone', 'iPhone'],
                        ['Tecno', 'Tecno'],
                        ['Itel', 'Itel'],
                        ['Redmi', 'Redmi'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setPhoneBrandFilter(value)}
                        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                          phoneBrandFilter === value
                            ? 'border-[#1D4ED8] bg-white text-[#1D4ED8] font-medium'
                            : 'border-[#CBD9EC] bg-white text-[#3A547A] hover:text-[#0B2246]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Monitor Brand Filter */}
                {categoryFilter === 'Monitor' && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#3A547A] mr-1">Brand:</span>
                    {(
                      [
                        ['All', 'All brands'],
                        ['HP', 'HP'],
                        ['Dell', 'Dell'],
                        ['Acer', 'Acer'],
                        ['LG', 'LG'],
                        ['Samsung', 'Samsung'],
                        ['ASUS', 'ASUS'],
                        ['Hisense', 'Hisense'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setMonitorBrandFilter(value)}
                        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                          monitorBrandFilter === value
                            ? 'border-[#1D4ED8] bg-white text-[#1D4ED8] font-medium'
                            : 'border-[#CBD9EC] bg-white text-[#3A547A] hover:text-[#0B2246]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Audio / Bluetooth Brand Filter */}
                {categoryFilter === 'Audio' && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#3A547A] mr-1">Brand:</span>
                    {(
                      [
                        ['All', 'All audio'],
                        ['Zealot', 'Zealot'],
                        ['Apple', 'AirPods / EarPods'],
                        ['Oraimo', 'Oraimo'],
                        ['Redmi', 'Redmi Buds'],
                        ['JBL', 'JBL'],
                        ['Sony', 'Sony'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setAudioBrandFilter(value)}
                        className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap cursor-pointer ${
                          audioBrandFilter === value
                            ? 'border-[#1D4ED8] bg-white text-[#1D4ED8] font-medium'
                            : 'border-[#CBD9EC] bg-white text-[#3A547A] hover:text-[#0B2246]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Search / Sort / Availability Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#3A547A]">
                    Showing <span className="font-mono-num text-[#0B2246] font-medium">{filteredParts.length}</span>{' '}
                    item{filteredParts.length === 1 ? '' : 's'}
                    {isAdmin && parts.length > 0 && missingStarterCount > 0 && (
                      <>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={() => void handleSeedFromCatalog()}
                          className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {seeding
                            ? 'Adding new items…'
                            : `Add ${missingStarterCount} new catalog item${missingStarterCount === 1 ? '' : 's'}`}
                        </button>
                      </>
                    )}
                    {isAdmin && parts.length > 0 && priceMismatchCount > 0 && (
                      <>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <button
                          type="button"
                          disabled={syncingPrices}
                          onClick={() => void handleSyncPrices()}
                          className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {syncingPrices
                            ? 'Updating prices…'
                            : `Update ${priceMismatchCount} price${priceMismatchCount === 1 ? '' : 's'} to Jumia/Temu`}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                      <Search className="w-4 h-4 text-[#3A547A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Zealot, EarPods, Samsung S10e, iPhone, monitor…"
                        className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <select
                      aria-label="Sort products"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(
                          e.target.value as 'featured' | 'price_asc' | 'price_desc' | 'stock_desc'
                        )
                      }
                      className="h-9 px-3 text-xs font-medium bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="featured">Sort: Category</option>
                      <option value="price_asc">Price: Low to high</option>
                      <option value="price_desc">Price: High to low</option>
                      <option value="stock_desc">Stock: Highest first</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setInStockOnly((v) => !v)}
                      className={`h-9 px-3 text-xs font-medium border rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        inStockOnly
                          ? 'border-[#1D4ED8] text-[#1D4ED8] bg-white'
                          : 'border-[#CBD9EC] text-[#3A547A] bg-white hover:text-[#0B2246]'
                      }`}
                    >
                      In stock only
                    </button>
                  </div>
                </div>
              </div>

              {partsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-[#CBD9EC] rounded-lg overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-[#E5EEF9]" />
                      <div className="p-5 space-y-3">
                        <div className="h-3 w-28 bg-[#E5EEF9] rounded" />
                        <div className="h-5 w-4/5 bg-[#E5EEF9] rounded" />
                        <div className="h-4 w-24 bg-[#E5EEF9] rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : parts.length === 0 ? (
                <div className="bg-white border border-[#CBD9EC] rounded-lg p-12 text-center space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#0B2246]">
                    Warehouse catalog is ready to initialize
                  </h2>
                  <p className="text-sm text-[#3A547A] max-w-md mx-auto leading-relaxed">
                    Load the {STARTER_PARTS.length}-SKU catalog—including HP, Dell, MacBook &amp;
                    Acer laptops, iPhone, Tecno, Itel &amp; Redmi phones, monitors across 7 brands,
                    desktops, printers, flash drives, mice, and PC parts.
                  </p>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedFromCatalog()}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer disabled:opacity-50"
                  >
                    {!user
                      ? 'Sign in with Google to initialize'
                      : seeding
                        ? 'Loading starter catalog…'
                        : `Load starter catalog (${STARTER_PARTS.length} SKUs)`}
                  </button>
                </div>
              ) : filteredParts.length === 0 ? (
                <div className="bg-white border border-[#CBD9EC] rounded-lg p-12 text-center">
                  <h2 className="font-display text-lg font-semibold text-[#0B2246]">
                    No matching parts
                  </h2>
                  <p className="mt-1.5 text-sm text-[#3A547A]">
                    Try clearing your search query or switching component category.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('All');
                      setLaptopTypeFilter('All');
                      setLaptopBrandFilter('All');
                      setPhoneBrandFilter('All');
                      setMonitorBrandFilter('All');
                      setAudioBrandFilter('All');
                      setSearchQuery('');
                      setInStockOnly(false);
                    }}
                    className="mt-4 px-4 py-2 text-xs font-medium border border-[#CBD9EC] rounded-md text-[#0B2246] hover:bg-[#EFF5FC] cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredParts.map((part) => {
                    const health = getStockHealth(part);
                    const inCart = cart.find((c) => c.partId === part.id)?.quantity ?? 0;
                    const maxReached = part.stock > 0 && inCart >= part.stock;

                    return (
                      <article
                        key={part.id}
                        className="group bg-white border border-[#CBD9EC] rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-[2px] hover:border-[#93B5E1]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPartId(part.id)}
                          className="text-left block focus-visible:outline-2 focus-visible:outline-[#1D4ED8] cursor-pointer"
                        >
                          <PartMedia
                            imageKey={part.imageKey}
                            alt={part.name}
                            className="w-full aspect-[4/3] border-b border-[#CBD9EC]"
                          />
                        </button>

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="text-xs text-[#3A547A] flex items-center gap-1.5 truncate">
                            <span>{part.brand}</span>
                            <span aria-hidden="true">·</span>
                            <span>{part.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-medium ${getStockHealthColor(health)}`}>
                              {getStockHealthLabel(health)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedPartId(part.id)}
                            className="mt-1.5 text-left cursor-pointer"
                          >
                            <h3 className="font-display text-base font-semibold text-[#0B2246] leading-snug group-hover:text-[#1D4ED8] transition-colors">
                              {part.name}
                            </h3>
                          </button>

                          <p className="mt-1.5 text-xs text-[#3A547A] truncate">{part.specs}</p>

                          <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#CBD9EC]/70">
                            <div>
                              <div className="font-mono-num text-[15px] font-semibold text-[#0B2246]">
                                {formatCurrency(part.priceCents)}
                              </div>
                              <div className="font-mono-num text-xs text-[#3A547A]">
                                {part.stock} live · Bin {part.warehouseBin}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={part.stock === 0 || maxReached}
                              onClick={() => handleAddToCart(part, 1)}
                              className="px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed bg-[#1D4ED8] hover:bg-[#1E40AF] text-white disabled:bg-[#E5EEF9] disabled:text-[#64748B]"
                            >
                              {part.stock === 0
                                ? 'Sold out'
                                : maxReached
                                  ? 'Max queued'
                                  : inCart > 0
                                    ? `Add (${inCart})`
                                    : 'Add to order'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeView === 'orders' && (
          <OrdersView
            user={user}
            isAdmin={isAdmin}
            orders={orders}
            loading={ordersLoading}
            onSignIn={handleSignIn}
            onToast={showToast}
            onGoCatalog={() => setActiveView('catalog')}
          />
        )}

        {activeView === 'inventory' && (
          <InventoryView
            user={user}
            isAdmin={isAdmin}
            parts={parts}
            onSignIn={handleSignIn}
            onToast={showToast}
          />
        )}

        {activeView === 'movements' && (
          <MovementsView
            user={user}
            movements={movements}
            loading={movementsLoading}
            onSignIn={handleSignIn}
          />
        )}

        {activeView === 'terms' && (
          <TermsView
            onBack={() => setActiveView('catalog')}
            acceptance={termsAcceptance}
          />
        )}
      </main>

      <footer className="border-t-2 border-[#1D4ED8] bg-[#0B2246] text-[#DBEAFE] mt-12">
        <div className="max-w-[1360px] mx-auto px-6 py-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-[68px] rounded bg-white px-1 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={AD_TECH_LOGO_SRC}
                  alt="Adeola Technologies"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-white">Adeola Technologies</div>
                <div className="text-xs text-[#93C5FD]">
                  Laptops, desktops, printers, flash drives, mice &amp; live inventory tracking.
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#BFDBFE]">
              <button
                type="button"
                onClick={() => {
                  setActiveView('catalog');
                  setCategoryFilter('All');
                }}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Catalog
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('catalog');
                  setCategoryFilter('Monitor');
                  setLaptopTypeFilter('All');
                  setLaptopBrandFilter('All');
                  setPhoneBrandFilter('All');
                  setMonitorBrandFilter('All');
                  window.setTimeout(() => {
                    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors"
              >
                <Monitor className="w-3.5 h-3.5" />
                Monitors
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('catalog');
                  setCategoryFilter('Phone');
                  setLaptopTypeFilter('All');
                  setLaptopBrandFilter('All');
                  setPhoneBrandFilter('All');
                  setMonitorBrandFilter('All');
                  window.setTimeout(() => {
                    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Phones
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('catalog');
                  setCategoryFilter('Audio');
                  setLaptopTypeFilter('All');
                  setLaptopBrandFilter('All');
                  setPhoneBrandFilter('All');
                  setMonitorBrandFilter('All');
                  setAudioBrandFilter('All');
                  window.setTimeout(() => {
                    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors"
              >
                <Headphones className="w-3.5 h-3.5" />
                Audio &amp; BT
              </button>
              <button
                type="button"
                onClick={() => setActiveView('orders')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Orders
              </button>
              <button
                type="button"
                onClick={() => setActiveView('inventory')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Inventory Desk
              </button>
              <button
                type="button"
                onClick={() => setActiveView('terms')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Terms &amp; Conditions
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#93C5FD]">
            <span>© 2026 Adeola Technologies. All prices in Nigerian Naira (₦).</span>
            <div className="flex flex-wrap items-center gap-4">
              <PWAInstallButton variant="footer" />
              <span>Payments: Card · OPay · SmartCash · MoMo · PalmPay</span>
            </div>
          </div>
        </div>
      </footer>

      <PartDetailDrawer
        part={selectedPart}
        cartQuantity={selectedPart ? (cart.find((c) => c.partId === selectedPart.id)?.quantity ?? 0) : 0}
        onClose={() => setSelectedPartId(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        user={user}
        parts={parts}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={(partId) => setCart((prev) => prev.filter((c) => c.partId !== partId))}
        onOrderPlaced={() => {
          setCart([]);
          showToast('Order confirmed and stock reserved');
        }}
        onSignIn={handleSignIn}
        onViewOrders={() => setActiveView('orders')}
        onOpenTerms={() => setActiveView('terms')}
        termsAcceptance={termsAcceptance}
      />

      {user && needsTermsModal && (
        <TermsAcceptanceModal
          user={user}
          submitting={acceptingTerms}
          errorMsg={termsError}
          onAccept={handleAcceptTerms}
          onDecline={handleSignOut}
        />
      )}

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#0B2246] text-white text-xs font-medium rounded-md shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SiliconBenchApp />
    </ErrorBoundary>
  );
}
