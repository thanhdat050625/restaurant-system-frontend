import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from './features/menu/CartContext';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { KitchenFilterProvider } from './features/kitchen/KitchenFilterContext';
import { NotificationProvider } from './features/notifications/NotificationContext';
import { ThemeProvider } from './hooks/ThemeContext';
import Header from './layouts/Header';
import Footer from './layouts/Footer';
import ScrollToTop from './components/common/ScrollToTop';
import PortalLayoutSelector from './components/common/PortalLayoutSelector';

import Home from './pages/Home/Home';
import Menu from './pages/Menu/Menu';
import Cart from './pages/Cart/Cart';
import Checkout from './pages/Checkout/Checkout';
import Reservation from './pages/Reservation/Reservation';
import BranchesPage from './pages/Branches/BranchesPage';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import Profile from './pages/Profile/Profile';
import OrderTracking from './pages/OrderTracking/OrderTracking';
import PaymentResult from './pages/Payment/PaymentResult';
import About from './pages/About/About';
import Contact from './pages/Contact/Contact';
import TableOrderPage from './pages/DineIn/TableOrderPage';

// Kitchen Imports
import KitchenRoute from './components/common/KitchenRoute';
import KitchenDashboard from './pages/Kitchen/KitchenDashboard';

// Staff Imports
import ProtectedRoute from './components/common/ProtectedRoute';
import StaffRoute from './components/common/StaffRoute';
import { StaffReservations } from './pages/Staff/StaffReservations';
import StaffOperatingHours from './pages/Staff/StaffOperatingHours';
import StaffTableTurnover from './pages/Staff/StaffTableTurnover';
import StaffPickupOrders from './pages/Staff/StaffPickupOrders';

// Admin Imports
import AdminRoute from './components/common/AdminRoute';
import Dashboard from './pages/Admin/Dashboard/Dashboard';
import Branches from './pages/Admin/Branches/Branches';
import Staff from './pages/Admin/Staff/Staff';
import TableTypes from './pages/Admin/TableTypes/TableTypes';
import Tables from './pages/Admin/Tables/Tables';
import MenuCategories from './pages/Admin/MenuCategories/MenuCategories';
import MenuItems from './pages/Admin/MenuItems/MenuItems';
import BranchMenu from './pages/Admin/BranchMenu/BranchMenu';
import BranchOperatingHours from './pages/Admin/BranchOperatingHours/BranchOperatingHours';
import AdminPickupOrders from './pages/Admin/PickupOrders/AdminPickupOrders';

const getSafeRedirectPath = (from) => {
  if (
    !from ||
    typeof from.pathname !== 'string' ||
    !from.pathname.startsWith('/') ||
    from.pathname.startsWith('//') ||
    ['/login', '/register', '/forgot-password'].includes(from.pathname)
  ) {
    return '/';
  }
  const search = typeof from.search === 'string' ? from.search : '';
  return `${from.pathname}${search}`;
};

const GuestRoute = ({ children }) => {
  const { user, isAuthenticated, isCheckingAuth } = useAuth();
  const location = useLocation();

  if (isCheckingAuth) {
    return null;
  }

  if (isAuthenticated) {
    if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user?.role === 'STAFF') return <Navigate to="/staff" replace />;
    if (user?.role === 'KITCHEN') return <Navigate to="/kitchen" replace />;
    return <Navigate to={getSafeRedirectPath(location.state?.from)} replace />;
  }
  return children;
};

// Layout wrapper to conditionally show header/footer
const Layout = () => {
  const location = useLocation();
  const noLayoutPages = ['/login', '/register', '/forgot-password'];
  const isDashboardRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/staff') ||
    location.pathname.startsWith('/kitchen') ||
    location.pathname.startsWith('/table-order');
  const showLayout = !noLayoutPages.includes(location.pathname) && !isDashboardRoute;

  return (
    <>
      <ScrollToTop />
      {showLayout && <Header />}
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/menu/:categorySlug" element={<Menu />} />
          <Route path="/branches" element={<BranchesPage />} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/reservation" element={<Reservation />} />
          <Route path="/reservations/history" element={<Navigate to="/profile?tab=reservations" replace />} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/order/:id" element={<OrderTracking />} />
          <Route path="/table-order/:tableId" element={<TableOrderPage />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* Portal Routes (Role-synchronized Sidebar Shell) */}
          <Route element={<PortalLayoutSelector />}>
            <Route
              path="/kitchen"
              element={
                <KitchenRoute>
                  <KitchenDashboard />
                </KitchenRoute>
              }
            />

            {/* Staff Routes */}
            <Route
              path="/staff"
              element={
                <StaffRoute>
                  <Outlet />
                </StaffRoute>
              }
            >
              <Route index element={<Navigate to="/staff/reservations" replace />} />
              <Route path="reservations" element={<StaffReservations />} />
              <Route path="table-turnover" element={<StaffTableTurnover />} />
              <Route path="pickup-orders" element={<StaffPickupOrders />} />
              <Route path="menu" element={<BranchMenu />} />
              <Route path="operating-hours" element={<StaffOperatingHours />} />
            </Route>

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRoute><Outlet /></AdminRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="branches" element={<Branches />} />
              <Route path="staff" element={<Staff />} />
              <Route path="table-types" element={<TableTypes />} />
              <Route path="tables" element={<Tables />} />
              <Route path="menu-categories" element={<MenuCategories />} />
              <Route path="menu-items" element={<MenuItems />} />
              <Route path="branch-menu" element={<BranchMenu />} />
              <Route path="pickup-orders" element={<AdminPickupOrders />} />
              <Route path="operating-hours" element={<BranchOperatingHours />} />
            </Route>
          </Route>
        </Routes>
      </AnimatePresence>
      {showLayout && <Footer />}
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <KitchenFilterProvider>
            <NotificationProvider>
              <CartProvider>
                <Toaster position="top-right" />
                <Layout />
              </CartProvider>
            </NotificationProvider>
          </KitchenFilterProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
