import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

const AdminRoute: React.FC = () => {
  const { user, isInitialized } = useSelector((s: RootState) => s.auth);
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-hydra-dark border-t-transparent rounded-full animate-spin" />
      </div>
    );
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
