import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '../../components/ui/Pagination';
import SafeImage from '../../components/ui/SafeImage';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useConfirm } from '../../context/ConfirmContext';
import { useDebounce, useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { categoryApi, productApi } from '../../services/api';
import { formatPrice } from '../../utils/format';

export default function AdminProducts() {
  useDocumentTitle('Manage products');
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: '', status: '', lowStock: '' });
  const [page, setPage] = useState(1);
  const q = useDebounce(search.trim());
  const categories = useFetch(() => categoryApi.listAll(), []);
  const { data, pagination, loading, error, reload } = useFetch(
    () => productApi.listAll({ search: q || undefined, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page, limit: 10 }),
    [q, filters, page]
  );

  const setFilter = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
  };

  const remove = async (p) => {
    const ok = await confirm({
      title: 'Delete product?',
      message: `“${p.name}” will be permanently deleted. Past orders keep their own copy of the item.`,
      confirmText: 'Delete product',
      danger: true,
    });
    if (!ok) return;
    try {
      await productApi.remove(p._id);
      toast.success('Product deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={pagination ? `${pagination.total} products` : 'Manage your catalogue'}
        actions={<Link to="/admin/products/new" className="btn btn-primary"><Plus size={16} /> Add product</Link>}
      />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search name or brand..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input" value={filters.category} onChange={setFilter('category')} aria-label="Filter by category">
          <option value="">All categories</option>
          {(categories.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
        <select className="input" value={filters.lowStock} onChange={setFilter('lowStock')} aria-label="Filter by stock">
          <option value="">Any stock</option>
          <option value="true">Low stock (≤ 5)</option>
        </select>
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={Boxes} title="No products match" message="Try different filters, or add a new product." action={<Link to="/admin/products/new" className="btn btn-primary">Add product</Link>} />
      ) : (
        <>
          <div className={`card overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SafeImage src={p.images[0]} alt="" className="h-11 w-11 rounded-md object-cover" />
                        <div className="min-w-0">
                          <p className="max-w-xs truncate font-medium">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.brand}{p.featured && ' · ★ Featured'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category?.name || '—'}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatPrice(p.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={p.stock === 0 ? 'font-semibold text-red-600' : p.stock <= 5 ? 'font-semibold text-amber-600' : ''}>{p.stock}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/products/${p._id}`} className="rounded p-2 text-slate-500 hover:bg-slate-100" title="View in store"><Eye size={16} /></Link>
                        <Link to={`/admin/products/${p._id}/edit`} className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700" title="Edit"><Pencil size={16} /></Link>
                        <button onClick={() => remove(p)} className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}
    </div>
  );
}
