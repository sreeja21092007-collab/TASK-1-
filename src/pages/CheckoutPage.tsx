import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, ShieldCheck } from 'lucide-react';
import { apiFetch, formatCurrency } from '../api';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';

export function CheckoutPage() {
  const {
    user,
    authReady,
    cart,
    navigate,
    refreshCart,
    refreshAuth,
    showToast,
    setPendingRedirect,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (authReady && !user) {
      setPendingRedirect('/checkout');
      navigate('/login', { replace: true });
    }
  }, [authReady, navigate, setPendingRedirect, user]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.full_name || '');
      setCustomerEmail((prev) => prev || user.email || '');
      setCustomerPhone((prev) => prev || user.phone || '');
      setDeliveryAddress((prev) => prev || user.address || '');
      setCity((prev) => prev || user.city || '');
      setStateName((prev) => prev || user.state || '');
      setPostalCode((prev) => prev || user.postal_code || '');
    }
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    if (customerName.trim().length < 2) localErrors.customer_name = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail.trim())) {
      localErrors.customer_email = 'Valid email address is required.';
    }
    if (customerPhone.replace(/\D/g, '').length < 7) {
      localErrors.customer_phone = 'Valid phone number is required.';
    }
    if (deliveryAddress.trim().length < 5) {
      localErrors.delivery_address = 'Complete delivery address is required.';
    }
    if (city.trim().length < 2) localErrors.city = 'City is required.';
    if (stateName.trim().length < 2) localErrors.state = 'State is required.';
    if (postalCode.trim().length < 3) localErrors.postal_code = 'Postal code is required.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors)[0]);
      return;
    }

    setSubmitting(true);
    const res = await apiFetch<{ order: Order; message: string }>('/api/orders/', {
      method: 'POST',
      body: JSON.stringify({
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: deliveryAddress.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postal_code: postalCode.trim(),
      }),
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      setError(res.error || 'Could not place your order.');
      setFieldErrors(res.fieldErrors);
      return;
    }

    await Promise.all([refreshCart(), refreshAuth()]);
    showToast('success', `Order ${res.data.order.order_number} confirmed!`);
    navigate(`/order-confirmation/${res.data.order.id}`, { replace: true });
  };

  if (!authReady || !user) return null;

  if (cart.items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-white rounded-2xl border border-[#E5E9EF] p-10">
          <h1 className="font-display text-2xl font-semibold text-[#263B55]">
            Your cart is empty
          </h1>
          <p className="mt-2 text-sm text-[#5C6777]">
            Add at least one item before proceeding to checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#263B55] rounded-lg cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E5E9EF]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#263B55]">
          Checkout
        </h1>
        <p className="mt-1.5 text-sm text-[#5C6777]">
          Complete your delivery details. All totals are verified on our server.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9EF] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-xl font-semibold text-[#263B55]">
            Delivery Information
          </h2>

          {error && (
            <div className="p-3.5 rounded-lg bg-[#E05252]/10 border border-[#E05252]/25 text-sm text-[#E05252]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="co-name" className="block text-sm font-medium text-[#202938] mb-1.5">
                Customer Name
              </label>
              <input
                id="co-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
              {fieldErrors.customer_name && (
                <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.customer_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="co-email" className="block text-sm font-medium text-[#202938] mb-1.5">
                Email Address
              </label>
              <input
                id="co-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
              {fieldErrors.customer_email && (
                <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.customer_email}</p>
              )}
            </div>

            <div>
              <label htmlFor="co-phone" className="block text-sm font-medium text-[#202938] mb-1.5">
                Phone Number
              </label>
              <input
                id="co-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
              {fieldErrors.customer_phone && (
                <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.customer_phone}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="co-address" className="block text-sm font-medium text-[#202938] mb-1.5">
                Delivery Address
              </label>
              <textarea
                id="co-address"
                required
                rows={2}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street address, apartment, suite"
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
              {fieldErrors.delivery_address && (
                <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.delivery_address}</p>
              )}
            </div>

            <div>
              <label htmlFor="co-city" className="block text-sm font-medium text-[#202938] mb-1.5">
                City
              </label>
              <input
                id="co-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
              />
              {fieldErrors.city && (
                <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.city}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="co-state" className="block text-sm font-medium text-[#202938] mb-1.5">
                  State
                </label>
                <input
                  id="co-state"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] focus:bg-white focus:border-[#263B55] focus:outline-none"
                />
                {fieldErrors.state && (
                  <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.state}</p>
                )}
              </div>

              <div>
                <label htmlFor="co-zip" className="block text-sm font-medium text-[#202938] mb-1.5">
                  Postal Code
                </label>
                <input
                  id="co-zip"
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full bg-[#F8F9FB] border border-[#E5E9EF] rounded-lg px-3.5 py-2.5 text-sm text-[#202938] tabular-nums focus:bg-white focus:border-[#263B55] focus:outline-none"
                />
                {fieldErrors.postal_code && (
                  <p className="mt-1 text-xs text-[#E05252]">{fieldErrors.postal_code}</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5E9EF] pt-5">
            <h3 className="text-sm font-semibold text-[#202938] mb-3">Payment Method</h3>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F8F9FB] border border-[#263B55]/25">
              <Banknote className="w-5 h-5 text-[#52796F] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#263B55]">Cash on Delivery</p>
                <p className="text-xs text-[#5C6777] mt-0.5">
                  Pay conveniently in cash when your order arrives at your delivery address.
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Placing Order...'
              : `Place Order · ${formatCurrency(cart.grand_total)}`}
          </button>
        </form>

        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E9EF] p-6 sm:p-7 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#263B55]">Order Summary</h2>

          <ul className="mt-5 divide-y divide-[#E5E9EF]">
            {cart.items.map((item) => (
              <li key={item.id} className="py-3.5 flex items-center gap-3.5">
                <div className="w-16 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFF2F6] shrink-0">
                  <ProductVisual
                    imageUrl={item.image_url}
                    visualKey={item.visual_key}
                    alt={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#202938] truncate">{item.name}</p>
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

          <dl className="mt-5 pt-5 border-t border-[#E5E9EF] space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#5C6777]">Order Subtotal</dt>
              <dd className="font-semibold tabular-nums">{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5C6777]">Delivery Charge</dt>
              <dd className="font-semibold tabular-nums">
                {cart.delivery_charge === 0 ? (
                  <span className="text-[#2EAD77]">Free</span>
                ) : (
                  formatCurrency(cart.delivery_charge)
                )}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E5E9EF] items-baseline">
              <dt className="text-base font-semibold text-[#202938]">Final Amount</dt>
              <dd className="text-2xl font-bold text-[#263B55] tabular-nums">
                {formatCurrency(cart.grand_total)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex items-center gap-2 text-xs text-[#5C6777]">
            <ShieldCheck className="w-4 h-4 text-[#52796F] shrink-0" />
            <span>Stock availability is verified atomically before confirming your order.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
