import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Star,
  Clock,
  Plus,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  X,
  Building2,
  MapPin,
  Check,
  Ban,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { branchService } from '../../../services/admin/branchService';
import { publicMenuService } from '../../../services/publicMenuService';
import SafeImage from '../../../components/common/SafeImage';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { useAuth } from '../../../features/auth/AuthContext';
import { useCart } from '../../../features/menu/CartContext';
import { formatPrice } from '../../../utils/helpers';
import {
  MENU_BRANCH_STORAGE_KEY,
  extractBranchList,
  formatBranchAddress,
  normalizeBranchMenuItem,
  toMenuSlug,
} from '../menuHelpers';

const readSavedBranchId = () => {
  try {
    return localStorage.getItem(MENU_BRANCH_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

const Slide = ({ item, isActive, onAddToCart, onOpenDetail, isAdding }) => {
  const isAvailable = item.isAvailable !== false;
  const options = Array.isArray(item.options) ? item.options : [];
  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const hasDiscount = typeof item.originalPrice === 'number' && item.originalPrice > item.price;

  return (
    <div className="relative w-full h-full flex items-end justify-start overflow-hidden">
      {/* Full-screen background — always rendered, animates independently */}
      <Motion.div
        className="absolute inset-0 z-0"
        animate={{
          scale: isActive ? 1.0 : 1.05,
          filter: isActive ? 'brightness(0.95) blur(0px)' : 'brightness(0.4) blur(8px)',
        }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <SafeImage
          src={item.image || item.imageUrl}
          alt={item.name}
          fallbackType="dish"
          className={`w-full h-full object-cover object-center ${!isAvailable ? 'grayscale-[45%]' : ''}`}
          loading="lazy"
        />
      </Motion.div>

      {/* Vignette Overlay (Darkens edges to hide blur/crop and focus on center) */}
      <div
        className="absolute inset-0 z-[5] pointer-events-none"
        style={{ background: 'radial-gradient(circle at center, transparent 20%, rgba(0,0,0,0.6) 100%)' }}
      />

      {/* Gradient for text readability */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.0) 80%)' }}
      />

      {/* Content — slides in from bottom when active */}
      <Motion.div
        className="relative z-20 w-full px-6 sm:px-8 md:px-20 pb-14 md:pb-20 pr-16 sm:pr-24 text-white"
        animate={{
          opacity: isActive ? 1 : 0,
          y: isActive ? 0 : 32,
        }}
        transition={{ duration: 0.65, delay: isActive ? 0.18 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Badges */}
        <div className="flex flex-wrap gap-2 mb-4">
          {item.isPopular && (
            <span className="px-3 py-1 bg-primary text-white text-xs font-bold rounded-full uppercase tracking-wider">
              🔥 Best Seller
            </span>
          )}
          {item.isNew && (
            <span className="px-3 py-1 bg-emerald-500 text-white text-xs font-bold rounded-full uppercase tracking-wider">
              ✨ Mới
            </span>
          )}
          {item.category?.name && (
            <span className="px-3 py-1 bg-white/10 text-white/90 text-xs font-medium rounded-full border border-white/15 backdrop-blur-sm">
              {item.category.name}
            </span>
          )}
          {item.isPriceOverridden && (
            <span className="px-3 py-1 bg-amber-500/90 text-white text-xs font-bold rounded-full">
              Giá chi nhánh
            </span>
          )}
          {!isAvailable && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-rose-500/85 text-white text-xs font-bold rounded-full">
              <Ban size={12} />
              Tạm hết hôm nay
            </span>
          )}
          {dietary.map((d) => (
            <span
              key={d}
              className="px-3 py-1 bg-white/10 text-white/90 text-xs rounded-full border border-white/15 backdrop-blur-sm"
            >
              {d}
            </span>
          ))}
        </div>

        {/* Name */}
        <h2
          className="text-4xl sm:text-6xl md:text-7xl font-black text-white mb-3 leading-[1.05] tracking-tight"
          style={{ fontFamily: '"Palatino Linotype", Georgia, serif', textShadow: '0 2px 20px rgba(0,0,0,0.6)' }}
        >
          {item.name}
        </h2>

        {/* Description */}
        <p className="text-white/75 text-base md:text-lg font-light mb-7 max-w-2xl leading-relaxed line-clamp-3">
          {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày theo tiêu chuẩn FoodHub.'}
        </p>

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-5 mb-8">
          <div className="flex flex-col">
            <span className="text-white/40 text-[10px] uppercase tracking-widest mb-0.5">Giá</span>
            <div className="flex items-baseline gap-2.5">
              <span
                className="text-3xl font-black text-primary"
                style={{ textShadow: '0 0 20px rgba(var(--color-primary-rgb, 234 88 12)/0.4)' }}
              >
                {formatPrice(item.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-white/45 line-through">
                  {formatPrice(item.originalPrice)}
                </span>
              )}
            </div>
          </div>

          {typeof item.rating === 'number' && (
            <>
              <div className="w-px h-10 bg-white/15" />
              <div className="flex flex-col">
                <span className="text-white/40 text-[10px] uppercase tracking-widest mb-0.5">Đánh giá</span>
                <span className="flex items-center gap-1.5 text-xl font-bold">
                  <Star size={18} className="text-amber-400 fill-amber-400" />
                  {item.rating}
                  {typeof item.reviewCount === 'number' && (
                    <span className="text-sm text-white/35 font-normal">({item.reviewCount})</span>
                  )}
                </span>
              </div>
            </>
          )}

          {typeof item.preparationTime === 'number' && item.preparationTime > 0 && (
            <>
              <div className="w-px h-10 bg-white/15" />
              <div className="flex flex-col">
                <span className="text-white/40 text-[10px] uppercase tracking-widest mb-0.5">Thời gian</span>
                <span className="flex items-center gap-1 text-xl font-bold">
                  <Clock size={18} />
                  {item.preparationTime}
                  <span className="text-sm font-normal ml-0.5">phút</span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 flex-wrap">
          <Motion.button
            type="button"
            whileHover={isAvailable ? { scale: 1.04 } : undefined}
            whileTap={isAvailable ? { scale: 0.96 } : undefined}
            disabled={!isAvailable}
            onClick={() => onAddToCart(item)}
            className={`flex items-center gap-2.5 px-8 py-3.5 font-bold text-base rounded-full shadow-xl transition-colors border ${
              !isAvailable
                ? 'bg-white/10 text-white/45 border-white/10 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-dark text-white shadow-primary/30 border-white/10 cursor-pointer'
            }`}
          >
            {!isAvailable ? (
              <Ban size={20} />
            ) : isAdding ? (
              <ShoppingBag size={20} className="animate-bounce" />
            ) : (
              <Plus size={20} />
            )}
            {!isAvailable ? 'Tạm hết hôm nay' : options.length > 0 ? 'Tùy chọn & thêm' : 'Thêm vào giỏ'}
          </Motion.button>
          <Motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onOpenDetail(item)}
            className="flex items-center gap-2 px-6 py-3.5 bg-white/10 hover:bg-white/18 text-white font-medium text-base rounded-full backdrop-blur-sm border border-white/15 transition-all cursor-pointer"
          >
            Xem chi tiết
          </Motion.button>
        </div>
      </Motion.div>
    </div>
  );
};

const DetailPanel = ({ item, branchName, onClose, onAdd }) => {
  const [selectedOption, setSelectedOption] = useState(null);
  const isAvailable = item.isAvailable !== false;
  const options = Array.isArray(item.options) ? item.options : [];
  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const hasDiscount = typeof item.originalPrice === 'number' && item.originalPrice > item.price;

  return (
    <Motion.div
      className="fixed right-0 bottom-0 top-16 lg:top-20 z-[200] w-full sm:w-[420px] flex flex-col overflow-y-auto scrollbar-hide border-l border-white/10"
      style={{
        background: 'rgba(8,5,2,0.96)',
        backdropFilter: 'blur(24px)',
      }}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      {/* Panel header bar with X button — always visible, never covered */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0 bg-black/30">
        <span className="text-white/60 text-xs uppercase tracking-widest font-light">Chi tiết món</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết món"
          className="w-8 h-8 rounded-full bg-white/10 text-white/80 flex items-center justify-center hover:bg-white/25 hover:text-white transition-all cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* Image */}
      <div className="relative h-52 shrink-0">
        <SafeImage
          src={item.image || item.imageUrl}
          alt={item.name}
          fallbackType="dish"
          className={`w-full h-full object-cover ${!isAvailable ? 'grayscale-[45%]' : ''}`}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, rgba(8,5,2,0.9), transparent 55%)' }}
        />
        <div className="absolute bottom-4 left-5 right-5">
          {item.category?.name && (
            <span className="inline-block mb-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] text-white/85">
              {item.category.name}
            </span>
          )}
          <h3 className="text-xl font-black text-white leading-tight" style={{ fontFamily: 'Georgia, serif' }}>
            {item.name}
          </h3>
        </div>
      </div>

      <div className="p-6 flex flex-col gap-4 flex-1">
        {branchName && (
          <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white/75">
            <Building2 size={13} className="text-primary shrink-0" />
            <span className="truncate">{branchName}</span>
          </div>
        )}

        <p className="text-white/65 text-sm leading-relaxed">
          {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày theo tiêu chuẩn FoodHub.'}
        </p>

        <div className="flex flex-wrap gap-4 text-xs text-white/55">
          {typeof item.rating === 'number' && (
            <span className="flex items-center gap-1">
              <Star size={12} className="text-amber-400 fill-amber-400" />
              {item.rating}
              {typeof item.reviewCount === 'number' && ` (${item.reviewCount})`}
            </span>
          )}
          {typeof item.preparationTime === 'number' && item.preparationTime > 0 && (
            <span className="flex items-center gap-1">
              <Clock size={12} className="text-primary" />
              {item.preparationTime} phút
            </span>
          )}
          <span className={isAvailable ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
            {isAvailable ? '● Đang phục vụ' : '● Tạm hết hôm nay'}
          </span>
        </div>

        {dietary.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {dietary.map((d) => (
              <span
                key={d}
                className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-xs rounded-full border border-emerald-500/20"
              >
                {d}
              </span>
            ))}
          </div>
        )}

        {options.length > 0 && (
          <div>
            <p className="text-white/80 font-semibold mb-2 text-sm">Tuỳ chọn:</p>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedOption(i)}
                  className={`w-full flex justify-between p-3 rounded-xl border transition-all text-sm cursor-pointer ${
                    selectedOption === i
                      ? 'border-primary bg-primary/10 text-white'
                      : 'border-white/10 text-white/55 hover:border-white/25 hover:text-white/80'
                  }`}
                >
                  <span>{opt.name}</span>
                  <span className={selectedOption === i ? 'text-primary' : 'text-white/40'}>
                    {opt.priceAdd > 0 ? `+${formatPrice(opt.priceAdd)}` : 'Mặc định'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-2xl font-black text-primary">
              {formatPrice(
                item.price + (selectedOption !== null ? options[selectedOption]?.priceAdd || 0 : 0),
              )}
            </span>
            {hasDiscount && (
              <span className="text-xs text-white/40 line-through">
                {formatPrice(item.originalPrice)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => {
              if (!isAvailable) return;
              const added = onAdd(item, selectedOption);
              if (added) onClose();
            }}
            className={`px-6 py-3 rounded-full font-bold transition-all ${
              !isAvailable
                ? 'bg-white/10 text-white/40 cursor-not-allowed'
                : 'bg-primary text-white hover:bg-primary-dark hover:scale-105 active:scale-95 cursor-pointer'
            }`}
          >
            {isAvailable ? 'Thêm vào giỏ' : 'Tạm hết món'}
          </button>
        </div>
      </div>
    </Motion.div>
  );
};

const ParallaxMenu = () => {
  const { categorySlug } = useParams();
  const categoryParam = categorySlug || 'all';
  const navigate = useNavigate();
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

  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [isAddingId, setIsAddingId] = useState(null);
  const [detailState, setDetailState] = useState({ contextKey: '', item: null });
  const [pendingBranchItem, setPendingBranchItem] = useState(null);

  const branchDropdownRef = useRef(null);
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

  // Đồng bộ branchId từ URL xuống localStorage để khi đổi danh mục từ Header vẫn giữ chi nhánh đang xem
  useEffect(() => {
    if (!selectedBranchId) return;
    try {
      localStorage.setItem(MENU_BRANCH_STORAGE_KEY, selectedBranchId);
    } catch {
      // Bỏ qua khi trình duyệt chặn localStorage
    }
  }, [selectedBranchId]);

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

  // Đóng dropdown chọn chi nhánh khi click ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isBranchDropdownOpen) return undefined;
    const handleClickOutside = (e) => {
      if (branchDropdownRef.current && !branchDropdownRef.current.contains(e.target)) {
        setIsBranchDropdownOpen(false);
      }
    };
    const handleEsc = (e) => {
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
        cat.slug === categoryParam ||
        (cat.name && toMenuSlug(cat.name) === categoryParam),
    );
    if (matchedFromApi) return matchedFromApi;

    for (const item of branchItems) {
      const cat = item.category;
      if (
        cat &&
        (cat.id === categoryParam || (cat.name && toMenuSlug(cat.name) === categoryParam))
      ) {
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
          (item) =>
            item.category?.name && toMenuSlug(item.category.name) === categoryParam,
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
  const rawIndex = slideState.filterKey === activeFilterKey ? slideState.index : 0;
  const activeIndex = total > 0 ? Math.min(rawIndex, total - 1) : 0;

  const detailContextKey = `${activeFilterKey}|${activeIndex}`;
  const detailItem = detailState.contextKey === detailContextKey ? detailState.item : null;

  const openDetailItem = useCallback(
    (item) => {
      setIsBranchDropdownOpen(false);
      setDetailState({ contextKey: detailContextKey, item });
    },
    [detailContextKey],
  );

  const closeDetailItem = useCallback(() => {
    setDetailState({ contextKey: '', item: null });
  }, []);

  const isCooling = useRef(false);
  const cooldownTimerRef = useRef(null);
  const cooldown = 750; // ms between transitions

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  const goTo = useCallback(
    (index) => {
      if (total === 0 || isCooling.current) return;
      const clamped = Math.max(0, Math.min(total - 1, index));
      if (clamped === activeIndex) return;
      setSlideState({ filterKey: activeFilterKey, index: clamped });
      isCooling.current = true;
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = setTimeout(() => {
        isCooling.current = false;
      }, cooldown);
    },
    [total, activeIndex, activeFilterKey],
  );

  // Wheel — use deltaY sign only, ignore magnitude (avoids trackpad overshooting)
  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      if (isCooling.current || isBranchDropdownOpen || detailItem) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      goTo(activeIndex + dir);
    },
    [activeIndex, goTo, isBranchDropdownOpen, detailItem],
  );

  // Touch
  const touchStartY = useRef(0);
  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = useCallback(
    (e) => {
      if (isBranchDropdownOpen || detailItem) return;
      const delta = touchStartY.current - e.changedTouches[0].clientY;
      if (Math.abs(delta) > 60) goTo(activeIndex + (delta > 0 ? 1 : -1));
    },
    [activeIndex, goTo, isBranchDropdownOpen, detailItem],
  );

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (detailItem) {
        if (e.key === 'Escape') closeDetailItem();
        return;
      }
      if (isBranchDropdownOpen) return;
      if (e.key === 'ArrowDown') goTo(activeIndex + 1);
      if (e.key === 'ArrowUp') goTo(activeIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, goTo, detailItem, closeDetailItem, isBranchDropdownOpen]);

  const containerRef = useRef(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handleBranchSelect = (nextBranchId) => {
    setIsBranchDropdownOpen(false);
    if (!nextBranchId || nextBranchId === selectedBranchId) return;
    closeDetailItem();
    setSavedBranchId(nextBranchId);
    try {
      localStorage.setItem(MENU_BRANCH_STORAGE_KEY, nextBranchId);
    } catch {
      // Bỏ qua khi trình duyệt chặn localStorage
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('branchId', nextBranchId);
    setSearchParams(nextParams, { replace: true });
  };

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

  const markAddingFeedback = (itemId) => {
    setIsAddingId(itemId);
    if (addingTimerRef.current) clearTimeout(addingTimerRef.current);
    addingTimerRef.current = setTimeout(() => setIsAddingId(null), 800);
  };

  const handleAddToCart = (item, selectedOption = null) => {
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
    const payload = {
      ...item,
      branchId: selectedBranchId,
      branchName: selectedBranchName,
      selectedOption: opt?.name || null,
      selectedOptionPrice: opt?.priceAdd || 0,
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

  // Slide transition: smooth tween, NO spring (spring causes overshoot/jitter)
  const slideTransition = {
    duration: 0.72,
    ease: [0.22, 1, 0.36, 1], // custom cubic-bezier — fast start, gentle end
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top overlay bar: Category filter pill (top-left when filtered) & Branch selector (top-right) */}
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

        {/* Top-right floating Branch Selector */}
        <div
          ref={branchDropdownRef}
          className="relative ml-auto pointer-events-auto"
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
        >
        <button
          type="button"
          onClick={() => setIsBranchDropdownOpen((open) => !open)}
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

      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/75 p-6 text-center z-20 bg-black/75 backdrop-blur-xs">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-medium text-white/80">
            {isLoadingBranches ? 'Đang tải danh sách chi nhánh...' : `Đang tải thực đơn ${selectedBranchName}...`}
          </p>
        </div>
      )}

      {/* Error State */}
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

      {/* Empty State */}
      {!isLoading && !hasMenuError && showcaseItems.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 p-6 text-center z-20">
          <p className="text-xl font-bold mb-2 text-white">
            {activeBranches.length === 0
              ? 'Chưa có chi nhánh đang hoạt động'
              : categoryParam !== 'all'
                ? 'Chưa có món ăn trong danh mục này tại chi nhánh'
                : 'Chi nhánh hiện chưa có món trong thực đơn'}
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

      {/* Slides — stacked absolutely, moved by Y translate */}
      {!isLoading && !hasMenuError && showcaseItems.map((item, i) => {
        const offset = i - activeIndex;
        return (
          <Motion.div
            key={`${selectedBranchId}-${item.id}`}
            className="absolute inset-0"
            style={{ pointerEvents: offset === 0 ? 'auto' : 'none' }}
            initial={{ y: `${offset * 100}%` }}
            animate={{ y: `${offset * 100}%` }}
            transition={slideTransition}
          >
            <Slide
              item={item}
              isActive={offset === 0}
              onAddToCart={handleAddToCart}
              onOpenDetail={openDetailItem}
              isAdding={isAddingId === item.id}
            />
          </Motion.div>
        );
      })}

      {/* Side dot nav */}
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

      {/* Scroll to Top Arrow */}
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

      {/* Down arrow */}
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

      {/* Progress bar */}
      {total > 0 && !isLoading && (
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/8 z-30">
          <Motion.div
            className="h-full bg-primary"
            animate={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      )}

      {/* Counter */}
      {total > 0 && !isLoading && (
        <div className="absolute bottom-4 right-6 z-30 font-mono text-xs text-white/30 tracking-widest">
          <span className="text-white/80 font-bold text-sm">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>
          /{String(total).padStart(2, '0')}
        </div>
      )}

      {/* Detail panel */}
      <AnimatePresence>
        {detailItem && (
          <>
            {/* Backdrop — click to close */}
            <Motion.div
              key="backdrop"
              className="fixed inset-0 top-16 lg:top-20 z-[199] bg-black/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={closeDetailItem}
            />
            <DetailPanel
              key="detail"
              item={detailItem}
              branchName={selectedBranchName}
              onClose={closeDetailItem}
              onAdd={handleAddToCart}
            />
          </>
        )}
      </AnimatePresence>

      {/* Confirm modal khi đổi chi nhánh giỏ hàng */}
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
