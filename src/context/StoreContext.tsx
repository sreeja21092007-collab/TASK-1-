import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch } from '../api';
import type { CartData, ToastMessage, UserProfile } from '../types';

const EMPTY_CART: CartData = {
  items: [],
  item_count: 0,
  subtotal: 0,
  delivery_charge: 0,
  free_delivery_threshold: 100,
  amount_for_free_delivery: 100,
  grand_total: 0,
};

interface StoreContextValue {
  route: string;
  searchParams: URLSearchParams;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  user: UserProfile | null;
  authReady: boolean;
  setUser: (user: UserProfile | null) => void;
  refreshAuth: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  cart: CartData;
  cartLoading: boolean;
  refreshCart: () => Promise<CartData>;
  addToCart: (productId: number, quantity?: number) => Promise<boolean>;
  updateCartItem: (itemId: number, quantity: number) => Promise<boolean>;
  removeCartItem: (itemId: number) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  toasts: ToastMessage[];
  showToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: number) => void;
  pendingRedirect: string | null;
  setPendingRedirect: (path: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function getCurrentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [fullPath, setFullPath] = useState<string>(getCurrentPath);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState<CartData>(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingRedirect, setPendingRedirect] = useState<string | null>(null);
  const toastIdRef = useRef(1);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (options?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    setFullPath(getCurrentPath());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => setFullPath(getCurrentPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshAuth = useCallback(async () => {
    const res = await apiFetch<{ user: UserProfile | null }>('/api/me/');
    const nextUser = res.ok && res.data ? res.data.user : null;
    setUser(nextUser);
    setAuthReady(true);
    return nextUser;
  }, []);

  const refreshCart = useCallback(async () => {
    setCartLoading(true);
    const res = await apiFetch<CartData>('/api/cart/');
    setCartLoading(false);
    if (res.ok && res.data) {
      setCart(res.data);
      return res.data;
    }
    return EMPTY_CART;
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
  }, [refreshAuth, refreshCart]);

  const logout = useCallback(async () => {
    const res = await apiFetch<{ message: string }>('/api/logout/', { method: 'POST' });
    if (res.ok) {
      setUser(null);
      await refreshCart();
      showToast('info', 'You have been signed out.');
      navigate('/');
    } else {
      showToast('error', res.error || 'Could not sign out.');
    }
  }, [navigate, refreshCart, showToast]);

  const addToCart = useCallback(
    async (productId: number, quantity = 1) => {
      const res = await apiFetch<CartData & { message: string }>('/api/cart/add/', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity }),
      });
      if (!res.ok || !res.data) {
        showToast('error', res.error || 'Unable to add product to cart.');
        return false;
      }
      setCart(res.data);
      showToast('success', res.data.message || 'Added to cart.');
      return true;
    },
    [showToast]
  );

  const updateCartItem = useCallback(
    async (itemId: number, quantity: number) => {
      const res = await apiFetch<CartData & { message: string }>(`/api/cart/update/${itemId}/`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      if (!res.ok || !res.data) {
        showToast('error', res.error || 'Unable to update quantity.');
        return false;
      }
      setCart(res.data);
      return true;
    },
    [showToast]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      const res = await apiFetch<CartData & { message: string }>(`/api/cart/remove/${itemId}/`, {
        method: 'DELETE',
      });
      if (!res.ok || !res.data) {
        showToast('error', res.error || 'Unable to remove item.');
        return false;
      }
      setCart(res.data);
      showToast('info', res.data.message || 'Item removed from cart.');
      return true;
    },
    [showToast]
  );

  const clearCart = useCallback(async () => {
    const res = await apiFetch<CartData & { message: string }>('/api/cart/clear/', {
      method: 'DELETE',
    });
    if (!res.ok || !res.data) {
      showToast('error', res.error || 'Unable to clear cart.');
      return false;
    }
    setCart(res.data);
    showToast('info', 'Shopping cart cleared.');
    return true;
  }, [showToast]);

  const queryIndex = fullPath.indexOf('?');
  const route = queryIndex === -1 ? fullPath : fullPath.slice(0, queryIndex);
  const searchParams = new URLSearchParams(queryIndex === -1 ? '' : fullPath.slice(queryIndex + 1));

  return (
    <StoreContext.Provider
      value={{
        route,
        searchParams,
        navigate,
        user,
        authReady,
        setUser,
        refreshAuth,
        logout,
        cart,
        cartLoading,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        toasts,
        showToast,
        dismissToast,
        pendingRedirect,
        setPendingRedirect,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
