import React, { createContext, useContext, useReducer, useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../auth/AuthContext';

export type CartDeliveryType = 'dine_in' | 'pickup';

export interface CartItemData {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
  imageUrl?: string | null;
  selectedOption?: string | null;
  selectedOptionPrice?: number;
  branchId?: string | null;
  branchName?: string | null;
  description?: string | null;
}

export type CartItemInput = Omit<CartItemData, 'quantity'> & { quantity?: number };

export interface CartState {
  items: CartItemData[];
  deliveryType: CartDeliveryType;
  coupon: string | null;
  branchId: string | null;
  branchName: string | null;
}

export interface CartContextValue extends CartState {
  totalItems: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  addItem: (item: CartItemInput) => boolean;
  replaceCartWithItem: (item: CartItemInput) => boolean;
  removeItem: (index: number) => void;
  updateQuantity: (index: number, quantity: number) => void;
  clearCart: () => void;
  setDeliveryType: (type: CartDeliveryType) => void;
}

type CartsByUser = Record<string, CartState>;

type CartAction =
  | { type: 'ADD_ITEM'; userId: string; payload: CartItemInput }
  | { type: 'REPLACE_WITH_ITEM'; userId: string; payload: CartItemInput }
  | { type: 'REMOVE_ITEM'; userId: string; payload: number }
  | { type: 'UPDATE_QUANTITY'; userId: string; payload: { index: number; quantity: number } }
  | { type: 'CLEAR_CART'; userId: string }
  | { type: 'SET_DELIVERY_TYPE'; userId: string; payload: CartDeliveryType };

const CartContext = createContext<CartContextValue | undefined>(undefined);

const LEGACY_CART_STORAGE_KEY = 'foodhub_cart_data';
const CART_STORAGE_PREFIX = 'foodhub_cart_data_';
const EMPTY_CART: CartState = {
  items: [],
  deliveryType: 'dine_in',
  coupon: null,
  branchId: null,
  branchName: null,
};

const getCartStorageKey = (userId: string): string => `${CART_STORAGE_PREFIX}${userId}`;

const parseStoredCart = (parsed: unknown): CartState => {
  if (!parsed || typeof parsed !== 'object') return EMPTY_CART;
  const record = parsed as Partial<CartState>;
  if (!Array.isArray(record.items)) return EMPTY_CART;

  const deliveryType: CartDeliveryType =
    record.deliveryType === 'pickup' || record.deliveryType === 'dine_in'
      ? record.deliveryType
      : 'dine_in';

  return {
    items: record.items as CartItemData[],
    deliveryType,
    coupon: record.coupon ? record.coupon : null,
    branchId: typeof record.branchId === 'string' && record.branchId ? record.branchId : null,
    branchName: typeof record.branchName === 'string' && record.branchName ? record.branchName : null,
  };
};

const readUserCartFromStorage = (userId: string): CartState => {
  if (!userId) return EMPTY_CART;
  try {
    const saved = localStorage.getItem(getCartStorageKey(userId));
    if (!saved) return EMPTY_CART;
    return parseStoredCart(JSON.parse(saved));
  } catch (err) {
    console.warn('Failed to read user cart from storage:', err);
    return EMPTY_CART;
  }
};

const getBaseCart = (state: CartsByUser, userId: string): CartState =>
  Object.prototype.hasOwnProperty.call(state, userId)
    ? state[userId]
    : readUserCartFromStorage(userId);

const resolveBranchField = (
  isFirstItem: boolean,
  currentValue: string | null,
  incomingValue?: string | null,
): string | null => {
  if (isFirstItem) {
    return incomingValue ? incomingValue : null;
  }
  if (currentValue) return currentValue;
  return incomingValue ? incomingValue : null;
};

const addItemToCart = (baseCart: CartState, payload: CartItemInput): CartState => {
  const addedQty = typeof payload.quantity === 'number' ? payload.quantity : 1;
  const isFirstItem = baseCart.items.length === 0;
  const nextBranchId = resolveBranchField(isFirstItem, baseCart.branchId, payload.branchId);
  const nextBranchName = resolveBranchField(isFirstItem, baseCart.branchName, payload.branchName);

  const existingIndex = baseCart.items.findIndex(
    (item) => item.id === payload.id && item.selectedOption === payload.selectedOption,
  );

  let nextItems: CartItemData[];
  if (existingIndex >= 0) {
    nextItems = baseCart.items.map((item, idx) =>
      idx === existingIndex
        ? { ...item, ...payload, quantity: item.quantity + addedQty }
        : item,
    );
  } else {
    nextItems = [...baseCart.items, { ...payload, quantity: addedQty }];
  }

  return {
    ...baseCart,
    branchId: nextBranchId,
    branchName: nextBranchName,
    items: nextItems,
  };
};

const updateCartItemQuantity = (
  baseCart: CartState,
  index: number,
  quantity: number,
): CartState | null => {
  if (index < 0 || index >= baseCart.items.length) return null;
  const nextQty = Math.max(1, quantity);
  const newItems = baseCart.items.map((item, idx) =>
    idx === index ? { ...item, quantity: nextQty } : item,
  );
  return { ...baseCart, items: newItems };
};

const cartReducer = (state: CartsByUser, action: CartAction): CartsByUser => {
  if (!action.userId) return state;
  const baseCart = getBaseCart(state, action.userId);

  switch (action.type) {
    case 'ADD_ITEM':
      return {
        ...state,
        [action.userId]: addItemToCart(baseCart, action.payload),
      };
    case 'REPLACE_WITH_ITEM': {
      const addedQty = typeof action.payload.quantity === 'number' ? action.payload.quantity : 1;
      return {
        ...state,
        [action.userId]: {
          ...EMPTY_CART,
          deliveryType: baseCart.deliveryType,
          branchId: action.payload.branchId ? action.payload.branchId : null,
          branchName: action.payload.branchName ? action.payload.branchName : null,
          items: [{ ...action.payload, quantity: addedQty }],
        },
      };
    }
    case 'REMOVE_ITEM': {
      const remainingItems = baseCart.items.filter((_, index) => index !== action.payload);
      const hasRemaining = remainingItems.length > 0;
      return {
        ...state,
        [action.userId]: {
          ...baseCart,
          items: remainingItems,
          branchId: hasRemaining ? baseCart.branchId : null,
          branchName: hasRemaining ? baseCart.branchName : null,
        },
      };
    }
    case 'UPDATE_QUANTITY': {
      const updatedCart = updateCartItemQuantity(
        baseCart,
        action.payload.index,
        action.payload.quantity,
      );
      if (!updatedCart) return state;
      return {
        ...state,
        [action.userId]: updatedCart,
      };
    }
    case 'CLEAR_CART':
      return { ...state, [action.userId]: EMPTY_CART };
    case 'SET_DELIVERY_TYPE':
      return {
        ...state,
        [action.userId]: { ...baseCart, deliveryType: action.payload },
      };
    default:
      return state;
  }
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartsByUser, dispatch] = useReducer(cartReducer, {});
  const { user, isAuthenticated, isCheckingAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeUserId = isAuthenticated && user?.id ? user.id : null;

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    } catch (err) {
      console.warn('Failed to remove legacy cart key:', err);
    }
  }, []);

  const currentCart = useMemo(() => {
    if (!activeUserId) return EMPTY_CART;
    if (Object.prototype.hasOwnProperty.call(cartsByUser, activeUserId)) {
      return cartsByUser[activeUserId];
    }
    return readUserCartFromStorage(activeUserId);
  }, [activeUserId, cartsByUser]);

  const persistedCart =
    activeUserId && Object.prototype.hasOwnProperty.call(cartsByUser, activeUserId)
      ? cartsByUser[activeUserId]
      : null;

  useEffect(() => {
    if (!activeUserId || !persistedCart) return;
    try {
      const storageKey = getCartStorageKey(activeUserId);
      if (persistedCart.items.length === 0 && !persistedCart.coupon) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(persistedCart));
      }
    } catch (err) {
      console.warn('Failed to persist user cart:', err);
    }
  }, [activeUserId, persistedCart]);

  const requireAuthenticated = useCallback(() => {
    if (isCheckingAuth) return false;
    if (!activeUserId) {
      toast.error('Vui lòng đăng nhập để thêm món vào giỏ hàng', { id: 'cart-auth-required' });
      navigate('/login', { state: { from: location } });
      return false;
    }
    return true;
  }, [isCheckingAuth, activeUserId, navigate, location]);

  const addItem = useCallback(
    (item: CartItemInput): boolean => {
      if (!requireAuthenticated() || !activeUserId) return false;
      dispatch({ type: 'ADD_ITEM', userId: activeUserId, payload: item });
      return true;
    },
    [requireAuthenticated, activeUserId],
  );

  const replaceCartWithItem = useCallback(
    (item: CartItemInput): boolean => {
      if (!requireAuthenticated() || !activeUserId) return false;
      dispatch({ type: 'REPLACE_WITH_ITEM', userId: activeUserId, payload: item });
      return true;
    },
    [requireAuthenticated, activeUserId],
  );

  const removeItem = useCallback(
    (index: number) => {
      if (!activeUserId) return;
      dispatch({ type: 'REMOVE_ITEM', userId: activeUserId, payload: index });
    },
    [activeUserId],
  );

  const updateQuantity = useCallback(
    (index: number, quantity: number) => {
      if (!activeUserId) return;
      dispatch({ type: 'UPDATE_QUANTITY', userId: activeUserId, payload: { index, quantity } });
    },
    [activeUserId],
  );

  const clearCart = useCallback(() => {
    if (!activeUserId) return;
    dispatch({ type: 'CLEAR_CART', userId: activeUserId });
  }, [activeUserId]);

  const setDeliveryType = useCallback(
    (type: CartDeliveryType) => {
      if (!activeUserId) return;
      dispatch({ type: 'SET_DELIVERY_TYPE', userId: activeUserId, payload: type });
    },
    [activeUserId],
  );

  const totalItems = currentCart.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = currentCart.items.reduce((sum, item) => {
    const optionPrice = item.selectedOptionPrice ? item.selectedOptionPrice : 0;
    return sum + (item.price + optionPrice) * item.quantity;
  }, 0);
  const deliveryFee = 0;
  const total = subtotal;

  return (
    <CartContext.Provider
      value={{
        ...currentCart,
        totalItems,
        subtotal,
        deliveryFee,
        total,
        addItem,
        replaceCartWithItem,
        removeItem,
        updateQuantity,
        clearCart,
        setDeliveryType,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = (): CartContextValue => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
