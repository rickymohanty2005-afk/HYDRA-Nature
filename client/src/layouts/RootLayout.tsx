import React, { useEffect, lazy, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RouteFallback } from '../components/common/RouteFallback';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchWishlist } from '../store/wishlistSlice';
import { cancelSmoothScroll, scrollToInstant } from '../utils/smoothScroll';

const CartDrawer = lazy(() =>
  import('../components/common/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);

export const RootLayout: React.FC = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const isCartOpen = useAppSelector((state) => state.cart.isCartOpen);

  useEffect(() => {
    cancelSmoothScroll();
    scrollToInstant(0);
  }, [pathname]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchWishlist());
    }
  }, [dispatch, isAuthenticated]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<RouteFallback label="Loading page" />}>
          <Outlet />
        </Suspense>
      </main>
      {isCartOpen && (
        <Suspense fallback={null}>
          <CartDrawer />
        </Suspense>
      )}
      <Footer />
    </div>
  );
};
