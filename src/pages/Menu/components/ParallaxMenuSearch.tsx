import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Search, X, UtensilsCrossed, Tag } from 'lucide-react';
import SafeImage from '../../../components/common/SafeImage';
import { formatPrice } from '../../../utils/helpers';
import { MenuCategory } from '../../../types/menuCategory.type';
import { PublicMenuDisplayItem } from '../../../types/menuItem.type';
import { toMenuSlug } from '../menuHelpers';

interface ParallaxMenuSearchProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  branchItems: PublicMenuDisplayItem[];
  categories: MenuCategory[];
  onSelectDish: (item: PublicMenuDisplayItem) => void;
  onSelectCategory: (slug: string) => void;
}

const normalizeKeyword = (value: string): string => toMenuSlug(value).replace(/-/g, ' ');

const MAX_DISH_RESULTS = 8;
const MAX_CATEGORY_RESULTS = 6;

const ParallaxMenuSearch: React.FC<ParallaxMenuSearchProps> = ({
  isOpen,
  onToggle,
  onClose,
  branchItems,
  categories,
  onSelectDish,
  onSelectCategory,
}) => {
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 60);

    const handleOutsideClick = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        e.target instanceof Node &&
        !wrapperRef.current.contains(e.target)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const categoryEntries = useMemo(() => {
    const counts = new Map<string, number>();
    const fallbackMap = new Map<string, { id: string; name: string }>();

    for (const item of branchItems) {
      if (!item.categoryId) continue;
      counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
      if (item.category?.name && !fallbackMap.has(item.categoryId)) {
        fallbackMap.set(item.categoryId, { id: item.categoryId, name: item.category.name });
      }
    }

    const merged: Array<{ id: string; name: string; slug: string; count: number }> = [];
    const seenIds = new Set<string>();

    for (const cat of categories) {
      const count = counts.get(cat.id) || 0;
      if (count === 0) continue;
      seenIds.add(cat.id);
      merged.push({ id: cat.id, name: cat.name, slug: toMenuSlug(cat.name) || cat.id, count });
    }

    for (const [id, cat] of fallbackMap.entries()) {
      if (seenIds.has(id)) continue;
      merged.push({ id, name: cat.name, slug: toMenuSlug(cat.name) || id, count: counts.get(id) || 0 });
    }

    return merged;
  }, [branchItems, categories]);

  const normalizedQuery = normalizeKeyword(query);

  const matchedCategories = useMemo(() => {
    if (!normalizedQuery) return categoryEntries.slice(0, MAX_CATEGORY_RESULTS);
    return categoryEntries
      .filter((cat) => normalizeKeyword(cat.name).includes(normalizedQuery))
      .slice(0, MAX_CATEGORY_RESULTS);
  }, [categoryEntries, normalizedQuery]);

  const matchedDishes = useMemo(() => {
    if (!normalizedQuery) return [];
    return branchItems
      .filter((item) => {
        const dishMatch = normalizeKeyword(item.name).includes(normalizedQuery);
        const catMatch = item.category?.name
          ? normalizeKeyword(item.category.name).includes(normalizedQuery)
          : false;
        return dishMatch || catMatch;
      })
      .slice(0, MAX_DISH_RESULTS);
  }, [branchItems, normalizedQuery]);

  const handleDishPick = (item: PublicMenuDisplayItem) => {
    onSelectDish(item);
    setQuery('');
    onClose();
  };

  const handleCategoryPick = (slug: string) => {
    onSelectCategory(slug);
    setQuery('');
    onClose();
  };

  const hasQuery = normalizedQuery.length > 0;
  const hasNoResults = hasQuery && matchedCategories.length === 0 && matchedDishes.length === 0;

  return (
    <div
      ref={wrapperRef}
      className="relative pointer-events-auto"
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={branchItems.length === 0}
        aria-expanded={isOpen}
        aria-label="Tìm kiếm món ăn hoặc danh mục"
        title="Tìm món ăn hoặc danh mục"
        className={`w-[50px] h-[50px] rounded-2xl backdrop-blur-xl border flex items-center justify-center transition-all shadow-[0_12px_36px_rgba(0,0,0,0.35)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? 'bg-black/80 border-primary/80 ring-2 ring-primary/25 text-primary'
            : 'bg-black/45 hover:bg-black/75 border-white/15 hover:border-white/30 text-white/80 hover:text-white'
        }`}
      >
        {isOpen ? <X size={18} /> : <Search size={18} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <Motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Tìm kiếm thực đơn"
            className="absolute right-0 mt-2.5 w-[290px] sm:w-[360px] rounded-2xl bg-[#0d0a08]/92 backdrop-blur-2xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden"
          >
            <div className="p-3 border-b border-white/10 bg-white/[0.03]">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tên món hoặc danh mục..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/[0.08] border border-white/15 text-sm text-white placeholder:text-white/45 outline-none focus:border-primary/80"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto p-2.5 space-y-3">
              {matchedCategories.length > 0 && (
                <div className="space-y-1.5">
                  <div className="px-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
                    <Tag size={11} className="text-primary" />
                    <span>Danh mục</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {matchedCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryPick(cat.slug)}
                        className="px-2.5 py-1.5 rounded-full bg-white/[0.07] hover:bg-primary/25 border border-white/10 hover:border-primary/50 text-xs text-white/85 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span className="truncate max-w-[160px]">{cat.name}</span>
                        <span className="text-[10px] text-white/45 font-mono">{cat.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedDishes.length > 0 && (
                <div className="space-y-1">
                  <div className="px-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/45">
                    <UtensilsCrossed size={11} className="text-primary" />
                    <span>Món ăn ({matchedDishes.length})</span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {matchedDishes.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleDishPick(item)}
                        className="w-full px-2 py-2 rounded-xl hover:bg-white/[0.08] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/10 shrink-0">
                          <SafeImage
                            src={item.image || item.imageUrl}
                            alt={item.name}
                            fallbackType="dish"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-white/50">
                            {item.category?.name && (
                              <span className="truncate">{item.category.name}</span>
                            )}
                            {item.isAvailable === false && (
                              <span className="text-rose-400 font-medium shrink-0">Hết món</span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-primary whitespace-nowrap shrink-0">
                          {formatPrice(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasNoResults && (
                <p className="py-6 text-center text-xs text-white/50">
                  Không tìm thấy món ăn hoặc danh mục phù hợp.
                </p>
              )}

              {!hasQuery && matchedCategories.length === 0 && (
                <p className="py-4 text-center text-xs text-white/50">
                  Gõ tên món để chuyển nhanh tới slide món ăn.
                </p>
              )}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ParallaxMenuSearch;
