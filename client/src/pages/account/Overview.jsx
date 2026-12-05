import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, Package, Truck } from 'lucide-react';
import { OrderStatusBadge } from '../../components/ui/Badges';
import { ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useAuth } from '../../context/AuthContext';
import { useShop } from '../../context/ShopContext';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { addressApi, orderApi } from '../../services/api';
import { formatDate, formatPrice } from '../../utils/format';

export default function Overview() {
  useDocumentTitle('My account');
  const { user } = useAuth();
  const { wishlist, cart } = useShop();
  const orders = useFetch(() => orderApi.mine({ limit: 5 }), []);
  const addresses = useFetch(() => addressApi.list(), []);

  const active = (orders.data || []).filter((o) => ['Placed', 'Confirmed', 'Shipped'].includes(o.orderStatus)).length;
  const stats = [
    { label: 'Total orders', value: orders.pagination?.total ?? '–', icon: Package, to: '/account/orders' },
    { label: 'In progress', value: orders.data ? active : '–', icon: Truck, to: '/account/orders' },
    { label: 'Wishlist', value: wishlist.length, icon: Heart, to: '/account/wishlist' },
    { label: 'Saved addresses', value: addresses.data?.length ?? '–', icon: MapPin, to: '/account/addresses' },
  ];

  return (
    <div>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]} 👋`} subtitle="Here's what's happening with your account." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="card flex items-center gap-4 p-5 transition hover:shadow-md">
            <span className="rounded-lg bg-brand-50 p-3 text-brand-600"><Icon size={20} /></span>
            <div>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {cart.itemCount > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-600 p-5 text-white">
          <p>You have <b>{cart.itemCount} item(s)</b> waiting in your cart.</p>
          <Link to="/cart" className="btn bg-white text-brand-700 hover:bg-brand-50">Go to cart <ArrowRight size={16} /></Link>
        </div>
      )}

      <div className="card mt-6">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="font-semibold">Recent orders</h2>
          <Link to="/account/orders" className="link text-sm">View all</Link>
        </div>
        {orders.loading ? (
          <PageLoader />
        ) : orders.error ? (
          <div className="p-5"><ErrorState message={orders.error} onRetry={orders.reload} /></div>
        ) : orders.data.length === 0 ? (
          <p className="p-8 text-center text-slate-500">No orders yet. <Link to="/products" className="link">Start shopping</Link></p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {orders.data.map((o) => (
              <li key={o._id}>
                <Link to={`/account/orders/${o._id}`} className="flex flex-wrap items-center justify-between gap-3 p-5 hover:bg-slate-50">
                  <div>
                    <p className="font-mono text-sm font-semibold">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">{formatDate(o.createdAt)} · {o.items.length} item(s)</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <OrderStatusBadge status={o.orderStatus} />
                    <span className="font-semibold">{formatPrice(o.totalAmount)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
