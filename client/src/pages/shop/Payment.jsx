import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, FlaskConical, Lock, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { orderApi } from '../../services/api';
import { formatPrice } from '../../utils/format';

// MOCK payment gateway. Clearly labelled test mode; it never asks for or stores card details.
export default function Payment() {
  useDocumentTitle('Payment');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: order, loading, error, reload, setData } = useFetch(() => orderApi.get(id), [id]);
  const [processing, setProcessing] = useState(null);

  if (loading && !order) return <PageLoader />;
  if (error) return <div className="container-page py-10"><ErrorState message={error} onRetry={reload} /></div>;
  if (order.paymentMethod !== 'MOCK_ONLINE' || order.paymentStatus === 'Paid' || order.orderStatus === 'Cancelled') {
    return <Navigate to={`/account/orders/${order._id}`} replace />;
  }

  const pay = async (outcome) => {
    setProcessing(outcome);
    await new Promise((r) => setTimeout(r, 900)); // feel of a real gateway round-trip
    try {
      const res = await orderApi.pay(order._id, outcome);
      toast.success('Payment successful!');
      navigate(`/orders/${res.data._id}/success`, { replace: true });
    } catch (e) {
      toast.error(e.message);
      if (e.status === 402) setData((o) => ({ ...o, paymentStatus: 'Failed', paymentResult: { ...o.paymentResult, attempts: (o.paymentResult?.attempts || 0) + 1 } }));
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-md">
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 bg-amber-100 px-5 py-2 text-sm font-semibold text-amber-900">
            <FlaskConical size={16} /> TEST MODE — this is a simulated payment
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold"><Lock size={16} className="text-emerald-600" /> NestPay Sandbox</span>
              <span className="text-xs text-slate-500">Order {order.orderNumber}</span>
            </div>
            <p className="mt-6 text-sm text-slate-500">Amount to pay</p>
            <p className="text-4xl font-bold">{formatPrice(order.totalAmount)}</p>

            {order.paymentStatus === 'Failed' && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <XCircle size={16} /> Last attempt failed. You can try again.
              </div>
            )}

            <p className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              No card details are collected. Choose the outcome you want to simulate for this demo.
            </p>
            <div className="mt-4 space-y-3">
              <button className="btn w-full bg-emerald-600 py-3 text-white hover:bg-emerald-700" disabled={processing} onClick={() => pay('success')}>
                {processing === 'success' ? <Spinner size={18} /> : <CheckCircle2 size={18} />} Simulate successful payment
              </button>
              <button className="btn btn-secondary w-full py-3 text-red-600" disabled={processing} onClick={() => pay('failure')}>
                {processing === 'failure' ? <Spinner size={18} /> : <XCircle size={18} />} Simulate failed payment
              </button>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">
          Want to pay later? Your order is saved — <Link to={`/account/orders/${order._id}`} className="link">view order</Link>
        </p>
      </div>
    </div>
  );
}
