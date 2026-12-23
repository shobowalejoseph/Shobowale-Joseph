import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  CreditCard,
  Landmark,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  placeOrder,
  type PlacedOrderReceipt,
} from '../lib/inventoryService';
import {
  type CartItem,
  centsToNaira,
  formatCurrency,
  nairaToCents,
  type Part,
  type TermsAcceptance,
} from '../types';
import { PartMedia } from './PartMedia';

interface DeliveryEstimate {
  deliveryFeeNaira: number;
  shippingCents: number;
  zone: string;
  eta: string;
  explanation: string;
  address: string;
}

type PaymentMethod = 'card' | 'transfer';
type TransferProviderId = 'opay' | 'smartcash' | 'momo' | 'palmpay';

interface TransferProvider {
  id: TransferProviderId;
  name: string;
  bankLabel: string;
  accountNumber: string;
  accountName: string;
  accentClass: string;
}

const TRANSFER_PROVIDERS: TransferProvider[] = [
  {
    id: 'opay',
    name: 'OPay',
    bankLabel: 'OPay Digital Bank',
    accountNumber: '8132784477',
    accountName: 'Adeola Technologies',
    accentClass: 'text-[#047857]',
  },
  {
    id: 'smartcash',
    name: 'SmartCash',
    bankLabel: 'SmartCash PSB',
    accountNumber: '',
    accountName: 'Adeola Technologies',
    accentClass: 'text-[#B91C1C]',
  },
  {
    id: 'momo',
    name: 'MoMo',
    bankLabel: 'MoMo PSB (MTN)',
    accountNumber: '09130940086',
    accountName: 'Adeola Technologies',
    accentClass: 'text-[#B45309]',
  },
  {
    id: 'palmpay',
    name: 'PalmPay',
    bankLabel: 'PalmPay Limited',
    accountNumber: '',
    accountName: 'Adeola Technologies',
    accentClass: 'text-[#6D28D9]',
  },
];

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function detectCardNetwork(digits: string): string {
  if (/^(5060|5061|5078|5079|6500)/.test(digits)) return 'Verve';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  return 'Card';
}

interface CartDrawerProps {
  open: boolean;
  user: User | null;
  parts: Part[];
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (partId: string, qty: number) => void;
  onRemove: (partId: string) => void;
  onOrderPlaced: (receipt: PlacedOrderReceipt) => void;
  onSignIn: () => Promise<void>;
  onViewOrders: () => void;
  onOpenTerms: () => void;
  termsAcceptance?: TermsAcceptance | null;
}

export function CartDrawer({
  open,
  user,
  parts,
  cart,
  onClose,
  onUpdateQty,
  onRemove,
  onOrderPlaced,
  onSignIn,
  onViewOrders,
  onOpenTerms,
  termsAcceptance,
}: CartDrawerProps) {
  const [recipientName, setRecipientName] = useState(user?.displayName ?? '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [transferProvider, setTransferProvider] = useState<TransferProviderId>('momo');
  const [transferRef, setTransferRef] = useState('');
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [acceptedTerms, setAcceptedTerms] = useState(Boolean(termsAcceptance?.accepted));
  const [deliveryEstimate, setDeliveryEstimate] = useState<DeliveryEstimate | null>(null);
  const [estimatingDelivery, setEstimatingDelivery] = useState(false);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [estimateTrigger, setEstimateTrigger] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PlacedOrderReceipt | null>(null);

  const lines = cart
    .map((ci) => {
      const part = parts.find((p) => p.id === ci.partId);
      return part ? { part, quantity: ci.quantity } : null;
    })
    .filter((entry): entry is { part: Part; quantity: number } => entry !== null);

  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.part.priceCents * line.quantity,
    0
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const itemsSummary = lines
    .slice(0, 5)
    .map((l) => `${l.quantity}x ${l.part.name}`)
    .join(', ');

  useEffect(() => {
    if (user?.displayName && !recipientName) {
      setRecipientName(user.displayName);
    }
    if (user?.displayName && !cardHolder) {
      setCardHolder(user.displayName);
    }
  }, [user?.displayName, recipientName, cardHolder]);

  useEffect(() => {
    if (termsAcceptance?.accepted) {
      setAcceptedTerms(true);
    }
  }, [termsAcceptance?.accepted]);

  useEffect(() => {
    if (!open || lines.length === 0) return;
    const trimmed = shippingAddress.trim();
    if (trimmed.length < 8) {
      setDeliveryEstimate(null);
      setDeliveryError(null);
      setEstimatingDelivery(false);
      return;
    }

    const controller = new AbortController();
    const delay = estimateTrigger > 0 ? 50 : 900;

    const timer = window.setTimeout(() => {
      setEstimatingDelivery(true);
      setDeliveryError(null);

      fetch('/api/ai/delivery-estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          address: trimmed,
          subtotalNaira: centsToNaira(subtotalCents),
          itemCount,
          itemsSummary,
        }),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as {
            deliveryFeeNaira?: number;
            zone?: string;
            eta?: string;
            explanation?: string;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(data.error || 'Could not calculate delivery fee right now.');
          }
          if (typeof data.deliveryFeeNaira !== 'number' || !Number.isFinite(data.deliveryFeeNaira)) {
            throw new Error('Invalid delivery fee received from AI assistant.');
          }
          const feeNaira = Math.max(0, Math.round(data.deliveryFeeNaira));
          const computedShippingCents = Math.min(50000, Math.max(0, nairaToCents(feeNaira)));
          setDeliveryEstimate({
            deliveryFeeNaira: feeNaira,
            shippingCents: computedShippingCents,
            zone: data.zone || 'Nigeria Delivery',
            eta: data.eta || '2–4 business days',
            explanation:
              data.explanation || 'Calculated automatically from your delivery address.',
            address: trimmed,
          });
        })
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === 'AbortError') return;
          setDeliveryEstimate(null);
          setDeliveryError(
            err instanceof Error ? err.message : 'Unable to estimate delivery fee right now.'
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setEstimatingDelivery(false);
          }
        });
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, shippingAddress, subtotalCents, itemCount, itemsSummary, lines.length, estimateTrigger]);

  if (!open) return null;

  const activeEstimate =
    deliveryEstimate && deliveryEstimate.address === shippingAddress.trim()
      ? deliveryEstimate
      : null;
  const shippingCents = lines.length === 0 ? 0 : (activeEstimate?.shippingCents ?? 0);
  const totalCents = subtotalCents + shippingCents;
  const hasStockConflict = lines.some((l) => l.quantity > l.part.stock);

  const activeProvider =
    TRANSFER_PROVIDERS.find((p) => p.id === transferProvider) ?? TRANSFER_PROVIDERS[0];
  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedNetwork = detectCardNetwork(cardDigits);

  async function handleCopyAccount() {
    if (!activeProvider.accountNumber) return;
    try {
      await navigator.clipboard.writeText(activeProvider.accountNumber);
      setCopiedAccount(true);
      window.setTimeout(() => setCopiedAccount(false), 1800);
    } catch {
      setCopiedAccount(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) {
      await onSignIn();
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms & Conditions before placing your order.');
      return;
    }

    let paymentSummary = '';
    if (paymentMethod === 'card') {
      if (cardHolder.trim().length < 2) {
        setErrorMsg('Please enter the name on your card.');
        return;
      }
      if (cardDigits.length < 13 || cardDigits.length > 19) {
        setErrorMsg('Please enter a valid card number (13–19 digits).');
        return;
      }
      const [mmStr, yyStr] = cardExpiry.split('/');
      const mm = parseInt(mmStr ?? '', 10);
      const yy = parseInt(yyStr ?? '', 10);
      if (!Number.isInteger(mm) || mm < 1 || mm > 12 || !Number.isInteger(yy) || yyStr?.length !== 2) {
        setErrorMsg('Please enter a valid card expiry date (MM/YY).');
        return;
      }
      const cvvDigits = cardCvv.replace(/\D/g, '');
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        setErrorMsg('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
      const last4 = cardDigits.slice(-4);
      paymentSummary = `Card (${detectedNetwork} •••• ${last4})`;
    } else {
      if (!activeProvider.accountNumber) {
        setErrorMsg(`${activeProvider.name} account is not set yet. Please pay via OPay.`);
        return;
      }
      if (!transferConfirmed) {
        setErrorMsg(`Please confirm you have sent the transfer via ${activeProvider.name}.`);
        return;
      }
      const cleanRef = transferRef.trim().slice(0, 48);
      paymentSummary = cleanRef
        ? `${activeProvider.name} Transfer (Ref: ${cleanRef})`
        : `${activeProvider.name} Transfer (Acct ${activeProvider.accountNumber})`;
    }

    const trimmedNote = notes.trim();
    const deliveryTag = activeEstimate ? `Delivery: ${activeEstimate.zone}` : '';
    const noteParts = [`Pay: ${paymentSummary}`, deliveryTag, trimmedNote].filter(Boolean);
    const combinedNotes = noteParts.join(' | ').slice(0, 240);

    setSubmitting(true);
    try {
      const res = await placeOrder(user, cart, {
        recipientName: recipientName.trim() || user.displayName || 'Customer',
        shippingAddress,
        notes: combinedNotes,
        shippingCents,
        paymentSummary,
      });
      setReceipt({ ...res, paymentSummary });
      setShippingAddress('');
      setDeliveryEstimate(null);
      setDeliveryError(null);
      setEstimateTrigger(0);
      setNotes('');
      setTransferRef('');
      setTransferConfirmed(false);
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setAcceptedTerms(Boolean(termsAcceptance?.accepted));
      onOrderPlaced(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setReceipt(null);
    setErrorMsg(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B2246]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md bg-white h-full border-l border-[#CBD9EC] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#CBD9EC] flex items-center justify-between gap-4">
          <h2 id="cart-drawer-title" className="font-display text-lg font-semibold text-[#0B2246]">
            {receipt ? 'Order confirmed' : `Order list (${itemCount})`}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close order drawer"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#3A547A] hover:text-[#0B2246] hover:bg-[#E5EEF9] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 flex-1 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="w-11 h-11 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#047857]">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <div className="font-mono-num text-sm text-[#047857] font-medium">
                  Order {receipt.orderNumber} Confirmed
                </div>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#0B2246]">
                  Inventory reserved
                </h3>
                <p className="mt-2 text-sm text-[#3A547A] leading-relaxed">
                  Warehouse stock has been reserved atomically and logged to the movement ledger.
                  You can monitor payment verification and fulfillment live from the Orders view.
                </p>
              </div>
              <dl className="divide-y divide-[#CBD9EC] border-t border-b border-[#CBD9EC] text-sm">
                {receipt.paymentSummary && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#3A547A] shrink-0">Payment method</dt>
                    <dd className="text-[#0B2246] font-medium text-right">
                      {receipt.paymentSummary}
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#3A547A]">Units reserved</dt>
                  <dd className="font-mono-num text-[#0B2246]">{receipt.itemCount}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#3A547A]">Product subtotal</dt>
                  <dd className="font-mono-num text-[#0B2246]">
                    {formatCurrency(receipt.subtotalCents)}
                  </dd>
                </div>
                {receipt.shippingCents > 0 && (
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#3A547A]">Delivery fee (AI estimate)</dt>
                    <dd className="font-mono-num text-[#1D4ED8] font-medium">
                      + {formatCurrency(receipt.shippingCents)}
                    </dd>
                  </div>
                )}
                <div className="py-3 flex justify-between font-semibold">
                  <dt className="text-[#0B2246]">Total amount</dt>
                  <dd className="font-mono-num text-[#0B2246]">
                    {formatCurrency(receipt.totalCents)}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="space-y-2.5 pt-6">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onViewOrders();
                }}
                className="w-full h-10 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium rounded-md cursor-pointer transition-colors"
              >
                Track in Orders
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full h-10 border border-[#CBD9EC] text-[#0B2246] hover:bg-[#EFF5FC] text-sm font-medium rounded-md cursor-pointer transition-colors"
              >
                Continue browsing
              </button>
            </div>
          </div>
        ) : lines.length === 0 ? (
          <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
            <h3 className="font-display text-lg font-semibold text-[#0B2246]">
              No items queued yet
            </h3>
            <p className="mt-2 text-sm text-[#3A547A] max-w-xs leading-relaxed">
              Add in-stock laptops, desktops, printers, flash drives, or parts from the catalog to
              check out with Card, OPay, SmartCash, MoMo, or PalmPay.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 px-4 py-2 text-sm font-medium text-[#0B2246] border border-[#CBD9EC] rounded-md hover:bg-[#EFF5FC] cursor-pointer"
            >
              Browse catalog
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto divide-y divide-[#CBD9EC] px-6">
              {lines.map(({ part, quantity }) => {
                const overStock = quantity > part.stock;
                return (
                  <div key={part.id} className="py-4 flex gap-3.5">
                    <PartMedia
                      imageKey={part.imageKey}
                      alt={part.name}
                      className="w-20 h-16 rounded-md border border-[#CBD9EC] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium text-[#0B2246] leading-snug line-clamp-2">
                          {part.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(part.id)}
                          aria-label={`Remove ${part.name}`}
                          className="text-[#3A547A] hover:text-[#B91C1C] cursor-pointer p-1 -mt-1 -mr-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-0.5 text-xs font-mono-num text-[#3A547A]">
                        {part.sku} · {part.stock} live
                      </div>
                      {overStock && (
                        <div className="mt-1 text-xs font-medium text-[#B91C1C]">
                          Only {part.stock} left in stock — reduce quantity
                        </div>
                      )}
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center border border-[#CBD9EC] rounded-md bg-[#EFF5FC]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => onUpdateQty(part.id, quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0B2246] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono-num text-xs font-medium text-[#0B2246]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={quantity >= part.stock}
                            onClick={() => onUpdateQty(part.id, quantity + 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#0B2246] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="font-mono-num text-sm font-medium text-[#0B2246]">
                          {formatCurrency(part.priceCents * quantity)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Shipping details */}
              <div className="py-5 space-y-3.5">
                <h3 className="text-sm font-semibold text-[#0B2246]">Delivery details</h3>
                <div>
                  <label
                    htmlFor="cart-recipient"
                    className="block text-xs font-medium text-[#3A547A] mb-1"
                  >
                    Recipient name
                  </label>
                  <input
                    id="cart-recipient"
                    type="text"
                    required
                    maxLength={80}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Adeola Okafor"
                    className="w-full h-9 px-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cart-address"
                    className="block text-xs font-medium text-[#3A547A] mb-1"
                  >
                    Shipping address
                  </label>
                  <input
                    id="cart-address"
                    type="text"
                    required
                    maxLength={200}
                    value={shippingAddress}
                    onChange={(e) => {
                      setShippingAddress(e.target.value);
                      setEstimateTrigger(0);
                    }}
                    placeholder="14 Computer Village, Ikeja, Lagos"
                    className="w-full h-9 px-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                  />

                  {/* AI Delivery Price Assistant */}
                  <div className="mt-2.5 rounded-lg border border-[#BFD6F5] bg-[#EFF5FC] p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B2246]">
                        <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        AI Delivery Assistant
                      </span>
                      {shippingAddress.trim().length >= 8 && (
                        <button
                          type="button"
                          disabled={estimatingDelivery}
                          onClick={() => setEstimateTrigger((n) => n + 1)}
                          className="text-[11px] font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {estimatingDelivery
                            ? 'Calculating…'
                            : activeEstimate
                              ? 'Recalculate'
                              : 'Estimate fee'}
                        </button>
                      )}
                    </div>

                    {estimatingDelivery ? (
                      <div className="flex items-center gap-2 text-[#24416B]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] shrink-0" />
                        <span>Calculating delivery fee for your address…</span>
                      </div>
                    ) : deliveryError ? (
                      <p className="text-[#B91C1C] leading-snug">{deliveryError}</p>
                    ) : activeEstimate ? (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#24416B] font-medium">
                            {activeEstimate.zone} · {activeEstimate.eta}
                          </span>
                          <span className="font-mono-num font-semibold text-[#1D4ED8]">
                            + {formatCurrency(activeEstimate.shippingCents)} delivery
                          </span>
                        </div>
                        <p className="text-[#3A547A] leading-snug">{activeEstimate.explanation}</p>
                      </div>
                    ) : (
                      <p className="text-[#3A547A] leading-snug">
                        Enter your full address and the AI assistant will calculate your delivery
                        fee and add it to your total automatically.
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="cart-notes"
                    className="block text-xs font-medium text-[#3A547A] mb-1"
                  >
                    Delivery note (optional)
                  </label>
                  <input
                    id="cart-notes"
                    type="text"
                    maxLength={140}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Call on arrival / leave at reception"
                    className="w-full h-9 px-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              {/* Payment method: Card or Bank / Wallet Transfer */}
              <div className="py-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0B2246]">Payment method</h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#047857]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Secure checkout
                  </span>
                </div>

                {/* Method Toggle */}
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#E5EEF9] rounded-md">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('transfer');
                      setErrorMsg(null);
                    }}
                    className={`h-9 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      paymentMethod === 'transfer'
                        ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(11,34,70,0.08)]'
                        : 'text-[#3A547A] hover:text-[#0B2246]'
                    }`}
                  >
                    <Landmark className="w-3.5 h-3.5" />
                    Bank / Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('card');
                      setErrorMsg(null);
                    }}
                    className={`h-9 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(11,34,70,0.08)]'
                        : 'text-[#3A547A] hover:text-[#0B2246]'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Debit / Credit Card
                  </button>
                </div>

                {paymentMethod === 'transfer' ? (
                  <div className="space-y-3.5">
                    {/* 4 Supported Mobile Banks / Wallets */}
                    <div className="grid grid-cols-2 gap-2">
                      {TRANSFER_PROVIDERS.map((provider) => {
                        const selected = transferProvider === provider.id;
                        return (
                          <button
                            key={provider.id}
                            type="button"
                            onClick={() => {
                              setTransferProvider(provider.id);
                              setTransferConfirmed(false);
                              setCopiedAccount(false);
                              setErrorMsg(null);
                            }}
                            className={`px-3 py-2.5 rounded-md border text-left transition-all cursor-pointer ${
                              selected
                                ? 'border-[#1D4ED8] bg-[#EFF5FC] ring-1 ring-[#1D4ED8]/25'
                                : 'border-[#CBD9EC] bg-white hover:border-[#93B5E1]'
                            }`}
                          >
                            <div className={`text-xs font-semibold ${provider.accentClass}`}>
                              {provider.name}
                            </div>
                            <div className="text-[11px] text-[#3A547A] truncate">
                              {provider.bankLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Transfer Instructions Card */}
                    <div className="rounded-md border border-[#CBD9EC] bg-[#EFF5FC] p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#3A547A]">Bank / Wallet</span>
                        <span className="font-semibold text-[#0B2246]">
                          {activeProvider.bankLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#3A547A]">Account name</span>
                        <span className="font-medium text-[#0B2246]">
                          {activeProvider.accountName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#3A547A]">Account number</span>
                        {activeProvider.accountNumber ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-sm font-semibold text-[#0B2246]">
                              {activeProvider.accountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyAccount()}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8] bg-white border border-[#CBD9EC] hover:border-[#1D4ED8] rounded cursor-pointer"
                            >
                              {copiedAccount ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-[#B45309]">
                            Not set yet — use OPay
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#CBD9EC]">
                        <span className="text-[#3A547A]">Amount to send</span>
                        <span className="font-mono-num text-sm font-semibold text-[#1D4ED8]">
                          {formatCurrency(totalCents)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cart-transfer-ref"
                        className="block text-xs font-medium text-[#3A547A] mb-1"
                      >
                        Sender name or transfer reference (optional)
                      </label>
                      <input
                        id="cart-transfer-ref"
                        type="text"
                        maxLength={48}
                        value={transferRef}
                        onChange={(e) => setTransferRef(e.target.value)}
                        placeholder={`e.g. ${activeProvider.name} sender name or ref`}
                        className="w-full h-9 px-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-[#3A547A] leading-snug cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={transferConfirmed}
                        onChange={(e) => {
                          setTransferConfirmed(e.target.checked);
                          if (errorMsg?.includes('transfer')) setErrorMsg(null);
                        }}
                        className="mt-0.5 w-4 h-4 rounded border-[#93B5E1] accent-[#1D4ED8] shrink-0 cursor-pointer"
                      />
                      <span>
                        I have sent <strong className="text-[#0B2246]">{formatCurrency(totalCents)}</strong>{' '}
                        via <strong className="text-[#0B2246]">{activeProvider.name}</strong> (demo
                        account details — verify with admin on dispatch).
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="cart-card-holder"
                        className="block text-xs font-medium text-[#3A547A] mb-1"
                      >
                        Cardholder name
                      </label>
                      <input
                        id="cart-card-holder"
                        type="text"
                        autoComplete="cc-name"
                        maxLength={64}
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Adeola Okafor"
                        className="w-full h-9 px-3 text-sm bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="cart-card-number"
                          className="block text-xs font-medium text-[#3A547A]"
                        >
                          Card number (Verve, Mastercard, Visa)
                        </label>
                        {cardDigits.length > 0 && (
                          <span className="text-[11px] font-medium text-[#1D4ED8]">
                            {detectedNetwork}
                          </span>
                        )}
                      </div>
                      <input
                        id="cart-card-number"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="0000 0000 0000 0000"
                        className="w-full h-9 px-3 text-sm font-mono-num bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="cart-card-expiry"
                          className="block text-xs font-medium text-[#3A547A] mb-1"
                        >
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="cart-card-expiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          placeholder="08/29"
                          className="w-full h-9 px-3 text-sm font-mono-num bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cart-card-cvv"
                          className="block text-xs font-medium text-[#3A547A] mb-1"
                        >
                          CVV
                        </label>
                        <input
                          id="cart-card-cvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="123"
                          className="w-full h-9 px-3 text-sm font-mono-num bg-white border border-[#CBD9EC] rounded-md text-[#0B2246] focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#3A547A] leading-relaxed">
                      Card details are validated locally for this checkout flow and are never stored
                      — only the card type and last 4 digits are saved on your order receipt.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#CBD9EC] bg-[#EFF5FC] space-y-3 shrink-0">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-[#3A547A]">
                  <span>Product price</span>
                  <span className="font-mono-num text-[#0B2246]">
                    {formatCurrency(subtotalCents)}
                  </span>
                </div>
                <div className="flex justify-between text-[#3A547A]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>
                      Delivery fee
                      {activeEstimate ? ` (${activeEstimate.zone})` : ''}
                    </span>
                  </span>
                  <span className="font-mono-num font-medium text-[#1D4ED8]">
                    {estimatingDelivery
                      ? 'Calculating…'
                      : activeEstimate
                        ? `+ ${formatCurrency(shippingCents)}`
                        : 'Enter address'}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#CBD9EC] flex justify-between font-semibold text-[#0B2246]">
                  <span>Total to pay</span>
                  <span className="font-mono-num">{formatCurrency(totalCents)}</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#3A547A] leading-snug cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (errorMsg?.includes('Terms & Conditions')) setErrorMsg(null);
                  }}
                  className="mt-0.5 w-4 h-4 rounded border-[#93B5E1] accent-[#1D4ED8] shrink-0 cursor-pointer"
                />
                <span>
                  {termsAcceptance?.accepted ? (
                    <>
                      Covered by your signed{' '}
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onOpenTerms();
                        }}
                        className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer"
                      >
                        Terms &amp; Conditions
                      </button>{' '}
                      ({termsAcceptance.termsVersion}).
                    </>
                  ) : (
                    <>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onOpenTerms();
                        }}
                        className="font-medium text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer"
                      >
                        Terms &amp; Conditions
                      </button>{' '}
                      for live inventory reservations, shipping, and returns.
                    </>
                  )}
                </span>
              </label>

              {errorMsg && (
                <p className="text-xs text-[#B91C1C] leading-snug">{errorMsg}</p>
              )}

              <p className="text-[11px] text-[#3A547A] leading-snug">
                Orders save directly to the live store 24/7 — customers can place orders anytime,
                even when the admin is offline.
              </p>

              {user ? (
                <button
                  type="submit"
                  disabled={submitting || hasStockConflict || !acceptedTerms}
                  className="w-full h-10 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93B5E1] disabled:text-[#475569] text-white text-sm font-medium rounded-md cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? 'Reserving live stock…'
                    : paymentMethod === 'card'
                      ? `Pay with Card · ${formatCurrency(totalCents)}`
                      : `Confirm ${activeProvider.name} order · ${formatCurrency(totalCents)}`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="w-full h-10 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium rounded-md cursor-pointer transition-colors"
                >
                  Sign in with Google to order
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
