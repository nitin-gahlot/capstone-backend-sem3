import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import OrderTimeline from '../../components/OrderTimeline';
import OrderSummary from '../../components/OrderSummary';
import SafeImage from '../../components/ui/SafeImage';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badges';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import { useConfirm } from '../../context/ConfirmContext';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatDate, formatPrice, optionsLabel } from '../../utils/format';

// Mirrors ALLOWED_TRANSITIONS on the server (the server is the one that enforces it).
const NEXT = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data: order, loading, error, reload, setData } = useFetch(() => orderApi.get(id), [id]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);
  const confirm = useConfirm();
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading && !order) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const awaitingPayment = order.paymentMethod === 'MOCK_ONLINE' && order.paymentStatus !== 'Paid';

  const changeStatus = async (status) => {
    if (status === 'Cancelled') {
      const ok = await confirm({ title: 'Cancel this order?', message: 'Stock will be returned to inventory and any test payment marked refunded.', confirmText: 'Cancel order', danger: true });
      if (!ok) return;
    }
    setBusy(status);
    try {
      const res = await orderApi.updateStatus(order._id, { status, note: note.trim() });
      setData(res.data);
      setNote('');
      toast.success(res.message);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const a = order.shippingAddress;
  return (
    <div className="max-w-6xl">
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700"><ArrowLeft size={16} /> Orders</Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Order <span className="font-mono">{order.orderNumber}</span></h1>
        <OrderStatusBadge status={order.orderStatus} />
        <PaymentStatusBadge status={order.paymentStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="mb-5 font-semibold">Fulfilment</h2>
            <OrderTimeline order={order} />
          </div>
          <div className="card p-5">
            <h2 className="mb-2 font-semibold">Items</h2>
            <ul className="divide-y divide-slate-100">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center gap-4 py-3">
                  <SafeImage src={i.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-xs text-slate-500">{optionsLabel(i.options)} {Object.keys(i.options || {}).length > 0 && '·'} {formatPrice(i.price)} × {i.quantity}</p>
                  </div>
                  <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold">Update status</h2>
            {NEXT[order.orderStatus].length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">This order is {order.orderStatus.toLowerCase()} — no further changes.</p>
            ) : (
              <>
                {awaitingPayment && order.orderStatus === 'Placed' && (
                  <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Online payment not received yet — the order can't be confirmed until it is paid.</p>
                )}
                <label className="label mt-3" htmlFor="note">Note (optional)</label>
                <input id="note" className="input" maxLength={200} placeholder="e.g. Shipped via BlueDart, AWB 123" value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="mt-3 flex flex-col gap-2">
                  {NEXT[order.orderStatus].map((s) => (
                    <button
                      key={s}
                      className={`btn ${s === 'Cancelled' ? 'btn-secondary text-red-600' : 'btn-primary'}`}
                      disabled={Boolean(busy) || (s === 'Confirmed' && awaitingPayment)}
                      onClick={() => changeStatus(s)}
                    >
                      {busy === s && <Spinner size={16} />} {s === 'Cancelled' ? 'Cancel order' : `Mark as ${s}`}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <OrderSummary totals={order} title="Payment">
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm">
              <p className="flex justify-between"><span className="text-slate-600">Method</span><span>{order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online (test)'}</span></p>
              {order.paymentResult?.transactionId && <p className="flex justify-between gap-2"><span className="text-slate-600">Txn</span><span className="truncate font-mono text-xs">{order.paymentResult.transactionId}</span></p>}
              {order.paymentResult?.paidAt && <p className="flex justify-between"><span className="text-slate-600">Paid at</span><span>{formatDate(order.paymentResult.paidAt, true)}</span></p>}
            </div>
          </OrderSummary>

          <div className="card p-5 text-sm">
            <h2 className="mb-2 font-semibold">Customer</h2>
            <p className="font-medium">{order.user?.name}</p>
            <p className="text-slate-500">{order.user?.email}</p>
            <h3 className="mt-4 mb-1 font-semibold">Ship to</h3>
            <p>{a.fullName} · {a.phone}</p>
            <p className="text-slate-600">{a.line1}{a.line2 && `, ${a.line2}`}</p>
            <p className="text-slate-600">{a.city}, {a.state} – {a.postalCode}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
