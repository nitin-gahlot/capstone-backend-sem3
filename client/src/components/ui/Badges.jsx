import { Star } from 'lucide-react';

const ORDER_STYLES = {
  Placed: 'bg-sky-100 text-sky-800',
  Confirmed: 'bg-indigo-100 text-indigo-800',
  Shipped: 'bg-amber-100 text-amber-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-red-100 text-red-700',
};
const PAYMENT_STYLES = {
  Pending: 'bg-slate-100 text-slate-700',
  Paid: 'bg-emerald-100 text-emerald-800',
  Failed: 'bg-red-100 text-red-700',
  Refunded: 'bg-violet-100 text-violet-800',
};

export const OrderStatusBadge = ({ status }) => <span className={`badge ${ORDER_STYLES[status] || 'bg-slate-100'}`}>{status}</span>;

export const PaymentStatusBadge = ({ status }) => (
  <span className={`badge ${PAYMENT_STYLES[status] || 'bg-slate-100'}`}>{status === 'Pending' ? 'Payment pending' : status}</span>
);

export function StockBadge({ stock }) {
  if (stock <= 0) return <span className="badge bg-red-100 text-red-700">Out of stock</span>;
  if (stock <= 5) return <span className="badge bg-amber-100 text-amber-800">Only {stock} left</span>;
  return <span className="badge bg-emerald-100 text-emerald-800">In stock</span>;
}

export function RatingStars({ value = 0, count, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value} out of 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-slate-500">({count})</span>}
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          type="button"
          key={i}
          onClick={() => onChange(i)}
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i > 1 ? 's' : ''}`}
          className="rounded p-0.5 transition hover:scale-110"
        >
          <Star size={26} className={i <= value ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-300'} />
        </button>
      ))}
    </div>
  );
}
