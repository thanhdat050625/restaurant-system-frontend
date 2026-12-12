import { describe, it, expect } from 'vitest';
import { formatPrice, formatDate, truncateText, generateStars } from './helpers';

describe('utils/helpers', () => {
  describe('formatPrice', () => {
    it('formats numeric amounts as VND currency', () => {
      const formatted = formatPrice(50000);
      expect(formatted).toContain('50.000');
      expect(formatted).toContain('₫');
      expect(formatPrice(0)).toContain('0');
    });
  });

  describe('formatDate', () => {
    it('formats date strings using Vietnamese locale', () => {
      const formatted = formatDate('2026-10-30T00:00:00.000Z');
      expect(formatted).toContain('2026');
      expect(formatted).toContain('30');
    });
  });

  describe('truncateText', () => {
    it('returns original text when length is within maxLength', () => {
      expect(truncateText('Phở bò', 10)).toBe('Phở bò');
      expect(truncateText('12345', 5)).toBe('12345');
    });

    it('truncates text and appends ellipsis when exceeding maxLength', () => {
      expect(truncateText('Bún bò Huế đặc biệt', 10)).toBe('Bún bò Huế...');
    });
  });

  describe('generateStars', () => {
    it('generates 5 star tokens for integer and fractional ratings', () => {
      expect(generateStars(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
      expect(generateStars(3)).toEqual(['full', 'full', 'full', 'empty', 'empty']);
      expect(generateStars(3.5)).toEqual(['full', 'full', 'full', 'half', 'empty']);
      expect(generateStars(4.2)).toEqual(['full', 'full', 'full', 'full', 'half']);
      expect(generateStars(5)).toEqual(['full', 'full', 'full', 'full', 'full']);
    });
  });
});
