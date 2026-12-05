import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PaymentStatusBadge } from '../../components/ui/Badges';
import { ErrorState, PageLoader } from '../../components/ui/States';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatPrice } from '../../utils/format';

export default function OrderSuccess() {
  useDocumentTitle('Order confirmed');
  const { id } = useParams();
  const { data: order, loading, error, reload } = useFetch(() => orderApi.get(id), [id]);

  if (loading) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={reload} /></div>;

  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-lg p-8 text-center">
        <CheckCircle2 size={64} className="mx-auto text-emerald-500" />
        <h1 className="mt-4 text-2xl font-bold">Thank you! Your order is placed.</h1>
        <p className="mt-2 text-slate-600">
          Order number <span className="font-mono font-semibold text-slate-900">{order.orderNumber}</span>
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-left text-sm">
          <div>
            <p className="text-slate-500">Total</p>
            <p className="font-bold">{formatPrice(order.totalAmount)}</p>
          </div>
          <div>
            <p className="text-slate-500">Payment</p>
            <p className="mt-0.5">{order.paymentMethod === 'COD' ? 'Cash on delivery' : <PaymentStatusBadge status={order.paymentStatus} />}</p>
          </div>
          <div className="col-span-2">
            <p className="text-slate-500">Delivering to</p>
            <p className="font-medium">{order.shippingAddress.fullName}, {order.shippingAddress.city}</p>
          </div>
        </div>
        {order.paymentResult?.transactionId && (
          <p className="mt-3 text-xs text-slate-500">Test transaction ID: <span className="font-mono">{order.paymentResult.transactionId}</span></p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to={`/account/orders/${order._id}`} className="btn btn-primary">Track order</Link>
          <Link to="/products" className="btn btn-secondary">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
