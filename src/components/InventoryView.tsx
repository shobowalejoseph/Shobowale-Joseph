import type { User } from 'firebase/auth';
import { Download, Plus, Search, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  adjustPartStock,
  createPart,
  deletePart,
  type PartFormInput,
  seedStarterCatalog,
  updatePartDetails,
} from '../lib/inventoryService';
import {
  centsToNaira,
  formatCurrency,
  getStockHealth,
  getStockHealthColor,
  getStockHealthLabel,
  type ImageKey,
  nairaToCents,
  type Part,
  PART_CATEGORIES,
  type PartCategory,
} from '../types';
import { PartMedia, STUDIO_PHOTO_OPTIONS } from './PartMedia';

interface InventoryViewProps {
  user: User | null;
  isAdmin: boolean;
  parts: Part[];
  onSignIn: () => Promise<void>;
  onToast: (message: string) => void;
}

const IMAGE_KEY_BY_CATEGORY: Record<PartCategory, ImageKey> = {
  Laptop: 'laptop_hp',
  Desktop: 'desktop',
  Monitor: 'monitor',
  Phone: 'phone_iphone',
  Audio: 'audio_zealot',
  Printer: 'printer_laser',
  'Flash Drive': 'flash_drive',
  Mouse: 'mouse',
  GPU: 'gpu',
  CPU: 'cpu',
  Motherboard: 'motherboard',
  Memory: 'memory',
  Storage: 'storage',
  PSU: 'psu',
  Cooling: 'cooling',
  Case: 'case',
};

const EMPTY_PART_FORM: PartFormInput = {
  sku: '',
  name: '',
  brand: '',
  category: 'GPU',
  priceCents: 29900,
  stock: 10,
  lowStockThreshold: 4,
  warehouseBin: 'A2-01',
  summary: '',
  specs: '',
  restockEta: '',
  imageKey: 'gpu',
};

export function InventoryView({
  user,
  isAdmin,
  parts,
  onSignIn,
  onToast,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState<'all' | 'low' | 'out'>('all');
  const [adjustTarget, setAdjustTarget] = useState<Part | null>(null);
  const [adjustMode, setAdjustMode] = useState<'restock' | 'adjustment'>('restock');
  const [adjustDelta, setAdjustDelta] = useState('10');
  const [adjustRef, setAdjustRef] = useState('PO-2026-12');
  const [editingPart, setEditingPart] = useState<Part | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formState, setFormState] = useState<PartFormInput>(EMPTY_PART_FORM);
  const [priceInput, setPriceInput] = useState('480000');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filtered = parts
    .filter((p) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.warehouseBin.toLowerCase().includes(q)
      ) {
        return false;
      }
      const h = getStockHealth(p);
      if (healthFilter === 'low' && h !== 'low_stock') return false;
      if (healthFilter === 'out' && h !== 'out_of_stock') return false;
      return true;
    })
    .sort((a, b) => a.stock - b.stock);

  const totalUnits = parts.reduce((sum, p) => sum + p.stock, 0);
  const totalReserved = parts.reduce((sum, p) => sum + p.reserved, 0);
  const lowCount = parts.filter((p) => getStockHealth(p) === 'low_stock').length;
  const outCount = parts.filter((p) => getStockHealth(p) === 'out_of_stock').length;
  const inventoryValueCents = parts.reduce((sum, p) => sum + p.stock * p.priceCents, 0);

  function openAddPart() {
    setErrorMsg(null);
    setEditingPart(null);
    setFormState(EMPTY_PART_FORM);
    setPriceInput('480000');
    setShowAddModal(true);
  }

  function openEditPart(part: Part) {
    setErrorMsg(null);
    setEditingPart(part);
    setFormState({
      sku: part.sku,
      name: part.name,
      brand: part.brand,
      category: part.category,
      priceCents: part.priceCents,
      stock: part.stock,
      lowStockThreshold: part.lowStockThreshold,
      warehouseBin: part.warehouseBin,
      summary: part.summary,
      specs: part.specs,
      restockEta: part.restockEta ?? '',
      imageKey: part.imageKey,
    });
    setPriceInput(String(centsToNaira(part.priceCents)));
    setShowAddModal(true);
  }

  async function handleAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !adjustTarget) return;
    setErrorMsg(null);
    const parsedDelta = parseInt(adjustDelta, 10);
    if (!Number.isFinite(parsedDelta) || parsedDelta === 0) {
      setErrorMsg('Enter a valid non-zero integer quantity.');
      return;
    }
    setBusy(true);
    try {
      const next = await adjustPartStock(user, adjustTarget, adjustMode, parsedDelta, adjustRef);
      onToast(`${adjustTarget.sku} updated to ${next} units available`);
      setAdjustTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Stock adjustment failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePartFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    const naira = parseFloat(priceInput);
    const cents = nairaToCents(naira);
    if (!Number.isFinite(naira) || naira < 1600 || cents < 100) {
      setErrorMsg('Price must be at least ₦1,600.');
      return;
    }
    setBusy(true);
    try {
      if (editingPart) {
        await updatePartDetails(user, editingPart.id, {
          sku: formState.sku,
          name: formState.name,
          brand: formState.brand,
          category: formState.category,
          priceCents: cents,
          lowStockThreshold: formState.lowStockThreshold,
          warehouseBin: formState.warehouseBin,
          summary: formState.summary,
          specs: formState.specs,
          restockEta: formState.restockEta,
          imageKey: formState.imageKey,
        });
        onToast(`Updated ${formState.sku}`);
      } else {
        await createPart(user, { ...formState, priceCents: cents });
        onToast(`Added ${formState.sku} to catalog`);
      }
      setShowAddModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save part.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedCatalog() {
    if (!user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const count = await seedStarterCatalog(user);
      onToast(
        count > 0
          ? `Loaded ${count} hardware SKUs into live inventory`
          : 'Starter catalog is already loaded'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize catalog.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(partId: string, sku: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await deletePart(partId);
      setDeleteConfirmId(null);
      onToast(`Removed ${sku} from catalog`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete part.');
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const header = 'SKU,Name,Brand,Category,Bin,Available,Reserved,AlertLevel,UnitPriceNGN,Status';
    const rows = parts.map((p) =>
      [
        p.sku,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.brand.replace(/"/g, '""')}"`,
        p.category,
        p.warehouseBin,
        p.stock,
        p.reserved,
        p.lowStockThreshold,
        centsToNaira(p.priceCents),
        getStockHealthLabel(getStockHealth(p)),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'adtech-inventory.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="max-w-[1360px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#0B2246] tracking-tight">
            Inventory desk
          </h1>
          <p className="mt-1 text-sm text-[#3A547A]">
            Live warehouse counts synced from Firestore across all SKUs and bin locations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={parts.length === 0}
            onClick={exportCsv}
            className="h-9 px-3.5 text-xs font-medium text-[#0B2246] bg-white border border-[#CBD9EC] hover:bg-[#EFF5FC] rounded-md flex items-center gap-1.5 cursor-pointer disabled:opacity-45 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedCatalog()}
                className="h-9 px-3.5 text-xs font-medium text-[#0B2246] bg-white border border-[#CBD9EC] hover:bg-[#EFF5FC] rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Load starter SKUs
              </button>
              <button
                type="button"
                onClick={openAddPart}
                className="h-9 px-3.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add part
              </button>
            </>
          )}
          {!user && (
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="h-9 px-3.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer whitespace-nowrap"
            >
              Sign in to manage
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#CBD9EC] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#CBD9EC]">
        <div className="p-5">
          <div className="text-xs text-[#3A547A]">Available units</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0B2246]">
            {totalUnits}
          </div>
          <div className="mt-0.5 text-xs text-[#3A547A]">{parts.length} active SKUs</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#3A547A]">Reserved in orders</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0B2246]">
            {totalReserved}
          </div>
          <div className="mt-0.5 text-xs text-[#3A547A]">Locked until shipped</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#3A547A]">Attention needed</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#B45309]">
            {lowCount + outCount}
          </div>
          <div className="mt-0.5 text-xs text-[#3A547A]">
            {lowCount} low · {outCount} out of stock
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#3A547A]">On-hand value</div>
          <div className="mt-1 font-mono-num text-2xl font-semibold text-[#0B2246]">
            {formatCurrency(inventoryValueCents)}
          </div>
          <div className="mt-0.5 text-xs text-[#3A547A]">Unreserved retail value</div>
        </div>
      </div>

      {!isAdmin && user && (
        <div className="text-xs text-[#3A547A]">
          Signed in as <span className="font-medium text-[#0B2246]">{user.email}</span> (read-only
          warehouse view). Administrator privileges are required to restock or edit SKUs.
        </div>
      )}

      {errorMsg && (
        <div className="bg-white border border-[#FECACA] rounded-md px-4 py-3 text-sm text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#3A547A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by SKU, name, brand, or bin…"
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E5EEF9] rounded-md self-start">
          {(
            [
              ['all', 'All SKUs'],
              ['low', 'Low stock'],
              ['out', 'Out of stock'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setHealthFilter(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                healthFilter === id
                  ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(17,24,39,0.06)]'
                  : 'text-[#3A547A] hover:text-[#0B2246]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* High-Density Inventory Table */}
      <div className="bg-white border border-[#CBD9EC] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#CBD9EC] text-xs font-medium text-[#3A547A] bg-[#EFF5FC]">
                <th className="py-3 pl-5 pr-3">SKU</th>
                <th className="py-3 px-3">Component</th>
                <th className="py-3 px-3">Bin</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Available</th>
                <th className="py-3 px-3 text-right">Reserved</th>
                <th className="py-3 px-3 text-right">Price</th>
                {isAdmin && <th className="py-3 pl-3 pr-5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD9EC] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="py-10 text-center text-sm text-[#3A547A]">
                    {parts.length === 0
                      ? 'No inventory records yet. Load starter SKUs or add a part to begin.'
                      : 'No SKUs match your current filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((part) => {
                  const health = getStockHealth(part);
                  return (
                    <tr key={part.id} className="hover:bg-[#EFF5FC]/70 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-mono-num text-xs text-[#3A547A] whitespace-nowrap">
                        {part.sku}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <PartMedia
                            imageKey={part.imageKey}
                            alt={part.name}
                            className="w-12 h-9 rounded border border-[#CBD9EC] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[#0B2246] truncate">{part.name}</div>
                            <div className="text-xs text-[#3A547A]">
                              {part.brand} · {part.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs text-[#0B2246] whitespace-nowrap">
                        {part.warehouseBin}
                      </td>
                      <td
                        className={`py-3 px-3 text-xs font-medium whitespace-nowrap ${getStockHealthColor(health)}`}
                      >
                        {getStockHealthLabel(health)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#0B2246]">
                        {part.stock}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#3A547A]">
                        {part.reserved}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#0B2246]">
                        {formatCurrency(part.priceCents)}
                      </td>
                      {isAdmin && (
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg(null);
                              setAdjustTarget(part);
                              setAdjustMode('restock');
                              setAdjustDelta('10');
                              setAdjustRef(`PO-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-[#1D4ED8] border border-[#CBD9EC] hover:border-[#1D4ED8] rounded cursor-pointer"
                          >
                            Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPart(part)}
                            className="px-2.5 py-1 text-xs font-medium text-[#0B2246] border border-[#CBD9EC] hover:bg-[#E5EEF9] rounded cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restock / Adjust Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2246]/35 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setAdjustTarget(null)}
        >
          <form
            onSubmit={handleAdjustSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#CBD9EC] rounded-lg p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0B2246]">
                  Adjust stock
                </h2>
                <p className="text-xs text-[#3A547A] mt-0.5 font-mono-num">
                  {adjustTarget.sku} · Currently {adjustTarget.stock} available
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1 text-[#3A547A] hover:text-[#0B2246] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#E5EEF9] rounded-md">
              <button
                type="button"
                onClick={() => {
                  setAdjustMode('restock');
                  setAdjustDelta('10');
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  adjustMode === 'restock' ? 'bg-white text-[#0B2246]' : 'text-[#3A547A]'
                }`}
              >
                Restock (+)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdjustMode('adjustment');
                  setAdjustDelta('-1');
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  adjustMode === 'adjustment' ? 'bg-white text-[#0B2246]' : 'text-[#3A547A]'
                }`}
              >
                Manual audit (+/-)
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3A547A] mb-1">
                Quantity delta
              </label>
              <input
                type="number"
                required
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3A547A] mb-1">
                Reference / PO number
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={adjustRef}
                onChange={(e) => setAdjustRef(e.target.value)}
                placeholder="PO-2026-12"
                className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#B91C1C]">{errorMsg}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-3.5 py-2 text-xs font-medium text-[#0B2246] border border-[#CBD9EC] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Saving…' : 'Commit adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Part Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2246]/35 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handlePartFormSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white border border-[#CBD9EC] rounded-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#0B2246]">
                {editingPart ? `Edit ${editingPart.sku}` : 'Add new part'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[#3A547A] hover:text-[#0B2246] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">SKU</label>
                <input
                  required
                  maxLength={32}
                  value={formState.sku}
                  onChange={(e) => setFormState({ ...formState, sku: e.target.value.toUpperCase() })}
                  placeholder="GPU-NV5090-32G"
                  className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">Brand</label>
                <input
                  required
                  maxLength={48}
                  value={formState.brand}
                  onChange={(e) => setFormState({ ...formState, brand: e.target.value })}
                  placeholder="NVIDIA"
                  className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#3A547A] mb-1">Product name</label>
                <input
                  required
                  maxLength={100}
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="GeForce RTX 5090 Studio 32GB"
                  className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">Category</label>
                <select
                  value={formState.category}
                  onChange={(e) => {
                    const cat = e.target.value as PartCategory;
                    setFormState({
                      ...formState,
                      category: cat,
                      imageKey: IMAGE_KEY_BY_CATEGORY[cat],
                    });
                  }}
                  className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md bg-white"
                >
                  {PART_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">
                  Unit price (₦ NGN)
                </label>
                <input
                  required
                  type="number"
                  step="100"
                  min="1600"
                  value={priceInput}
                  onChange={(e) => setPriceInput(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md"
                />
              </div>
              {!editingPart && (
                <div>
                  <label className="block text-xs font-medium text-[#3A547A] mb-1">
                    Initial stock
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="100000"
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState({ ...formState, stock: parseInt(e.target.value || '0', 10) })
                    }
                    className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">
                  Low-stock alert
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  max="10000"
                  value={formState.lowStockThreshold}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      lowStockThreshold: parseInt(e.target.value || '0', 10),
                    })
                  }
                  className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">
                  Warehouse bin
                </label>
                <input
                  required
                  maxLength={24}
                  value={formState.warehouseBin}
                  onChange={(e) =>
                    setFormState({ ...formState, warehouseBin: e.target.value.toUpperCase() })
                  }
                  placeholder="A2-01"
                  className="w-full h-9 px-3 text-sm font-mono-num border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A547A] mb-1">
                  Restock ETA (optional)
                </label>
                <input
                  maxLength={32}
                  value={formState.restockEta}
                  onChange={(e) => setFormState({ ...formState, restockEta: e.target.value })}
                  placeholder="Jan 15, 2027"
                  className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#3A547A] mb-1">
                  Specs (middot-separated)
                </label>
                <input
                  required
                  maxLength={200}
                  value={formState.specs}
                  onChange={(e) => setFormState({ ...formState, specs: e.target.value })}
                  placeholder="32GB GDDR7 · PCIe 5.0 · 450W TDP"
                  className="w-full h-9 px-3 text-sm border border-[#CBD9EC] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#3A547A] mb-1">Summary</label>
                <textarea
                  required
                  rows={2}
                  maxLength={240}
                  value={formState.summary}
                  onChange={(e) => setFormState({ ...formState, summary: e.target.value })}
                  placeholder="Short technical summary for buyers."
                  className="w-full p-3 text-sm border border-[#CBD9EC] rounded-md resize-none"
                />
              </div>
              <div className="sm:col-span-2">
                <span className="block text-xs font-medium text-[#3A547A] mb-2">
                  Product photo
                </span>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {STUDIO_PHOTO_OPTIONS.map((opt) => {
                    const selected = formState.imageKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setFormState({ ...formState, imageKey: opt.key })}
                        title={opt.label}
                        className={`group rounded-md overflow-hidden border transition-all cursor-pointer text-left ${
                          selected
                            ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25'
                            : 'border-[#CBD9EC] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-[#E5EEF9] overflow-hidden">
                          <img
                            src={opt.src}
                            alt={opt.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-1 py-0.5 text-[10px] text-[#3A547A] truncate bg-white">
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {errorMsg && <p className="text-xs text-[#B91C1C]">{errorMsg}</p>}

            <div className="flex items-center justify-between pt-2 border-t border-[#CBD9EC]">
              <div>
                {editingPart &&
                  (deleteConfirmId === editingPart.id ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(editingPart.id, editingPart.sku)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] rounded-md cursor-pointer"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(editingPart.id)}
                      className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      Delete SKU
                    </button>
                  ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setDeleteConfirmId(null);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-[#0B2246] border border-[#CBD9EC] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Saving…' : editingPart ? 'Save changes' : 'Create SKU'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
