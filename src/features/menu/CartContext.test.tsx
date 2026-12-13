import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CartProvider, useCart } from './CartContext';
import { useAuth } from '../auth/AuthContext';
import type { IAuthContext } from '../../types/auth.type';
import type { AuthUser } from '../auth/types/auth.type';

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockedUseAuth = vi.mocked(useAuth);

const createAuthUser = (id: string): AuthUser => ({
  id,
  fullName: 'Customer',
  email: `${id}@foodhub.vn`,
  provider: 'LOCAL',
  role: 'USER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const setAuth = (user: AuthUser | null, isCheckingAuth = false) => {
  const value: IAuthContext = {
    user,
    isAuthenticated: Boolean(user),
    isLoading: false,
    isCheckingAuth,
    checkAuth: vi.fn(),
    updateUserProfile: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    requestRegisterOtp: vi.fn(),
    register: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    resendOtp: vi.fn(),
  };
  mockedUseAuth.mockReturnValue(value);
};

const CartProbe = () => {
  const {
    items,
    branchId,
    branchName,
    deliveryType,
    totalItems,
    subtotal,
    total,
    addItem,
    replaceCartWithItem,
    updateQuantity,
    removeItem,
    clearCart,
    setDeliveryType,
  } = useCart();

  return (
    <div>
      <span data-testid="total-items">{totalItems}</span>
      <span data-testid="subtotal">{subtotal}</span>
      <span data-testid="total">{total}</span>
      <span data-testid="branch">{branchId ?? 'none'}</span>
      <span data-testid="branch-name">{branchName ?? 'none'}</span>
      <span data-testid="delivery-type">{deliveryType}</span>
      <span data-testid="items-count">{items.length}</span>
      <button
        type="button"
        onClick={() =>
          addItem({
            id: 'item-1',
            name: 'Phở bò',
            price: 60000,
            selectedOption: 'Tô lớn',
            selectedOptionPrice: 15000,
            branchId: 'br-1',
            branchName: 'Chi nhánh Q1',
            quantity: 2,
          })
        }
      >
        add-pho
      </button>
      <button
        type="button"
        onClick={() =>
          addItem({
            id: 'item-1',
            name: 'Phở bò',
            price: 60000,
            selectedOption: 'Tô nhỏ',
            selectedOptionPrice: 0,
            branchId: 'br-1',
            branchName: 'Chi nhánh Q1',
          })
        }
      >
        add-pho-small
      </button>
      <button
        type="button"
        onClick={() =>
          replaceCartWithItem({
            id: 'item-2',
            name: 'Cơm tấm',
            price: 55000,
            branchId: 'br-2',
            branchName: 'Chi nhánh Q3',
            quantity: 1,
          })
        }
      >
        replace-com
      </button>
      <button type="button" onClick={() => updateQuantity(0, 0)}>
        clamp-qty
      </button>
      <button type="button" onClick={() => updateQuantity(0, 5)}>
        set-qty-5
      </button>
      <button type="button" onClick={() => removeItem(0)}>
        remove-first
      </button>
      <button type="button" onClick={() => clearCart()}>
        clear-cart
      </button>
      <button type="button" onClick={() => setDeliveryType('pickup')}>
        set-pickup
      </button>
    </div>
  );
};

const renderCart = (initialRoute = '/menu') =>
  render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <CartProvider>
        <Routes>
          <Route path="/menu" element={<CartProbe />} />
          <Route path="/login" element={<div>LOGIN_ROUTE</div>} />
        </Routes>
      </CartProvider>
    </MemoryRouter>,
  );

describe('CartContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('throws when useCart is used outside CartProvider', () => {
    const Bad = () => {
      useCart();
      return null;
    };
    expect(() => render(<Bad />)).toThrow('useCart must be used within CartProvider');
  });

  it('removes legacy shared cart key on mount and redirects unauthenticated user on addItem', () => {
    localStorage.setItem('foodhub_cart_data', JSON.stringify({ items: [{ id: 'old' }] }));
    setAuth(null, false);
    renderCart();

    expect(localStorage.getItem('foodhub_cart_data')).toBeNull();

    act(() => {
      screen.getByText('add-pho').click();
    });

    expect(toast.error).toHaveBeenCalledWith(
      'Vui lòng đăng nhập để thêm món vào giỏ hàng',
      { id: 'cart-auth-required' },
    );
    expect(screen.getByText('LOGIN_ROUTE')).toBeInTheDocument();
  });

  it('merges same item+option, separates different options, and calculates totals with option prices', () => {
    setAuth(createAuthUser('user-a'));
    renderCart();

    act(() => {
      screen.getByText('add-pho').click();
    });
    expect(screen.getByTestId('total-items')).toHaveTextContent('2');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('150000'); // (60000 + 15000) * 2
    expect(screen.getByTestId('branch')).toHaveTextContent('br-1');

    act(() => {
      screen.getByText('add-pho').click();
    });
    expect(screen.getByTestId('items-count')).toHaveTextContent('1');
    expect(screen.getByTestId('total-items')).toHaveTextContent('4');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('300000');

    act(() => {
      screen.getByText('add-pho-small').click();
    });
    expect(screen.getByTestId('items-count')).toHaveTextContent('2');
    expect(screen.getByTestId('total-items')).toHaveTextContent('5');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('360000');

    const stored = JSON.parse(localStorage.getItem('foodhub_cart_data_user-a') || '{}');
    expect(stored.items).toHaveLength(2);
  });

  it('supports updateQuantity clamping, replaceCartWithItem preserving deliveryType, removeItem, and clearCart', () => {
    setAuth(createAuthUser('user-b'));
    renderCart();

    act(() => {
      screen.getByText('add-pho').click();
      screen.getByText('set-pickup').click();
    });
    expect(screen.getByTestId('delivery-type')).toHaveTextContent('pickup');

    act(() => {
      screen.getByText('clamp-qty').click();
    });
    expect(screen.getByTestId('total-items')).toHaveTextContent('1');

    act(() => {
      screen.getByText('set-qty-5').click();
    });
    expect(screen.getByTestId('total-items')).toHaveTextContent('5');

    act(() => {
      screen.getByText('replace-com').click();
    });
    expect(screen.getByTestId('branch')).toHaveTextContent('br-2');
    expect(screen.getByTestId('branch-name')).toHaveTextContent('Chi nhánh Q3');
    expect(screen.getByTestId('delivery-type')).toHaveTextContent('pickup');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('55000');

    act(() => {
      screen.getByText('remove-first').click();
    });
    expect(screen.getByTestId('items-count')).toHaveTextContent('0');
    expect(screen.getByTestId('branch')).toHaveTextContent('none');
    expect(localStorage.getItem('foodhub_cart_data_user-b')).toBeNull();

    act(() => {
      screen.getByText('add-pho').click();
      screen.getByText('clear-cart').click();
    });
    expect(screen.getByTestId('total-items')).toHaveTextContent('0');
    expect(localStorage.getItem('foodhub_cart_data_user-b')).toBeNull();
  });

  it('isolates cart storage across different user IDs', () => {
    localStorage.setItem(
      'foodhub_cart_data_user-1',
      JSON.stringify({
        items: [{ id: 'm1', name: 'Món 1', price: 30000, quantity: 2 }],
        deliveryType: 'pickup',
        branchId: 'br-1',
        branchName: 'Q1',
      }),
    );

    setAuth(createAuthUser('user-2'));
    renderCart();

    expect(screen.getByTestId('total-items')).toHaveTextContent('0');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('0');
  });
});
