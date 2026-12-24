import { describe, expect, it } from 'vitest';
import { computeReservationDeposit } from './reservationDeposit';

describe('computeReservationDeposit', () => {
  it.each([
    [40500, 40500],
    [50000, 50000],
    [150000, 50000],
    [250000, 50000],
    [500000, 100000],
    [618000, 123000],
    [624900, 124000],
  ])('pre-order total %i gives deposit %i', (total, expected) => {
    expect(computeReservationDeposit(total)).toBe(expected);
  });
});
