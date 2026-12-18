import React, { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  Menu,
  X,
  Sun,
  Moon,
  User,
  LogOut,
  ChevronDown,
  Shield,
  Calendar,
  ChefHat,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useCart } from '../features/menu/CartContext';
import { useAuth } from '../features/auth/AuthContext';
import { useTheme } from '../hooks/ThemeContext';
import { publicMenuService } from '../services/publicMenuService';
import { toMenuSlug } from '../pages/Menu/menuHelpers';
import NotificationBell from '../components/common/NotificationBell';
import SafeImage from '../components/common/SafeImage';

interface HeaderCategoryItem {
  id: string;
  name: string;
  description: string;
  slug: string;
  imageUrl?: string | null;
}

const getCategoryLoadErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Không thể tải danh mục thực đơn. Vui lòng thử lại.';
};

const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentRouteKey = `${location.pathname}${location.search}`;

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [userMenuPath, setUserMenuPath] = useState<string | null>(null);
  const [categoriesList, setCategoriesList] = useState<HeaderCategoryItem[]>([]);
  const [categoriesStatus, setCategoriesStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [hoveredCat, setHoveredCat] = useState<HeaderCategoryItem | null>(null);

  const isMobileMenuOpen = mobileMenuPath === currentRouteKey;
  const isUserMenuOpen = userMenuPath === currentRouteKey;

  const fetchCategories = useCallback(async () => {
    setCategoriesStatus('loading');
    setCategoriesError(null);
    try {
      const data = await publicMenuService.getCategories();
      const sorted = [...data]
        .filter((cat) => cat && cat.isActive !== false)
        .sort((a, b) => {
          const orderA = typeof a.order === 'number' ? a.order : 0;
          const orderB = typeof b.order === 'number' ? b.order : 0;
          return orderA - orderB;
        });

      const formatted: HeaderCategoryItem[] = sorted.map((cat) => {
        const slug = toMenuSlug(cat.name);
        return {
          id: cat.id,
          name: cat.name,
          description: typeof cat.description === 'string' ? cat.description : '',
          slug: slug ? slug : cat.id,
          imageUrl: cat.imageUrl,
        };
      });

      setCategoriesList(formatted);
      setHoveredCat(formatted.length > 0 ? formatted[0] : null);
      setCategoriesStatus('success');
    } catch (err: unknown) {
      setCategoriesList([]);
      setHoveredCat(null);
      setCategoriesError(getCategoryLoadErrorMessage(err));
      setCategoriesStatus('error');
    }
  }, []);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const { totalItems } = useCart();
  const { user, isAuthenticated, isCheckingAuth, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const darkHeroPages = ['/', '/menu', '/branches', '/reservation', '/about', '/contact', '/login', '/register'];
  const hasDarkHero = darkHeroPages.includes(location.pathname) || location.pathname.startsWith('/menu/');
  const isSolidHeader = isScrolled || !hasDarkHero;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCartClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isCheckingAuth && !isAuthenticated) {
      e.preventDefault();
      toast.error('Vui lòng đăng nhập để xem giỏ hàng', { id: 'cart-auth-required' });
      navigate('/login', { state: { from: { pathname: '/cart', search: '' } } });
    }
  };

  const navLinks = [
    { to: '/', label: 'Trang chủ' },
    { to: '/menu', label: 'Thực đơn' },
    { to: '/branches', label: 'Chi nhánh' },
    { to: '/reservation', label: 'Đặt bàn' },
    { to: '/about', label: 'Về chúng tôi' },
    { to: '/contact', label: 'Liên hệ' },
  ];

  const headerUserName = user?.fullName ? user.fullName : 'User';
  const headerUserAvatar = user?.avatar ? user.avatar : user?.avatarUrl;
  const fallbackHeaderAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(headerUserName)}&background=FF6B35&color=fff&bold=true`;
  const hasKitchenAccess = Boolean(user?.role && ['KITCHEN', 'STAFF', 'ADMIN'].includes(user.role));

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isSolidHeader ? 'bg-white/90 dark:bg-dark/90 backdrop-blur-lg shadow-lg' : 'bg-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <span
              className={`text-2xl font-bold font-[family-name:var(--font-heading)] ${
                isSolidHeader ? 'text-dark dark:text-white' : 'text-white'
              }`}
            >
              Food<span className="text-primary">Hub</span>
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => {
              if (link.to === '/menu') {
                return (
                  <div key={link.to} className="relative group py-2">
                    <NavLink
                      to={link.to}
                      className={({ isActive }) =>
                        `relative flex items-center gap-1 text-sm font-medium transition-colors duration-300 ${
                          isActive
                            ? 'text-primary'
                            : isSolidHeader
                              ? 'text-text-primary dark:text-white hover:text-primary'
                              : 'text-white/90 hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {link.label}
                          <ChevronDown size={14} className="opacity-70 group-hover:rotate-180 transition-transform" />
                          {isActive && (
                            <Motion.div
                              layoutId="activeNav"
                              className="absolute -bottom-2 left-0 right-0 h-0.5 bg-primary rounded-full"
                            />
                          )}
                        </>
                      )}
                    </NavLink>

                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-5 w-[480px] opacity-0 invisible translate-y-3 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-300 ease-out origin-top z-50">
                      <div
                        className={`rounded-2xl overflow-hidden shadow-[0_24px_48px_-8px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_48px_-8px_rgba(0,0,0,0.5)] ${
                          isSolidHeader
                            ? 'bg-white/95 dark:bg-[#16213E]/95 backdrop-blur-xl border border-black/5 dark:border-white/5'
                            : 'bg-dark/90 backdrop-blur-xl border border-white/10'
                        }`}
                      >
                        <div
                          className={`px-5 py-3 border-b text-[10px] font-bold uppercase tracking-widest ${
                            isSolidHeader
                              ? 'border-black/5 dark:border-white/5 text-text-light dark:text-white/30'
                              : 'border-white/10 text-white/30'
                          }`}
                        >
                          Danh mục
                        </div>

                        {categoriesStatus === 'loading' ? (
                          <div className="px-5 py-8 text-center">
                            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                            <p className={`text-xs ${isSolidHeader ? 'text-text-secondary dark:text-white/60' : 'text-white/70'}`}>
                              Đang tải danh mục...
                            </p>
                          </div>
                        ) : categoriesStatus === 'error' ? (
                          <div role="alert" className="px-5 py-6 text-center space-y-3">
                            <AlertCircle size={22} aria-hidden="true" className="mx-auto text-error" />
                            <p className={`text-xs leading-relaxed ${isSolidHeader ? 'text-text-primary dark:text-white/80' : 'text-white/85'}`}>
                              {categoriesError}
                            </p>
                            <button
                              type="button"
                              onClick={() => void fetchCategories()}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <RefreshCw size={12} aria-hidden="true" />
                              Thử lại
                            </button>
                          </div>
                        ) : categoriesList.length === 0 ? (
                          <div className="px-5 py-6 text-center space-y-2">
                            <p className={`text-xs ${isSolidHeader ? 'text-text-secondary dark:text-white/60' : 'text-white/70'}`}>
                              Chưa có danh mục món ăn nào.
                            </p>
                            <Link
                              to="/menu"
                              className="inline-block text-xs font-semibold text-primary hover:underline"
                            >
                              Xem toàn bộ thực đơn →
                            </Link>
                          </div>
                        ) : (
                          <div className="flex">
                            <div className="flex-1 py-2 max-h-80 overflow-y-auto">
                              {categoriesList.map((cat) => (
                                <Link
                                  key={cat.id}
                                  to={`/menu/${cat.slug}`}
                                  onMouseEnter={() => setHoveredCat(cat)}
                                  className={`group/item flex items-center justify-between px-5 py-2.5 transition-all duration-200 ${
                                    isSolidHeader
                                      ? 'hover:bg-primary/5 dark:hover:bg-primary/10'
                                      : 'hover:bg-white/8'
                                  }`}
                                >
                                  <div className="min-w-0 pr-2">
                                    <p
                                      className={`text-sm font-medium truncate transition-colors duration-200 ${
                                        isSolidHeader
                                          ? 'text-text-primary dark:text-white/80 group-hover/item:text-primary'
                                          : 'text-white/80 group-hover/item:text-white'
                                      }`}
                                    >
                                      {cat.name}
                                    </p>
                                    {cat.description && (
                                      <p className="text-xs text-text-light dark:text-white/40 mt-0.5 truncate">
                                        {cat.description}
                                      </p>
                                    )}
                                  </div>
                                  <span
                                    className={`text-xs opacity-0 -translate-x-2 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all duration-200 ${
                                      isSolidHeader ? 'text-primary' : 'text-white/60'
                                    }`}
                                  >
                                    →
                                  </span>
                                </Link>
                              ))}
                            </div>

                            {hoveredCat && (
                              <div
                                className={`w-44 shrink-0 border-l ${
                                  isSolidHeader ? 'border-black/5 dark:border-white/5' : 'border-white/10'
                                }`}
                              >
                                <div className="relative h-full min-h-[240px] overflow-hidden">
                                  <AnimatePresence mode="wait">
                                    <Motion.div
                                      key={hoveredCat.id}
                                      initial={{ opacity: 0, scale: 1.05 }}
                                      animate={{ opacity: 0.85, scale: 1 }}
                                      exit={{ opacity: 0, scale: 0.98 }}
                                      transition={{ duration: 0.25, ease: 'easeOut' }}
                                      className="absolute inset-0 w-full h-full"
                                    >
                                      <SafeImage
                                        src={hoveredCat.imageUrl}
                                        alt={hoveredCat.name}
                                        fallbackType="category"
                                        className="w-full h-full object-cover"
                                      />
                                    </Motion.div>
                                  </AnimatePresence>
                                  <div className="absolute inset-0 bg-gradient-to-t from-dark/85 via-dark/20 to-transparent" />
                                  <div className="absolute bottom-4 left-3 right-3">
                                    <AnimatePresence mode="wait">
                                      <Motion.div
                                        key={`${hoveredCat.id}-text`}
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        transition={{ duration: 0.2 }}
                                      >
                                        <p className="text-white text-xs font-semibold">{hoveredCat.name}</p>
                                      </Motion.div>
                                    </AnimatePresence>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `relative text-sm font-medium transition-colors duration-300 py-2 ${
                      isActive
                        ? 'text-primary'
                        : isSolidHeader
                          ? 'text-text-primary dark:text-white hover:text-primary'
                          : 'text-white/90 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {link.label}
                      {isActive && (
                        <Motion.div
                          layoutId="activeNav"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className={`p-2 rounded-full transition-all duration-300 hover:scale-110 ${
                isSolidHeader
                  ? 'text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
            </button>

            <Link
              to="/cart"
              onClick={handleCartClick}
              aria-label="Giỏ hàng"
              className={`relative p-2 rounded-full transition-all duration-300 hover:scale-110 ${
                isSolidHeader
                  ? 'text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <ShoppingCart size={20} />
              {isAuthenticated && totalItems > 0 && (
                <Motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center"
                >
                  {totalItems}
                </Motion.span>
              )}
            </Link>

            {isAuthenticated && <NotificationBell variant="customer" isSolidHeader={isSolidHeader} />}

            {isAuthenticated ? (
              <div className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => setUserMenuPath(isUserMenuOpen ? null : currentRouteKey)}
                  className={`flex items-center gap-2 p-1.5 rounded-full transition-all duration-300 ${
                    isSolidHeader
                      ? 'hover:bg-light-card dark:hover:bg-dark-card'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <SafeImage
                    src={headerUserAvatar}
                    fallbackSrc={fallbackHeaderAvatar}
                    fallbackType="avatar"
                    alt={headerUserName}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/50"
                  />
                  <ChevronDown size={16} className={isSolidHeader ? 'text-text-primary dark:text-white' : 'text-white'} />
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <Motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-52 bg-white dark:bg-dark-surface rounded-xl shadow-xl border border-light-border dark:border-dark-border overflow-hidden"
                    >
                      <Link to="/profile" className="flex items-center gap-2 px-4 py-3 text-sm text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                        <User size={16} /> Tài khoản
                      </Link>
                      <Link to="/profile?tab=reservations" className="flex items-center gap-2 px-4 py-3 text-sm text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                        <Calendar size={16} /> Lịch sử đặt bàn
                      </Link>
                      {user?.role === 'ADMIN' && (
                        <Link to="/admin" className="flex items-center gap-2 px-4 py-3 text-sm text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                          <Shield size={16} /> Trang quản trị
                        </Link>
                      )}
                      {user?.role === 'STAFF' && (
                        <Link to="/staff" className="flex items-center gap-2 px-4 py-3 text-sm text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                          <Shield size={16} /> Cổng nhân viên
                        </Link>
                      )}
                      {hasKitchenAccess && (
                        <Link to="/kitchen" className="flex items-center gap-2 px-4 py-3 text-sm text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                          <ChefHat size={16} /> Màn hình Bếp
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => void logout()}
                        className="flex items-center gap-2 w-full px-4 py-3 text-sm text-error hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <LogOut size={16} /> Đăng xuất
                      </button>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden lg:flex items-center gap-2 px-5 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-full transition-all duration-300 hover:scale-105 hover:shadow-glow"
              >
                <User size={16} /> Đăng nhập
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuPath(isMobileMenuOpen ? null : currentRouteKey)}
              aria-label={isMobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={isMobileMenuOpen}
              className={`lg:hidden p-2 rounded-full transition-all duration-300 ${
                isSolidHeader ? 'text-text-primary dark:text-white' : 'text-white'
              }`}
            >
              {isMobileMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <Motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white dark:bg-dark-surface rounded-2xl mt-2 mb-4 shadow-xl border border-light-border dark:border-dark-border overflow-hidden"
            >
              <div className="py-4 px-4 space-y-1">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `block px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                <hr className="my-3 border-light-border dark:border-dark-border" />
                {isAuthenticated ? (
                  <>
                    <Link to="/profile" className="block px-4 py-3 rounded-xl text-sm font-medium text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                      Tài khoản
                    </Link>
                    <Link to="/profile?tab=reservations" className="block px-4 py-3 rounded-xl text-sm font-medium text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                      Lịch sử đặt bàn
                    </Link>
                    {user?.role === 'ADMIN' && (
                      <Link to="/admin" className="block px-4 py-3 rounded-xl text-sm font-medium text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                        Trang quản trị
                      </Link>
                    )}
                    {user?.role === 'STAFF' && (
                      <Link to="/staff" className="block px-4 py-3 rounded-xl text-sm font-medium text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                        Cổng nhân viên
                      </Link>
                    )}
                    {hasKitchenAccess && (
                      <Link to="/kitchen" className="block px-4 py-3 rounded-xl text-sm font-medium text-text-primary dark:text-white hover:bg-light-card dark:hover:bg-dark-card transition-colors">
                        Màn hình Bếp
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void logout()}
                      className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-error hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="block text-center px-4 py-3 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    Đăng nhập
                  </Link>
                )}
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
};

export default Header;
