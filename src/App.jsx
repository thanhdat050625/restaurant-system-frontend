import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from './features/menu/CartContext';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { KitchenFilterProvider } from './features/kitchen/KitchenFilterContext';
import { NotificationProvider } from './features/notifications/NotificationContext';
import { ThemeProvider } from './hooks/ThemeContext';
import Header from './layouts/Header';
import Footer from './layouts/Footer';
import ScrollToTop from './components/common/ScrollToTop';
import PageLoader from './components/common/PageLoader';
import OfflineBanner from './components/common/OfflineBanner';

import Home from './pages/Home/Home';
import ProtectedRoute from './components/common/ProtectedRoute';
import KitchenRoute from './components/common/KitchenRoute';
import StaffRoute from './components/common/StaffRoute';
import AdminRoute from './components/common/AdminRoute';

const loadPortalLayoutSelector = () => import('./components/common/PortalLayoutSelector');
const loadMenu = () => import('./pages/Menu/Menu');
const loadCart = () => import('./pages/Cart/Cart');
const loadCheckout = () => import('./pages/Checkout/Checkout');
const loadReservation = () => import('./pages/Reservation/Reservation');
const loadBranchesPage = () => import('./pages/Branches/BranchesPage');
const loadLogin = () => import('./pages/Auth/Login');
const loadRegister = () => import('./pages/Auth/Register');
const loadForgotPassword = () => import('./pages/Auth/ForgotPassword');
const loadProfile = () => import('./pages/Profile/Profile');
const loadOrderTracking = () => import('./pages/OrderTracking/OrderTracking');
const loadPaymentResult = () => import('./pages/Payment/PaymentResult');
const loadAbout = () => import('./pages/About/About');
const loadContact = () => import('./pages/Contact/Contact');
const loadTableOrderPage = () => import('./pages/DineIn/TableOrderPage');
const loadKitchenDashboard = () => import('./pages/Kitchen/KitchenDashboard');
const loadStaffReservations = () =>
  import('./pages/Staff/StaffReservations').then((mod) => ({ default: mod.StaffReservations }));
const loadStaffOperatingHours = () => import('./pages/Staff/StaffOperatingHours');
const loadStaffTableTurnover = () => import('./pages/Staff/StaffTableTurnover');
const loadStaffPickupOrders = () => import('./pages/Staff/StaffPickupOrders');
const loadDashboard = () => import('./pages/Admin/Dashboard/Dashboard');

const PortalLayoutSelector = lazy(loadPortalLayoutSelector);

const Menu = lazy(loadMenu);
const Cart = lazy(loadCart);
const Checkout = lazy(loadCheckout);
const Reservation = lazy(loadReservation);
const BranchesPage = lazy(loadBranchesPage);
const Login = lazy(loadLogin);
const Register = lazy(loadRegister);
const ForgotPassword = lazy(loadForgotPassword);
const Profile = lazy(loadProfile);
const OrderTracking = lazy(loadOrderTracking);
const PaymentResult = lazy(loadPaymentResult);
const About = lazy(loadAbout);
const Contact = lazy(loadContact);
const TableOrderPage = lazy(loadTableOrderPage);

// Kitchen lazy routes
const KitchenDashboard = lazy(loadKitchenDashboard);

// Staff lazy routes
const StaffReservations = lazy(loadStaffReservations);
const StaffOperatingHours = lazy(loadStaffOperatingHours);
const StaffTableTurnover = lazy(loadStaffTableTurnover);
const StaffPickupOrders = lazy(loadStaffPickupOrders);

// Admin lazy routes
const Dashboard = lazy(loadDashboard);
const Branches = lazy(() => import('./pages/Admin/Branches/Branches'));
const Staff = lazy(() => import('./pages/Admin/Staff/Staff'));
const TableTypes = lazy(() => import('./pages/Admin/TableTypes/TableTypes'));
const Tables = lazy(() => import('./pages/Admin/Tables/Tables'));
const MenuCategories = lazy(() => import('./pages/Admin/MenuCategories/MenuCategories'));
const MenuItems = lazy(() => import('./pages/Admin/MenuItems/MenuItems'));
const BranchMenu = lazy(() => import('./pages/Admin/BranchMenu/BranchMenu'));
const BranchOperatingHours = lazy(() => import('./pages/Admin/BranchOperatingHours/BranchOperatingHours'));
const AdminPickupOrders = lazy(() => import('./pages/Admin/PickupOrders/AdminPickupOrders'));
const AdminReviews = lazy(() => import('./pages/Admin/Reviews/AdminReviews'));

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

  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/menu')) void loadMenu();
    else if (path.startsWith('/branches')) void loadBranchesPage();
    else if (path.startsWith('/reservation')) void loadReservation();
    else if (path.startsWith('/profile')) void loadProfile();
    else if (path.startsWith('/admin')) {
      void loadPortalLayoutSelector();
      if (path === '/admin' || path === '/admin/') void loadDashboard();
    } else if (path.startsWith('/staff')) {
      void loadPortalLayoutSelector();
      void loadStaffReservations();
    } else if (path.startsWith('/kitchen')) {
      void loadPortalLayoutSelector();
      void loadKitchenDashboard();
    }
  }, [location.pathname]);

  useEffect(() => {
    // Tải trước nhẹ các trang khách truy cập nhiều khi trình duyệt rảnh để chuyển trang mượt hơn
    const timer = window.setTimeout(() => {
      void loadMenu();
      void loadBranchesPage();
      void loadReservation();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <ScrollToTop />
      {showLayout && <Header />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
            <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/menu/:categorySlug" element={<Menu />} />
          <Route path="/branches" element={<BranchesPage />} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/reservation" element={<ProtectedRoute><Reservation /></ProtectedRoute>} />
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
              <Route path="reviews" element={<AdminReviews />} />
            </Route>
          </Route>
          </Routes>
        </Suspense>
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
                <OfflineBanner />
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
