import { useState, useRef, useCallback, useEffect } from 'react';
import { motion as Motion } from 'framer-motion';
import {
  Star,
  Clock,
  Plus,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  Ban,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import SafeImage from '../../../components/common/SafeImage';
import { useTheme } from '../../../hooks/ThemeContext';
import { formatPrice } from '../../../utils/helpers';

const Slide = ({ item, isActive, isDark, onAddToCart, onOpenDetail, isAdding }) => {
  const options = Array.isArray(item.options) ? item.options : [];
  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const isAvailable = item.isAvailable !== false;
  const hasDiscount = typeof item.originalPrice === 'number' && item.originalPrice > item.price;

  const actionLabel = !isAvailable
    ? 'Tạm hết hôm nay'
    : options.length > 0
      ? 'Tùy chọn & thêm'
      : 'Thêm vào giỏ';

  const scrimGradient = isDark
    ? 'linear-gradient(to top, rgba(17, 24, 39, 0.96) 0%, rgba(17, 24, 39, 0.85) 48%, rgba(17, 24, 39, 0.25) 78%, rgba(17, 24, 39, 0.05) 100%)'
    : 'linear-gradient(to top, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.92) 48%, rgba(255, 255, 255, 0.35) 78%, rgba(255, 255, 255, 0.05) 100%)';

  return (
    <div className="relative w-full h-full flex items-end justify-start overflow-hidden">
      {/* Background visual */}
      <Motion.div
        className="absolute inset-0 z-0"
        animate={{
          scale: isActive ? 1.0 : 1.05,
          filter: isActive
            ? isDark
              ? 'brightness(0.88) blur(0px)'
              : 'brightness(0.98) blur(0px)'
            : isDark
              ? 'brightness(0.42) blur(8px)'
              : 'brightness(0.82) blur(6px)',
        }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <SafeImage
          src={item.image || item.imageUrl}
          alt={item.name}
          fallbackType="dish"
          className={`w-full h-full object-cover object-center ${
            !isAvailable ? 'grayscale-[40%]' : ''
          }`}
          loading="lazy"
        />
      </Motion.div>

      {/* Vignette */}
      <div
        className="absolute inset-0 z-[5] pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(circle at center, transparent 25%, rgba(0, 0, 0, 0.55) 100%)'
            : 'radial-gradient(circle at center, transparent 35%, rgba(15, 23, 42, 0.14) 100%)',
        }}
      />

      {/* Readability Gradient */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{ background: scrimGradient }}
      />

      {/* Slide Content */}
      <Motion.div
        className="relative z-20 w-full px-5 sm:px-10 md:px-14 pb-12 sm:pb-14 pr-14 sm:pr-20 text-text-primary dark:text-white"
        animate={{
          opacity: isActive ? 1 : 0,
          y: isActive ? 0 : 28,
        }}
        transition={{ duration: 0.55, delay: isActive ? 0.12 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {item.category?.name && (
            <span className="px-3 py-1 bg-white/90 dark:bg-white/10 text-text-primary dark:text-white/90 text-xs font-semibold rounded-full border border-light-border dark:border-white/15 backdrop-blur-sm">
              {item.category.name}
            </span>
          )}
          {item.isPopular && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary text-white text-xs font-bold rounded-full uppercase tracking-wider shadow-sm">
              <Sparkles size={12} />
              Nổi bật
            </span>
          )}
          {item.isPriceOverridden && (
            <span className="px-3 py-1 bg-amber-500 text-white text-xs font-bold rounded-full shadow-sm">
              Giá chi nhánh
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-full border ${
              isAvailable
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
            }`}
          >
            {isAvailable ? <CheckCircle2 size={12} /> : <Ban size={12} />}
            {isAvailable ? 'Đang phục vụ' : 'Tạm hết hôm nay'}
          </span>
          {dietary.map(d => (
            <span
              key={d}
              className="px-3 py-1 bg-white/80 dark:bg-white/10 text-text-primary dark:text-white/90 text-xs rounded-full border border-light-border dark:border-white/15 backdrop-blur-sm"
            >
              {d}
            </span>
          ))}
        </div>

        {/* Name */}
        <h2
          className="text-2xl sm:text-4xl md:text-5xl font-black text-text-primary dark:text-white mb-2.5 leading-[1.1] tracking-tight"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          {item.name}
        </h2>

        {/* Description */}
        <p className="text-text-secondary dark:text-gray-200 text-sm sm:text-base font-normal mb-5 max-w-2xl leading-relaxed line-clamp-2 sm:line-clamp-3">
          {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày theo tiêu chuẩn FoodHub.'}
        </p>

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 mb-6">
          <div className="flex flex-col">
            <span className="text-text-secondary dark:text-gray-400 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
              Giá tại chi nhánh
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-primary">
                {formatPrice(item.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-text-secondary dark:text-gray-400 line-through">
                  {formatPrice(item.originalPrice)}
                </span>
              )}
            </div>
          </div>

          {typeof item.rating === 'number' && (
            <>
              <div className="w-px h-9 bg-light-border dark:bg-white/15" />
              <div className="flex flex-col">
                <span className="text-text-secondary dark:text-gray-400 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                  Đánh giá
                </span>
                <span className="flex items-center gap-1.5 text-lg font-bold text-text-primary dark:text-white">
                  <Star size={16} className="text-amber-500 fill-amber-500" />
                  {item.rating}
                  {typeof item.reviewCount === 'number' && (
                    <span className="text-xs text-text-secondary dark:text-gray-400 font-normal">
                      ({item.reviewCount})
                    </span>
                  )}
                </span>
              </div>
            </>
          )}

          {typeof item.preparationTime === 'number' && item.preparationTime > 0 && (
            <>
              <div className="w-px h-9 bg-light-border dark:bg-white/15" />
              <div className="flex flex-col">
                <span className="text-text-secondary dark:text-gray-400 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
                  Chế biến
                </span>
                <span className="flex items-center gap-1 text-lg font-bold text-text-primary dark:text-white">
                  <Clock size={16} className="text-primary" />
                  {item.preparationTime}
                  <span className="text-xs font-normal ml-0.5">phút</span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 flex-wrap">
          <Motion.button
            type="button"
            whileHover={isAvailable ? { scale: 1.03 } : undefined}
            whileTap={isAvailable ? { scale: 0.97 } : undefined}
            disabled={!isAvailable}
            onClick={() => {
              if (!isAvailable) return;
              if (options.length > 0) {
                onOpenDetail(item);
                return;
              }
              onAddToCart(item);
            }}
            className={`flex items-center gap-2 px-6 sm:px-7 py-3 font-bold text-sm sm:text-base rounded-full shadow-lg transition-colors ${
              !isAvailable
                ? 'bg-gray-200 dark:bg-dark-card text-gray-500 dark:text-gray-400 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-dark text-white shadow-primary/25'
            }`}
          >
            {!isAvailable ? (
              <Ban size={18} />
            ) : isAdding ? (
              <ShoppingBag size={18} className="animate-bounce" />
            ) : (
              <Plus size={18} />
            )}
            <span>{actionLabel}</span>
          </Motion.button>

          <Motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onOpenDetail(item)}
            className="flex items-center gap-2 px-5 sm:px-6 py-3 bg-white/90 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 text-text-primary dark:text-white font-semibold text-sm sm:text-base rounded-full backdrop-blur-sm border border-light-border dark:border-white/20 transition-all shadow-sm"
          >
            Xem chi tiết
          </Motion.button>
        </div>
      </Motion.div>
    </div>
  );
};

const ParallaxMenu = ({
  items = [],
  activeFilterKey = 'default',
  isDetailOpen = false,
  addingItemId = null,
  onAddToCart,
  onOpenDetail,
}) => {
  const { isDark } = useTheme();
  const [slideState, setSlideState] = useState({
    filterKey: activeFilterKey,
    index: 0,
  });

  const total = items.length;
  const rawIndex = slideState.filterKey === activeFilterKey ? slideState.index : 0;
  const activeIndex = total > 0 ? Math.min(rawIndex, total - 1) : 0;

  const isCooling = useRef(false);
  const cooldownTimerRef = useRef(null);
  const cooldown = 650;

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

  // Wheel navigation inside slide bounds; lets outer page scroll naturally at ends
  const handleWheel = useCallback(
    (e) => {
      if (isDetailOpen || total <= 1) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const canMoveWithinBounds =
        (dir > 0 && activeIndex < total - 1) || (dir < 0 && activeIndex > 0);

      if (!canMoveWithinBounds && !isCooling.current) return;
      e.preventDefault();
      if (!isCooling.current) {
        goTo(activeIndex + dir);
      }
    },
    [isDetailOpen, total, activeIndex, goTo],
  );

  // Touch swipe navigation
  const touchStartY = useRef(0);
  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = useCallback(
    (e) => {
      if (isDetailOpen || total <= 1) return;
      const delta = touchStartY.current - e.changedTouches[0].clientY;
      if (Math.abs(delta) > 55) {
        goTo(activeIndex + (delta > 0 ? 1 : -1));
      }
    },
    [isDetailOpen, total, activeIndex, goTo],
  );

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (isDetailOpen || total <= 1) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(activeIndex + 1);
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDetailOpen, total, activeIndex, goTo]);

  const containerRef = useRef(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const slideTransition = {
    duration: 0.65,
    ease: [0.22, 1, 0.36, 1],
  };

  if (total === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[540px] sm:h-[620px] lg:h-[660px] rounded-2xl sm:rounded-3xl bg-light-card dark:bg-dark border border-light-border dark:border-dark-border shadow-card overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Slides */}
      {items.map((item, i) => {
        const offset = i - activeIndex;
        return (
          <Motion.div
            key={item.id}
            className="absolute inset-0"
            style={{ pointerEvents: offset === 0 ? 'auto' : 'none' }}
            initial={{ y: `${offset * 100}%` }}
            animate={{ y: `${offset * 100}%` }}
            transition={slideTransition}
          >
            <Slide
              item={item}
              isActive={offset === 0}
              isDark={isDark}
              onAddToCart={onAddToCart}
              onOpenDetail={onOpenDetail}
              isAdding={addingItemId === item.id}
            />
          </Motion.div>
        );
      })}

      {/* Side dot navigation */}
      {total > 1 && (
        <div className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              className={`w-2.5 rounded-full transition-all duration-300 ${
                i === activeIndex
                  ? 'h-7 bg-primary shadow-[0_0_10px_rgba(255,107,53,0.55)]'
                  : 'h-2.5 bg-gray-400/60 hover:bg-primary/70 dark:bg-white/35 dark:hover:bg-white/70 hover:scale-125'
              }`}
              aria-label={`Xem món ${i + 1}: ${item.name}`}
            />
          ))}
        </div>
      )}

      {/* Slide Controls */}
      {total > 1 && (
        <div className="absolute bottom-4 right-3 sm:right-5 z-30 flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-dark-surface/85 border border-light-border dark:border-white/15 font-mono text-xs text-text-secondary dark:text-gray-300 tracking-wider shadow-sm">
            <span className="text-text-primary dark:text-white font-bold">
              {String(activeIndex + 1).padStart(2, '0')}
            </span>
            /{String(total).padStart(2, '0')}
          </div>

          <button
            type="button"
            onClick={() => goTo(activeIndex - 1)}
            disabled={activeIndex <= 0}
            aria-label="Món trước đó"
            className="w-9 h-9 rounded-full bg-white/90 dark:bg-dark-surface/85 text-text-primary dark:text-white border border-light-border dark:border-white/15 flex items-center justify-center hover:border-primary hover:text-primary disabled:opacity-35 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            <ChevronUp size={18} />
          </button>

          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            disabled={activeIndex >= total - 1}
            aria-label="Món tiếp theo"
            className="w-9 h-9 rounded-full bg-white/90 dark:bg-dark-surface/85 text-text-primary dark:text-white border border-light-border dark:border-white/15 flex items-center justify-center hover:border-primary hover:text-primary disabled:opacity-35 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            <ChevronDown size={18} />
          </button>
        </div>
      )}

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/10 dark:bg-white/10 z-30">
        <Motion.div
          className="h-full bg-primary"
          animate={{ width: `${((activeIndex + 1) / total) * 100}%` }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
};

export default ParallaxMenu;
