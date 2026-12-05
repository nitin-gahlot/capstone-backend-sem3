import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import SafeImage from '../components/ui/SafeImage';
import { ErrorState, SkeletonGrid } from '../components/ui/States';
import { useDocumentTitle, useFetch } from '../hooks/useFetch';
import { categoryApi, productApi } from '../services/api';

const PERKS = [
  { icon: Truck, title: 'Free shipping', text: 'On orders above ₹999' },
  { icon: RotateCcw, title: 'Easy cancellation', text: 'Before your order ships' },
  { icon: ShieldCheck, title: 'Secure accounts', text: 'JWT auth & hashed passwords' },
  { icon: Wallet, title: 'COD or online', text: 'Test-mode payments' },
];

function Section({ title, link, linkText = 'View all', children }) {
  return (
    <section className="container-page mt-14">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {link && (
          <Link to={link} className="link flex items-center gap-1 text-sm">
            {linkText} <ArrowRight size={16} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  useDocumentTitle('Home');
  const categories = useFetch(() => categoryApi.list(), []);
  const featured = useFetch(() => productApi.list({ featured: 'true', limit: 8 }), []);
  const latest = useFetch(() => productApi.list({ sort: 'newest', limit: 4 }), []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="container-page relative grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="badge bg-white/15 text-white">New season · Up to 40% off</span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Everything you love, <span className="text-brand-200">delivered</span> to your nest.
            </h1>
            <p className="mt-4 max-w-lg text-brand-100">
              Discover electronics, fashion, home essentials and more. Add to cart, check out in seconds and track every order.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn bg-white text-brand-700 hover:bg-brand-50">
                Start shopping <ArrowRight size={18} />
              </Link>
              <Link to="/categories" className="btn border border-white/40 text-white hover:bg-white/10">
                Browse categories
              </Link>
            </div>
          </div>
          <div className="hidden grid-cols-2 gap-4 md:grid">
            {(featured.data || []).slice(0, 4).map((p, i) => (
              <Link
                key={p._id}
                to={`/products/${p._id}`}
                className={`overflow-hidden rounded-2xl bg-white/10 shadow-2xl ring-1 ring-white/20 ${i % 2 ? 'translate-y-6' : ''}`}
              >
                <SafeImage src={p.images[0]} alt={p.name} className="aspect-square w-full object-cover" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Perks */}
      <section className="container-page -mt-8 relative">
        <div className="card grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="rounded-lg bg-brand-50 p-2.5 text-brand-600">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Section title="Shop by category" link="/categories">
        {categories.error ? (
          <ErrorState message={categories.error} onRetry={categories.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {(categories.loading ? Array.from({ length: 6 }) : categories.data).map((c, i) =>
              c ? (
                <Link key={c._id} to={`/category/${c.slug}`} className="group relative aspect-[4/5] overflow-hidden rounded-xl">
                  <SafeImage src={c.image} alt={c.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" />
                  <div className="absolute bottom-0 p-3 text-white">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-white/80">{c.productCount} products</p>
                  </div>
                </Link>
              ) : (
                <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-slate-200" />
              )
            )}
          </div>
        )}
      </Section>

      <Section title="Featured products" link="/products?featured=true">
        {featured.loading ? (
          <SkeletonGrid count={4} />
        ) : featured.error ? (
          <ErrorState message={featured.error} onRetry={featured.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {featured.data.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </Section>

      <Section title="New arrivals" link="/products?sort=newest">
        {latest.loading ? (
          <SkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {(latest.data || []).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
