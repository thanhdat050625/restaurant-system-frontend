import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Clock,
  CalendarCheck,
  ShoppingBag,
  AlertCircle,
  RefreshCw,
  UtensilsCrossed,
  Sparkles,
} from 'lucide-react';
import PageWrapper from '../../layouts/PageWrapper';
import SafeImage from '../../components/common/SafeImage';
import Modal from '../../components/ui/Modal';
import { publicMenuService } from '../../services/publicMenuService';
import { toMenuSlug } from '../Menu/menuHelpers';
import { useCart } from '../../features/menu/CartContext';
import { formatPrice } from '../../utils/helpers';
import { MenuCategory } from '../../types/menuCategory.type';
import { MenuItem } from '../../types/menuItem.type';

const FEATURED_HOME_LIMIT = 6;
const CATEGORY_SKELETON_COUNT = 4;
const DISH_SKELETON_COUNT = 6;

interface HomeMenuItem extends MenuItem {
  numericPrice: number;
  numericOriginalPrice: number | null;
}

interface AsyncListState<T> {
  status: 'loading' | 'success' | 'error';
  items: T[];
  error: string | null;
}

const extractLoadError = (error: unknown, fallbackMessage: string): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
};

const parseOptionalPrice = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

const SectionErrorAlert: React.FC<{ message: string | null; onRetry: () => void }> = ({
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="p-8 text-center rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 space-y-3"
  >
    <AlertCircle size={32} aria-hidden="true" className="mx-auto text-red-500" />
    <p className="text-sm font-semibold text-red-700 dark:text-red-300">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors cursor-pointer"
    >
      <RefreshCw size={15} aria-hidden="true" />
      Thử lại
    </button>
  </div>
);

const Home: React.FC = () => {
  const [categoriesState, setCategoriesState] = useState<AsyncListState<MenuCategory>>({
    status: 'loading',
    items: [],
    error: null,
  });
  const [menuState, setMenuState] = useState<AsyncListState<HomeMenuItem>>({
    status: 'loading',
    items: [],
    error: null,
  });
  const [selectedItem, setSelectedItem] = useState<HomeMenuItem | null>(null);
  const { addItem } = useCart();

  const loadCategories = useCallback(async () => {
    setCategoriesState({ status: 'loading', items: [], error: null });
    try {
      const data = await publicMenuService.getCategories();
      const activeSorted = [...data]
        .filter((cat) => cat && cat.isActive !== false)
        .sort((a, b) => {
          const orderA = typeof a.order === 'number' ? a.order : 0;
          const orderB = typeof b.order === 'number' ? b.order : 0;
          return orderA - orderB;
        });

      setCategoriesState({ status: 'success', items: activeSorted, error: null });
    } catch (err: unknown) {
      setCategoriesState({
        status: 'error',
        items: [],
        error: extractLoadError(err, 'Không thể tải danh mục món ăn. Vui lòng thử lại.'),
      });
    }
  }, []);

  const loadMenuItems = useCallback(async () => {
    setMenuState({ status: 'loading', items: [], error: null });
    try {
      const data = await publicMenuService.getMenuItems({ limit: 100 });
      const activeItems: HomeMenuItem[] = data.flatMap((item) => {
        if (!item || item.isActive === false) return [];
        const price = parseOptionalPrice(item.price);
        // Món chưa có giá hợp lệ thì không được bán trên trang chủ
        if (price === null) return [];

        const originalPrice = parseOptionalPrice(item.originalPrice);
        return [{
          ...item,
          numericPrice: price,
          numericOriginalPrice: originalPrice !== null && originalPrice > price ? originalPrice : null,
        }];
      });

      setMenuState({ status: 'success', items: activeItems, error: null });
    } catch (err: unknown) {
      setMenuState({
        status: 'error',
        items: [],
        error: extractLoadError(err, 'Không thể tải thực đơn nổi bật. Vui lòng thử lại.'),
      });
    }
  }, []);

  useEffect(() => {
    void loadCategories();
    void loadMenuItems();
  }, [loadCategories, loadMenuItems]);

  const itemCountByCategory = useMemo(() => {
    if (menuState.status !== 'success') {
      return null;
    }
    const counts = new Map<string, number>();
    for (const item of menuState.items) {
      const current = counts.get(item.categoryId);
      counts.set(item.categoryId, current ? current + 1 : 1);
    }
    return counts;
  }, [menuState.status, menuState.items]);

  const featuredItems = useMemo(() => {
    if (menuState.items.length === 0) {
      return [];
    }
    return [...menuState.items]
      .sort((a, b) => {
        if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
          return a.isFeatured ? -1 : 1;
        }
        return a.name.localeCompare(b.name, 'vi');
      })
      .slice(0, FEATURED_HOME_LIMIT);
  }, [menuState.items]);

  const handleAddToCart = (item: HomeMenuItem) => {
    const added = addItem({
      id: item.id,
      name: item.name,
      price: item.numericPrice,
      image: typeof item.imageUrl === 'string' ? item.imageUrl : '',
      imageUrl: item.imageUrl,
      selectedOption: null,
      selectedOptionPrice: 0,
    });
    if (added) {
      toast.success(`Đã thêm "${item.name}" vào giỏ hàng`);
      setSelectedItem(null);
    }
  };

  return (
    <PageWrapper>
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=75"
            srcSet="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=640&q=70 640w, https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=75 1200w, https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1920&q=80 1920w"
            sizes="100vw"
            fetchPriority="high"
            decoding="async"
            alt="Không gian nhà hàng FoodHub"
            fallbackType="cover"
            hideOnError
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-dark/90 via-dark/70 to-dark/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-dark/60 to-transparent" />
        </div>

        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div
          className="absolute bottom-20 left-10 w-56 h-56 bg-accent/20 rounded-full blur-3xl animate-float"
          style={{ animationDelay: '1.5s' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
          <div className="max-w-2xl">
            <Motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 backdrop-blur-sm text-primary-light text-sm font-medium rounded-full border border-primary/30 mb-6">
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                Nhà hàng đang mở cửa
              </span>
            </Motion.div>

            <Motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-7xl font-bold text-white leading-tight mb-6 font-[family-name:var(--font-heading)]"
            >
              Hương Vị <span className="gradient-text">Đỉnh Cao</span>
              <br />
              Tại FoodHub
            </Motion.h1>

            <Motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-lg text-white/80 mb-8 max-w-lg leading-relaxed"
            >
              Đặt món mang về hoặc đặt bàn trước tại nhà hàng. Trải nghiệm ẩm thực hoàn hảo chỉ với vài cú click.
            </Motion.p>

            <Motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Link
                to="/menu"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary hover:bg-primary-dark text-white text-base font-semibold rounded-full transition-all duration-300 hover:scale-105 hover:shadow-glow group"
              >
                <ShoppingBag size={20} aria-hidden="true" />
                Đặt Món Ngay
                <ArrowRight size={18} aria-hidden="true" className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/reservation"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-base font-semibold rounded-full border border-white/30 transition-all duration-300 hover:scale-105"
              >
                <CalendarCheck size={20} aria-hidden="true" />
                Đặt Bàn
              </Link>
            </Motion.div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-gray-50 dark:bg-dark overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white font-[family-name:var(--font-heading)] mb-4">
              Cách <span className="text-orange-700 dark:text-primary-light">Hoạt Động</span>
            </h2>
            <p className="text-base sm:text-lg font-medium text-gray-700 dark:text-gray-200 max-w-xl mx-auto">
              Đặt món hoặc đặt bàn chỉ với 3 bước đơn giản
            </p>
          </Motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl overflow-hidden border border-gray-300 dark:border-slate-700 shadow-card divide-y md:divide-y-0 md:divide-x divide-gray-300 dark:divide-slate-700">
            {[
              { num: '01', title: 'Chọn Món', desc: 'Duyệt thực đơn đa dạng và chọn món yêu thích của bạn theo từng chi nhánh.' },
              { num: '02', title: 'Đặt Hàng', desc: 'Xác nhận đơn mang về hoặc đặt bàn trước tại chi nhánh gần bạn nhất.' },
              { num: '03', title: 'Thưởng Thức', desc: 'Nhận món nóng hổi tại quầy hoặc đến nhà hàng tận hưởng không gian ẩm thực tuyệt vời.' },
            ].map((step, i) => (
              <Motion.div
                key={step.num}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ delay: i * 0.15 }}
                className="relative px-8 sm:px-10 py-10 sm:py-12 bg-white dark:bg-dark-surface group hover:bg-orange-50/70 dark:hover:bg-dark-card transition-colors duration-300"
              >
                <p className="text-6xl sm:text-7xl font-bold leading-none text-orange-700 dark:text-primary-light font-[family-name:var(--font-heading)] mb-4 transition-transform duration-300 group-hover:translate-x-1 select-none">
                  {step.num}
                </p>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3 font-[family-name:var(--font-heading)]">
                  {step.title}
                </h3>
                <p className="text-gray-700 dark:text-gray-200 text-sm sm:text-base leading-relaxed">{step.desc}</p>
              </Motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white dark:bg-dark-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center justify-between mb-10"
          >
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-text-primary dark:text-white font-[family-name:var(--font-heading)] mb-2">
                Khám Phá <span className="text-primary">Danh Mục</span>
              </h2>
              <p className="text-text-secondary dark:text-text-light">Đa dạng hương vị từ Á đến Âu</p>
            </div>
            <Link
              to="/menu"
              className="hidden sm:inline-flex items-center gap-2 text-primary hover:text-primary-dark font-semibold transition-colors group"
            >
              Xem tất cả
              <ArrowRight size={18} aria-hidden="true" className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </Motion.div>

          {(() => {
            if (categoriesState.status === 'loading') {
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" aria-busy="true">
                  {Array.from({ length: CATEGORY_SKELETON_COUNT }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-[4/3] rounded-2xl bg-gray-200 dark:bg-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              );
            }
            if (categoriesState.status === 'error') {
              return (
                <SectionErrorAlert
                  message={categoriesState.error}
                  onRetry={() => void loadCategories()}
                />
              );
            }
            if (categoriesState.items.length === 0) {
              return (
                <div className="p-10 text-center rounded-2xl bg-gray-50 dark:bg-dark-card border border-dashed border-gray-300 dark:border-slate-700 space-y-3">
                  <UtensilsCrossed size={32} aria-hidden="true" className="mx-auto text-gray-400" />
                  <p className="text-base font-semibold text-text-primary dark:text-white">
                    Hiện chưa có danh mục món ăn nào
                  </p>
                  <p className="text-sm text-text-secondary dark:text-text-light">
                    Thực đơn đang được nhà hàng cập nhật. Vui lòng quay lại sau.
                  </p>
                </div>
              );
            }
            return (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {categoriesState.items.map((cat, i) => {
                  const slug = toMenuSlug(cat.name);
                  const targetSlug = slug ? slug : cat.id;
                  let count: number | null = null;
                  if (itemCountByCategory !== null) {
                    const rawCount = itemCountByCategory.get(cat.id);
                    count = rawCount === undefined ? 0 : rawCount;
                  }

                  return (
                    <Motion.div
                      key={cat.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.06 }}
                    >
                      <Link
                        to={`/menu/${targetSlug}`}
                        className="group relative block aspect-[4/3] rounded-2xl overflow-hidden"
                      >
                        <SafeImage
                          src={cat.imageUrl}
                          alt={cat.name}
                          fallbackType="category"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-dark/75 via-dark/20 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-white font-semibold text-sm leading-tight">{cat.name}</p>
                          {count !== null && (
                            <p className="text-white/75 text-xs mt-0.5">{count} món</p>
                          )}
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
                      </Link>
                    </Motion.div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </section>

      <section className="py-20 bg-light dark:bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center justify-between mb-10"
          >
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-text-primary dark:text-white font-[family-name:var(--font-heading)] mb-2">
                Thực Đơn <span className="text-secondary">Đặc Sắc</span>
              </h2>
              <p className="text-text-secondary dark:text-text-light">
                Những món ăn được yêu thích và phục vụ tươi mỗi ngày tại FoodHub
              </p>
            </div>
            <Link
              to="/menu"
              className="hidden sm:inline-flex items-center gap-2 text-secondary hover:text-secondary-dark font-semibold transition-colors group"
            >
              Xem thực đơn
              <ArrowRight size={18} aria-hidden="true" className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </Motion.div>

          {(() => {
            if (menuState.status === 'loading') {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
                  {Array.from({ length: DISH_SKELETON_COUNT }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl overflow-hidden bg-white dark:bg-dark-surface border border-light-border dark:border-dark-border"
                    >
                      <div className="h-48 bg-gray-200 dark:bg-slate-800 animate-pulse" />
                      <div className="p-5 space-y-3">
                        <div className="h-5 w-2/3 bg-gray-200 dark:bg-slate-800 rounded animate-pulse" />
                        <div className="h-4 w-full bg-gray-200 dark:bg-slate-800 rounded animate-pulse" />
                        <div className="h-8 w-1/2 bg-gray-200 dark:bg-slate-800 rounded animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              );
            }
            if (menuState.status === 'error') {
              return (
                <SectionErrorAlert
                  message={menuState.error}
                  onRetry={() => void loadMenuItems()}
                />
              );
            }
            if (featuredItems.length === 0) {
              return (
                <div className="p-12 text-center rounded-2xl bg-white dark:bg-dark-surface border border-dashed border-gray-300 dark:border-slate-700 space-y-3">
                  <UtensilsCrossed size={36} aria-hidden="true" className="mx-auto text-gray-400" />
                  <p className="text-base font-semibold text-text-primary dark:text-white">
                    Hiện chưa có món ăn nào trong thực đơn
                  </p>
                  <p className="text-sm text-text-secondary dark:text-text-light">
                    Vui lòng xem danh sách chi nhánh hoặc quay lại sau khi thực đơn được cập nhật.
                  </p>
                  <Link
                    to="/branches"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors"
                  >
                    Xem chi nhánh
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              );
            }
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredItems.map((item, i) => {
                  const discountPct = item.numericOriginalPrice
                    ? Math.round((1 - item.numericPrice / item.numericOriginalPrice) * 100)
                    : 0;

                  return (
                    <Motion.article
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08 }}
                      className="group bg-white dark:bg-dark-surface rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 border border-light-border dark:border-dark-border flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="relative h-52 w-full overflow-hidden text-left cursor-pointer"
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackType="dish"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          {item.isFeatured && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-white text-xs font-bold rounded-full shadow-xs">
                              <Sparkles size={12} aria-hidden="true" />
                              Nổi bật
                            </span>
                          )}
                          {discountPct > 0 && (
                            <span className="px-2.5 py-1 bg-secondary text-white text-xs font-bold rounded-full shadow-xs">
                              -{discountPct}%
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            {item.category?.name && (
                              <span className="text-xs font-semibold text-primary">
                                {item.category.name}
                              </span>
                            )}
                            {typeof item.preparationTime === 'number' && item.preparationTime > 0 && (
                              <span className="inline-flex items-center gap-1 text-xs text-text-light">
                                <Clock size={12} aria-hidden="true" />
                                {item.preparationTime} phút
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-text-primary dark:text-white group-hover:text-primary transition-colors line-clamp-1">
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="text-sm text-text-secondary dark:text-text-light mt-1.5 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-light-border dark:border-dark-border">
                          <div>
                            {item.numericOriginalPrice !== null && (
                              <p className="text-xs text-text-light line-through">
                                {formatPrice(item.numericOriginalPrice)}
                              </p>
                            )}
                            <p className="text-lg font-bold text-primary">
                              {formatPrice(item.numericPrice)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="px-4 py-2 rounded-full bg-primary/10 hover:bg-primary text-primary hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                          >
                            Xem chi tiết
                          </button>
                        </div>
                      </div>
                    </Motion.article>
                  );
                })}
              </div>
            );
          })()}

          <div className="text-center mt-10 sm:hidden">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-6 py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-full transition-all hover:scale-105"
            >
              Xem toàn bộ thực đơn <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <Modal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name}
        size="md"
      >
        {selectedItem && (
          <div>
            <SafeImage
              src={selectedItem.imageUrl}
              alt={selectedItem.name}
              fallbackType="dish"
              className="w-full h-56 object-cover rounded-xl mb-4"
            />
            {selectedItem.description && (
              <p className="text-text-secondary dark:text-text-light text-sm mb-4 leading-relaxed">
                {selectedItem.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 mb-4 text-sm text-text-light">
              {selectedItem.category?.name && (
                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  {selectedItem.category.name}
                </span>
              )}
              {typeof selectedItem.preparationTime === 'number' && selectedItem.preparationTime > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} aria-hidden="true" />
                  {selectedItem.preparationTime} phút
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-light-border dark:border-dark-border">
              <div>
                {selectedItem.numericOriginalPrice !== null && (
                  <span className="text-text-light line-through text-sm mr-2">
                    {formatPrice(selectedItem.numericOriginalPrice)}
                  </span>
                )}
                <span className="text-2xl font-bold text-primary">
                  {formatPrice(selectedItem.numericPrice)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/menu"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2.5 rounded-full border border-light-border dark:border-dark-border text-sm font-semibold text-text-primary dark:text-white hover:border-primary hover:text-primary transition-colors"
                >
                  Xem thực đơn
                </Link>
                <button
                  type="button"
                  onClick={() => handleAddToCart(selectedItem)}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white font-semibold rounded-full transition-all hover:scale-105 hover:shadow-glow cursor-pointer"
                >
                  Thêm vào giỏ
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
};

export default Home;
