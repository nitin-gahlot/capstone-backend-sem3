import { round2 } from './helpers.js';

// Single source of truth for order pricing. The client only displays what the server returns.
export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 49;
export const TAX_RATE = 0.05; // 5% (demo GST)

export function calculateTotals(items) {
  const itemsTotal = round2(items.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const shippingFee = itemsTotal === 0 || itemsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const tax = round2(itemsTotal * TAX_RATE);
  const totalAmount = round2(itemsTotal + shippingFee + tax);
  return { itemsTotal, shippingFee, tax, totalAmount };
}
