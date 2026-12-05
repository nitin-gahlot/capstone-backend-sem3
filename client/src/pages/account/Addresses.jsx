import { useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import AddressForm from '../../components/AddressForm';
import Modal from '../../components/ui/Modal';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useConfirm } from '../../context/ConfirmContext';
import { useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { addressApi } from '../../services/api';

export default function Addresses() {
  useDocumentTitle('Addresses');
  const { data, loading, error, reload } = useFetch(() => addressApi.list(), []);
  const [editing, setEditing] = useState(null); // null | {} (new) | address
  const confirm = useConfirm();

  const save = async (values) => {
    if (editing._id) await addressApi.update(editing._id, values);
    else await addressApi.create(values);
    toast.success(editing._id ? 'Address updated' : 'Address added');
    setEditing(null);
    reload();
  };

  const remove = async (a) => {
    const ok = await confirm({ title: 'Delete address?', message: `${a.line1}, ${a.city} will be removed.`, confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await addressApi.remove(a._id);
      toast.success('Address deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const makeDefault = async (a) => {
    try {
      await addressApi.setDefault(a._id);
      toast.success('Default address updated');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Saved addresses"
        subtitle="Manage where your orders are delivered."
        actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add address</button>}
      />
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" message="Add an address to speed up checkout." action={<button className="btn btn-primary" onClick={() => setEditing({})}>Add address</button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((a) => (
            <div key={a._id} className={`card p-5 ${a.isDefault ? 'ring-1 ring-brand-600' : ''}`}>
              <div className="flex items-start justify-between">
                <p className="font-semibold">{a.fullName}</p>
                {a.isDefault && <span className="badge bg-brand-50 text-brand-700">Default</span>}
              </div>
              <p className="mt-2 text-sm text-slate-600">{a.line1}{a.line2 && `, ${a.line2}`}</p>
              <p className="text-sm text-slate-600">{a.city}, {a.state} – {a.postalCode}</p>
              <p className="text-sm text-slate-500">Phone: {a.phone}</p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(a)}><Pencil size={14} /> Edit</button>
                {!a.isDefault && <button className="btn btn-secondary btn-sm" onClick={() => makeDefault(a)}><Star size={14} /> Set default</button>}
                <button className="btn btn-ghost btn-sm text-red-600" onClick={() => remove(a)}><Trash2 size={14} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? 'Edit address' : 'Add new address'} size="lg">
        {editing && <AddressForm initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
