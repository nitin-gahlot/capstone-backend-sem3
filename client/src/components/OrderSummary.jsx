import { formatPrice } from '../utils/format';

// Price breakdown. `totals` always comes from the server.
export default function OrderSummary({ totals, children, title = 'Order summary' }) {
  return (
    <div className="card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-slate-600">Items</dt><dd>{formatPrice(totals.itemsTotal)}</dd></div>
        <div className="flex justify-between">
          <dt className="text-slate-600">Shipping</dt>
          <dd>{totals.shippingFee === 0 ? <span className="font-medium text-emerald-600">FREE</span> : formatPrice(totals.shippingFee)}</dd>
        </div>
        <div className="flex justify-between"><dt className="text-slate-600">Tax (5% GST)</dt><dd>{formatPrice(totals.tax)}</dd></div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
          <dt>Total</dt><dd>{formatPrice(totals.totalAmount)}</dd>
        </div>
      </dl>
      {children}
    </div>
  );
}
