import type { User } from 'firebase/auth';
import { useState } from 'react';
import {
  formatTimestamp,
  getMovementTypeLabel,
  type MovementType,
  type StockMovement,
} from '../types';

interface MovementsViewProps {
  user: User | null;
  movements: StockMovement[];
  loading: boolean;
  onSignIn: () => Promise<void>;
}

const MOVEMENT_FILTERS: ('all' | MovementType)[] = [
  'all',
  'order_reserve',
  'restock',
  'order_fulfill',
  'order_release',
  'adjustment',
];

export function MovementsView({
  user,
  movements,
  loading,
  onSignIn,
}: MovementsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | MovementType>('all');

  if (!user) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 py-16">
        <div className="max-w-lg bg-white border border-[#CBD9EC] rounded-lg p-8">
          <h1 className="font-display text-2xl font-semibold text-[#0B2246]">
            Stock movement ledger
          </h1>
          <p className="mt-2 text-sm text-[#3A547A] leading-relaxed">
            Sign in with Google to inspect the append-only audit log of stock reservations,
            restocks, and fulfillment releases.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="mt-6 px-4 py-2 text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded-md cursor-pointer transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  const filtered =
    typeFilter === 'all' ? movements : movements.filter((m) => m.type === typeFilter);

  return (
    <section className="max-w-[1360px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#0B2246] tracking-tight">
            Stock movements
          </h1>
          <p className="mt-1 text-sm text-[#3A547A]">
            Append-only audit trail recording every live inventory delta across the warehouse.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E5EEF9] rounded-md overflow-x-auto">
          {MOVEMENT_FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTypeFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === key
                  ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(17,24,39,0.06)]'
                  : 'text-[#3A547A] hover:text-[#0B2246]'
              }`}
            >
              {key === 'all' ? 'All events' : getMovementTypeLabel(key)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#CBD9EC] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#CBD9EC] text-xs font-medium text-[#3A547A] bg-[#EFF5FC]">
                <th className="py-3 pl-5 pr-3">Timestamp</th>
                <th className="py-3 px-3">Event</th>
                <th className="py-3 px-3">Component</th>
                <th className="py-3 px-3">Reference</th>
                <th className="py-3 px-3">Actor</th>
                <th className="py-3 px-3 text-right">Delta</th>
                <th className="py-3 pl-3 pr-5 text-right">Resulting Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD9EC] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#3A547A]">
                    Loading movement ledger…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#3A547A]">
                    No stock movements logged for this filter yet.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[#EFF5FC]/60 transition-colors">
                    <td className="py-3 pl-5 pr-3 font-mono-num text-xs text-[#3A547A] whitespace-nowrap">
                      {formatTimestamp(m.createdAt)}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-[#0B2246] whitespace-nowrap">
                      {getMovementTypeLabel(m.type)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#0B2246]">{m.partName}</div>
                      <div className="font-mono-num text-xs text-[#3A547A]">{m.sku}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs text-[#3A547A] whitespace-nowrap">
                      {m.reference}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#3A547A] whitespace-nowrap">
                      {m.actorLabel}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                        m.delta > 0 ? 'text-[#047857]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono-num text-[#0B2246] whitespace-nowrap">
                      {m.resultingStock}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
