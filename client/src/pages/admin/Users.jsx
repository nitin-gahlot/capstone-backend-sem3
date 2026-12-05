import { useState } from 'react';
import { Search, UserCheck, UserX, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '../../components/ui/Pagination';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useDebounce, useDocumentTitle, useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services/api';
import { formatDate } from '../../utils/format';

export default function AdminUsers() {
  useDocumentTitle('Manage users');
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search.trim());
  const { data, pagination, loading, error, reload, setData } = useFetch(
    () => adminApi.users({ search: q || undefined, role: role || undefined, page, limit: 12 }),
    [q, role, page]
  );

  const toggle = async (u) => {
    const deactivate = u.isActive;
    const ok = await confirm({
      title: `${deactivate ? 'Deactivate' : 'Activate'} ${u.name}?`,
      message: deactivate ? 'They will be logged out and unable to sign in until reactivated.' : 'They will be able to sign in again.',
      confirmText: deactivate ? 'Deactivate' : 'Activate',
      danger: deactivate,
    });
    if (!ok) return;
    try {
      const res = await adminApi.setUserStatus(u._id, !u.isActive);
      setData((list) => list.map((x) => (x._id === u._id ? res.data : x)));
      toast.success(res.message);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Users" subtitle={pagination ? `${pagination.total} accounts` : 'Manage customer accounts'} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search by name or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <>
          <div className={`card overflow-x-auto ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">{u.name.charAt(0)}</span>
                        <div><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className={`badge ${u.role === 'admin' ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-700'}`}>{u.role}</span></td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3"><span className={`badge ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                    <td className="px-4 py-3 text-right">
                      {u._id === me._id ? (
                        <span className="text-xs text-slate-400">You</span>
                      ) : (
                        <button className={`btn btn-sm ${u.isActive ? 'btn-secondary text-red-600' : 'btn-secondary text-emerald-700'}`} onClick={() => toggle(u)}>
                          {u.isActive ? <><UserX size={14} /> Deactivate</> : <><UserCheck size={14} /> Activate</>}
                        </button>
                      )}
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
