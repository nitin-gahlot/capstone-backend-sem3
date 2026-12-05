import { Link } from 'react-router-dom';
import { Tags } from 'lucide-react';
import SafeImage from '../components/ui/SafeImage';
import { EmptyState, ErrorState, PageLoader } from '../components/ui/States';
import { useDocumentTitle, useFetch } from '../hooks/useFetch';
import { categoryApi } from '../services/api';

export default function Categories() {
  useDocumentTitle('Categories');
  const { data, loading, error, reload } = useFetch(() => categoryApi.list(), []);

  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-bold tracking-tight">Shop by category</h1>
      <p className="mt-1 text-slate-500">Pick a category to explore its products.</p>
      <div className="mt-8">
        {loading ? (
          <PageLoader />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : data.length === 0 ? (
          <EmptyState icon={Tags} title="No categories yet" message="Check back soon." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((c) => (
              <Link key={c._id} to={`/category/${c.slug}`} className="group card overflow-hidden transition hover:shadow-md">
                <div className="aspect-[16/9] overflow-hidden bg-slate-100">
                  <SafeImage src={c.image} alt={c.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold group-hover:text-brand-700">{c.name}</h2>
                    <span className="badge bg-slate-100 text-slate-600">{c.productCount} items</span>
                  </div>
                  {c.description && <p className="mt-1 text-sm text-slate-500">{c.description}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
