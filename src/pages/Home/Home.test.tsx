import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import { publicMenuService } from '../../services/publicMenuService';
import type { MenuCategory } from '../../types/menuCategory.type';
import type { MenuItem } from '../../types/menuItem.type';

vi.mock('../../services/publicMenuService', () => ({
  publicMenuService: {
    getCategories: vi.fn(),
    getMenuItems: vi.fn(),
  },
}));

vi.mock('../../features/menu/CartContext', () => ({
  useCart: () => ({
    addItem: vi.fn(),
  }),
}));

const mockedGetCategories = vi.mocked(publicMenuService.getCategories);
const mockedGetMenuItems = vi.mocked(publicMenuService.getMenuItems);

const sampleCategory: MenuCategory = {
  id: 'cat-1',
  name: 'Món Chính',
  isActive: true,
  order: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof window.IntersectionObserver === 'undefined') {
      class MockIntersectionObserver implements IntersectionObserver {
        readonly root = null;
        readonly rootMargin = '';
        readonly scrollMargin = '';
        readonly thresholds = [0];
        disconnect = vi.fn();
        observe = vi.fn();
        takeRecords = () => [];
        unobserve = vi.fn();
      }
      window.IntersectionObserver = MockIntersectionObserver;
    }
  });

  it('renders only items with a valid price and skips items whose price is null', async () => {
    const validItem: MenuItem = {
      id: 'item-1',
      name: 'Phở Bò Đặc Biệt',
      description: 'Nước dùng hầm xương',
      price: 85000,
      isFeatured: true,
      isActive: true,
      categoryId: 'cat-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const nullPriceItem: MenuItem = {
      id: 'item-2',
      name: 'Món Chưa Có Giá',
      description: 'Đang cập nhật giá',
      price: null as unknown as MenuItem['price'],
      isFeatured: true,
      isActive: true,
      categoryId: 'cat-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    mockedGetCategories.mockResolvedValue([sampleCategory]);
    mockedGetMenuItems.mockResolvedValue([validItem, nullPriceItem]);

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Phở Bò Đặc Biệt')).toBeInTheDocument();
    expect(screen.queryByText('Món Chưa Có Giá')).not.toBeInTheDocument();
    expect(screen.queryByText(/^0\s*₫$/)).not.toBeInTheDocument();
  });
});
