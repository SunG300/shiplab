// All amounts are integer cents. The first release offers free shipping at $75.
export const freeFrom = 7500;

export function shippingCents(subtotal, threshold = freeFrom) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new RangeError('Use non-negative whole cents');
  }
  return subtotal >= threshold ? 0 : 599;
}
