import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import FormField from '../../components/ui/FormField';
import SafeImage from '../../components/ui/SafeImage';
import { ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { categoryApi, productApi } from '../../services/api';
import { fieldErrors, isUrl } from '../../utils/validators';

const EMPTY = {
  name: '', brand: '', description: '', price: '', mrp: '', stock: '', category: '',
  images: [''], variants: [], status: 'active', featured: false,
};

// Create (/admin/products/new) and edit (/admin/products/:id/edit) form.
export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit product' : 'New product');
  const navigate = useNavigate();
  const categories = useFetch(() => categoryApi.listAll(), []);
  const existing = useFetch(() => (isEdit ? productApi.get(id) : Promise.resolve({ data: null })), [id]);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const p = existing.data;
    if (!p) return;
    setForm({
      name: p.name, brand: p.brand || '', description: p.description, price: String(p.price), mrp: p.mrp ? String(p.mrp) : '',
      stock: String(p.stock), category: p.category?._id || '', images: p.images.length ? p.images : [''],
      variants: p.variants.map((v) => ({ name: v.name, options: v.options.join(', ') })), status: p.status, featured: p.featured,
    });
  }, [existing.data]);

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };
  const setImage = (i, v) => setForm((f) => ({ ...f, images: f.images.map((x, idx) => (idx === i ? v : x)) }));
  const setVariant = (i, key, v) => setForm((f) => ({ ...f, variants: f.variants.map((x, idx) => (idx === i ? { ...x, [key]: v } : x)) }));

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = 'Name must be at least 3 characters';
    if (form.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    if (!(Number(form.price) >= 1)) e.price = 'Price must be at least ₹1';
    if (form.mrp && Number(form.mrp) < Number(form.price)) e.mrp = 'MRP cannot be lower than the price';
    if (form.stock === '' || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = 'Stock must be a whole number, 0 or more';
    if (!form.category) e.category = 'Choose a category';
    const imgs = form.images.map((x) => x.trim()).filter(Boolean);
    if (imgs.length === 0) e.images = 'Add at least one image URL';
    else if (imgs.some((x) => !isUrl(x))) e.images = 'Every image must be a valid http(s) URL';
    form.variants.forEach((v) => {
      if (!v.name.trim() || !v.options.split(',').some((o) => o.trim())) e.variants = 'Each variant needs a name and at least one option';
    });
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      mrp: form.mrp ? Number(form.mrp) : null,
      stock: Number(form.stock),
      category: form.category,
      images: form.images.map((x) => x.trim()).filter(Boolean),
      variants: form.variants.map((v) => ({ name: v.name.trim(), options: [...new Set(v.options.split(',').map((o) => o.trim()).filter(Boolean))] })),
      status: form.status,
      featured: form.featured,
    };
    setSaving(true);
    try {
      if (isEdit) await productApi.update(id, payload);
      else await productApi.create(payload);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.message);
      setErrors(fieldErrors(err.details));
    } finally {
      setSaving(false);
    }
  };

  if (existing.loading || categories.loading) return <PageLoader />;
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  return (
    <div className="max-w-4xl">
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700"><ArrowLeft size={16} /> Products</Link>
      <PageHeader title={isEdit ? 'Edit product' : 'Add new product'} />

      <form onSubmit={submit} className="space-y-6" noValidate>
        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Basic information</h2>
          <FormField label="Product name" htmlFor="name" error={errors.name} required>
            <input id="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} maxLength={120} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand" htmlFor="brand" error={errors.brand}>
              <input id="brand" className="input" value={form.brand} onChange={set('brand')} maxLength={60} />
            </FormField>
            <FormField label="Category" htmlFor="category" error={errors.category} required>
              <select id="category" className={`input ${errors.category ? 'input-error' : ''}`} value={form.category} onChange={set('category')}>
                <option value="">Select category</option>
                {(categories.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}{!c.isActive && ' (inactive)'}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Description" htmlFor="description" error={errors.description} hint={`${form.description.length}/3000`} required>
            <textarea id="description" className={`input min-h-32 ${errors.description ? 'input-error' : ''}`} value={form.description} onChange={set('description')} maxLength={3000} />
          </FormField>
        </section>

        <section className="card grid gap-4 p-6 sm:grid-cols-3">
          <h2 className="font-semibold sm:col-span-3">Pricing & inventory</h2>
          <FormField label="Selling price (₹)" htmlFor="price" error={errors.price} required>
            <input id="price" type="number" min="1" step="0.01" className={`input ${errors.price ? 'input-error' : ''}`} value={form.price} onChange={set('price')} />
          </FormField>
          <FormField label="MRP (₹)" htmlFor="mrp" error={errors.mrp} hint="Optional, shown struck through">
            <input id="mrp" type="number" min="0" step="0.01" className={`input ${errors.mrp ? 'input-error' : ''}`} value={form.mrp} onChange={set('mrp')} />
          </FormField>
          <FormField label="Stock quantity" htmlFor="stock" error={errors.stock} required>
            <input id="stock" type="number" min="0" step="1" className={`input ${errors.stock ? 'input-error' : ''}`} value={form.stock} onChange={set('stock')} />
          </FormField>
        </section>

        <section className="card space-y-3 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Images</h2>
            {form.images.length < 6 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm((f) => ({ ...f, images: [...f.images, ''] }))}><Plus size={14} /> Add image</button>}
          </div>
          <p className="text-sm text-slate-500">Paste image URLs (e.g. from Unsplash or Cloudinary). The first image is the main one.</p>
          {form.images.map((url, i) => (
            <div key={i} className="flex items-center gap-3">
              <SafeImage src={isUrl(url) ? url : ''} alt="" className="h-12 w-12 shrink-0 rounded-md border border-slate-200 object-cover" />
              <input className="input" placeholder="https://..." value={url} onChange={(e) => { setImage(i, e.target.value); setErrors((er) => ({ ...er, images: '' })); }} aria-label={`Image URL ${i + 1}`} />
              {form.images.length > 1 && (
                <button type="button" className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))} aria-label="Remove image"><Trash2 size={16} /></button>
              )}
            </div>
          ))}
          {errors.images && <p className="text-xs font-medium text-red-600">{errors.images}</p>}
        </section>

        <section className="card space-y-3 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Variants <span className="font-normal text-slate-500">(optional)</span></h2>
            {form.variants.length < 3 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { name: '', options: '' }] }))}><Plus size={14} /> Add variant</button>}
          </div>
          <p className="text-sm text-slate-500">E.g. name “Size” with options “S, M, L”. Customers must pick one of each.</p>
          {form.variants.map((v, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
              <input className="input" placeholder="Name (e.g. Size)" value={v.name} onChange={(e) => setVariant(i, 'name', e.target.value)} />
              <input className="input" placeholder="Options, comma separated" value={v.options} onChange={(e) => setVariant(i, 'options', e.target.value)} />
              <button type="button" className="btn btn-ghost text-red-600" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }))}><Trash2 size={16} /></button>
            </div>
          ))}
          {errors.variants && <p className="text-xs font-medium text-red-600">{errors.variants}</p>}
        </section>

        <section className="card flex flex-wrap items-center gap-6 p-6">
          <FormField label="Visibility" htmlFor="status">
            <select id="status" className="input" value={form.status} onChange={set('status')}>
              <option value="active">Active (visible in store)</option>
              <option value="draft">Draft (hidden)</option>
            </select>
          </FormField>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.featured} onChange={set('featured')} />
            Feature on home page
          </label>
        </section>

        <div className="flex justify-end gap-3">
          <Link to="/admin/products" className="btn btn-secondary">Cancel</Link>
          <button className="btn btn-primary" disabled={saving}>{saving && <Spinner size={16} />} {isEdit ? 'Save changes' : 'Create product'}</button>
        </div>
      </form>
    </div>
  );
}
