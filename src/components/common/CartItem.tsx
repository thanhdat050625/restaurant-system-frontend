import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { CartItemData } from '../../features/menu/CartContext';
import { formatPrice } from '../../utils/helpers';
import SafeImage from './SafeImage';

interface CartItemProps {
  item: CartItemData;
  index: number;
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemove: (index: number) => void;
}

const CartItem: React.FC<CartItemProps> = ({ item, index, onUpdateQuantity, onRemove }) => {
  const optionPrice = item.selectedOptionPrice ? item.selectedOptionPrice : 0;
  const itemTotal = (item.price + optionPrice) * item.quantity;

  return (
    <div className="flex gap-4 p-4 bg-white dark:bg-dark-surface rounded-2xl border border-light-border dark:border-dark-border hover:border-primary/30 transition-all duration-300">
      <SafeImage
        src={item.image ?? item.imageUrl}
        alt={item.name}
        fallbackType="dish"
        className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shrink-0"
      />

      <div className="flex-1 min-w-0">
        <h4 className="text-sm sm:text-base font-semibold text-text-primary dark:text-white line-clamp-1">
          {item.name}
        </h4>
        {item.selectedOption && (
          <p className="text-xs text-text-secondary dark:text-text-light mt-0.5">
            {item.selectedOption}
          </p>
        )}
        <p className="text-primary font-bold mt-1">
          {formatPrice(item.price + optionPrice)}
        </p>

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateQuantity(index, item.quantity - 1)}
              disabled={item.quantity <= 1}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-light-card dark:bg-dark-card hover:bg-primary/10 text-text-primary dark:text-white disabled:opacity-40 transition-colors"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center font-semibold text-text-primary dark:text-white">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(index, item.quantity + 1)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-text-primary dark:text-white">
              {formatPrice(itemTotal)}
            </span>
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-error/10 text-text-light hover:text-error transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartItem;
