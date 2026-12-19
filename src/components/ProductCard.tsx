import { useState } from 'react';
import { ShoppingBag, Star } from 'lucide-react';
import { formatCurrency } from '../api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    if (!product.in_stock || adding) return;
    setAdding(true);
    await addToCart(product.id, 1);
    setAdding(false);
  };

  return (
    <article className="group bg-white rounded-2xl border border-[#E5E9EF] overflow-hidden flex flex-col h-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#263B55]/8">
      <button
        type="button"
        onClick={() => navigate(`/products/${product.id}`)}
        className="block relative w-full aspect-[4/3] bg-[#EFF2F6] overflow-hidden cursor-pointer text-left"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual
          imageUrl={product.image_url}
          visualKey={product.visual_key}
          alt={product.name}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C6777]">
          <span className="truncate">{product.category}</span>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#202938]">
            <Star className="w-3.5 h-3.5 fill-[#D4A373] text-[#D4A373]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/products/${product.id}`)}
          className="mt-2 text-left text-base font-semibold text-[#202938] leading-snug hover:text-[#263B55] transition-colors cursor-pointer line-clamp-2"
        >
          {product.name}
        </button>

        <div className="mt-3 flex items-baseline gap-2.5 flex-wrap tabular-nums">
          <span className="text-lg font-bold text-[#263B55]">{formatCurrency(product.price)}</span>
          {product.original_price > product.price && (
            <>
              <span className="text-sm text-[#5C6777] line-through">
                {formatCurrency(product.original_price)}
              </span>
              <span className="text-xs font-semibold text-[#52796F]">
                -{product.discount_percent}%
              </span>
            </>
          )}
        </div>

        <p
          className={`mt-1.5 text-xs font-medium ${
            product.in_stock ? 'text-[#2EAD77]' : 'text-[#E05252]'
          }`}
        >
          {product.in_stock
            ? product.stock <= 5
              ? `Low stock (${product.stock} left)`
              : 'In Stock'
            : 'Out of Stock'}
        </p>

        <div className="mt-auto pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/products/${product.id}`)}
            className="flex-1 py-2.5 px-3 text-xs font-semibold text-[#263B55] border border-[#E5E9EF] rounded-lg hover:bg-[#F8F9FB] transition-colors whitespace-nowrap cursor-pointer"
          >
            View Details
          </button>
          <button
            type="button"
            disabled={!product.in_stock || adding}
            onClick={() => void handleAdd()}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              product.in_stock
                ? 'bg-[#263B55] text-white hover:bg-[#1D2E43] cursor-pointer disabled:opacity-60'
                : 'bg-[#E5E9EF] text-[#5C6777] cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            {adding ? 'Adding...' : product.in_stock ? 'Add to Cart' : 'Unavailable'}
          </button>
        </div>
      </div>
    </article>
  );
}
