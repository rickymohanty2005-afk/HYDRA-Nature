import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../../store';
import { CrmWorkspace } from '../../components/admin/CrmWorkspace';

const AdminCrmPage: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);

  if (user && user.role !== 'admin') {
    return <Navigate to="/admin/sales-portal" replace />;
  }

  return <CrmWorkspace mode="admin" />;
};

export default AdminCrmPage;
