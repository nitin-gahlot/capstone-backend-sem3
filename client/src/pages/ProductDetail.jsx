import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Pencil, Plus, ShoppingCart, Trash2, Truck, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import ProductCard from '../components/ProductCard';
import SafeImage from '../components/ui/SafeImage';
import { RatingInput, RatingStars, StockBadge } from '../components/ui/Badges';
import { ErrorState, PageLoader, Spinner } from '../components/ui/States';
import NotFound from './NotFound';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useConfirm } from '../context/ConfirmContext';
import { useDocumentTitle, useFetch } from '../hooks/useFetch';
import { productApi } from '../services/api';
import { discountPercent, formatDate, formatPrice } from '../utils/format';

const MAX_QTY = 10;

export default function ProductDetail() {
  const { id } = useParams();
  const { data: product, loading, error, reload, setData } = useFetch(() => productApi.get(id), [id]);
  useDocumentTitle(product?.name || 'Product');

  if (loading && !product) return <PageLoader />;
  if (error) {
    return error.toLowerCase().includes('not found') || error.toLowerCase().includes('invalid') ? (
      <NotFound title="Product not found" message="This product may have been removed or is no longer available." />
    ) : (
      <div className="container-page py-10"><ErrorState message={error} onRetry={reload} /></div>
    );
  }
  return <ProductView key={product._id} product={product} onRatingChange={reload} setProduct={setData} />;
}

function ProductView({ product, onRatingChange }) {
  const { user, isAdmin, isCustomer } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeImage, setActiveImage] = useState(0);
  const [options, setOptions] = useState({});
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(null); // 'cart' | 'buy'
  const [optionError, setOptionError] = useState('');

  const off = discountPercent(product.price, product.mrp);
  const outOfStock = product.stock <= 0;
  const maxQty = Math.min(product.stock, MAX_QTY);
  const saved = wishlistIds.has(product._id);

  const requireCustomer = () => {
    if (!user) {
      toast('Please log in to continue');
      navigate('/login', { state: { from: location } });
      return false;
    }
    return isCustomer;
  };

  const handleAdd = async (mode) => {
    if (!requireCustomer()) return;
    const missing = product.variants.find((v) => !options[v.name]);
    if (missing) {
      setOptionError(`Please select a ${missing.name.toLowerCase()}`);
      return;
    }
    setBusy(mode);
    try {
      await addToCart(product._id, qty, options);
      if (mode === 'buy') navigate('/cart');
      else toast.success(<span>Added to cart · <Link to="/cart" className="font-semibold underline">View cart</Link></span>);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const onWishlist = async () => {
    if (!requireCustomer()) return;
    try {
      await toggleWishlist(product._id);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="container-page py-8">
      <nav className="mb-6 text-sm text-slate-500">
        <Link to="/" className="hover:text-brand-700">Home</Link> /{' '}
        {product.category && <><Link to={`/category/${product.category.slug}`} className="hover:text-brand-700">{product.category.name}</Link> /{' '}</>}
        <span className="text-slate-700">{product.name}</span>
      </nav>

      {isAdmin && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm">
          <span>
            Admin view · Status: <b className="capitalize">{product.status}</b> · Stock: <b>{product.stock}</b>
          </span>
          <Link to={`/admin/products/${product._id}/edit`} className="btn btn-primary btn-sm"><Pencil size={14} /> Edit product</Link>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="card aspect-square overflow-hidden">
            <SafeImage src={product.images[activeImage]} alt={product.name} className="h-full w-full object-cover" />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {product.images.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-20 overflow-hidden rounded-lg border-2 ${i === activeImage ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'}`}
                  aria-label={`Show image ${i + 1}`}
                >
                  <SafeImage src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.brand && <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">{product.brand}</p>}
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            {product.numReviews > 0 ? (
              <a href="#reviews" className="flex items-center gap-2 text-sm hover:underline">
                <RatingStars value={product.rating} /> {product.rating} · {product.numReviews} review{product.numReviews > 1 ? 's' : ''}
              </a>
            ) : (
              <span className="text-sm text-slate-500">No reviews yet</span>
            )}
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatPrice(product.price)}</span>
            {off > 0 && (
              <>
                <span className="text-lg text-slate-400 line-through">{formatPrice(product.mrp)}</span>
                <span className="badge bg-emerald-100 text-emerald-800">{off}% off</span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">Inclusive of all offers. Taxes calculated at checkout.</p>
          <div className="mt-3"><StockBadge stock={product.stock} /></div>

          {/* Variants */}
          {product.variants.map((v) => (
            <div key={v.name} className="mt-6">
              <p className="mb-2 text-sm font-semibold">
                {v.name}: <span className="font-normal text-slate-600">{options[v.name] || 'Select'}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {v.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      setOptions((o) => ({ ...o, [v.name]: opt }));
                      setOptionError('');
                    }}
                    className={`min-w-12 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      options[v.name] === opt ? 'border-brand-600 bg-brand-50 text-brand-700 ring-1 ring-brand-600' : 'border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {optionError && <p className="mt-2 text-sm font-medium text-red-600">{optionError}</p>}

          {!isAdmin && (
            <>
              {!outOfStock && (
                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold">Quantity</p>
                  <div className="inline-flex items-center rounded-lg border border-slate-300">
                    <button className="p-2.5 disabled:opacity-40" onClick={() => setQty((q) => q - 1)} disabled={qty <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
                    <span className="w-10 text-center font-semibold">{qty}</span>
                    <button className="p-2.5 disabled:opacity-40" onClick={() => setQty((q) => q + 1)} disabled={qty >= maxQty} aria-label="Increase quantity"><Plus size={16} /></button>
                  </div>
                  {qty >= maxQty && <span className="ml-3 text-xs text-slate-500">Max {maxQty} per order</span>}
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="btn btn-primary flex-1 py-3 sm:flex-none" disabled={outOfStock || busy} onClick={() => handleAdd('cart')}>
                  {busy === 'cart' ? <Spinner size={18} /> : <ShoppingCart size={18} />} {outOfStock ? 'Out of stock' : 'Add to cart'}
                </button>
                {!outOfStock && (
                  <button className="btn flex-1 bg-slate-900 py-3 text-white hover:bg-slate-800 sm:flex-none" disabled={busy} onClick={() => handleAdd('buy')}>
                    {busy === 'buy' ? <Spinner size={18} /> : <Zap size={18} />} Buy now
                  </button>
                )}
                <button className="btn btn-secondary py-3" onClick={onWishlist} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}>
                  <Heart size={18} className={saved ? 'fill-rose-500 text-rose-500' : ''} /> {saved ? 'Saved' : 'Wishlist'}
                </button>
              </div>
            </>
          )}

          <div className="mt-6 flex items-center gap-3 rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
            <Truck size={20} className="shrink-0 text-brand-600" />
            Free delivery on orders above ₹999. Cancel any time before your order ships.
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-semibold">Description</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-slate-600">{product.description}</p>
          </div>
        </div>
      </div>

      <Reviews product={product} onChange={onRatingChange} />

      {product.related?.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl font-bold tracking-tight">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {product.related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Reviews({ product, onChange }) {
  const { user, isAdmin, isCustomer } = useAuth();
  const confirm = useConfirm();
  const reviews = useFetch(() => productApi.reviews(product._id), [product._id]);
  const [eligibility, setEligibility] = useState(null);
  const [form, setForm] = useState({ rating: 0, comment: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isCustomer) return;
    productApi
      .reviewEligibility(product._id)
      .then((res) => {
        setEligibility(res.data);
        if (res.data.existingReview) setForm({ rating: res.data.existingReview.rating, comment: res.data.existingReview.comment });
      })
      .catch(() => setEligibility(null));
  }, [isCustomer, product._id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return setFormError('Please choose a star rating');
    if (form.comment.length > 1000) return setFormError('Review must be under 1000 characters');
    setSaving(true);
    setFormError('');
    try {
      const res = await productApi.submitReview(product._id, form);
      toast.success(res.message);
      setEligibility((el) => ({ ...el, existingReview: res.data }));
      reviews.reload();
      onChange();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (review) => {
    const ok = await confirm({ title: 'Delete review?', message: 'This review will be permanently removed.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await productApi.deleteReview(review._id);
      toast.success('Review deleted');
      if (String(review.user?._id) === String(user._id)) {
        setEligibility((el) => ({ ...el, existingReview: null }));
        setForm({ rating: 0, comment: '' });
      }
      reviews.reload();
      onChange();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section id="reviews" className="mt-16 scroll-mt-24">
      <h2 className="text-2xl font-bold tracking-tight">Customer reviews</h2>
      <div className="mt-6 grid gap-8 lg:grid-cols-[320px_1fr]">
        <div className="card h-fit p-5">
          <p className="text-4xl font-bold">{product.rating || '–'}</p>
          <RatingStars value={product.rating} size={18} />
          <p className="mt-1 text-sm text-slate-500">Based on {product.numReviews} review{product.numReviews === 1 ? '' : 's'}</p>

          {isCustomer && eligibility?.canReview && (
            <form onSubmit={submit} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
              <p className="text-sm font-semibold">{eligibility.existingReview ? 'Update your review' : 'Write a review'}</p>
              <RatingInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
              <textarea
                className="input min-h-24"
                placeholder="What did you like or dislike?"
                maxLength={1000}
                value={form.comment}
                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              />
              {formError && <p className="text-sm text-red-600">{formError}</p>}
              <button className="btn btn-primary w-full" disabled={saving}>
                {saving && <Spinner size={16} />} {eligibility.existingReview ? 'Update review' : 'Submit review'}
              </button>
            </form>
          )}
          {isCustomer && eligibility && !eligibility.canReview && (
            <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">You can review this product after it has been delivered to you.</p>
          )}
          {!user && (
            <p className="mt-5 text-sm text-slate-500"><Link to="/login" className="link">Log in</Link> to review products you've bought.</p>
          )}
        </div>

        <div>
          {reviews.loading ? (
            <PageLoader label="Loading reviews..." />
          ) : reviews.error ? (
            <ErrorState message={reviews.error} onRetry={reviews.reload} />
          ) : reviews.data.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">No reviews yet. Be the first to review this product after purchase!</p>
          ) : (
            <ul className="space-y-4">
              {reviews.data.map((r) => (
                <li key={r._id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                        {r.user?.name?.charAt(0) || '?'}
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{r.user?.name || 'Deleted user'}</p>
                        <p className="text-xs text-slate-500">{formatDate(r.createdAt)} · Verified purchase</p>
                      </div>
                    </div>
                    {(isAdmin || String(r.user?._id) === String(user?._id)) && (
                      <button onClick={() => remove(r)} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete review">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="mt-3"><RatingStars value={r.rating} /></div>
                  {r.comment && <p className="mt-2 text-sm text-slate-700">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
