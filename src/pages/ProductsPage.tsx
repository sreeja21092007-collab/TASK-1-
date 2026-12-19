import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../api';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import type { Category, Product } from '../types';

export function ProductsPage() {
  const { searchParams, navigate } = useStore();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';
  const initialMin = searchParams.get('min_price') || '';
  const initialMax = searchParams.get('max_price') || '';

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [minPrice, setMinPrice] = useState(initialMin);
  const [maxPrice, setMaxPrice] = useState(initialMax);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
    setMinPrice(searchParams.get('min_price') || '');
    setMaxPrice(searchParams.get('max_price') || '');
  }, [searchParams]);

  useEffect(() => {
    void apiFetch<{ categories: Category[] }>('/api/categories/').then((res) => {
      if (res.ok && res.data) setCategories(res.data.categories);
    });
  }, []);

  const updateQuery = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === 'all') next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      navigate(qs ? `/products?${qs}` : '/products', { replace: true });
    },
    [navigate, searchParams]
  );

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const qs = searchParams.toString();
    const res = await apiFetch<{ count: number; products: Product[] }>(
      qs ? `/api/products/?${qs}` : '/api/products/'
    );
    if (!res.ok || !res.data) {
      setError(res.error || 'Failed to load products.');
      setProducts([]);
    } else {
      setProducts(res.data.products);
    }
    setLoading(false);
  }, [searchParams]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateQuery({ search: searchInput.trim() || null });
  };

  const handlePriceApply = (e: FormEvent) => {
    e.preventDefault();
    updateQuery({
      min_price: minPrice.trim() || null,
      max_price: maxPrice.trim() || null,
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setMinPrice('');
    setMaxPrice('');
    navigate('/products', { replace: true });
  };

  const hasFilters = Boolean(
    initialSearch || (initialCategory && initialCategory !== 'all') || initialMin || initialMax
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E5E9EF]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#263B55]">
            All Products
          </h1>
          <p className="mt-1.5 text-sm text-[#5C6777] tabular-nums">
            {loading ? 'Loading catalog...' : `${products.length} item${products.length === 1 ? '' : 's'} available`}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-96">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5C6777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-white border border-[#E5E9EF] rounded-lg pl-9 pr-3 py-2 text-sm text-[#202938] placeholder:text-[#5C6777] focus:border-[#263B55] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category tabs & Sorting Toolbar */}
      <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateQuery({ category: null })}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              initialCategory === 'all'
                ? 'bg-[#263B55] text-white'
                : 'bg-white border border-[#E5E9EF] text-[#5C6777] hover:text-[#202938]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateQuery({ category: cat.slug })}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                initialCategory === cat.slug
                  ? 'bg-[#263B55] text-white'
                  : 'bg-white border border-[#E5E9EF] text-[#5C6777] hover:text-[#202938]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handlePriceApply} className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#5C6777] shrink-0 hidden sm:block" />
            <input
              type="number"
              min="0"
              step="1"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-20 bg-white border border-[#E5E9EF] rounded-lg px-2.5 py-1.5 text-xs text-[#202938] tabular-nums focus:border-[#263B55] focus:outline-none"
            />
            <span className="text-xs text-[#5C6777]">–</span>
            <input
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-20 bg-white border border-[#E5E9EF] rounded-lg px-2.5 py-1.5 text-xs text-[#202938] tabular-nums focus:border-[#263B55] focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold text-[#263B55] bg-white border border-[#E5E9EF] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Apply
            </button>
          </form>

          <select
            value={initialSort}
            onChange={(e) => updateQuery({ sort: e.target.value })}
            aria-label="Sort products"
            className="bg-white border border-[#E5E9EF] rounded-lg px-3 py-1.5 text-xs font-medium text-[#202938] focus:border-[#263B55] focus:outline-none cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="name_desc">Name: Z to A</option>
            <option value="rating">Highest Rated</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#E05252] hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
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
        <div className="bg-white rounded-2xl border border-[#E5E9EF] p-10 text-center">
          <p className="text-sm text-[#E05252] mb-4">{error}</p>
          <button
            type="button"
            onClick={() => void loadProducts()}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#263B55] rounded-lg cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E5E9EF] p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#263B55]">No matching products</h2>
          <p className="mt-2 text-sm text-[#5C6777]">
            Try adjusting your search keywords, category, or price range.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
