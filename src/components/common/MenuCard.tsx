import React, { useState, useRef, useEffect } from 'react';
import { motion as Motion } from 'framer-motion';
import { Star, Clock, Plus, ShoppingBag, Ban, CheckCircle2, Sparkles } from 'lucide-react';
import { useCart } from '../../features/menu/CartContext';
import { formatPrice } from '../../utils/helpers';
import SafeImage from './SafeImage';

export interface MenuCardOption {
  name: string;
  price?: number;
}

export interface MenuCardItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image?: string | null;
  imageUrl?: string | null;
  description?: string | null;
  category?: { id?: string; name?: string } | null;
  preparationTime?: number;
  dietary?: string[];
  options?: MenuCardOption[];
  isAvailable?: boolean;
  isPopular?: boolean;
  isNew?: boolean;
  isPriceOverridden?: boolean;
  rating?: number;
  reviewCount?: number;
  branchId?: string | null;
  branchName?: string | null;
}

interface MenuCardProps<T extends MenuCardItem = MenuCardItem> {
  item: T;
  onQuickView?: (item: T) => void;
  onAddToCart?: (item: T) => boolean;
}

interface MenuCardStatusBadgeProps {
  isAvailable: boolean;
  isPriceOverridden?: boolean;
}

function MenuCardStatusBadge({ isAvailable, isPriceOverridden }: MenuCardStatusBadgeProps) {
  if (!isAvailable) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-900/85 text-white text-xs font-semibold rounded-full border border-white/15">
        <Ban size={12} />
        Tạm hết hôm nay
      </span>
    );
  }
  if (isPriceOverridden) {
    return (
      <span className="px-2.5 py-1 bg-amber-500 text-white text-xs font-semibold rounded-full shadow-sm">
        Giá chi nhánh
      </span>
    );
  }
  return null;
}

interface MenuCardTopBadgesProps {
  isPopular?: boolean;
  isNew?: boolean;
  discountPercent: number;
  isAvailable: boolean;
  isPriceOverridden?: boolean;
}

function MenuCardTopBadges({
  isPopular,
  isNew,
  discountPercent,
  isAvailable,
  isPriceOverridden,
}: MenuCardTopBadgesProps) {
  return (
    <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        {isPopular && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-white text-xs font-semibold rounded-full shadow-sm">
            <Sparkles size={12} />
            Nổi bật
          </span>
        )}
        {isNew && (
          <span className="px-2.5 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-full shadow-sm">
            Mới
          </span>
        )}
        {discountPercent > 0 && (
          <span className="px-2.5 py-1 bg-rose-600 text-white text-xs font-semibold rounded-full shadow-sm">
            -{discountPercent}%
          </span>
        )}
      </div>

      <MenuCardStatusBadge isAvailable={isAvailable} isPriceOverridden={isPriceOverridden} />
    </div>
  );
}

interface MenuCardMetaRowProps {
  categoryName?: string;
  preparationTime?: number;
  dietary: string[];
}

function MenuCardMetaRow({ categoryName, preparationTime, dietary }: MenuCardMetaRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 mb-2 min-h-[20px]">
      <div className="flex items-center gap-2 text-xs text-text-secondary dark:text-gray-300 truncate">
        {categoryName && (
          <span className="px-2 py-0.5 rounded-md bg-light-card dark:bg-dark-card text-text-secondary dark:text-gray-300 font-medium truncate">
            {categoryName}
          </span>
        )}
        {typeof preparationTime === 'number' && preparationTime > 0 && (
          <span className="inline-flex items-center gap-1 shrink-0">
            <Clock size={12} />
            <span>{preparationTime} phút</span>
          </span>
        )}
      </div>

      {dietary.length > 0 && (
        <div className="flex gap-1 shrink-0">
          {dietary.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs rounded-full font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

interface MenuCardRatingOrStatusProps {
  rating?: number;
  reviewCount?: number;
  isAvailable: boolean;
}

function MenuCardRatingOrStatus({ rating, reviewCount, isAvailable }: MenuCardRatingOrStatusProps) {
  if (typeof rating === 'number') {
    return (
      <div className="flex items-center gap-1 text-text-primary dark:text-white">
        <Star size={14} className="text-amber-500 fill-amber-500" />
        <span className="font-semibold">{rating}</span>
        {typeof reviewCount === 'number' && (
          <span className="text-text-secondary dark:text-gray-400">({reviewCount})</span>
        )}
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium ${
        isAvailable
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'text-rose-600 dark:text-rose-400'
      }`}
    >
      {isAvailable ? <CheckCircle2 size={13} /> : <Ban size={13} />}
      {isAvailable ? 'Đang phục vụ' : 'Tạm hết món'}
    </span>
  );
}

interface MenuCardActionButtonProps {
  name: string;
  isAvailable: boolean;
  isAdding: boolean;
  hasOptions: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function MenuCardActionButton({
  name,
  isAvailable,
  isAdding,
  hasOptions,
  onClick,
}: MenuCardActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!isAvailable}
      aria-label={isAvailable ? `Thêm ${name} vào giỏ hàng` : `${name} tạm hết hôm nay`}
      className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
        !isAvailable
          ? 'bg-gray-100 dark:bg-dark-card text-gray-500 dark:text-gray-400 cursor-not-allowed'
          : 'bg-primary hover:bg-primary-dark text-white shadow-sm'
      }`}
    >
      {!isAvailable ? (
        <>
          <Ban size={16} />
          <span>Tạm hết hôm nay</span>
        </>
      ) : (
        <>
          {isAdding ? <ShoppingBag size={16} className="animate-bounce" /> : <Plus size={16} />}
          <span>{hasOptions ? 'Tùy chọn & thêm' : 'Thêm vào giỏ'}</span>
        </>
      )}
    </button>
  );
}

function MenuCard<T extends MenuCardItem = MenuCardItem>({
  item,
  onQuickView,
  onAddToCart,
}: MenuCardProps<T>) {
  const [isAdding, setIsAdding] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const options = Array.isArray(item.options) ? item.options : [];
  const isAvailable = item.isAvailable !== false;
  const originalPrice = typeof item.originalPrice === 'number' ? item.originalPrice : undefined;
  const hasDiscount = originalPrice !== undefined && originalPrice > item.price;
  const discountPercent =
    hasDiscount && originalPrice ? Math.round((1 - item.price / originalPrice) * 100) : 0;
  const imageSrc = item.image || item.imageUrl || '';

  const handleActionClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isAvailable) return;
    if (options.length > 0) {
      onQuickView?.(item);
      return;
    }

    const added = onAddToCart
      ? onAddToCart(item)
      : addItem({ ...item, selectedOption: null, selectedOptionPrice: 0 });

    if (added) {
      setIsAdding(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setIsAdding(false), 800);
    }
  };

  return (
    <Motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      onClick={() => onQuickView?.(item)}
      className={`group flex flex-col bg-white dark:bg-dark-surface rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer border border-light-border dark:border-dark-border hover:border-primary/40 ${
        !isAvailable ? 'opacity-85' : ''
      }`}
    >
      <div className="relative overflow-hidden h-48 sm:h-52 bg-light-card dark:bg-dark-card">
        <SafeImage
          src={imageSrc}
          alt={item.name}
          fallbackType="dish"
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
            !isAvailable ? 'grayscale-[45%] brightness-90' : ''
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />

        <MenuCardTopBadges
          isPopular={item.isPopular}
          isNew={item.isNew}
          discountPercent={discountPercent}
          isAvailable={isAvailable}
          isPriceOverridden={item.isPriceOverridden}
        />
      </div>

      <div className="p-4 flex flex-col flex-1">
        <MenuCardMetaRow
          categoryName={item.category?.name}
          preparationTime={item.preparationTime}
          dietary={dietary}
        />

        <h3 className="text-base font-bold text-text-primary dark:text-white mb-1.5 line-clamp-1 group-hover:text-primary transition-colors">
          {item.name}
        </h3>

        <p className="text-text-secondary dark:text-gray-300 text-sm mb-4 line-clamp-2 flex-1">
          {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày tại chi nhánh.'}
        </p>

        <div className="flex items-center justify-between text-xs mb-3">
          <MenuCardRatingOrStatus
            rating={item.rating}
            reviewCount={item.reviewCount}
            isAvailable={isAvailable}
          />

          <div className="flex items-baseline gap-1.5">
            {hasDiscount && originalPrice !== undefined && (
              <span className="text-xs text-text-secondary dark:text-gray-400 line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
            <span className="text-lg font-bold text-primary">{formatPrice(item.price)}</span>
          </div>
        </div>

        <MenuCardActionButton
          name={item.name}
          isAvailable={isAvailable}
          isAdding={isAdding}
          hasOptions={options.length > 0}
          onClick={handleActionClick}
        />
      </div>
    </Motion.article>
  );
}

export default MenuCard;
