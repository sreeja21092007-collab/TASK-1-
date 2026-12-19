import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatCurrency } from '../api';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';

export function CartPage() {
  const {
    cart,
    cartLoading,
    navigate,
    updateCartItem,
    removeCartItem,
    clearCart,
    user,
    setPendingRedirect,
  } = useStore();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);

  const handleQty = async (itemId: number, nextQty: number) => {
    if (nextQty < 1 || busyId !== null) return;
    setBusyId(itemId);
    await updateCartItem(itemId, nextQty);
    setBusyId(null);
  };

  const handleRemove = async (itemId: number) => {
    if (busyId !== null) return;
    setBusyId(itemId);
    await removeCartItem(itemId);
    setBusyId(null);
  };

  const handleClear = async () => {
    if (clearing) return;
    setClearing(true);
    await clearCart();
    setClearing(false);
  };

  const handleCheckout = () => {
    if (!user) {
      setPendingRedirect('/checkout');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  if (cartLoading && cart.items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="h-8 w-48 bg-[#E5E9EF] rounded animate-pulse mb-6" />
        <div className="h-64 bg-white rounded-2xl border border-[#E5E9EF] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#E5E9EF]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#263B55]">
            Shopping Cart
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6777] tabular-nums">
            {cart.item_count} item{cart.item_count === 1 ? '' : 's'} in your bag
          </p>
        </div>

        {cart.items.length > 0 && (
          <button
            type="button"
            disabled={clearing}
            onClick={() => void handleClear()}
            className="text-sm font-medium text-[#E05252] hover:underline cursor-pointer disabled:opacity-50"
          >
            {clearing ? 'Clearing...' : 'Clear Cart'}
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10 bg-white rounded-2xl border border-[#E5E9EF] p-14 text-center">
          <ShoppingBag className="w-10 h-10 text-[#5C6777] mx-auto mb-4" />
          <h2 className="font-display text-2xl font-semibold text-[#263B55]">
            Your cart is empty
          </h2>
          <p className="mt-2 text-sm text-[#5C6777] max-w-sm mx-auto">
            Browse our electronics, outerwear, lighting, and accessories to add items to your cart.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors cursor-pointer"
          >
            Explore Products
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E5E9EF] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/products/${item.product_id}`)}
                  className="w-full sm:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFF2F6] shrink-0 cursor-pointer"
                >
                  <ProductVisual
                    imageUrl={item.image_url}
                    visualKey={item.visual_key}
                    alt={item.name}
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#5C6777]">{item.category}</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/products/${item.product_id}`)}
                    className="mt-0.5 text-base font-semibold text-[#202938] hover:text-[#263B55] text-left cursor-pointer"
                  >
                    {item.name}
                  </button>
                  <p className="mt-1 text-sm text-[#5C6777] tabular-nums">
                    {formatCurrency(item.unit_price)} each
                  </p>
                  <p
                    className={`mt-1 text-xs font-medium ${
                      item.in_stock ? 'text-[#2EAD77]' : 'text-[#E05252]'
                    }`}
                  >
                    {item.stock > 0 ? `${item.stock} available in stock` : 'Out of Stock'}
                  </p>
                </div>

                <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-3">
                  <div className="inline-flex items-center border border-[#E5E9EF] rounded-lg bg-[#F8F9FB]">
                    <button
                      type="button"
                      disabled={busyId === item.id || item.quantity <= 1}
                      onClick={() => void handleQty(item.id, item.quantity - 1)}
                      className="p-2 text-[#202938] disabled:opacity-40 cursor-pointer"
                      aria-label={`Decrease quantity of ${item.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === item.id || item.quantity >= item.stock}
                      onClick={() => void handleQty(item.id, item.quantity + 1)}
                      className="p-2 text-[#202938] disabled:opacity-40 cursor-pointer"
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-[#263B55] tabular-nums">
                      {formatCurrency(item.subtotal)}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleRemove(item.id)}
                      className="p-1.5 text-[#5C6777] hover:text-[#E05252] transition-colors cursor-pointer"
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E9EF] p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-semibold text-[#263B55]">Order Summary</h2>

            <dl className="mt-5 space-y-3 text-sm border-b border-[#E5E9EF] pb-5">
              <div className="flex justify-between">
                <dt className="text-[#5C6777]">Subtotal</dt>
                <dd className="font-semibold text-[#202938] tabular-nums">
                  {formatCurrency(cart.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6777]">Delivery Charge</dt>
                <dd className="font-semibold text-[#202938] tabular-nums">
                  {cart.delivery_charge === 0 ? (
                    <span className="text-[#2EAD77]">Free</span>
                  ) : (
                    formatCurrency(cart.delivery_charge)
                  )}
                </dd>
              </div>
              {cart.amount_for_free_delivery > 0 && (
                <p className="text-xs text-[#52796F] pt-1">
                  Add {formatCurrency(cart.amount_for_free_delivery)} more for free delivery.
                </p>
              )}
            </dl>

            <div className="mt-5 flex justify-between items-baseline">
              <span className="text-base font-semibold text-[#202938]">Grand Total</span>
              <span className="text-2xl font-bold text-[#263B55] tabular-nums">
                {formatCurrency(cart.grand_total)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors cursor-pointer"
            >
              {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/products')}
              className="mt-3 w-full py-2.5 text-sm font-medium text-[#5C6777] hover:text-[#263B55] transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
