import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate } = useStore();

  return (
    <footer className="bg-[#263B55] text-white mt-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-semibold text-white tracking-tight cursor-pointer"
            >
              ShopSphere
            </button>
            <p className="mt-4 text-sm text-white/75 leading-relaxed max-w-xs">
              Thoughtfully selected electronics, tailoring, home lighting, and everyday accessories
              delivered straight to your door with Cash on Delivery.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#D4A373] mb-4">Categories</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products?category=electronics')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Electronics
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products?category=fashion')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Fashion
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products?category=home-living')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home &amp; Living
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products?category=accessories')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Accessories
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#D4A373] mb-4">Account</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Browse All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/cart')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shopping Cart
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/orders')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  My Orders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Profile &amp; Address
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#D4A373] mb-4">Contact</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>support@shopsphere.store</li>
              <li className="tabular-nums">+1 (800) 555-0194</li>
              <li>Mon–Sat, 9:00 AM – 6:00 PM</li>
              <li>Free delivery on orders over $100</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
          <p>© {new Date().getFullYear()} ShopSphere. All rights reserved.</p>
          <p>Cash on Delivery available nationwide · 14-day hassle-free returns</p>
        </div>
      </div>
    </footer>
  );
}
