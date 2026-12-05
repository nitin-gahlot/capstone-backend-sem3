import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag } from 'lucide-react';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badges';
import Pagination from '../../components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useDebounce, useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/format';

const STATUSES = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENTS = ['Pending', 'Paid', 'Failed', 'Refunded'];

export default function AdminOrders() {
  useDocumentTitle('Manage orders');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const status = params.get('status') || '';
  const paymentStatus = params.get('paymentStatus') || '';
  const page = Number(params.get('page')) || 1;

  const { data, pagination, loading, error, reload } = useFetch(
    () => orderApi.listAll({ status: status || undefined, paymentStatus: paymentStatus || undefined, search: q || undefined, page, limit: 12 }),
    [status, paymentStatus, q, page]
  );

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle={pagination ? `${pagination.total} orders` : 'Fulfil and track customer orders'} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search order number..." value={search} onChange={(e) => { setSearch(e.target.value); update({ page: '' }); }} />
        </div>
        <select className="input" value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Order status">
          <option value="">All order statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input" value={paymentStatus} onChange={(e) => update({ paymentStatus: e.target.value })} aria-label="Payment status">
          <option value="">All payment statuses</option>
          {PAYMENTS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders found" message="Try changing the filters." />
      ) : (
        <>
          <div className={`card overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${o._id}`} className="font-mono font-semibold text-brand-700 hover:underline">{o.orderNumber}</Link>
                      <div className="text-xs text-slate-500">{formatDate(o.createdAt, true)}</div>
                    </td>
                    <td className="px-4 py-3"><p>{o.user?.name || '—'}</p><p className="text-xs text-slate-500">{o.user?.email}</p></td>
                    <td className="px-4 py-3">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td className="px-4 py-3"><span className="mr-1 text-xs text-slate-500">{o.paymentMethod === 'COD' ? 'COD' : 'Online'}</span><PaymentStatusBadge status={o.paymentStatus} /></td>
                    <td className="px-4 py-3"><OrderStatusBadge status={o.orderStatus} /></td>
                    <td className="px-4 py-3 text-right font-semibold">{formatPrice(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </div>
  );
}
