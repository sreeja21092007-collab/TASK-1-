import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Package } from 'lucide-react';
import { apiFetch, formatCurrency, formatOrderDate } from '../api';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';

export function MyOrdersPage() {
  const { user, authReady, navigate, setPendingRedirect } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !user) {
      setPendingRedirect('/orders');
      navigate('/login', { replace: true });
    }
  }, [authReady, navigate, setPendingRedirect, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoading(true);
    void apiFetch<{ orders: Order[] }>('/api/orders/').then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) {
        setError(res.error || 'Unable to load your orders.');
      } else {
        setOrders(res.data.orders);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  if (!authReady || !user) return null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E5E9EF]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#263B55]">
          My Orders
        </h1>
        <p className="mt-1.5 text-sm text-[#5C6777]">
          Review your order history and delivery details.
        </p>
      </div>

      {loading && (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-[#E5E9EF] animate-pulse" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="mt-8 bg-white rounded-2xl border border-[#E5E9EF] p-8 text-center text-sm text-[#E05252]">
          {error}
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="mt-10 bg-white rounded-2xl border border-[#E5E9EF] p-14 text-center">
          <Package className="w-10 h-10 text-[#5C6777] mx-auto mb-4" />
          <h2 className="font-display text-2xl font-semibold text-[#263B55]">No orders yet</h2>
          <p className="mt-2 text-sm text-[#5C6777]">
            When you place an order, it will appear here with full delivery details.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="mt-6 px-6 py-3 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors cursor-pointer"
          >
            Start Shopping
          </button>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const isOpen = expandedId === order.id;
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-[#E5E9EF] overflow-hidden"
              >
                <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6777]">
                      <span className="font-semibold text-[#263B55] text-sm tabular-nums">
                        {order.order_number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatOrderDate(order.created_at)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#2EAD77] font-semibold">{order.order_status}</span>
                    </div>
                    <p className="text-sm text-[#5C6777] tabular-nums">
                      {order.item_count} product{order.item_count === 1 ? '' : 's'} ·{' '}
                      {order.payment_method}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-5">
                    <span className="text-xl font-bold text-[#263B55] tabular-nums">
                      {formatCurrency(order.total_amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : order.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#263B55] border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      View Order Details
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#E5E9EF] bg-[#F8F9FB] p-5 sm:p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <h3 className="font-semibold text-[#263B55] mb-1">Delivery Address</h3>
                        <p className="text-[#202938]">{order.customer_name}</p>
                        <p className="text-[#5C6777]">{order.delivery_address}</p>
                        <p className="text-[#5C6777]">
                          {order.city}, {order.state} {order.postal_code}
                        </p>
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#263B55] mb-1">Summary</h3>
                        <p className="text-[#5C6777] tabular-nums">
                          Subtotal: {formatCurrency(order.subtotal)}
                        </p>
                        <p className="text-[#5C6777] tabular-nums">
                          Delivery:{' '}
                          {order.delivery_charge === 0
                            ? 'Free'
                            : formatCurrency(order.delivery_charge)}
                        </p>
                        <p className="text-[#202938] font-semibold tabular-nums">
                          Total: {formatCurrency(order.total_amount)}
                        </p>
                      </div>
                    </div>

                    <ul className="divide-y divide-[#E5E9EF] bg-white rounded-xl border border-[#E5E9EF] px-4">
                      {order.items.map((item) => (
                        <li key={item.id} className="py-3 flex items-center gap-4">
                          <div className="w-14 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFF2F6] shrink-0">
                            <ProductVisual
                              imageUrl={item.product_image}
                              visualKey={item.product_visual_key}
                              alt={item.product_name}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#202938] truncate">
                              {item.product_name}
                            </p>
                            <p className="text-xs text-[#5C6777] tabular-nums">
                              Qty {item.quantity} × {formatCurrency(item.unit_price)}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-[#263B55] tabular-nums">
                            {formatCurrency(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
