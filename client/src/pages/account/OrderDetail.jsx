import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import OrderTimeline from '../../components/OrderTimeline';
import OrderSummary from '../../components/OrderSummary';
import SafeImage from '../../components/ui/SafeImage';
import Modal from '../../components/ui/Modal';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badges';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import NotFound from '../NotFound';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatDate, formatPrice, optionsLabel } from '../../utils/format';

const CANCEL_REASONS = ['Ordered by mistake', 'Found a better price', 'Delivery is taking too long', 'Changed my mind', 'Other'];

export default function OrderDetail() {
  const { id } = useParams();
  const { data: order, loading, error, reload, setData } = useFetch(() => orderApi.get(id), [id]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [cancelling, setCancelling] = useState(false);
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading && !order) return <PageLoader />;
  if (error) {
    return /not found|invalid/i.test(error) ? <NotFound title="Order not found" message="This order doesn't exist or doesn't belong to your account." /> : <ErrorState message={error} onRetry={reload} />;
  }

  const canCancel = ['Placed', 'Confirmed'].includes(order.orderStatus);
  const needsPayment = order.paymentMethod === 'MOCK_ONLINE' && ['Pending', 'Failed'].includes(order.paymentStatus) && order.orderStatus !== 'Cancelled';

  const cancel = async () => {
    setCancelling(true);
    try {
      const res = await orderApi.cancel(order._id, reason);
      setData(res.data);
      toast.success('Order cancelled. Items have been returned to stock.');
      setCancelOpen(false);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setCancelling(false);
    }
  };

  const a = order.shippingAddress;
  return (
    <div>
      <Link to="/account/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700"><ArrowLeft size={16} /> All orders</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Order <span className="font-mono">{order.orderNumber}</span></h1>
          <p className="text-sm text-slate-500">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {needsPayment && <Link to={`/orders/${order._id}/pay`} className="btn btn-primary"><CreditCard size={16} /> {order.paymentStatus === 'Failed' ? 'Retry payment' : 'Pay now'}</Link>}
          {canCancel && <button className="btn btn-secondary text-red-600" onClick={() => setCancelOpen(true)}><XCircle size={16} /> Cancel order</button>}
        </div>
      </div>

      {needsPayment && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Payment {order.paymentStatus === 'Failed' ? 'failed' : 'is pending'}. The store will confirm your order once payment is received.
        </div>
      )}

      <div className="card mb-6 p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-2">
          <h2 className="font-semibold">Order status</h2>
          <OrderStatusBadge status={order.orderStatus} />
        </div>
        <OrderTimeline order={order} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card p-5">
          <h2 className="mb-2 font-semibold">Items ({order.items.length})</h2>
          <ul className="divide-y divide-slate-100">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-4 py-4">
                <SafeImage src={i.image} alt={i.name} className="h-16 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  {i.product ? <Link to={`/products/${i.product}`} className="font-medium hover:text-brand-700">{i.name}</Link> : <p className="font-medium">{i.name}</p>}
                  <p className="text-xs text-slate-500">{optionsLabel(i.options)} {Object.keys(i.options || {}).length > 0 && '·'} {formatPrice(i.price)} × {i.quantity}</p>
                  {order.orderStatus === 'Delivered' && i.product && <Link to={`/products/${i.product}#reviews`} className="link text-xs">Write a review</Link>}
                </div>
                <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          <OrderSummary totals={order} title="Payment summary">
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm">
              <p className="flex justify-between"><span className="text-slate-600">Method</span><span>{order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (test mode)'}</span></p>
              <p className="flex justify-between"><span className="text-slate-600">Status</span><PaymentStatusBadge status={order.paymentStatus} /></p>
              {order.paymentResult?.transactionId && <p className="flex justify-between gap-2"><span className="text-slate-600">Txn ID</span><span className="truncate font-mono text-xs">{order.paymentResult.transactionId}</span></p>}
            </div>
          </OrderSummary>
          <div className="card p-5 text-sm">
            <h2 className="mb-2 font-semibold">Delivery address</h2>
            <p className="font-medium">{a.fullName}</p>
            <p className="text-slate-600">{a.line1}{a.line2 && `, ${a.line2}`}</p>
            <p className="text-slate-600">{a.city}, {a.state} – {a.postalCode}</p>
            <p className="text-slate-600">Phone: {a.phone}</p>
          </div>
        </div>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?" size="sm">
        <p className="text-sm text-slate-600">
          {order.paymentStatus === 'Paid' ? 'Your test payment will be marked as refunded. ' : ''}This cannot be undone.
        </p>
        <label className="label mt-4" htmlFor="reason">Reason</label>
        <select id="reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
          {CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-secondary" onClick={() => setCancelOpen(false)}>Keep order</button>
          <button className="btn btn-danger" onClick={cancel} disabled={cancelling}>{cancelling && <Spinner size={16} />} Cancel order</button>
        </div>
      </Modal>
    </div>
  );
}
