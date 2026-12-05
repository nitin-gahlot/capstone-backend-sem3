import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import OrderSummary from '../../components/OrderSummary';
import SafeImage from '../../components/ui/SafeImage';
import { EmptyState, PageLoader } from '../../components/ui/States';
import { useShop } from '../../context/ShopContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { formatPrice, optionsLabel } from '../../utils/format';

const FREE_SHIPPING_AT = 999;

export default function Cart() {
  useDocumentTitle('Your cart');
  const { cart, cartLoading, updateQuantity, removeItem, clearCart } = useShop();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  const run = async (id, fn) => {
    setBusyId(id);
    try {
      await fn();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const onRemove = async (item) => {
    const ok = await confirm({ title: 'Remove item?', message: `Remove “${item.product.name}” from your cart?`, confirmText: 'Remove', danger: true });
    if (ok) run(item._id, async () => { await removeItem(item._id); toast.success('Item removed'); });
  };

  const onClear = async () => {
    const ok = await confirm({ title: 'Empty cart?', message: 'All items will be removed from your cart.', confirmText: 'Empty cart', danger: true });
    if (ok) run('all', async () => { await clearCart(); toast.success('Cart emptied'); });
  };

  if (cartLoading && cart.items.length === 0) return <PageLoader label="Loading your cart..." />;

  if (cart.items.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Explore our products and find something you love."
          action={<Link to="/products" className="btn btn-primary">Start shopping</Link>}
        />
      </div>
    );
  }

  const remainingForFree = FREE_SHIPPING_AT - cart.totals.itemsTotal;

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Shopping cart <span className="text-lg font-medium text-slate-400">({cart.itemCount} items)</span></h1>
        <button className="btn btn-ghost btn-sm text-red-600" onClick={onClear} disabled={busyId === 'all'}>
          <Trash2 size={14} /> Empty cart
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {cart.hasStockIssues && (
            <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle size={18} /> Some items don't have enough stock. Reduce the quantity or remove them to check out.
            </div>
          )}
          {cart.items.map((item) => {
            const max = Math.min(item.product.stock, 10);
            const busy = busyId === item._id;
            return (
              <div key={item._id} className={`card flex gap-4 p-4 ${busy ? 'opacity-60' : ''}`}>
                <Link to={`/products/${item.product._id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-28 sm:w-28">
                  <SafeImage src={item.product.image} alt={item.product.name} className="h-full w-full object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/products/${item.product._id}`} className="line-clamp-2 font-semibold hover:text-brand-700">{item.product.name}</Link>
                      {Object.keys(item.options).length > 0 && <p className="mt-0.5 text-sm text-slate-500">{optionsLabel(item.options)}</p>}
                      <p className="mt-1 text-sm font-medium">{formatPrice(item.product.price)}</p>
                    </div>
                    <p className="font-bold whitespace-nowrap">{formatPrice(item.lineTotal)}</p>
                  </div>
                  {!item.inStock && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {item.product.stock === 0 ? 'Out of stock — please remove' : `Only ${item.product.stock} available`}
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="inline-flex items-center rounded-lg border border-slate-300">
                      <button className="p-2 disabled:opacity-40" disabled={busy || item.quantity <= 1} onClick={() => run(item._id, () => updateQuantity(item._id, item.quantity - 1))} aria-label="Decrease quantity"><Minus size={14} /></button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button className="p-2 disabled:opacity-40" disabled={busy || item.quantity >= max} onClick={() => run(item._id, () => updateQuantity(item._id, item.quantity + 1))} aria-label="Increase quantity"><Plus size={14} /></button>
                    </div>
                    <button className="btn btn-ghost btn-sm text-red-600" disabled={busy} onClick={() => onRemove(item)}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
          {remainingForFree > 0 && (
            <div className="rounded-lg bg-brand-50 p-4 text-sm text-brand-800">
              Add <b>{formatPrice(remainingForFree)}</b> more to get <b>free shipping</b>.
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-100">
                <div className="h-full bg-brand-600" style={{ width: `${Math.min(100, (cart.totals.itemsTotal / FREE_SHIPPING_AT) * 100)}%` }} />
              </div>
            </div>
          )}
          <OrderSummary totals={cart.totals}>
            <button className="btn btn-primary mt-5 w-full py-3" disabled={cart.hasStockIssues} onClick={() => navigate('/checkout')}>
              Proceed to checkout
            </button>
            <Link to="/products" className="btn btn-ghost mt-2 w-full">Continue shopping</Link>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
