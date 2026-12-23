import { ArrowLeft } from 'lucide-react';
import {
  CURRENT_TERMS_VERSION,
  formatTimestamp,
  type TermsAcceptance,
} from '../types';

interface TermsViewProps {
  onBack: () => void;
  acceptance?: TermsAcceptance | null;
}

export const AD_TECH_LOGO_SRC = '/src/assets/images/adeola_technologies_logo_1797930023123.jpg';

export const TERMS_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '01. Live Inventory Reservations & Availability',
    body: [
      'Stock counts displayed across Adeola Technologies reflect live unreserved warehouse inventory at the moment of lookup. Adding parts to your Order List does not hold stock until checkout completes.',
      'When an order is submitted, our inventory ledger reserves the exact requested quantity atomically. If another buyer reserves the remaining units first, your order will be declined prior to confirmation and your Order List will show the updated available count.',
    ],
  },
  {
    title: '02. Orders, Pricing & Payment',
    body: [
      'All prices are listed in Nigerian Naira (₦) and are verified against the active catalog price at the time of order submission. Accepted payment methods include Debit/Credit Card (Verve, Mastercard, Visa) and bank or wallet transfers via OPay, SmartCash, MoMo, and PalmPay.',
      'When you enter your delivery address at checkout, our AI delivery assistant estimates a delivery fee, adds it to your product subtotal, and displays the full breakdown before payment. Adeola Technologies reserves the right to correct typographical pricing errors or cancel orders affected by verified SKU discrepancies, restoring any reserved units immediately.',
    ],
  },
  {
    title: '03. Shipping, Inspection & Risk of Loss',
    body: [
      'Confirmed orders are queued for warehouse picking in the order received. Standard dispatch typically occurs within one business day for in-stock items. Estimated restock dates shown for low or out-of-stock SKUs are informational and may shift with supplier freight schedules.',
      'Please inspect anti-static packaging and tamper seals upon delivery. Report any visible transit damage, crushed pins, or missing items within 48 hours of receipt so a replacement claim can be opened.',
    ],
  },
  {
    title: '04. Cancellations & Stock Release',
    body: [
      'Buyers may cancel their own order directly from the Orders view while its status remains Confirmed. Once warehouse staff advance an order to Picking or Shipped, cancellation requires administrator review.',
      'When an order is cancelled by an administrator, all reserved units are automatically returned to live available stock and recorded as a stock release event in the movement ledger.',
    ],
  },
  {
    title: '05. Returns, Restocking & Manufacturer Warranty',
    body: [
      'Unopened, factory-sealed components may be returned within 15 days of delivery for a refund less return shipping. Opened processors, motherboards with bent socket pins, or modified cooling hardware are ineligible for standard returns.',
      'Defective components remain covered under their respective manufacturer limited warranty. Serial numbers and SKU lot records are matched against the original order receipt for warranty verification.',
    ],
  },
  {
    title: '06. Compatibility & Electrostatic Handling',
    body: [
      'Buyers are responsible for confirming physical clearance, socket generation, chipset BIOS support, memory profiles, and power supply wattage (including 12V-2x6 cabling) prior to installation.',
      'Always handle exposed PCBs, gold contact pads, and silicon processors using proper electrostatic discharge (ESD) grounding. Damage caused by static discharge, improper thermal mounting, or liquid spills is excluded from warranty.',
    ],
  },
  {
    title: '07. Account Security & Order Privacy',
    body: [
      'Ordering and live order tracking require sign-in with a verified Google account. Recipient names, shipping addresses, and delivery notes are strictly restricted to the ordering account and authorized Adeola Technologies warehouse administrators.',
      'Every stock modification—including reservations, restocks, adjustments, and releases—is recorded in an append-only audit ledger linked to its order or purchase order reference.',
    ],
  },
  {
    title: '08. Limitation of Liability & Updates',
    body: [
      'To the fullest extent permitted by applicable law, Adeola Technologies’ total liability for any claim arising out of a component order is limited to the purchase price paid for the affected item(s). We are not liable for incidental downtime, lost data, or consequential system losses.',
      'Adeola Technologies may update these Terms & Conditions as warehouse operations evolve. Continued placement of orders after updates are posted constitutes acceptance of the revised terms.',
    ],
  },
];

export function TermsView({ onBack, acceptance }: TermsViewProps) {
  return (
    <section className="max-w-[920px] mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A547A] hover:text-[#0B2246] cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to catalog
      </button>

      <div className="bg-white border border-[#CBD9EC] rounded-lg p-8 sm:p-10 space-y-8">
        <div className="pb-6 border-b border-[#CBD9EC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="h-16 w-[108px] flex items-center bg-white">
              <img
                src={AD_TECH_LOGO_SRC}
                alt="Adeola Technologies"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#0B2246] tracking-tight">
              Terms &amp; Conditions
            </h1>
            <p className="text-sm text-[#3A547A]">
              Effective December 21, 2026 · Adeola Technologies
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="self-start sm:self-end px-3.5 py-2 text-xs font-medium text-[#0B2246] border border-[#CBD9EC] hover:bg-[#EFF5FC] rounded-md cursor-pointer whitespace-nowrap"
          >
            Print terms
          </button>
        </div>

        {acceptance && acceptance.accepted && (
          <div className="border border-[#CBD9EC] bg-[#EFF5FC] rounded-md p-4 text-xs text-[#3A547A] space-y-1">
            <div className="font-medium text-[#047857]">
              Personal agreement on file
            </div>
            <div>
              Issued to{' '}
              <span className="font-medium text-[#0B2246]">{acceptance.userName}</span> (
              {acceptance.userEmail})
            </div>
            <div className="font-mono-num">
              Accepted {formatTimestamp(acceptance.acceptedAt)} · Ref {acceptance.termsVersion}
            </div>
          </div>
        )}

        <p className="text-sm text-[#3A547A] leading-relaxed max-w-[70ch]">
          These Terms &amp; Conditions govern the browsing, reservation, purchase, fulfillment, and
          return of laptops, desktops, mice, and computer hardware components ordered through Adeola
          Technologies. By signing in and submitting orders, you agree to the terms below.
        </p>

        <div className="divide-y divide-[#CBD9EC]">
          {TERMS_SECTIONS.map((sec) => (
            <article key={sec.title} className="py-6 first:pt-2 last:pb-0 space-y-2.5">
              <h2 className="font-display text-base font-semibold text-[#0B2246]">
                {sec.title}
              </h2>
              {sec.body.map((paragraph, i) => (
                <p key={i} className="text-sm text-[#3A547A] leading-relaxed max-w-[72ch]">
                  {paragraph}
                </p>
              ))}
            </article>
          ))}
        </div>

        <div className="pt-6 border-t border-[#CBD9EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#3A547A]">
          <div>Questions regarding an order or warranty claim? Contact your Adeola Technologies desk rep.</div>
          <div className="font-mono-num">Document Ref · {CURRENT_TERMS_VERSION}</div>
        </div>
      </div>
    </section>
  );
}
