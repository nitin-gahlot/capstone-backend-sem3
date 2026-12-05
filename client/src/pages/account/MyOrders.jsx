import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Package } from 'lucide-react';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badges';
import Pagination from '../../components/ui/Pagination';
import SafeImage from '../../components/ui/SafeImage';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/format';

const TABS = ['', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function MyOrders() {
  useDocumentTitle('My orders');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useFetch(() => orderApi.mine({ status: status || undefined, page, limit: 8 }), [status, page]);

  return (
    <div>
      <PageHeader title="My orders" subtitle="Track, pay for or cancel your orders." />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t || 'all'} onClick={() => { setStatus(t); setPage(1); }} className={`btn btn-sm shrink-0 ${status === t ? 'btn-primary' : 'btn-secondary'}`}>
            {t || 'All'}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Package}
          title={status ? `No ${status.toLowerCase()} orders` : 'No orders yet'}
          message="When you place an order, it will show up here."
          action={<Link to="/products" className="btn btn-primary">Browse products</Link>}
        />
      ) : (
        <div className={`space-y-4 ${loading ? 'opacity-60' : ''}`}>
          {data.map((o) => (
            <Link key={o._id} to={`/account/orders/${o._id}`} className="card block p-5 transition hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-sm font-semibold">{o.orderNumber}</p>
                  <p className="text-xs text-slate-500">Placed on {formatDate(o.createdAt, true)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <OrderStatusBadge status={o.orderStatus} />
                  {o.paymentMethod === 'COD' && o.paymentStatus === 'Pending' ? <span className="badge bg-slate-100 text-slate-700">COD</span> : <PaymentStatusBadge status={o.paymentStatus} />}
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 pt-4">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 4).map((i, idx) => (
                    <SafeImage key={idx} src={i.image} alt={i.name} className="h-12 w-12 rounded-lg border-2 border-white object-cover" />
                  ))}
                  {o.items.length > 4 && <span className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-white bg-slate-100 text-xs font-semibold">+{o.items.length - 4}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold">{formatPrice(o.totalAmount)}</span>
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
              </div>
            </Link>
          ))}
          <Pagination pagination={pagination} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
