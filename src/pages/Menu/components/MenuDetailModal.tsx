import React, { useState } from 'react';
import { Ban, Building2, CheckCircle2, Clock, Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import SafeImage from '../../../components/common/SafeImage';
import { formatPrice } from '../../../utils/helpers';
import { PublicMenuDisplayItem } from '../../../types/menuItem.type';

interface MenuDetailModalProps {
  item: PublicMenuDisplayItem | null;
  branchName?: string;
  isOpen: boolean;
  onClose: () => void;
  onConfirmAdd: (
    item: PublicMenuDisplayItem,
    selectedOptionIndex: number | null,
    quantity: number,
  ) => boolean;
}

export const MenuDetailModal: React.FC<MenuDetailModalProps> = ({
  item,
  branchName,
  isOpen,
  onClose,
  onConfirmAdd,
}) => {
  const [selectionState, setSelectionState] = useState<{
    itemId: string;
    optionIndex: number | null;
    quantity: number;
  }>({
    itemId: '',
    optionIndex: null,
    quantity: 1,
  });

  if (!item) return null;

  const isSameItem = selectionState.itemId === item.id;
  const selectedOption = isSameItem ? selectionState.optionIndex : null;
  const quantity = isSameItem ? selectionState.quantity : 1;

  const options = Array.isArray(item.options) ? item.options : [];
  const optionExtraPrice =
    selectedOption !== null && options[selectedOption]
      ? Number(options[selectedOption].priceAdd) || 0
      : 0;
  const unitPrice = item.price + optionExtraPrice;
  const hasDiscount = typeof item.originalPrice === 'number' && item.originalPrice > item.price;

  const handleSetOption = (index: number) => {
    setSelectionState({
      itemId: item.id,
      optionIndex: index,
      quantity,
    });
  };

  const handleSetQuantity = (nextQuantity: number) => {
    setSelectionState({
      itemId: item.id,
      optionIndex: selectedOption,
      quantity: Math.max(1, nextQuantity),
    });
  };

  const handleAddClick = () => {
    if (!item.isAvailable) return;
    const added = onConfirmAdd(item, selectedOption, quantity);
    if (added) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item.name}
      subtitle={item.category?.name || 'Chi tiết món ăn'}
      size="md"
    >
      <div className="space-y-5">
        <div className="relative h-56 w-full rounded-xl overflow-hidden bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border">
          <SafeImage
            src={item.image || item.imageUrl}
            alt={item.name}
            fallbackType="dish"
            className={`w-full h-full object-cover ${!item.isAvailable ? 'grayscale-[45%] opacity-75' : ''}`}
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
            {item.isPopular && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary text-white text-xs font-semibold rounded-full shadow-sm">
                <Sparkles size={12} />
                Nổi bật
              </span>
            )}
            {item.isPriceOverridden && (
              <span className="px-2.5 py-1 bg-amber-500 text-white text-xs font-semibold rounded-full shadow-sm">
                Giá riêng tại chi nhánh
              </span>
            )}
          </div>
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${
                item.isAvailable
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-900/90 text-white'
              }`}
            >
              {item.isAvailable ? <CheckCircle2 size={13} /> : <Ban size={13} />}
              {item.isAvailable ? 'Đang phục vụ' : 'Tạm hết hôm nay'}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {branchName && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-light-card dark:bg-dark-card text-xs font-medium text-text-primary dark:text-gray-200 border border-light-border dark:border-dark-border">
              <Building2 size={14} className="text-primary shrink-0" />
              <span>Chi nhánh: {branchName}</span>
            </div>
          )}

          <p className="text-sm leading-relaxed text-text-secondary dark:text-gray-300">
            {item.description || 'Món ăn được chế biến tươi ngon mỗi ngày theo công thức chuẩn vị FoodHub.'}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary dark:text-gray-300">
            {item.preparationTime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-primary" />
                Thời gian chế biến: {item.preparationTime} phút
              </span>
            )}
            {item.isPriceOverridden && (
              <span>
                Giá chuỗi niêm yết:{' '}
                <strong className="text-text-primary dark:text-white">{formatPrice(item.basePrice)}</strong>
              </span>
            )}
          </div>
        </div>

        {options.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-text-primary dark:text-white mb-2">
              Tùy chọn món:
            </p>
            <div className="space-y-2">
              {options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => handleSetOption(idx)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/10 text-primary dark:text-primary-light font-semibold'
                        : 'border-light-border dark:border-dark-border text-text-primary dark:text-gray-200 hover:border-primary/50'
                    }`}
                  >
                    <span>{opt.name}</span>
                    <span>{opt.priceAdd > 0 ? `+${formatPrice(opt.priceAdd)}` : 'Mặc định'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-light-border dark:border-dark-border flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-primary">
                {formatPrice(unitPrice * quantity)}
              </span>
              {hasDiscount && item.originalPrice !== null && (
                <span className="text-sm text-text-secondary dark:text-gray-400 line-through">
                  {formatPrice(item.originalPrice * quantity)}
                </span>
              )}
            </div>
            {quantity > 1 && (
              <p className="text-xs text-text-secondary dark:text-gray-400">
                {formatPrice(unitPrice)} / phần
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {item.isAvailable && (
              <div className="flex items-center gap-1.5 bg-light-card dark:bg-dark-card rounded-full p-1 border border-light-border dark:border-dark-border">
                <button
                  type="button"
                  onClick={() => handleSetQuantity(quantity - 1)}
                  disabled={quantity <= 1}
                  aria-label="Giảm số lượng"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-text-primary dark:text-white hover:bg-white dark:hover:bg-dark-surface disabled:opacity-40 transition-colors"
                >
                  <Minus size={14} />
                </button>
                <span className="w-7 text-center text-sm font-bold text-text-primary dark:text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => handleSetQuantity(quantity + 1)}
                  aria-label="Tăng số lượng"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-text-primary dark:text-white hover:bg-white dark:hover:bg-dark-surface transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddClick}
              disabled={!item.isAvailable}
              className={`px-6 py-3 rounded-full text-sm font-semibold flex items-center gap-2 transition-colors ${
                item.isAvailable
                  ? 'bg-primary hover:bg-primary-dark text-white shadow-md'
                  : 'bg-gray-200 dark:bg-dark-card text-gray-500 dark:text-gray-400 cursor-not-allowed'
              }`}
            >
              {item.isAvailable ? <ShoppingBag size={16} /> : <Ban size={16} />}
              <span>{item.isAvailable ? 'Thêm vào giỏ' : 'Tạm hết hôm nay'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default MenuDetailModal;
