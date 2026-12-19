import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { apiFetch, formatCurrency } from '../api';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';

export function ProductDetailsPage({ productId }: { productId: number }) {
  const { navigate, addToCart } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setQuantity(1);
    void apiFetch<{ product: Product; related_products: Product[] }>(
      `/api/products/${productId}/`
    ).then((res) => {
      if (!active) return;
      if (!res.ok || !res.data) {
        setError(res.error || 'Product not found.');
        setProduct(null);
      } else {
        setProduct(res.data.product);
        setRelated(res.data.related_products || []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [productId]);

  const handleAdd = async () => {
    if (!product || !product.in_stock || adding) return;
    setAdding(true);
    await addToCart(product.id, quantity);
    setAdding(false);
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-4 w-32 bg-[#E5E9EF] rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#E5E9EF] rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-24 bg-[#E5E9EF] rounded" />
            <div className="h-8 w-3/4 bg-[#E5E9EF] rounded" />
            <div className="h-6 w-1/3 bg-[#E5E9EF] rounded" />
            <div className="h-24 w-full bg-[#E5E9EF] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#263B55]">
          {error || 'Product not found'}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#263B55] rounded-lg cursor-pointer"
        >
          Back to Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/products')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C6777] hover:text-[#263B55] mb-8 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Products
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Product Image */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9EF] overflow-hidden lg:sticky lg:top-24">
          <div className="aspect-[4/3] bg-[#EFF2F6]">
            <ProductVisual
              imageUrl={product.image_url}
              visualKey={product.visual_key}
              alt={product.name}
            />
          </div>
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E9EF] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs text-[#5C6777]">
            <button
              type="button"
              onClick={() => navigate(`/products?category=${encodeURIComponent(product.category_slug)}`)}
              className="hover:text-[#263B55] transition-colors cursor-pointer"
            >
              {product.category}
            </button>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[#202938]">
              <Star className="w-3.5 h-3.5 fill-[#D4A373] text-[#D4A373]" />
              {product.rating.toFixed(1)} ({product.review_count} reviews)
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-[#263B55] leading-tight">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 flex-wrap tabular-nums">
            <span className="text-3xl font-bold text-[#263B55]">{formatCurrency(product.price)}</span>
            {product.original_price > product.price && (
              <>
                <span className="text-base text-[#5C6777] line-through">
                  {formatCurrency(product.original_price)}
                </span>
                <span className="text-sm font-semibold text-[#52796F]">
                  Save {product.discount_percent}%
                </span>
              </>
            )}
          </div>

          <p
            className={`mt-2 text-sm font-semibold tabular-nums ${
              product.in_stock ? 'text-[#2EAD77]' : 'text-[#E05252]'
            }`}
          >
            {product.in_stock
              ? `In Stock · ${product.stock} unit${product.stock === 1 ? '' : 's'} available`
              : 'Currently Out of Stock'}
          </p>

          <p className="mt-5 text-sm text-[#5C6777] leading-relaxed border-t border-[#E5E9EF] pt-5">
            {product.description}
          </p>

          {/* Quantity & CTA */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[#202938]">Quantity</span>
              <div className="inline-flex items-center border border-[#E5E9EF] rounded-lg bg-[#F8F9FB]">
                <button
                  type="button"
                  disabled={!product.in_stock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#202938] disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums text-[#202938]">
                  {product.in_stock ? quantity : 0}
                </span>
                <button
                  type="button"
                  disabled={!product.in_stock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 text-[#202938] disabled:opacity-40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!product.in_stock || adding}
              onClick={() => void handleAdd()}
              className={`w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 text-sm font-semibold rounded-lg transition-colors ${
                product.in_stock
                  ? 'bg-[#263B55] text-white hover:bg-[#1D2E43] cursor-pointer disabled:opacity-60'
                  : 'bg-[#E5E9EF] text-[#5C6777] cursor-not-allowed'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {adding
                ? 'Adding to Cart...'
                : product.in_stock
                  ? `Add to Cart · ${formatCurrency(product.price * quantity)}`
                  : 'Out of Stock'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="w-full py-3 px-6 text-sm font-semibold text-[#263B55] border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
            >
              View Shopping Cart
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E5E9EF] space-y-2.5 text-xs text-[#5C6777]">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#52796F] shrink-0" />
              <span>Free delivery on orders over $100 ($7.99 flat rate below)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#52796F] shrink-0" />
              <span>Cash on Delivery payment collected upon arrival</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-16">
          <h2 className="font-display text-2xl font-semibold text-[#263B55] mb-6">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
