import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { RouteFallback } from './RouteFallback';

const AdminRoute: React.FC = () => {
  const { user, isInitialized } = useSelector((s: RootState) => s.auth);
  const location = useLocation();

  if (!isInitialized) {
    return <RouteFallback fullscreen label="Loading" />;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (user.role !== 'admin' && user.role !== 'sales_manager') {
    return <Navigate to="/" replace />;
  }

  // Restrict Sales Manager strictly to /admin/sales-portal
  if (user.role === 'sales_manager' && !location.pathname.startsWith('/admin/sales-portal')) {
    return <Navigate to="/admin/sales-portal" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;
