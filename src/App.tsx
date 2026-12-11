import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { matchPath, RouterProvider, useRouter } from './lib/router';
import { useRouteSeo } from './lib/seo';

// Public pages
import { HomePage } from './pages/public/HomePage';
import { ProductsPage } from './pages/public/ProductsPage';
import { ProductDetailPage } from './pages/public/ProductDetailPage';
import { CartPage } from './pages/public/CartPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { OrderSuccessPage } from './pages/public/OrderSuccessPage';
import { TrackOrderPage } from './pages/public/TrackOrderPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';

// Admin pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminProductFormPage } from './pages/admin/AdminProductFormPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminExpensesPage } from './pages/admin/AdminExpensesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

// System pages
import { NotFoundPage } from './pages/system/NotFoundPage';
import { ErrorPage } from './pages/system/ErrorPage';

function AppRoutes() {
  const { pathname } = useRouter();
  const { adminSession, ready } = useStore();
  useRouteSeo();

  // 1. Public Routes
  if (pathname === '/' || pathname === '') return <HomePage />;
  if (pathname === '/products') return <ProductsPage />;

  const productDetailMatch = matchPath('/products/:id', pathname);
  if (productDetailMatch) return <ProductDetailPage productId={productDetailMatch.id} />;

  if (pathname === '/cart') return <CartPage />;
  if (pathname === '/checkout') return <CheckoutPage />;

  const orderSuccessMatch = matchPath('/order-success/:code', pathname);
  if (orderSuccessMatch) return <OrderSuccessPage orderCode={orderSuccessMatch.code} />;

  if (pathname === '/track-order') return <TrackOrderPage />;
  if (pathname === '/about') return <AboutPage />;
  if (pathname === '/contact') return <ContactPage />;

  // 2. Admin Routes
  if (pathname === '/admin/login') return <AdminLoginPage />;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    // Until the first load answers we don't know if a session cookie is valid.
    if (!ready) {
      return (
        <div className="min-h-screen flex items-center justify-center text-sm text-muted" role="status">
          កំពុងផ្ទុក...
        </div>
      );
    }
    if (!adminSession) {
      return <AdminLoginPage />;
    }

    if (pathname === '/admin') return <AdminDashboardPage />;
    if (pathname === '/admin/products') return <AdminProductsPage />;
    if (pathname === '/admin/products/new') return <AdminProductFormPage />;

    const editProductMatch = matchPath('/admin/products/:id/edit', pathname);
    if (editProductMatch) return <AdminProductFormPage productId={editProductMatch.id} />;

    if (pathname === '/admin/categories') return <AdminCategoriesPage />;
    if (pathname === '/admin/inventory') return <AdminInventoryPage />;
    if (pathname === '/admin/orders') return <AdminOrdersPage />;

    const orderDetailMatch = matchPath('/admin/orders/:id', pathname);
    if (orderDetailMatch) return <AdminOrderDetailPage orderId={orderDetailMatch.id} />;

    if (pathname === '/admin/customers') return <AdminCustomersPage />;
    if (pathname === '/admin/reports') return <AdminReportsPage />;
    if (pathname === '/admin/expenses') return <AdminExpensesPage />;
    if (pathname === '/admin/users') return <AdminUsersPage />;
    if (pathname === '/admin/settings') return <AdminSettingsPage />;

    return <NotFoundPage />;
  }

  // 3. System Routes
  if (pathname === '/error') return <ErrorPage />;

  return <NotFoundPage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </RouterProvider>
    </ErrorBoundary>
  );
}
