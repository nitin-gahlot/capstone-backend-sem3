import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Boxes, IndianRupee, ShoppingBag, Users } from 'lucide-react';
import { OrderStatusBadge } from '../../components/ui/Badges';
import SafeImage from '../../components/ui/SafeImage';
import { ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/format';

const STATUS_ORDER = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

function StatTile({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="card flex items-center gap-4 p-5 transition hover:shadow-md">
      <span className="rounded-lg bg-brand-50 p-3 text-brand-600"><Icon size={22} /></span>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-2xl font-bold">{value}</p>
      </div>
    </Link>
  );
}

// Single-series bar chart of sales over the last 7 days, with a hover tooltip per bar.
function SalesChart({ days }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...days.map((d) => d.sales), 1);
  const total = days.reduce((s, d) => s + d.sales, 0);
  const dayLabel = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });

  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Sales · last 7 days</h2>
        <p className="text-sm text-slate-500">Total <span className="font-semibold text-slate-900">{formatPrice(total)}</span></p>
      </div>
      <div className="relative mt-6 flex h-48 items-end gap-[2px] border-b border-slate-200" role="img" aria-label="Bar chart of daily sales for the last 7 days">
        {days.map((d, i) => (
          <div
            key={d.date}
            className="group relative flex h-full flex-1 items-end justify-center px-1 sm:px-3"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div
              className={`w-full max-w-12 rounded-t-[4px] transition-colors ${hover === i ? 'bg-brand-700' : 'bg-brand-500'}`}
              style={{ height: d.sales ? `${Math.max(3, (d.sales / max) * 100)}%` : '2px', opacity: d.sales ? 1 : 0.3 }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg bg-slate-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg">
                <p className="font-semibold">{formatDate(d.date)}</p>
                <p>{formatPrice(d.sales)} · {d.orders} order{d.orders === 1 ? '' : 's'}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] text-center text-xs text-slate-500">
        {days.map((d) => <span key={d.date} className="flex-1">{dayLabel(d.date)}</span>)}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-slate-500 hover:text-slate-700">View as table</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-xs text-slate-500"><tr><th className="py-1">Date</th><th>Orders</th><th className="text-right">Sales</th></tr></thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date} className="border-t border-slate-100"><td className="py-1">{formatDate(d.date)}</td><td>{d.orders}</td><td className="text-right">{formatPrice(d.sales)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export default function Dashboard() {
  useDocumentTitle('Admin dashboard');
  const { data, loading, error, reload } = useFetch(() => adminApi.stats(), []);

  if (loading) return <PageLoader label="Loading dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Store performance at a glance." actions={<Link to="/admin/products/new" className="btn btn-primary">Add product</Link>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={IndianRupee} label={`Revenue (${data.paidOrders} paid orders)`} value={formatPrice(data.revenue)} to="/admin/orders?paymentStatus=Paid" />
        <StatTile icon={ShoppingBag} label="Total orders" value={data.totalOrders} to="/admin/orders" />
        <StatTile icon={Boxes} label={`Products in ${data.categories} categories`} value={data.products} to="/admin/products" />
        <StatTile icon={Users} label="Customers" value={data.customers} to="/admin/users" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <SalesChart days={data.last7Days} />
        <div className="card p-5">
          <h2 className="font-semibold">Orders by status</h2>
          <ul className="mt-4 space-y-3">
            {STATUS_ORDER.map((s) => (
              <li key={s}>
                <Link to={`/admin/orders?status=${s}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-50">
                  <OrderStatusBadge status={s} />
                  <span className="font-semibold">{data.ordersByStatus[s] || 0}</span>
                </Link>
              </li>
            ))}
          </ul>
          {(data.ordersByStatus.Placed || 0) > 0 && (
            <p className="mt-4 rounded-lg bg-sky-50 p-3 text-sm text-sky-800">{data.ordersByStatus.Placed} new order(s) need attention.</p>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h2 className="font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="link text-sm">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3"><Link to={`/admin/orders/${o._id}`} className="font-mono font-semibold text-brand-700 hover:underline">{o.orderNumber}</Link><div className="text-xs text-slate-500">{formatDate(o.createdAt)}</div></td>
                    <td className="px-5 py-3">{o.user?.name || '—'}</td>
                    <td className="px-5 py-3"><OrderStatusBadge status={o.orderStatus} /></td>
                    <td className="px-5 py-3 text-right font-semibold">{formatPrice(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="text-amber-500" /> Low stock</h2>
          {data.lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">All products are well stocked.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.lowStock.map((p) => (
                <li key={p._id}>
                  <Link to={`/admin/products/${p._id}/edit`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-slate-50">
                    <SafeImage src={p.images[0]} alt="" className="h-10 w-10 rounded-md object-cover" />
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <span className={`badge ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.stock} left</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
