import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { apiFetch } from '../api';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import type { Category, Product } from '../types';

const HERO_IMAGE = '/src/assets/images/hero_shopsphere_editorial_1797691962733.jpg';

export function HomePage() {
  const { navigate } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      const [catRes, prodRes] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/api/categories/'),
        apiFetch<{ products: Product[] }>('/api/products/?featured=true'),
      ]);
      if (!active) return;
      if (!catRes.ok || !prodRes.ok) {
        setError('Unable to load the catalog right now. Please try again.');
      } else {
        setCategories(catRes.data?.categories || []);
        setFeatured((prodRes.data?.products || []).slice(0, 6));
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* 1. Editorial Hero Banner */}
      <section className="relative bg-[#EFF2F6] overflow-hidden border-b border-[#E5E9EF]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[480px] lg:min-h-[540px]">
            <div className="lg:col-span-5 flex flex-col justify-center py-12 lg:py-16 pr-0 lg:pr-8 relative z-10">
              <p className="text-xs font-semibold text-[#52796F] tracking-wide mb-3">
                Seasonal Edit · Free Delivery Over $100
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#263B55] leading-[1.1] tracking-tight text-balance">
                Thoughtful objects for everyday living
              </h1>
              <p className="mt-5 text-base text-[#5C6777] leading-relaxed max-w-md">
                Explore curated electronics, tailored outerwear, sculptural lighting, and leather
                essentials built to last across every season.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Shop Now
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/products?category=home-living')}
                  className="px-5 py-3 text-sm font-semibold text-[#263B55] bg-white border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Home
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-full">
              <img
                src={HERO_IMAGE}
                alt="Curated ShopSphere collection featuring slate headphones, camel wool throw, ceramic lamp, and classic wristwatch"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-right lg:rounded-tl-3xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Trust Bar */}
      <section className="bg-white border-b border-[#E5E9EF]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-[#202938]">
          <div className="flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#52796F] shrink-0" />
            <span>Free standard delivery on orders over $100</span>
          </div>
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#52796F] shrink-0" />
            <span>Cash on Delivery available at checkout</span>
          </div>
          <div className="flex items-center gap-3">
            <RotateCcw className="w-5 h-5 text-[#52796F] shrink-0" />
            <span>Simple 14-day exchanges and returns</span>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#263B55]">
              Shop by Category
            </h2>
            <p className="mt-1.5 text-sm text-[#5C6777]">
              Four curated departments tailored for daily comfort and clarity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#263B55] hover:text-[#52796F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/products?category=${encodeURIComponent(cat.slug)}`)}
              className="group text-left bg-white rounded-2xl border border-[#E5E9EF] overflow-hidden hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#263B55]/8 transition-all duration-200 cursor-pointer"
            >
              <div className="aspect-[4/3] bg-[#EFF2F6] overflow-hidden">
                {cat.image_url && (
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                )}
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#202938]">{cat.name}</h3>
                  <p className="text-xs text-[#5C6777] mt-0.5 tabular-nums">
                    {cat.product_count} products
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#5C6777] group-hover:text-[#263B55] group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Collection */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#263B55]">
              Featured Collection
            </h2>
            <p className="mt-1.5 text-sm text-[#5C6777]">
              Signature pieces pulled live from our catalog with seasonal savings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#263B55] hover:text-[#52796F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-[#E5E9EF] overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#E5E9EF]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-[#E5E9EF] rounded" />
                  <div className="h-5 w-3/4 bg-[#E5E9EF] rounded" />
                  <div className="h-4 w-1/2 bg-[#E5E9EF] rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && !loading && (
          <div className="bg-white rounded-2xl border border-[#E5E9EF] p-8 text-center">
            <p className="text-sm text-[#E05252]">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Special Offer Banner */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="rounded-2xl bg-[#263B55] text-white px-6 sm:px-12 py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#D4A373] tracking-wide mb-2">
              Special Seasonal Offer
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
              Save up to 25% across flagship audio, outerwear, and lighting
            </h2>
            <p className="mt-3 text-sm text-white/75 leading-relaxed">
              Every qualifying order above $100 ships free with Cash on Delivery confirmation at
              your doorstep.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products?sort=price_desc')}
            className="px-6 py-3 text-sm font-semibold text-[#263B55] bg-[#D4A373] hover:bg-[#c89664] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Shop Featured Savings
          </button>
        </div>
      </section>
    </div>
  );
}
