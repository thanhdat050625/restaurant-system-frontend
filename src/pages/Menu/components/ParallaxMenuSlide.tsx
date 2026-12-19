import React from 'react';
import { motion as Motion } from 'framer-motion';
import { Star, Clock, Plus, ShoppingBag, Ban } from 'lucide-react';
import SafeImage from '../../../components/common/SafeImage';
import { formatPrice } from '../../../utils/helpers';
import { PublicMenuDisplayItem } from '../../../types/menuItem.type';

interface ParallaxMenuSlideProps {
  item: PublicMenuDisplayItem;
  isActive: boolean;
  onAddToCart: (item: PublicMenuDisplayItem) => void;
  onOpenDetail: (item: PublicMenuDisplayItem) => void;
  isAdding: boolean;
}

const getAddToCartLabel = (isAvailable: boolean, hasOptions: boolean): string => {
  if (!isAvailable) return 'Tạm hết hôm nay';
  return hasOptions ? 'Tùy chọn & thêm' : 'Thêm vào giỏ';
};

const renderAddToCartIcon = (isAvailable: boolean, isAdding: boolean): React.ReactNode => {
  if (!isAvailable) return <Ban size={20} />;
  if (isAdding) return <ShoppingBag size={20} className="animate-bounce" />;
  return <Plus size={20} />;
};

const SlideBadges: React.FC<{
  item: PublicMenuDisplayItem;
  isAvailable: boolean;
  dietary: string[];
}> = ({ item, isAvailable, dietary }) => (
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
);

const ParallaxMenuSlide: React.FC<ParallaxMenuSlideProps> = ({
  item,
  isActive,
  onAddToCart,
  onOpenDetail,
  isAdding,
}) => {
  const isAvailable = item.isAvailable !== false;
  const options = Array.isArray(item.options) ? item.options : [];
  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const originalPrice = typeof item.originalPrice === 'number' ? item.originalPrice : null;
  const hasDiscount = originalPrice !== null && originalPrice > item.price;

  return (
    <div className="relative w-full h-full flex items-end justify-start overflow-hidden">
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

      <div
        className="absolute inset-0 z-[5] pointer-events-none"
        style={{ background: 'radial-gradient(circle at center, transparent 20%, rgba(0,0,0,0.6) 100%)' }}
      />

      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.0) 80%)',
        }}
      />

      <Motion.div
        className="relative z-20 w-full px-6 sm:px-8 md:px-20 pb-14 md:pb-20 pr-16 sm:pr-24 text-white"
        animate={{
          opacity: isActive ? 1 : 0,
          y: isActive ? 0 : 32,
        }}
        transition={{ duration: 0.65, delay: isActive ? 0.18 : 0, ease: [0.22, 1, 0.36, 1] }}
      >
        <SlideBadges item={item} isAvailable={isAvailable} dietary={dietary} />

        <h2
          className="text-4xl sm:text-6xl md:text-7xl font-black text-white mb-3 leading-[1.05] tracking-tight"
          style={{
            fontFamily: '"Palatino Linotype", Georgia, serif',
            textShadow: '0 2px 20px rgba(0,0,0,0.6)',
          }}
        >
          {item.name}
        </h2>

        <p className="text-white/75 text-base md:text-lg font-light mb-7 max-w-2xl leading-relaxed line-clamp-3">
          {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày theo tiêu chuẩn FoodHub.'}
        </p>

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
              {hasDiscount && originalPrice !== null && (
                <span className="text-sm text-white/45 line-through">
                  {formatPrice(originalPrice)}
                </span>
              )}
            </div>
          </div>

          {typeof item.rating === 'number' && (
            <>
              <div className="w-px h-10 bg-white/15" />
              <div className="flex flex-col">
                <span className="text-white/40 text-[10px] uppercase tracking-widest mb-0.5">
                  Đánh giá
                </span>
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
                <span className="text-white/40 text-[10px] uppercase tracking-widest mb-0.5">
                  Thời gian
                </span>
                <span className="flex items-center gap-1 text-xl font-bold">
                  <Clock size={18} />
                  {item.preparationTime}
                  <span className="text-sm font-normal ml-0.5">phút</span>
                </span>
              </div>
            </>
          )}
        </div>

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
            {renderAddToCartIcon(isAvailable, isAdding)}
            {getAddToCartLabel(isAvailable, options.length > 0)}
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

export default ParallaxMenuSlide;
