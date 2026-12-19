import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch, formatCurrency, formatOrderDate } from '../api';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';

export function OrderConfirmationPage({ orderId }: { orderId: number }) {
  const { user, authReady, navigate, setPendingRedirect } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !user) {
      setPendingRedirect(`/order-confirmation/${orderId}`);
      navigate('/login', { replace: true });
    }
  }, [authReady, navigate, orderId, setPendingRedirect, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoading(true);
    void apiFetch<{ order: Order }>(`/api/orders/${orderId}/`).then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) {
        setError(res.error || 'Order not found.');
      } else {
        setOrder(res.data.order);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [authReady, orderId, user]);

  if (!authReady || !user) return null;

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="h-72 bg-white rounded-2xl border border-[#E5E9EF] animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-white rounded-2xl border border-[#E5E9EF] p-10">
          <h1 className="font-display text-2xl font-semibold text-[#263B55]">
            {error || 'Order not found'}
          </h1>
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#263B55] rounded-lg cursor-pointer"
          >
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-[#E5E9EF] p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-[#E5E9EF]">
          <CheckCircle2 className="w-10 h-10 text-[#2EAD77] shrink-0" />
          <div>
            <p className="text-xs font-semibold text-[#2EAD77]">
              {order.order_status} · {order.payment_method}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#263B55] mt-0.5">
              Thank you for your order
            </h1>
            <p className="text-sm text-[#5C6777] mt-1 tabular-nums">
              Order {order.order_number} · Placed on {formatOrderDate(order.created_at)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E5E9EF] text-sm">
          <div>
            <h2 className="font-semibold text-[#263B55] mb-1.5">Customer Details</h2>
            <p className="text-[#202938]">{order.customer_name}</p>
            <p className="text-[#5C6777]">{order.customer_email}</p>
            <p className="text-[#5C6777] tabular-nums">{order.customer_phone}</p>
          </div>
          <div>
            <h2 className="font-semibold text-[#263B55] mb-1.5">Delivery Address</h2>
            <p className="text-[#202938]">{order.delivery_address}</p>
            <p className="text-[#5C6777]">
              {order.city}, {order.state} {order.postal_code}
            </p>
          </div>
        </div>

        <div className="py-6 border-b border-[#E5E9EF]">
          <h2 className="font-semibold text-[#263B55] mb-4">Ordered Items</h2>
          <ul className="divide-y divide-[#E5E9EF]">
            {order.items.map((item) => (
              <li key={item.id} className="py-3 flex items-center gap-4">
                <div className="w-16 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFF2F6] shrink-0">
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

        <dl className="py-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#5C6777]">Subtotal</dt>
            <dd className="tabular-nums font-medium">{formatCurrency(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#5C6777]">Delivery Charge</dt>
            <dd className="tabular-nums font-medium">
              {order.delivery_charge === 0 ? 'Free' : formatCurrency(order.delivery_charge)}
            </dd>
          </div>
          <div className="flex justify-between pt-3 border-t border-[#E5E9EF] items-baseline">
            <dt className="text-base font-semibold text-[#202938]">Total Amount</dt>
            <dd className="text-2xl font-bold text-[#263B55] tabular-nums">
              {formatCurrency(order.total_amount)}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="flex-1 py-3 px-5 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="flex-1 py-3 px-5 text-sm font-semibold text-[#263B55] border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
          >
            View My Orders
          </button>
        </div>
      </div>
    </div>
  );
}
