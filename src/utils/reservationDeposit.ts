export const RESERVATION_MIN_DEPOSIT = 50_000;
export const RESERVATION_DEPOSIT_RATE = 0.2;

/**
 * Cùng quy tắc với Back-end: cọc = max(50.000đ, 20% tiền món làm tròn xuống hàng nghìn);
 * đơn món ≤ 50.000đ cọc đủ tổng tiền món. Chỉ dùng để hiển thị, số tiền thật do Back-end tính.
 */
export const computeReservationDeposit = (preOrdersTotal: number): number => {
  if (preOrdersTotal <= RESERVATION_MIN_DEPOSIT) {
    return preOrdersTotal;
  }
  const rateAmount = Math.floor((preOrdersTotal * RESERVATION_DEPOSIT_RATE) / 1000) * 1000;
  return Math.max(RESERVATION_MIN_DEPOSIT, rateAmount);
};
