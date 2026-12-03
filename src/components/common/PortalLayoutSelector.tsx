import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import AdminLayout from '../../layouts/admin/AdminLayout';
import StaffLayout from '../../layouts/staff/StaffLayout';
import KitchenLayout from '../../layouts/kitchen/KitchenLayout';

const PortalLayoutSelector: React.FC = () => {
  const { user, isAuthenticated, isCheckingAuth } = useAuth();

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Outlet />;
  }

  if (user.role === 'ADMIN') {
    return <AdminLayout />;
  }

  if (user.role === 'STAFF') {
    return <StaffLayout />;
  }

  if (user.role === 'KITCHEN') {
    return <KitchenLayout />;
  }

  return <Outlet />;
};

export default PortalLayoutSelector;
