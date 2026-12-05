import { Check, CircleX, Package, PackageCheck, Truck, ClipboardCheck } from 'lucide-react';
import { formatDate } from '../utils/format';

const STEPS = [
  { status: 'Placed', icon: Package },
  { status: 'Confirmed', icon: ClipboardCheck },
  { status: 'Shipped', icon: Truck },
  { status: 'Delivered', icon: PackageCheck },
];

// Progress tracker for an order, plus the full event log underneath.
export default function OrderTimeline({ order }) {
  const cancelled = order.orderStatus === 'Cancelled';
  const reachedIndex = STEPS.findIndex((s) => s.status === order.orderStatus);
  const firstAt = (status) => order.statusHistory.find((h) => h.status === status)?.at;

  return (
    <div>
      {cancelled ? (
        <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-red-800">
          <CircleX />
          <div>
            <p className="font-semibold">Order cancelled</p>
            <p className="text-sm">
              {order.cancelReason} · {formatDate(order.cancelledAt, true)}
            </p>
          </div>
        </div>
      ) : (
        <ol className="grid grid-cols-4">
          {STEPS.map((step, i) => {
            const done = i <= reachedIndex;
            const Icon = done && i < reachedIndex ? Check : step.icon;
            return (
              <li key={step.status} className="relative flex flex-col items-center text-center">
                {i > 0 && (
                  <span className={`absolute top-5 right-1/2 h-0.5 w-full ${i <= reachedIndex ? 'bg-brand-600' : 'bg-slate-200'}`} aria-hidden />
                )}
                <span
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    done ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className={`mt-2 text-xs font-semibold sm:text-sm ${done ? 'text-slate-900' : 'text-slate-400'}`}>{step.status}</span>
                {done && <span className="hidden text-xs text-slate-500 sm:block">{formatDate(firstAt(step.status))}</span>}
              </li>
            );
          })}
        </ol>
      )}

      <details className="mt-6 group">
        <summary className="cursor-pointer text-sm font-medium text-brand-600 hover:underline">Full activity log ({order.statusHistory.length})</summary>
        <ul className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={i} className="text-sm">
              <span className="font-medium text-slate-900">{h.status}</span>
              {h.note && <span className="text-slate-600"> — {h.note}</span>}
              <div className="text-xs text-slate-500">{formatDate(h.at, true)}</div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
