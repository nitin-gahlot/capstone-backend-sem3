import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, MapPin, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import AddressForm from '../../components/AddressForm';
import OrderSummary from '../../components/OrderSummary';
import SafeImage from '../../components/ui/SafeImage';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import { useShop } from '../../context/ShopContext';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { addressApi, orderApi } from '../../services/api';
import { formatPrice, optionsLabel } from '../../utils/format';

const METHODS = [
  { value: 'MOCK_ONLINE', label: 'Pay online (test mode)', desc: 'Simulated payment — no real card needed', icon: CreditCard },
  { value: 'COD', label: 'Cash on delivery', desc: 'Pay when your order arrives', icon: Banknote },
];

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { cart, cartLoading, refreshCart } = useShop();
  const navigate = useNavigate();
  const addresses = useFetch(() => addressApi.list(), []);
  const [addressId, setAddressId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [method, setMethod] = useState('MOCK_ONLINE');
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);

  // Pre-select the default address once addresses load.
  useEffect(() => {
    if (addresses.data && !addressId) {
      const def = addresses.data.find((a) => a.isDefault) || addresses.data[0];
      if (def) setAddressId(def._id);
      else setShowForm(true);
    }
  }, [addresses.data, addressId]);

  if (cartLoading && cart.items.length === 0) return <PageLoader />;
  if (cart.items.length === 0 && !placed) return <Navigate to="/cart" replace />;
  if (cart.hasStockIssues) return <Navigate to="/cart" replace />;

  const addAddress = async (values) => {
    const res = await addressApi.create(values);
    toast.success('Address saved');
    addresses.setData((list) => [res.data, ...(list || [])]);
    setAddressId(res.data._id);
    setShowForm(false);
  };

  const placeOrder = async () => {
    if (!addressId) return toast.error('Please select a delivery address');
    setPlacing(true);
    try {
      const res = await orderApi.create({ addressId, paymentMethod: method });
      setPlaced(true);
      await refreshCart(); // the server emptied the cart
      if (method === 'MOCK_ONLINE') navigate(`/orders/${res.data._id}/pay`, { replace: true });
      else navigate(`/orders/${res.data._id}/success`, { replace: true });
    } catch (e) {
      toast.error(e.message);
      refreshCart();
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {/* Address */}
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><MapPin size={20} className="text-brand-600" /> 1. Delivery address</h2>
              {!showForm && addresses.data?.length > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(true)}><Plus size={14} /> New address</button>
              )}
            </div>
            {addresses.loading ? (
              <PageLoader label="Loading addresses..." />
            ) : addresses.error ? (
              <ErrorState message={addresses.error} onRetry={addresses.reload} />
            ) : (
              <>
                {showForm && (
                  <div className="mb-4 rounded-lg border border-slate-200 p-4">
                    <AddressForm onSubmit={addAddress} onCancel={addresses.data.length ? () => setShowForm(false) : undefined} submitLabel="Save & use this address" />
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.data.map((a) => (
                    <label key={a._id} className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm transition ${addressId === a._id ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-300'}`}>
                      <input type="radio" name="address" className="mt-1 accent-brand-600" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                      <span>
                        <span className="font-semibold">{a.fullName}</span> {a.isDefault && <span className="badge ml-1 bg-slate-200 text-slate-700">Default</span>}
                        <span className="block text-slate-600">{a.line1}{a.line2 && `, ${a.line2}`}</span>
                        <span className="block text-slate-600">{a.city}, {a.state} – {a.postalCode}</span>
                        <span className="block text-slate-500">Phone: {a.phone}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Payment method */}
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><CreditCard size={20} className="text-brand-600" /> 2. Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map(({ value, label, desc, icon: Icon }) => (
                <label key={value} className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition ${method === value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-300'}`}>
                  <input type="radio" name="method" className="mt-1 accent-brand-600" checked={method === value} onChange={() => setMethod(value)} />
                  <span>
                    <span className="flex items-center gap-2 font-semibold"><Icon size={16} /> {label}</span>
                    <span className="text-sm text-slate-500">{desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Items */}
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">3. Review items</h2>
              <Link to="/cart" className="link text-sm">Edit cart</Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {cart.items.map((i) => (
                <li key={i._id} className="flex items-center gap-3 py-3">
                  <SafeImage src={i.product.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{i.product.name}</p>
                    <p className="text-xs text-slate-500">{optionsLabel(i.options)} {Object.keys(i.options).length > 0 && '·'} Qty {i.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(i.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:h-fit">
          <OrderSummary totals={cart.totals}>
            <button className="btn btn-primary mt-5 w-full py-3" disabled={placing || !addressId} onClick={placeOrder}>
              {placing && <Spinner size={18} />} {method === 'COD' ? 'Place order' : 'Continue to payment'}
            </button>
            <p className="mt-3 text-center text-xs text-slate-500">Stock is reserved as soon as you place the order.</p>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
