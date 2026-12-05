import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import SafeImage from './ui/SafeImage';
import { RatingStars } from './ui/Badges';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { discountPercent, formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const { user, isCustomer } = useAuth();
  const { wishlistIds, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = wishlistIds.has(product._id);
  const off = discountPercent(product.price, product.mrp);

  const onHeart = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login', { state: { from: location } });
    try {
      await toggleWishlist(product._id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Link
      to={`/products/${product._id}`}
      className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        <SafeImage
          src={product.images?.[0]}
          alt={product.name}
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${product.stock <= 0 ? 'opacity-60 grayscale' : ''}`}
        />
        {off > 0 && <span className="badge absolute top-3 left-3 bg-brand-600 text-white">{off}% off</span>}
        {product.stock <= 0 && <span className="badge absolute bottom-3 left-3 bg-slate-900/80 text-white">Out of stock</span>}
        {(isCustomer || !user) && (
          <button
            onClick={onHeart}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 shadow-sm transition hover:scale-110"
          >
            <Heart size={16} className={saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'} />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {product.brand && <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{product.brand}</p>}
        <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-brand-700">{product.name}</h3>
        {product.numReviews > 0 && (
          <div className="mt-1.5">
            <RatingStars value={product.rating} count={product.numReviews} size={12} />
          </div>
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-base font-bold text-slate-900">{formatPrice(product.price)}</span>
          {off > 0 && <span className="text-xs text-slate-400 line-through">{formatPrice(product.mrp)}</span>}
        </div>
      </div>
    </Link>
  );
}
