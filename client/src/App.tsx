import React, { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Toaster } from 'react-hot-toast';

import { AppDispatch } from './store';
import { checkAuth } from './store/authSlice';

import { RootLayout } from './layouts/RootLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { HydraLoader } from './components/common/HydraLoader';
import { RouteFallback } from './components/common/RouteFallback';
const AdminLayout = lazy(() => import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })));

// Policy Pages
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy })));
const TermsConditions = lazy(() => import('./components/TermsConditions').then((m) => ({ default: m.TermsConditions })));
const ShippingPolicy = lazy(() => import('./components/ShippingPolicy').then((m) => ({ default: m.ShippingPolicy })));
const ReturnPolicy = lazy(() => import('./components/ReturnPolicy').then((m) => ({ default: m.ReturnPolicy })));

// Public Pages
import { HomePage } from './pages/HomePage';
const ShopPage = lazy(() => import('./pages/ShopPage'));
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const InnovationPage = lazy(() => import('./pages/Innovation'));
const BlogPage = lazy(() => import('./pages/BlogPage').then((m) => ({ default: m.BlogPage })));
const BlogDetailsPage = lazy(() => import('./pages/BlogDetailsPage').then((m) => ({ default: m.BlogDetailsPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const CareerPage = lazy(() => import('./pages/CareerPage').then((m) => ({ default: m.CareerPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));

// Protected Customer Pages
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() => import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const OrderTrackingPage = lazy(() => import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

// Admin Pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })));
const ComboAddPage = lazy(() => import('./pages/admin/ComboAddPage').then((m) => ({ default: m.ComboAddPage })));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminCareersPage = lazy(() => import('./pages/admin/AdminCareersPage'));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'));

const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const Adminvisitinvoice = lazy(() => import('./pages/admin/Adminvisitinvoice'));
const Stockmanagment = lazy(() => import('./pages/admin/Stockmanagment'));
const SalesManagerPortal = lazy(() => import('./pages/admin/SalesManagerPortal'));

// Route Guards
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminRoute from './components/common/AdminRoute';

const NotFound: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-hydra-cream">
    <h1 className="text-8xl font-serif font-bold text-hydra-dark mb-4">404</h1>
    <p className="text-xl text-hydra-muted mb-8">Page not found</p>
    <a href="/" className="bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] px-6 py-3 rounded-full hover:bg-opacity-90 transition-colors">
      Go Home
    </a>
  </div>
);

// Route transitions use a lightweight, delayed spinner (not the heavy water/wave
// animation) so fast navigation shows nothing and only slow loads show a loader.
const PageLoader: React.FC = () => <RouteFallback label="Loading page" />;

// Show the full-screen Hydra intro animation only on the first open of the site
// in this browser session. Subsequent reloads/navigation skip it.
const hasBootedThisSession = (): boolean => {
  try {
    return sessionStorage.getItem('hydra_booted') === '1';
  } catch {
    return false;
  }
};

const App: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();

  // Intro splash: show the Hydra loading animation once on first open, then
  // smoothly crossfade into the site. Already shown this session -> skip it.
  // The site stays mounted behind the splash the whole time, so when the splash
  // fades out the home page is already painted underneath — no hard cut.
  const firstOpen = !hasBootedThisSession();
  const [splashVisible, setSplashVisible] = useState(firstOpen); // splash in the DOM
  const [splashFading, setSplashFading] = useState(false); // opacity 1 -> 0

  const SPLASH_HOLD = 5000; // wave animation runs
  const SPLASH_FADE = 900; // crossfade duration (keep in sync with transition below)

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (!firstOpen) return;
    try {
      sessionStorage.setItem('hydra_booted', '1');
    } catch {
      // Ignore storage errors (private mode) — splash just won't be remembered
    }
    const fadeTimer = window.setTimeout(() => setSplashFading(true), SPLASH_HOLD);
    const doneTimer = window.setTimeout(() => setSplashVisible(false), SPLASH_HOLD + SPLASH_FADE);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [firstOpen]);

  return (
    <ErrorBoundary>
    <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* ─── Public customer routes ─── */}
        <Route element={<RootLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:slug" element={<ProductDetailsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/innovation" element={<InnovationPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogDetailsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/career" element={<CareerPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsConditions />} />
          <Route path="/shipping" element={<ShippingPolicy />} />
          <Route path="/returns" element={<ReturnPolicy />} />

          {/* ─── Protected customer routes ─── */}
          <Route element={<ProtectedRoute />}>
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderTrackingPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* ─── Admin routes ─── */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="comboadd" element={<ComboAddPage />} />
            <Route path="stock" element={<Stockmanagment />} />
            <Route path="sales-portal" element={<SalesManagerPortal />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="visit-invoices" element={<Adminvisitinvoice />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="careers" element={<AdminCareersPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
          </Route>
        </Route>

        {/* ─── Catch-all ─── */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </BrowserRouter>

    {/* First-open intro: the wave animation plays over the already-mounted site,
        then fades out to reveal the home page smoothly. */}
    {splashVisible && (
      <div
        aria-hidden={splashFading}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          opacity: splashFading ? 0 : 1,
          transition: `opacity ${SPLASH_FADE}ms ease`,
          pointerEvents: splashFading ? 'none' : 'auto',
        }}
      >
        <HydraLoader fullscreen label="Loading" />
      </div>
    )}
    </ErrorBoundary>
  );
};

export default App;
