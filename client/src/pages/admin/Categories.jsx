import { useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import FormField from '../../components/ui/FormField';
import Modal from '../../components/ui/Modal';
import SafeImage from '../../components/ui/SafeImage';
import { EmptyState, ErrorState, PageLoader, Spinner } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useConfirm } from '../../context/ConfirmContext';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { categoryApi } from '../../services/api';
import { fieldErrors, isUrl } from '../../utils/validators';

function CategoryForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState({ name: '', description: '', image: '', isActive: true, ...initial });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2 || form.name.trim().length > 40) errs.name = 'Name must be 2–40 characters';
    if (form.image && !isUrl(form.image)) errs.image = 'Enter a valid image URL';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { name: form.name.trim(), description: form.description.trim(), image: form.image.trim(), isActive: form.isActive };
      if (initial?._id) await categoryApi.update(initial._id, body);
      else await categoryApi.create(body);
      toast.success(initial?._id ? 'Category updated' : 'Category created');
      onSaved();
    } catch (err) {
      setErrors({ name: err.status === 409 ? err.message : undefined, ...fieldErrors(err.details) });
      if (err.status !== 409) toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Name" htmlFor="cat-name" error={errors.name} required>
        <input id="cat-name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} maxLength={40} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors({}); }} />
      </FormField>
      <FormField label="Description" htmlFor="cat-desc">
        <textarea id="cat-desc" className="input" maxLength={300} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      </FormField>
      <FormField label="Image URL" htmlFor="cat-img" error={errors.image}>
        <input id="cat-img" className={`input ${errors.image ? 'input-error' : ''}`} placeholder="https://..." value={form.image} onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-brand-600" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
        Active (visible in store — inactive categories hide their products)
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving && <Spinner size={16} />} Save</button>
      </div>
    </form>
  );
}

export default function AdminCategories() {
  useDocumentTitle('Manage categories');
  const { data, loading, error, reload } = useFetch(() => categoryApi.listAll(), []);
  const [editing, setEditing] = useState(null);
  const confirm = useConfirm();

  const remove = async (c) => {
    const ok = await confirm({ title: `Delete “${c.name}”?`, message: c.productCount ? `This category has ${c.productCount} product(s). Move them first — the server will refuse otherwise.` : 'This category will be permanently deleted.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await categoryApi.remove(c._id);
      toast.success('Category deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Categories" subtitle="Organise products into categories." actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add category</button>} />
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" action={<button className="btn btn-primary" onClick={() => setEditing({})}>Add category</button>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Category</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3 text-right">Products</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SafeImage src={c.image} alt="" className="h-10 w-10 rounded-md object-cover" />
                      <div>
                        <p className="font-medium">{c.name}</p>
                        <p className="max-w-xs truncate text-xs text-slate-500">{c.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.slug}</td>
                  <td className="px-4 py-3 text-right">{c.productCount}</td>
                  <td className="px-4 py-3"><span className={`badge ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700" onClick={() => setEditing(c)} title="Edit"><Pencil size={16} /></button>
                      <button className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" onClick={() => remove(c)} title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? 'Edit category' : 'New category'}>
        {editing && <CategoryForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </div>
  );
}
