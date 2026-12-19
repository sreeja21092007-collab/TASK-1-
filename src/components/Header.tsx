import { useState, type FormEvent } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const { route, navigate, user, cart, logout } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    navigate(path);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
      active
        ? 'text-[#263B55] border-b-2 border-[#D4A373]'
        : 'text-[#5C6777] hover:text-[#202938] border-b-2 border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E9EF]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="font-display text-2xl font-semibold tracking-tight text-[#263B55] whitespace-nowrap shrink-0 cursor-pointer"
        >
          ShopSphere
        </button>

        {/* Zone 2: Clean single-line navigation */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          <button type="button" onClick={() => handleNav('/')} className={`cursor-pointer ${linkClass(route === '/')}`}>
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('/products')}
            className={`cursor-pointer ${linkClass(route.startsWith('/products'))}`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => handleNav('/orders')}
            className={`cursor-pointer ${linkClass(route.startsWith('/orders'))}`}
          >
            My Orders
          </button>
          <button
            type="button"
            onClick={() => handleNav('/profile')}
            className={`cursor-pointer ${linkClass(route === '/profile')}`}
          >
            Profile
          </button>
        </nav>

        {/* Zone 3: Search, Cart & Auth action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="p-2 text-[#202938] hover:text-[#263B55] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
            aria-label="Toggle product search"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/cart')}
            className="relative flex items-center gap-1.5 px-2.5 py-2 text-[#202938] hover:text-[#263B55] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={`Shopping cart with ${cart.item_count} items`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="text-sm font-semibold tabular-nums">{cart.item_count}</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => handleNav('/profile')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#263B55] border border-[#E5E9EF] rounded-lg hover:bg-[#F8F9FB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span className="max-w-[120px] truncate">{user.full_name.split(' ')[0]}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login')}
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#202938] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E5E9EF] bg-[#F8F9FB]">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[720px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#5C6777] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search headphones, coats, lamps, watches..."
              className="w-full bg-white border border-[#E5E9EF] rounded-lg px-3.5 py-2 text-sm text-[#202938] placeholder:text-[#5C6777] focus:border-[#263B55] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#263B55] hover:bg-[#1D2E43] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav className="md:hidden border-t border-[#E5E9EF] bg-white px-4 py-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#202938] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('/products')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#202938] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => handleNav('/orders')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#202938] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
          >
            My Orders
          </button>
          <button
            type="button"
            onClick={() => handleNav('/profile')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#202938] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
          >
            Profile
          </button>
          <div className="border-t border-[#E5E9EF] mt-2 pt-3 flex flex-col gap-2">
            {user ? (
              <>
                <span className="px-3 text-xs text-[#5C6777]">Signed in as {user.email}</span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="text-left px-3 py-2.5 text-sm font-semibold text-[#E05252] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-[#263B55] rounded-lg cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/register')}
                  className="px-4 py-2.5 text-sm font-semibold text-[#263B55] border border-[#E5E9EF] rounded-lg cursor-pointer"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
