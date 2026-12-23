import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatCurrency,
  getStockHealth,
  getStockHealthColor,
  getStockHealthLabel,
  type Part,
} from '../types';
import { PartMedia } from './PartMedia';

interface PartDetailDrawerProps {
  part: Part | null;
  cartQuantity: number;
  onClose: () => void;
  onAddToCart: (part: Part, quantity: number) => void;
}

export function PartDetailDrawer({
  part,
  cartQuantity,
  onClose,
  onAddToCart,
}: PartDetailDrawerProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [part?.id]);

  if (!part) return null;

  const remainingToAdd = Math.max(0, part.stock - cartQuantity);
  const health = getStockHealth(part);
  const healthColor = getStockHealthColor(health);
  const healthLabel = getStockHealthLabel(health);
  const specItems = part.specs.split('·').map((s) => s.trim()).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B2246]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="part-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full border-l border-[#CBD9EC] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#CBD9EC] flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs font-mono-num text-[#3A547A] truncate">
            {part.sku} · Bin {part.warehouseBin}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close part details"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#3A547A] hover:text-[#0B2246] hover:bg-[#E5EEF9] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <PartMedia
            imageKey={part.imageKey}
            alt={part.name}
            className="w-full aspect-[4/3] border-b border-[#CBD9EC]"
          />

          <div className="p-6 space-y-6">
            <div>
              <div className="text-xs text-[#3A547A] flex items-center gap-2">
                <span>{part.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{part.category}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${healthColor}`}>{healthLabel}</span>
              </div>
              <h2
                id="part-detail-title"
                className="mt-2 font-display text-2xl font-semibold text-[#0B2246] tracking-tight leading-tight"
              >
                {part.name}
              </h2>
              <div className="mt-3 font-mono-num text-2xl font-semibold text-[#0B2246]">
                {formatCurrency(part.priceCents)}
              </div>
            </div>

            <p className="text-sm text-[#3A547A] leading-relaxed">{part.summary}</p>

            {/* Live Warehouse Stock Breakdown */}
            <div className="border-t border-b border-[#CBD9EC] py-4 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-[#3A547A]">Available</div>
                <div className={`mt-1 font-mono-num text-xl font-semibold ${healthColor}`}>
                  {part.stock}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#3A547A]">Reserved</div>
                <div className="mt-1 font-mono-num text-xl font-semibold text-[#0B2246]">
                  {part.reserved}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#3A547A]">Alert Level</div>
                <div className="mt-1 font-mono-num text-xl font-semibold text-[#3A547A]">
                  {part.lowStockThreshold}
                </div>
              </div>
            </div>

            {part.restockEta && part.stock <= part.lowStockThreshold && (
              <div className="text-xs text-[#3A547A]">
                Estimated restock arrival:{' '}
                <span className="font-medium text-[#0B2246]">{part.restockEta}</span>
              </div>
            )}

            {/* Specifications List */}
            <div>
              <h3 className="text-sm font-semibold text-[#0B2246]">Key specifications</h3>
              <dl className="mt-3 divide-y divide-[#CBD9EC] border-t border-b border-[#CBD9EC]">
                {specItems.map((spec, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-sm gap-4">
                    <dt className="text-[#3A547A]">Spec {idx + 1}</dt>
                    <dd className="font-mono-num text-[#0B2246] text-right">{spec}</dd>
                  </div>
                ))}
                <div className="py-2.5 flex items-center justify-between text-sm gap-4">
                  <dt className="text-[#3A547A]">Warehouse bin</dt>
                  <dd className="font-mono-num text-[#0B2246]">{part.warehouseBin}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Sticky Contiguous Purchase Module */}
        <div className="px-6 py-4 border-t border-[#CBD9EC] bg-white shrink-0 space-y-3">
          {cartQuantity > 0 && (
            <div className="text-xs text-[#3A547A]">
              Currently in your order list:{' '}
              <span className="font-mono-num font-medium text-[#0B2246]">
                {cartQuantity} unit{cartQuantity === 1 ? '' : 's'}
              </span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center border border-[#CBD9EC] rounded-md bg-[#EFF5FC]">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1 || remainingToAdd === 0}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-[#0B2246] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono-num text-sm font-medium text-[#0B2246]">
                {remainingToAdd === 0 ? 0 : qty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= remainingToAdd || remainingToAdd === 0}
                onClick={() => setQty((q) => Math.min(remainingToAdd, q + 1))}
                className="w-10 h-10 flex items-center justify-center text-[#0B2246] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={remainingToAdd === 0}
              onClick={() => {
                onAddToCart(part, qty);
                onClose();
              }}
              className="flex-1 h-10 px-4 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93B5E1] disabled:text-[#475569] rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {part.stock === 0
                ? 'Out of stock'
                : remainingToAdd === 0
                  ? 'Max stock in order'
                  : `Add to Order · ${formatCurrency(part.priceCents * qty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
