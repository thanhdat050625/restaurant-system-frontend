import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Layers,
  LayoutGrid,
  MapPin,
  RotateCcw,
  Search,
  Store,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageWrapper from '../../layouts/PageWrapper';
import PageLoader from '../../components/common/PageLoader';
import MenuCard from '../../components/common/MenuCard';
import Select from '../../components/ui/Select';
import ConfirmModal from '../../components/ui/ConfirmModal';
import MenuDetailModal from './components/MenuDetailModal';
import { useAuth } from '../../features/auth/AuthContext';
import { useCart } from '../../features/menu/CartContext';
import { branchService } from '../../services/admin/branchService';
import { publicMenuService } from '../../services/publicMenuService';
import {
  MENU_BRANCH_STORAGE_KEY,
  extractBranchList,
  formatBranchAddress,
  normalizeBranchMenuItem,
  toMenuSlug,
} from './menuHelpers';

const ParallaxMenu = lazy(() => import('./components/ParallaxMenu'));

const readSavedBranchId = () => {
  try {
    return localStorage.getItem(MENU_BRANCH_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

const Menu = () => {
  const { categorySlug } = useParams();
  const categoryParam = categorySlug || 'all';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlBranchId = searchParams.get('branchId') || '';
  const viewMode = searchParams.get('view') === 'grid' ? 'grid' : 'parallax';

  const { isAuthenticated } = useAuth();
  const {
    items: cartItems,
    branchId: cartBranchId,
    branchName: cartBranchName,
    totalItems: cartTotalItems,
    addItem,
    replaceCartWithItem,
  } = useCart();

  const [savedBranchId, setSavedBranchId] = useState(readSavedBranchId);
  const [initialState, setInitialState] = useState({
    loaded: false,
    error: false,
    branches: [],
    categories: [],
  });
  const [initialRetryCount, setInitialRetryCount] = useState(0);

  const [menuFetchState, setMenuFetchState] = useState({
    branchId: '',
    errorBranchId: '',
    items: [],
  });
  const [menuRetryCount, setMenuRetryCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [addingItemId, setAddingItemId] = useState(null);
  const [pendingBranchItem, setPendingBranchItem] = useState(null);
  const addingTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (addingTimerRef.current) clearTimeout(addingTimerRef.current);
    };
  }, []);

  // Tải danh sách chi nhánh đang hoạt động và danh mục món ăn
  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      branchService.getBranches({ status: 'ACTIVE', limit: 100 }),
      publicMenuService.getCategories(),
    ])
      .then(([branchesRes, categoriesList]) => {
        if (isCancelled) return;
        const activeBranches = extractBranchList(branchesRes).filter(
          (branch) => branch.status === 'ACTIVE',
        );
        const sortedCategories = [...categoriesList].sort(
          (a, b) => (a.order ?? 0) - (b.order ?? 0),
        );
        setInitialState({
          loaded: true,
          error: false,
          branches: activeBranches,
          categories: sortedCategories,
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setInitialState({
          loaded: true,
          error: true,
          branches: [],
          categories: [],
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [initialRetryCount]);

  const activeBranches = initialState.branches;

  const selectedBranch = useMemo(() => {
    if (activeBranches.length === 0) return null;
    if (urlBranchId) {
      const matchedUrl = activeBranches.find((b) => b.id === urlBranchId);
      if (matchedUrl) return matchedUrl;
    }
    if (savedBranchId) {
      const matchedSaved = activeBranches.find((b) => b.id === savedBranchId);
      if (matchedSaved) return matchedSaved;
    }
    return activeBranches[0];
  }, [activeBranches, urlBranchId, savedBranchId]);

  const selectedBranchId = selectedBranch?.id || '';
  const selectedBranchName = selectedBranch?.name || '';
  const selectedBranchAddress = formatBranchAddress(selectedBranch);

  // Tải thực đơn công khai theo chi nhánh đang chọn
  useEffect(() => {
    if (!selectedBranchId) return undefined;
    let isCancelled = false;

    publicMenuService
      .getPublicBranchMenu(selectedBranchId, { limit: 100 })
      .then((result) => {
        if (isCancelled) return;
        const branchTitle = result.branch?.name || selectedBranchName;
        const normalizedItems = result.items
          .map((entry) => normalizeBranchMenuItem(entry, branchTitle))
          .filter(Boolean);

        setMenuFetchState({
          branchId: selectedBranchId,
          errorBranchId: '',
          items: normalizedItems,
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setMenuFetchState({
          branchId: '',
          errorBranchId: selectedBranchId,
          items: [],
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedBranchId, selectedBranchName, menuRetryCount]);

  const isLoadingBranches = !initialState.loaded;
  const isLoadingMenu = Boolean(selectedBranchId)
    && menuFetchState.branchId !== selectedBranchId
    && menuFetchState.errorBranchId !== selectedBranchId;
  const isLoading = isLoadingBranches || isLoadingMenu;
  const hasMenuError = initialState.error
    || (Boolean(selectedBranchId) && menuFetchState.errorBranchId === selectedBranchId);

  const branchItems = useMemo(
    () => (menuFetchState.branchId === selectedBranchId ? menuFetchState.items : []),
    [menuFetchState, selectedBranchId],
  );

  // Tổng hợp danh mục kèm số lượng món tại chi nhánh hiện tại
  const categoryOptions = useMemo(() => {
    const counts = new Map();
    const fallbackCategories = new Map();

    for (const item of branchItems) {
      if (item.category?.id) {
        counts.set(item.category.id, (counts.get(item.category.id) || 0) + 1);
        if (!fallbackCategories.has(item.category.id)) {
          fallbackCategories.set(item.category.id, item.category);
        }
      }
    }

    const baseCategories = initialState.categories.length > 0
      ? initialState.categories
      : Array.from(fallbackCategories.values()).sort(
          (a, b) => (a.order ?? 0) - (b.order ?? 0),
        );

    return baseCategories.map((cat) => ({
      ...cat,
      slug: toMenuSlug(cat.name) || cat.id,
      count: counts.get(cat.id) || 0,
    }));
  }, [branchItems, initialState.categories]);

  const activeCategory = useMemo(() => {
    if (categoryParam === 'all') return null;
    return categoryOptions.find(
      (cat) => cat.id === categoryParam || cat.slug === categoryParam,
    ) || null;
  }, [categoryOptions, categoryParam]);

  const filteredItems = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();

    const filtered = branchItems.filter((item) => {
      if (activeCategory && item.categoryId !== activeCategory.id) {
        return false;
      }
      if (onlyAvailable && !item.isAvailable) {
        return false;
      }
      if (term) {
        const nameMatch = item.name.toLowerCase().includes(term);
        const descMatch = item.description.toLowerCase().includes(term);
        const catMatch = (item.category?.name || '').toLowerCase().includes(term);
        if (!nameMatch && !descMatch && !catMatch) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
      const orderA = a.category?.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.category?.order ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [branchItems, activeCategory, onlyAvailable, searchQuery]);

  const activeFilterKey = `${selectedBranchId}|${categoryParam}|${searchQuery}|${onlyAvailable}`;

  const handleBranchChange = (nextBranchId) => {
    if (!nextBranchId || nextBranchId === selectedBranchId) return;
    setDetailItem(null);
    setSavedBranchId(nextBranchId);
    try {
      localStorage.setItem(MENU_BRANCH_STORAGE_KEY, nextBranchId);
    } catch {
      // Bỏ qua khi trình duyệt chặn localStorage
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('branchId', nextBranchId);
    setSearchParams(nextParams);
  };

  const handleCategorySelect = (slug) => {
    setDetailItem(null);
    const nextParams = new URLSearchParams(searchParams);
    if (selectedBranchId && !nextParams.get('branchId')) {
      nextParams.set('branchId', selectedBranchId);
    }
    const queryString = nextParams.toString();
    const targetPath = slug === 'all' ? '/menu' : `/menu/${slug}`;
    navigate(queryString ? `${targetPath}?${queryString}` : targetPath);
  };

  const handleViewModeChange = (mode) => {
    const nextParams = new URLSearchParams(searchParams);
    if (mode === 'grid') {
      nextParams.set('view', 'grid');
    } else {
      nextParams.delete('view');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleRetry = () => {
    if (initialState.error) {
      setInitialState((prev) => ({ ...prev, loaded: false, error: false }));
      setInitialRetryCount((c) => c + 1);
      return;
    }
    setMenuFetchState((prev) => ({ ...prev, errorBranchId: '' }));
    setMenuRetryCount((c) => c + 1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setOnlyAvailable(false);
    if (categoryParam !== 'all') {
      handleCategorySelect('all');
    }
  };

  const markAddingFeedback = (itemId) => {
    setAddingItemId(itemId);
    if (addingTimerRef.current) clearTimeout(addingTimerRef.current);
    addingTimerRef.current = setTimeout(() => setAddingItemId(null), 800);
  };

  const handleAddNormalizedItem = (item, selectedOptionIndex = null, quantity = 1) => {
    if (!item.isAvailable) {
      toast.error('Món ăn này hiện tạm hết tại chi nhánh.');
      return false;
    }

    const options = Array.isArray(item.options) ? item.options : [];
    const chosenOption = selectedOptionIndex !== null && options[selectedOptionIndex]
      ? options[selectedOptionIndex]
      : null;

    const payload = {
      ...item,
      branchId: selectedBranchId,
      branchName: selectedBranchName,
      quantity,
      selectedOption: chosenOption ? chosenOption.name : null,
      selectedOptionPrice: chosenOption ? Number(chosenOption.priceAdd) || 0 : 0,
    };

    if (isAuthenticated && cartItems.length > 0 && cartBranchId && cartBranchId !== selectedBranchId) {
      setPendingBranchItem(payload);
      return false;
    }

    const added = addItem(payload);
    if (added) {
      markAddingFeedback(item.id);
      toast.success(`Đã thêm "${item.name}" vào giỏ hàng`);
    }
    return added;
  };

  const handleConfirmBranchReplace = () => {
    if (!pendingBranchItem) return;
    const itemToAdd = pendingBranchItem;
    const added = replaceCartWithItem(itemToAdd);
    setPendingBranchItem(null);
    if (added) {
      markAddingFeedback(itemToAdd.id);
      toast.success(`Đã chuyển giỏ hàng sang ${itemToAdd.branchName} và thêm "${itemToAdd.name}"`);
    }
  };

  const branchSelectOptions = useMemo(
    () =>
      activeBranches.map((branch) => ({
        value: branch.id,
        label: branch.name,
        description: formatBranchAddress(branch),
      })),
    [activeBranches],
  );

  return (
    <PageWrapper className="bg-light dark:bg-dark min-h-screen">
      <section className="pt-20 sm:pt-24 pb-12 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Thanh điều khiển chi nhánh, bộ lọc và chế độ hiển thị */}
          <div className="bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border shadow-card p-4 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-text-primary dark:text-white font-[family-name:var(--font-heading)]">
                    Thực Đơn <span className="text-primary">FoodHub</span>
                  </h1>
                  {selectedBranch && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        selectedBranch.isOpenNow
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-gray-100 dark:bg-dark-card text-text-secondary dark:text-gray-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          selectedBranch.isOpenNow ? 'bg-emerald-500' : 'bg-gray-400'
                        }`}
                      />
                      {selectedBranch.isOpenNow ? 'Đang mở cửa' : 'Ngoài giờ mở cửa'}
                    </span>
                  )}
                </div>

                {selectedBranchAddress && (
                  <p className="text-xs sm:text-sm text-text-secondary dark:text-gray-300 flex items-center gap-1.5">
                    <MapPin size={14} className="text-primary shrink-0" />
                    <span className="line-clamp-1">{selectedBranchAddress}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:min-w-[420px]">
                <div className="flex-1 min-w-0 sm:min-w-[260px]">
                  <Select
                    value={selectedBranchId}
                    onChange={handleBranchChange}
                    options={branchSelectOptions}
                    icon={Building2}
                    placeholder={isLoadingBranches ? 'Đang tải chi nhánh...' : 'Chọn chi nhánh'}
                    disabled={isLoadingBranches || branchSelectOptions.length === 0}
                    aria-label="Chọn chi nhánh"
                  />
                </div>

                {selectedBranchId && (
                  <Link
                    to={`/reservation?branchId=${selectedBranchId}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <CalendarCheck size={16} />
                    <span>Đặt bàn</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Tìm kiếm, trạng thái món và nút chuyển giao diện */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 pt-1">
              <div className="relative flex-1">
                <label htmlFor="public-menu-search" className="sr-only">
                  Tìm kiếm món ăn theo chi nhánh
                </label>
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 pointer-events-none"
                />
                <input
                  id="public-menu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm món ăn hoặc danh mục..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-light-border dark:border-dark-border bg-light dark:bg-dark text-sm text-text-primary dark:text-white placeholder:text-text-secondary dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 hover:text-primary"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setOnlyAvailable((v) => !v)}
                  aria-pressed={onlyAvailable}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                    onlyAvailable
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-light dark:bg-dark border-light-border dark:border-dark-border text-text-primary dark:text-gray-200 hover:border-primary'
                  }`}
                >
                  <CheckCircle2 size={15} />
                  <span>Chỉ món còn phục vụ</span>
                </button>

                <div
                  role="group"
                  aria-label="Chế độ hiển thị thực đơn"
                  className="inline-flex p-1 rounded-xl bg-light-card dark:bg-dark border border-light-border dark:border-dark-border"
                >
                  <button
                    type="button"
                    onClick={() => handleViewModeChange('parallax')}
                    aria-pressed={viewMode === 'parallax'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      viewMode === 'parallax'
                        ? 'bg-white dark:bg-dark-surface text-primary shadow-sm'
                        : 'text-text-secondary dark:text-gray-300 hover:text-text-primary dark:hover:text-white'
                    }`}
                  >
                    <Layers size={15} />
                    <span>Trình diễn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleViewModeChange('grid')}
                    aria-pressed={viewMode === 'grid'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-white dark:bg-dark-surface text-primary shadow-sm'
                        : 'text-text-secondary dark:text-gray-300 hover:text-text-primary dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid size={15} />
                    <span>Dạng lưới</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Danh mục món ăn */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide pt-1 border-t border-light-border dark:border-dark-border">
              <button
                type="button"
                onClick={() => handleCategorySelect('all')}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors border ${
                  categoryParam === 'all'
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-light dark:bg-dark text-text-primary dark:text-gray-200 border-light-border dark:border-dark-border hover:border-primary hover:text-primary'
                }`}
              >
                Tất cả ({branchItems.length})
              </button>

              {categoryOptions.map((cat) => {
                const isActive = activeCategory?.id === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.slug)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors border ${
                      isActive
                        ? 'bg-primary text-white border-primary shadow-sm'
                        : 'bg-light dark:bg-dark text-text-primary dark:text-gray-200 border-light-border dark:border-dark-border hover:border-primary hover:text-primary'
                    }`}
                  >
                    {cat.name} ({cat.count})
                  </button>
                );
              })}

              <span className="ml-auto shrink-0 text-xs text-text-secondary dark:text-gray-400 pl-3">
                Hiển thị <strong className="text-text-primary dark:text-white">{filteredItems.length}</strong> món
              </span>
            </div>
          </div>

          {/* Nội dung chính */}
          {isLoading ? (
            <div className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-3xl border border-light-border dark:border-dark-border p-10">
              <PageLoader fullScreen={false} label="Đang tải thực đơn chi nhánh..." />
            </div>
          ) : hasMenuError ? (
            <div className="bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border p-12 text-center space-y-3">
              <AlertCircle size={44} className="mx-auto text-error" />
              <h2 className="text-lg font-bold text-text-primary dark:text-white">
                Không thể tải thực đơn chi nhánh
              </h2>
              <p className="text-sm text-text-secondary dark:text-gray-300 max-w-md mx-auto">
                Vui lòng kiểm tra kết nối mạng hoặc thử tải lại dữ liệu.
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors"
              >
                <RotateCcw size={15} />
                <span>Thử lại</span>
              </button>
            </div>
          ) : activeBranches.length === 0 ? (
            <div className="bg-white dark:bg-dark-surface rounded-2xl border border-dashed border-light-border dark:border-dark-border p-12 text-center space-y-2">
              <Store size={44} className="mx-auto text-text-secondary dark:text-gray-400" />
              <h2 className="text-lg font-bold text-text-primary dark:text-white">
                Chưa có chi nhánh đang hoạt động
              </h2>
              <p className="text-sm text-text-secondary dark:text-gray-300">
                Vui lòng quay lại sau khi hệ thống cập nhật chi nhánh mới.
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white dark:bg-dark-surface rounded-2xl border border-dashed border-light-border dark:border-dark-border p-12 text-center space-y-3">
              <UtensilsCrossed size={44} className="mx-auto text-text-secondary dark:text-gray-400" />
              <h2 className="text-lg font-bold text-text-primary dark:text-white">
                Không tìm thấy món ăn phù hợp
              </h2>
              <p className="text-sm text-text-secondary dark:text-gray-300 max-w-md mx-auto">
                Chi nhánh hiện chưa có món phù hợp với bộ lọc hoặc từ khóa tìm kiếm của bạn.
              </p>
              {(searchQuery || onlyAvailable || categoryParam !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white text-sm font-semibold transition-colors"
                >
                  <RotateCcw size={15} />
                  <span>Xem tất cả món</span>
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredItems.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  onQuickView={setDetailItem}
                  onAddToCart={(targetItem) => handleAddNormalizedItem(targetItem)}
                />
              ))}
            </div>
          ) : (
            <Suspense fallback={<PageLoader fullScreen={false} label="Đang tải trình diễn thực đơn..." />}>
              <ParallaxMenu
                items={filteredItems}
                activeFilterKey={activeFilterKey}
                isDetailOpen={Boolean(detailItem)}
                addingItemId={addingItemId}
                onAddToCart={(targetItem) => handleAddNormalizedItem(targetItem)}
                onOpenDetail={setDetailItem}
              />
            </Suspense>
          )}
        </div>
      </section>

      <MenuDetailModal
        item={detailItem}
        branchName={selectedBranchName}
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        onConfirmAdd={handleAddNormalizedItem}
      />

      <ConfirmModal
        isOpen={Boolean(pendingBranchItem)}
        onClose={() => setPendingBranchItem(null)}
        onConfirm={handleConfirmBranchReplace}
        type="warning"
        title="Đổi chi nhánh đặt món?"
        message={`Giỏ hàng hiện đang có ${cartTotalItems} món từ chi nhánh "${cartBranchName || 'trước đó'}". Bạn có muốn làm mới giỏ hàng để đặt món tại "${pendingBranchItem?.branchName || selectedBranchName}" không?`}
        confirmText="Làm mới & thêm món"
        cancelText="Giữ giỏ hàng cũ"
      />
    </PageWrapper>
  );
};

export default Menu;
