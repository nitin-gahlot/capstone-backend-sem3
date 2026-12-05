import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ProductCard from '../../components/ProductCard';
import { EmptyState } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useShop } from '../../context/ShopContext';
import { useDocumentTitle } from '../../hooks/useFetch';

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const { wishlist } = useShop();

  return (
    <div>
      <PageHeader title="My wishlist" subtitle="Products you've saved for later. Tap the heart to remove." />
      {wishlist.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it here."
          action={<Link to="/products" className="btn btn-primary">Discover products</Link>}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {wishlist.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
