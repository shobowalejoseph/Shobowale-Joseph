import type { User } from 'firebase/auth';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import { fetchOrderItems, updateOrderStatus } from '../lib/inventoryService';
import {
  formatCurrency,
  formatTimestamp,
  getOrderStatusColor,
  getOrderStatusLabel,
  type Order,
  type OrderItem,
  type OrderStatus,
} from '../types';

interface OrdersViewProps {
  user: User | null;
  isAdmin: boolean;
  orders: Order[];
  loading: boolean;
  onSignIn: () => Promise<void>;
  onToast: (message: string) => void;
  onGoCatalog: () => void;
}

const ADMIN_NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  confirmed: 'picking',
  picking: 'shipped',
  shipped: 'delivered',
};

const ADMIN_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Start picking',
  picking: 'Mark shipped',
  shipped: 'Mark delivered',
};

export function OrdersView({
  user,
  isAdmin,
  orders,
  loading,
  onSignIn,
  onToast,
  onGoCatalog,
}: OrdersViewProps) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, OrderItem[]>>({});
  const [loadingItemsId, setLoadingItemsId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 py-16">
        <div className="max-w-lg bg-white border border-[#CBD9EC] rounded-lg p-8">
          <h1 className="font-display text-2xl font-semibold text-[#0B2246]">
            Order history & tracking
          </h1>
          <p className="mt-2 text-sm text-[#3A547A] leading-relaxed">
            Sign in with Google to view your submitted hardware orders, inspect line items, and
            track fulfillment status updates in real time.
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

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const pendingConfirmedCount = orders.filter((o) => o.status === 'confirmed').length;

  async function toggleExpand(order: Order) {
    if (expandedId === order.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(order.id);
    if (!itemsByOrder[order.id]) {
      setLoadingItemsId(order.id);
      try {
        const items = await fetchOrderItems(order.id);
        setItemsByOrder((prev) => ({ ...prev, [order.id]: items }));
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load order line items.');
      } finally {
        setLoadingItemsId(null);
      }
    }
  }

  async function handleStatusTransition(order: Order, nextStatus: OrderStatus) {
    if (!user) return;
    setErrorMsg(null);
    setUpdatingId(order.id);
    try {
      let items = itemsByOrder[order.id];
      if (!items && (nextStatus === 'delivered' || nextStatus === 'cancelled')) {
        items = await fetchOrderItems(order.id);
        setItemsByOrder((prev) => ({ ...prev, [order.id]: items }));
      }
      await updateOrderStatus(user, order, nextStatus, items ?? []);
      onToast(`Order ${order.orderNumber} updated to ${getOrderStatusLabel(nextStatus)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="max-w-[1360px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#0B2246] tracking-tight">
            Orders
          </h1>
          <p className="mt-1 text-sm text-[#3A547A]">
            {isAdmin
              ? pendingConfirmedCount > 0
                ? `${pendingConfirmedCount} confirmed order${pendingConfirmedCount === 1 ? '' : 's'} waiting to be picked — orders arrive 24/7 even when you are offline.`
                : 'All customer orders across the warehouse — buyers can place orders 24/7 even when you are offline.'
              : 'Track your confirmed orders and live dispatch progress.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E5EEF9] rounded-md overflow-x-auto">
          {(['all', 'confirmed', 'picking', 'shipped', 'delivered', 'cancelled'] as const).map(
            (key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white text-[#0B2246] shadow-[0_1px_2px_rgba(17,24,39,0.06)]'
                    : 'text-[#3A547A] hover:text-[#0B2246]'
                }`}
              >
                {key === 'all' ? 'All' : getOrderStatusLabel(key)}
              </button>
            )
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-white border border-[#FECACA] rounded-md px-4 py-3 text-sm text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#CBD9EC] rounded-lg divide-y divide-[#CBD9EC]">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 px-5 flex items-center justify-between animate-pulse">
              <div className="h-3.5 w-36 bg-[#E5EEF9] rounded" />
              <div className="h-3.5 w-24 bg-[#E5EEF9] rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#CBD9EC] rounded-lg p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0B2246]">
            No orders found
          </h2>
          <p className="mt-2 text-sm text-[#3A547A]">
            {filter === 'all'
              ? 'Submitted hardware orders will appear here with real-time status tracking.'
              : `No orders currently in ${getOrderStatusLabel(filter)} status.`}
          </p>
          {filter === 'all' && (
            <button
              type="button"
              onClick={onGoCatalog}
              className="mt-5 px-4 py-2 text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white rounded-md cursor-pointer"
            >
              Browse parts catalog
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#CBD9EC] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#CBD9EC] text-xs font-medium text-[#3A547A] bg-[#EFF5FC]">
                  <th className="py-3 pl-5 pr-3 w-10" aria-label="Expand row" />
                  <th className="py-3 px-3">Order</th>
                  <th className="py-3 px-3">Recipient</th>
                  <th className="py-3 px-3">Placed</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Units</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD9EC] text-sm">
                {filtered.map((order) => {
                  const isExpanded = expandedId === order.id;
                  const items = itemsByOrder[order.id] ?? [];
                  const nextStatus = ADMIN_NEXT_STATUS[order.status];
                  const canBuyerCancel =
                    !isAdmin && order.buyerId === user.uid && order.status === 'confirmed';
                  const canAdminCancel =
                    isAdmin && order.status !== 'cancelled' && order.status !== 'delivered';

                  return (
                    <Fragment key={order.id}>
                      <tr className="hover:bg-[#EFF5FC]/60 transition-colors">
                        <td className="py-3.5 pl-4 pr-2 w-10">
                          <button
                            type="button"
                            onClick={() => void toggleExpand(order)}
                            aria-label={isExpanded ? 'Collapse order items' : 'Expand order items'}
                            className="w-7 h-7 flex items-center justify-center rounded text-[#3A547A] hover:text-[#0B2246] hover:bg-[#CBD9EC]/60 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 font-mono-num font-medium text-[#0B2246] whitespace-nowrap">
                          {order.orderNumber}
                        </td>
                        <td className="py-3.5 px-3 max-w-[260px]">
                          <div className="text-[#0B2246] font-medium truncate">
                            {order.recipientName}
                          </div>
                          <div className="text-xs text-[#3A547A] truncate">
                            {order.shippingAddress}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono-num text-xs text-[#3A547A] whitespace-nowrap">
                          {formatTimestamp(order.createdAt)}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-xs font-medium whitespace-nowrap ${getOrderStatusColor(order.status)}`}
                        >
                          {getOrderStatusLabel(order.status)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num text-[#0B2246] whitespace-nowrap">
                          {order.itemCount}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num whitespace-nowrap">
                          <div className="font-medium text-[#0B2246]">
                            {formatCurrency(order.totalCents)}
                          </div>
                          {order.shippingCents > 0 && (
                            <div className="text-[11px] text-[#3A547A]">
                              incl. {formatCurrency(order.shippingCents)} delivery
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {isAdmin && nextStatus && (
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => void handleStatusTransition(order, nextStatus)}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                {ADMIN_ACTION_LABEL[order.status]}
                              </button>
                            )}
                            {(canAdminCancel || canBuyerCancel) && (
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => void handleStatusTransition(order, 'cancelled')}
                                className="px-2.5 py-1 text-xs font-medium text-[#B91C1C] border border-[#CBD9EC] hover:border-[#FCA5A5] rounded cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            )}
                            {!nextStatus && !canAdminCancel && !canBuyerCancel && (
                              <span className="text-xs text-[#3A547A]">—</span>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#EFF5FC]">
                          <td colSpan={8} className="px-14 py-3 border-t border-[#CBD9EC]">
                            {loadingItemsId === order.id ? (
                              <div className="text-xs text-[#3A547A] py-2">Loading line items…</div>
                            ) : items.length === 0 ? (
                              <div className="text-xs text-[#3A547A] py-2">
                                No line items recorded.
                              </div>
                            ) : (
                              <div className="divide-y divide-[#CBD9EC]">
                                {items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="py-2 flex items-center justify-between text-xs gap-4"
                                  >
                                    <div className="min-w-0">
                                      <span className="font-mono-num text-[#3A547A] mr-2">
                                        {item.sku}
                                      </span>
                                      <span className="text-[#0B2246] font-medium">
                                        {item.name}
                                      </span>
                                    </div>
                                    <div className="font-mono-num text-[#0B2246] whitespace-nowrap">
                                      {item.quantity} × {formatCurrency(item.unitPriceCents)} ={' '}
                                      {formatCurrency(item.lineTotalCents)}
                                    </div>
                                  </div>
                                ))}
                                {order.notes && (
                                  <div className="pt-2 text-xs text-[#3A547A]">
                                    {order.notes.startsWith('Pay: ') ? (
                                      <>
                                        <span className="font-medium text-[#0B2246]">Payment:</span>{' '}
                                        {order.notes.slice(5)}
                                      </>
                                    ) : (
                                      <>Note: {order.notes}</>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
