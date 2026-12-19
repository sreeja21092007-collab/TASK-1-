import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { StoreProvider, useStore } from './context/StoreContext';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProfilePage } from './pages/ProfilePage';

function AppRouter() {
  const { route } = useStore();

  const normalized = route.replace(/\/+$/, '') || '/';

  const productMatch = normalized.match(/^\/products\/(\d+)$/);
  if (productMatch) {
    return <ProductDetailsPage productId={Number(productMatch[1])} />;
  }

  const orderConfirmMatch = normalized.match(/^\/order-confirmation\/(\d+)$/);
  if (orderConfirmMatch) {
    return <OrderConfirmationPage orderId={Number(orderConfirmMatch[1])} />;
  }

  switch (normalized) {
    case '/':
      return <HomePage />;
    case '/products':
      return <ProductsPage />;
    case '/login':
      return <LoginPage />;
    case '/register':
      return <RegisterPage />;
    case '/cart':
      return <CartPage />;
    case '/checkout':
      return <CheckoutPage />;
    case '/orders':
      return <MyOrdersPage />;
    case '/profile':
      return <ProfilePage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#202938]">
        <Header />
        <main className="flex-1">
          <AppRouter />
        </main>
        <Footer />
        <ToastContainer />
      </div>
    </StoreProvider>
  );
}
