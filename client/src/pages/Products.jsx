import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal, Star, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/ui/Pagination';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States';
import { useDocumentTitle, useFetch } from '../hooks/useFetch';
import { categoryApi, productApi } from '../services/api';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name A–Z' },
];
const FILTER_KEYS = ['search', 'minPrice', 'maxPrice', 'minRating', 'inStock', 'featured', 'sort', 'page'];

// Product listing / search results / category page. All filters live in the URL,
// so results survive a refresh and can be shared as a link.
export default function Products() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const categories = useFetch(() => categoryApi.list(), []);

  const query = Object.fromEntries(FILTER_KEYS.filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
  const queryKey = JSON.stringify({ ...query, slug });
  const { data, pagination, loading, error, reload } = useFetch(
    () => productApi.list({ ...query, category: slug, limit: 12 }),
    [queryKey]
  );

  const category = categories.data?.find((c) => c.slug === slug);
  const title = query.search ? `Results for “${query.search}”` : category?.name || (slug ? 'Category' : 'All products');
  useDocumentTitle(title);

  // Local state for the price inputs so typing doesn't fire a request per keystroke.
  const [price, setPrice] = useState({ min: query.minPrice || '', max: query.maxPrice || '' });
  useEffect(() => {
    setPrice({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });
  }, [params]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === '' || v === undefined || v === null || v === false ? next.delete(k) : next.set(k, v)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    update({ minPrice: price.min, maxPrice: price.max });
  };

  // Query string to carry over when switching category (without the page number).
  const carry = new URLSearchParams(params);
  carry.delete('page');
  const carryQs = carry.toString() ? `?${carry}` : '';

  const activeFilterCount = ['minPrice', 'maxPrice', 'minRating', 'inStock', 'featured'].filter((k) => query[k]).length;

  const filters = (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold">Category</h3>
        <ul className="space-y-1 text-sm">
          <li>
            <Link to={`/products${carryQs}`} className={`block rounded-md px-2 py-1.5 ${!slug ? 'bg-brand-50 font-semibold text-brand-700' : 'hover:bg-slate-100'}`}>
              All categories
            </Link>
          </li>
          {(categories.data || []).map((c) => (
            <li key={c._id}>
              <Link
                to={`/category/${c.slug}${carryQs}`}
                className={`flex justify-between rounded-md px-2 py-1.5 ${slug === c.slug ? 'bg-brand-50 font-semibold text-brand-700' : 'hover:bg-slate-100'}`}
              >
                {c.name} <span className="text-slate-400">{c.productCount}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={applyPrice}>
        <h3 className="mb-2 text-sm font-semibold">Price (₹)</h3>
        <div className="flex items-center gap-2">
          <input type="number" min="0" placeholder="Min" className="input" value={price.min} onChange={(e) => setPrice((p) => ({ ...p, min: e.target.value }))} aria-label="Minimum price" />
          <span className="text-slate-400">–</span>
          <input type="number" min="0" placeholder="Max" className="input" value={price.max} onChange={(e) => setPrice((p) => ({ ...p, max: e.target.value }))} aria-label="Maximum price" />
        </div>
        {price.min && price.max && Number(price.min) > Number(price.max) && <p className="mt-1 text-xs text-red-600">Min must be less than max</p>}
        <button className="btn btn-secondary btn-sm mt-2 w-full" disabled={price.min && price.max && Number(price.min) > Number(price.max)}>
          Apply price
        </button>
      </form>

      <div>
        <h3 className="mb-2 text-sm font-semibold">Customer rating</h3>
        <div className="space-y-1">
          {[4, 3].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="rating" checked={query.minRating === String(r)} onChange={() => update({ minRating: r })} className="accent-brand-600" />
              <span className="flex items-center gap-1">
                {r} <Star size={14} className="fill-amber-400 text-amber-400" /> & up
              </span>
            </label>
          ))}
          {query.minRating && (
            <button className="text-xs text-brand-600 hover:underline" onClick={() => update({ minRating: '' })}>
              Clear rating
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Availability</h3>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="accent-brand-600" checked={query.inStock === 'true'} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} />
          In stock only
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="accent-brand-600" checked={query.featured === 'true'} onChange={(e) => update({ featured: e.target.checked ? 'true' : '' })} />
          Featured only
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button className="btn btn-ghost btn-sm w-full" onClick={() => update({ minPrice: '', maxPrice: '', minRating: '', inStock: '', featured: '' })}>
          <X size={14} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="container-page py-8">
      <nav className="mb-3 text-sm text-slate-500">
        <Link to="/" className="hover:text-brand-700">Home</Link> / <Link to="/products" className="hover:text-brand-700">Shop</Link>
        {category && <> / <span className="text-slate-700">{category.name}</span></>}
      </nav>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {category?.description && <p className="mt-1 text-slate-500">{category.description}</p>}
          {pagination && <p className="mt-1 text-sm text-slate-500">{pagination.total} products</p>}
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary lg:hidden" onClick={() => setShowFilters((s) => !s)}>
            <SlidersHorizontal size={16} /> Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
          <select className="input w-auto" value={query.sort || 'newest'} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort products">
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {query.search && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <span className="badge bg-brand-50 text-brand-700">
            Search: {query.search}
            <button onClick={() => update({ search: '' })} aria-label="Clear search"><X size={12} /></button>
          </span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} card h-fit p-5 lg:sticky lg:top-24 lg:block`}>{filters}</aside>
        <div>
          {loading ? (
            <SkeletonGrid count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              message="Try a different search term or remove some filters."
              action={<Link to="/products" className="btn btn-primary">Clear search & filters</Link>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
                {data.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
              <Pagination pagination={pagination} onChange={(page) => { update({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
