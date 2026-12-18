import React, { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { Star, Clock, X, Building2 } from 'lucide-react';
import SafeImage from '../../../components/common/SafeImage';
import { formatPrice } from '../../../utils/helpers';
import { PublicMenuDisplayItem } from '../../../types/menuItem.type';

interface ParallaxMenuDetailPanelProps {
  item: PublicMenuDisplayItem;
  branchName: string;
  onClose: () => void;
  onAdd: (item: PublicMenuDisplayItem, selectedOption: number | null) => boolean;
}

const ParallaxMenuDetailPanel: React.FC<ParallaxMenuDetailPanelProps> = ({
  item,
  branchName,
  onClose,
  onAdd,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const isAvailable = item.isAvailable !== false;
  const options = Array.isArray(item.options) ? item.options : [];
  const dietary = Array.isArray(item.dietary) ? item.dietary : [];
  const originalPrice = typeof item.originalPrice === 'number' ? item.originalPrice : null;
  const hasDiscount = originalPrice !== null && originalPrice > item.price;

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
            {hasDiscount && originalPrice !== null && (
              <span className="text-xs text-white/40 line-through">
                {formatPrice(originalPrice)}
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

export default ParallaxMenuDetailPanel;
