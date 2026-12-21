import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  X,
  Building2,
  MapPin,
  Check,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { branchService } from '../../../services/admin/branchService';
import { publicMenuService } from '../../../services/publicMenuService';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../features/auth/AuthContext';
import { CartItemInput, useCart } from '../../../features/menu/CartContext';
import { IBranch } from '../../../types/admin/branch.type';
import { MenuCategory } from '../../../types/menuCategory.type';
import { PublicMenuDisplayItem } from '../../../types/menuItem.type';
import {
  MENU_BRANCH_STORAGE_KEY,
  extractBranchList,
  formatBranchAddress,
  normalizeBranchMenuItem,
  toMenuSlug,
} from '../menuHelpers';
import ParallaxMenuSlide from './ParallaxMenuSlide';
import ParallaxMenuDetailPanel from './ParallaxMenuDetailPanel';
import ParallaxMenuSearch from './ParallaxMenuSearch';

const readSavedBranchId = (): string => {
  try {
    return localStorage.getItem(MENU_BRANCH_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

interface InitialMenuDataState {
  loaded: boolean;
  error: boolean;
  branches: IBranch[];
  categories: MenuCategory[];
}

interface MenuFetchState {
  branchId: string;
  errorBranchId: string;
  items: PublicMenuDisplayItem[];
}

const SLIDE_TRANSITION = {
  duration: 0.72,
  ease: [0.22, 1, 0.36, 1] as const,
};

const ParallaxMenu: React.FC = () => {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const categoryParam = categorySlug || 'all';
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlBranchId = searchParams.get('branchId') || '';

  const { isAuthenticated } = useAuth();
  const {
    items: cartItems,
    branchId: cartBranchId,
    branchName: cartBranchName,
    totalItems: cartTotalItems,
    addItem,
    replaceCartWithItem,
  } = useCart();

  const [savedBranchId, setSavedBranchId] = useState<string>(readSavedBranchId);
  const [initialState, setInitialState] = useState<InitialMenuDataState>({
    loaded: false,
    error: false,
    branches: [],
    categories: [],
  });
  const [initialRetryCount, setInitialRetryCount] = useState(0);

  const [menuFetchState, setMenuFetchState] = useState<MenuFetchState>({
    branchId: '',
    errorBranchId: '',
    items: [],
  });
  const [menuRetryCount, setMenuRetryCount] = useState(0);

  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [pendingDishId, setPendingDishId] = useState<string | null>(() => {
    const state = location.state as { jumpToDishId?: string } | null;
    return state?.jumpToDishId || null;
  });
  const [isAddingId, setIsAddingId] = useState<string | null>(null);
  const [detailState, setDetailState] = useState<{
    contextKey: string;
    item: PublicMenuDisplayItem | null;
  }>({ contextKey: '', item: null });
  const [pendingBranchItem, setPendingBranchItem] = useState<CartItemInput | null>(null);

  const branchDropdownRef = useRef<HTMLDivElement | null>(null);
  const addingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addingTimerRef.current) clearTimeout(addingTimerRef.current);
    };
  }, []);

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

  useEffect(() => {
    if (!selectedBranchId) return;
    try {
      localStorage.setItem(MENU_BRANCH_STORAGE_KEY, selectedBranchId);
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  }, [selectedBranchId]);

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
          .filter((entry): entry is PublicMenuDisplayItem => entry !== null);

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

  useEffect(() => {
    if (!isBranchDropdownOpen) return undefined;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        branchDropdownRef.current &&
        e.target instanceof Node &&
        !branchDropdownRef.current.contains(e.target)
      ) {
        setIsBranchDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsBranchDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isBranchDropdownOpen]);

  const isLoadingBranches = !initialState.loaded;
  const isLoadingMenu =
    Boolean(selectedBranchId) &&
    menuFetchState.branchId !== selectedBranchId &&
    menuFetchState.errorBranchId !== selectedBranchId;
  const isLoading = isLoadingBranches || isLoadingMenu;
  const hasMenuError =
    initialState.error ||
    (Boolean(selectedBranchId) && menuFetchState.errorBranchId === selectedBranchId);

  const branchItems = useMemo(
    () => (menuFetchState.branchId === selectedBranchId ? menuFetchState.items : []),
    [menuFetchState, selectedBranchId],
  );

  const activeCategory = useMemo(() => {
    if (categoryParam === 'all') return null;
    const matchedFromApi = initialState.categories.find(
      (cat) =>
        cat.id === categoryParam ||
        (cat.name && toMenuSlug(cat.name) === categoryParam),
    );
    if (matchedFromApi) return matchedFromApi;

    for (const item of branchItems) {
      const cat = item.category;
      if (cat && (cat.id === categoryParam || (cat.name && toMenuSlug(cat.name) === categoryParam))) {
        return cat;
      }
    }
    return null;
  }, [initialState.categories, branchItems, categoryParam]);

  const showcaseItems = useMemo(() => {
    let items = branchItems;
    if (categoryParam !== 'all') {
      if (activeCategory) {
        items = items.filter((item) => item.categoryId === activeCategory.id);
      } else {
        items = items.filter(
          (item) => item.category?.name && toMenuSlug(item.category.name) === categoryParam,
        );
      }
    }

    return [...items].sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
      const orderA = a.category?.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.category?.order ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [branchItems, categoryParam, activeCategory]);

  const activeFilterKey = `${selectedBranchId}|${categoryParam}`;
  const [slideState, setSlideState] = useState({ filterKey: activeFilterKey, index: 0 });
  const total = showcaseItems.length;
  const resolvedPendingIndex = pendingDishId
    ? showcaseItems.findIndex((item) => item.id === pendingDishId)
    : -1;
  let rawIndex = 0;
  if (resolvedPendingIndex !== -1) {
    rawIndex = resolvedPendingIndex;
  } else if (slideState.filterKey === activeFilterKey) {
    rawIndex = slideState.index;
  }
  const activeIndex = total > 0 ? Math.min(rawIndex, total - 1) : 0;

  const detailContextKey = `${activeFilterKey}|${activeIndex}`;
  const detailItem = detailState.contextKey === detailContextKey ? detailState.item : null;

  const openDetailItem = useCallback(
    (item: PublicMenuDisplayItem) => {
      setIsBranchDropdownOpen(false);
      setIsSearchOpen(false);
      setDetailState({ contextKey: detailContextKey, item });
    },
    [detailContextKey],
  );

  const closeDetailItem = useCallback(() => {
    setDetailState({ contextKey: '', item: null });
  }, []);

  const isCooling = useRef(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldown = 750;

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (total === 0 || isCooling.current) return;
      const clamped = Math.max(0, Math.min(total - 1, index));
      if (clamped === activeIndex) return;
      setPendingDishId(null);
      setSlideState({ filterKey: activeFilterKey, index: clamped });
      isCooling.current = true;
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = setTimeout(() => {
        isCooling.current = false;
      }, cooldown);
    },
    [total, activeIndex, activeFilterKey],
  );

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      if (isCooling.current || isBranchDropdownOpen || isSearchOpen || detailItem) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      goTo(activeIndex + dir);
    },
    [activeIndex, goTo, isBranchDropdownOpen, isSearchOpen, detailItem],
  );

  const touchStartY = useRef(0);
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (isBranchDropdownOpen || isSearchOpen || detailItem) return;
      const delta = touchStartY.current - e.changedTouches[0].clientY;
      if (Math.abs(delta) > 60) goTo(activeIndex + (delta > 0 ? 1 : -1));
    },
    [activeIndex, goTo, isBranchDropdownOpen, isSearchOpen, detailItem],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detailItem) {
        if (e.key === 'Escape') closeDetailItem();
        return;
      }
      if (isBranchDropdownOpen || isSearchOpen) return;
      if (e.key === 'ArrowDown') goTo(activeIndex + 1);
      if (e.key === 'ArrowUp') goTo(activeIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, goTo, detailItem, closeDetailItem, isBranchDropdownOpen, isSearchOpen]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handleBranchSelect = (nextBranchId: string) => {
    setIsBranchDropdownOpen(false);
    setIsSearchOpen(false);
    if (!nextBranchId || nextBranchId === selectedBranchId) return;
    closeDetailItem();
    setPendingDishId(null);
    setSavedBranchId(nextBranchId);
    try {
      localStorage.setItem(MENU_BRANCH_STORAGE_KEY, nextBranchId);
    } catch {
      // Ignore storage errors
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('branchId', nextBranchId);
    setSearchParams(nextParams, { replace: true });
  };

  const handleSelectDishFromSearch = useCallback(
    (item: PublicMenuDisplayItem) => {
      const idx = showcaseItems.findIndex((entry) => entry.id === item.id);
      if (idx !== -1) {
        setPendingDishId(null);
        setSlideState({ filterKey: activeFilterKey, index: idx });
        return;
      }
      const queryString = selectedBranchId ? `?branchId=${selectedBranchId}` : '';
      setPendingDishId(item.id);
      navigate(`/menu${queryString}`, { state: { jumpToDishId: item.id } });
    },
    [showcaseItems, activeFilterKey, selectedBranchId, navigate],
  );

  const handleSelectCategoryFromSearch = useCallback(
    (slug: string) => {
      const queryString = selectedBranchId ? `?branchId=${selectedBranchId}` : '';
      navigate(`/menu/${slug}${queryString}`);
    },
    [selectedBranchId, navigate],
  );

  const handleClearCategory = () => {
    const queryString = selectedBranchId ? `?branchId=${selectedBranchId}` : '';
    navigate(`/menu${queryString}`);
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

  const markAddingFeedback = (itemId: string) => {
    setIsAddingId(itemId);
    if (addingTimerRef.current) clearTimeout(addingTimerRef.current);
    addingTimerRef.current = setTimeout(() => setIsAddingId(null), 800);
  };

  const handleAddToCart = (item: PublicMenuDisplayItem, selectedOption: number | null = null): boolean => {
    if (item.isAvailable === false) {
      toast.error('Món ăn này hiện tạm hết tại chi nhánh.');
      return false;
    }
    const options = Array.isArray(item.options) ? item.options : [];
    if (options.length > 0 && selectedOption === null) {
      openDetailItem(item);
      return false;
    }
    const opt = selectedOption !== null ? options[selectedOption] : null;
    const payload: CartItemInput = {
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      imageUrl: item.imageUrl,
      description: item.description,
      branchId: selectedBranchId,
      branchName: selectedBranchName,
      selectedOption: opt?.name ?? null,
      selectedOptionPrice: opt?.priceAdd ?? 0,
    };

    if (
      isAuthenticated &&
      cartItems.length > 0 &&
      cartBranchId &&
      cartBranchId !== selectedBranchId
    ) {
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

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute top-4 left-4 right-4 sm:top-6 sm:left-8 sm:right-8 z-30 flex flex-wrap items-start justify-between gap-2.5 pointer-events-none">
        {categoryParam !== 'all' && (
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/55 backdrop-blur-xl border border-white/15 text-white text-xs sm:text-sm shadow-xl max-w-full">
            <UtensilsCrossed size={14} className="text-primary shrink-0" />
            <span className="font-semibold truncate">{activeCategory?.name || categoryParam}</span>
            <span className="text-white/50 text-xs shrink-0">({total})</span>
            <button
              type="button"
              onClick={handleClearCategory}
              aria-label="Xem tất cả món của chi nhánh"
              title="Xem tất cả món của chi nhánh"
              className="ml-1 w-5 h-5 rounded-full bg-white/10 hover:bg-primary text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={12} />
            </button>
          </div>
        )}

        <div className="ml-auto flex items-start gap-2 pointer-events-auto">
          <ParallaxMenuSearch
            isOpen={isSearchOpen}
            onToggle={() => {
              setIsBranchDropdownOpen(false);
              setIsSearchOpen((open) => !open);
            }}
            onClose={() => setIsSearchOpen(false)}
            branchItems={branchItems}
            categories={initialState.categories}
            onSelectDish={handleSelectDishFromSearch}
            onSelectCategory={handleSelectCategoryFromSearch}
          />

          <div
            ref={branchDropdownRef}
            className="relative pointer-events-auto"
            onWheel={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(false);
                setIsBranchDropdownOpen((open) => !open);
              }}
              disabled={isLoadingBranches || activeBranches.length === 0}
            aria-expanded={isBranchDropdownOpen}
            aria-haspopup="listbox"
            aria-label="Chọn chi nhánh xem thực đơn"
            className={`group flex items-center gap-2.5 pl-2.5 pr-3.5 py-2 rounded-2xl bg-black/60 hover:bg-black/80 backdrop-blur-xl border transition-all shadow-[0_12px_36px_rgba(0,0,0,0.45)] text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              isBranchDropdownOpen ? 'border-primary/80 ring-2 ring-primary/25' : 'border-white/15 hover:border-white/30'
            }`}
          >
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 text-primary flex items-center justify-center shrink-0">
              <Building2 size={16} />
            </div>
            <div className="min-w-0 max-w-[165px] sm:max-w-[230px]">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-widest text-white/50 font-medium">
                  Chi nhánh
                </span>
                {selectedBranch && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      selectedBranch.isOpenNow ? 'bg-emerald-400' : 'bg-white/40'
                    }`}
                    title={selectedBranch.isOpenNow ? 'Đang mở cửa' : 'Ngoài giờ mở cửa'}
                  />
                )}
              </div>
              <p className="text-xs sm:text-sm font-semibold text-white truncate">
                {isLoadingBranches
                  ? 'Đang tải chi nhánh...'
                  : selectedBranchName || 'Chọn chi nhánh'}
              </p>
            </div>
            <ChevronDown
              size={16}
              className={`text-white/60 group-hover:text-white shrink-0 transition-transform duration-200 ${
                isBranchDropdownOpen ? 'rotate-180 text-primary' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {isBranchDropdownOpen && activeBranches.length > 0 && (
              <Motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                role="listbox"
                aria-label="Danh sách chi nhánh"
                className="absolute right-0 mt-2.5 w-[290px] sm:w-[340px] rounded-2xl bg-[#0d0a08]/95 backdrop-blur-2xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-white/[0.03]">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-white/55">
                    Chọn chi nhánh xem thực đơn
                  </span>
                  <span className="text-[11px] text-white/40 font-mono">
                    {activeBranches.length} cơ sở
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto py-1.5 divide-y divide-white/[0.06]">
                  {activeBranches.map((branch) => {
                    const isSelected = branch.id === selectedBranchId;
                    const address = formatBranchAddress(branch);
                    return (
                      <button
                        key={branch.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleBranchSelect(branch.id)}
                        className={`w-full px-4 py-3 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-primary/15 text-white'
                            : 'text-white/80 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">{branch.name}</span>
                            <span
                              className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                                branch.isOpenNow
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-white/10 text-white/50'
                              }`}
                            >
                              {branch.isOpenNow ? 'Đang mở' : 'Đóng cửa'}
                            </span>
                          </div>
                          {address && (
                            <p className="text-[11px] text-white/50 flex items-start gap-1 leading-snug">
                              <MapPin size={11} className="text-primary shrink-0 mt-0.5" />
                              <span className="line-clamp-2">{address}</span>
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={12} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedBranchAddress && (
                  <div className="px-4 py-2.5 border-t border-white/10 bg-black/40 text-[11px] text-white/45 truncate">
                    Đang xem: <span className="text-white/75">{selectedBranchName}</span>
                  </div>
                )}
              </Motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/75 p-6 text-center z-20 bg-black/75 backdrop-blur-xs">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-medium text-white/80">
            {isLoadingBranches
              ? 'Đang tải danh sách chi nhánh...'
              : `Đang tải thực đơn ${selectedBranchName}...`}
          </p>
        </div>
      )}

      {!isLoading && hasMenuError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 p-6 text-center z-20">
          <p className="text-xl font-bold mb-2 text-white">Không thể tải thực đơn chi nhánh</p>
          <p className="text-sm text-white/45 max-w-sm mb-5">
            Vui lòng kiểm tra kết nối mạng hoặc thử tải lại dữ liệu.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={15} />
            Thử lại
          </button>
        </div>
      )}

      {!isLoading && !hasMenuError && showcaseItems.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 p-6 text-center z-20">
          <p className="text-xl font-bold mb-2 text-white">
            {(() => {
              if (activeBranches.length === 0) {
                return 'Chưa có chi nhánh đang hoạt động';
              }
              if (categoryParam !== 'all') {
                return 'Chưa có món ăn trong danh mục này tại chi nhánh';
              }
              return 'Chi nhánh hiện chưa có món trong thực đơn';
            })()}
          </p>
          <p className="text-sm text-white/45 max-w-sm mb-5">
            {categoryParam !== 'all'
              ? 'Vui lòng chọn danh mục khác hoặc chuyển sang chi nhánh khác ở góc trên bên phải.'
              : 'Vui lòng chọn chi nhánh khác ở góc trên bên phải để xem thực đơn.'}
          </p>
          {categoryParam !== 'all' && (
            <button
              type="button"
              onClick={handleClearCategory}
              className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Xem tất cả món của chi nhánh
            </button>
          )}
        </div>
      )}

      {!isLoading &&
        !hasMenuError &&
        showcaseItems.map((item, i) => {
          const offset = i - activeIndex;
          return (
            <Motion.div
              key={`${selectedBranchId}-${item.id}`}
              className="absolute inset-0"
              style={{ pointerEvents: offset === 0 ? 'auto' : 'none' }}
              initial={{ y: `${offset * 100}%` }}
              animate={{ y: `${offset * 100}%` }}
              transition={SLIDE_TRANSITION}
            >
              <ParallaxMenuSlide
                item={item}
                isActive={offset === 0}
                onAddToCart={handleAddToCart}
                onOpenDetail={openDetailItem}
                isAdding={isAddingId === item.id}
              />
            </Motion.div>
          );
        })}

      {total > 1 && !isLoading && (
        <div className="absolute right-5 top-1/2 -translate-y-1/2 z-30 flex-col gap-2.5 hidden sm:flex max-h-[55%] overflow-y-auto scrollbar-hide py-1">
          {showcaseItems.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              className={`w-2.5 shrink-0 rounded-full transition-all duration-300 cursor-pointer ${
                i === activeIndex
                  ? 'h-8 bg-primary shadow-[0_0_10px_rgba(234,88,12,0.6)]'
                  : 'h-2.5 bg-white/30 hover:bg-white/60 hover:scale-125'
              }`}
              aria-label={`Đi tới món ${i + 1}: ${item.name}`}
            />
          ))}
        </div>
      )}

      {total > 1 && activeIndex > 0 && !detailItem && !isLoading && (
        <button
          type="button"
          onClick={() => goTo(0)}
          aria-label="Quay lại món đầu tiên"
          className="absolute bottom-8 right-20 z-30 w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-dark hover:scale-110 shadow-lg shadow-primary/40 transition-all cursor-pointer"
        >
          <ChevronUp size={22} />
        </button>
      )}

      {total > 1 && activeIndex < total - 1 && !isLoading && (
        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          aria-label="Xem món tiếp theo"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 w-10 h-10 rounded-full bg-white/8 backdrop-blur-sm text-white/60 flex items-center justify-center hover:bg-white/15 hover:text-white transition-all cursor-pointer"
        >
          <ChevronDown size={20} />
        </button>
      )}

      {total > 0 && !isLoading && (
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/8 z-30">
          <Motion.div
            className="h-full bg-primary"
            animate={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      )}

      {total > 0 && !isLoading && (
        <div className="absolute bottom-4 right-4 sm:right-6 z-30 font-mono text-xs text-white/60 sm:text-white/30 tracking-widest bg-black/45 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 sm:bg-transparent sm:backdrop-blur-none sm:px-0 sm:py-0 sm:rounded-none sm:border-0">
          <span className="text-white/95 sm:text-white/80 font-bold text-sm">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>
          /{String(total).padStart(2, '0')}
        </div>
      )}

      <AnimatePresence>
        {detailItem && (
          <>
            <Motion.div
              key="backdrop"
              className="fixed inset-0 top-16 lg:top-20 z-[199] bg-black/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={closeDetailItem}
            />
            <ParallaxMenuDetailPanel
              key="detail"
              item={detailItem}
              branchName={selectedBranchName}
              onClose={closeDetailItem}
              onAdd={handleAddToCart}
            />
          </>
        )}
      </AnimatePresence>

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
    </div>
  );
};

export default ParallaxMenu;
