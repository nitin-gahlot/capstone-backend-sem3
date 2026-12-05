import { useState } from 'react';
import toast from 'react-hot-toast';
import FormField from '../../components/ui/FormField';
import { Spinner } from '../../components/ui/States';
import { PageHeader } from '../../components/layout/Layouts';
import { PasswordInput } from '../auth/AuthCard';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { authApi } from '../../services/api';
import { fieldErrors, isPhone, isUrl, passwordError } from '../../utils/validators';
import { formatDate } from '../../utils/format';

// Profile & account settings. Used by both customers (/account/settings) and admins (/admin/settings).
export default function Settings() {
  useDocumentTitle('Profile & settings');
  const { user } = useAuth();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile & settings" subtitle={`${user.role === 'admin' ? 'Administrator' : 'Customer'} account · member since ${formatDate(user.createdAt)}`} />
      <div className="space-y-6">
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', avatar: user.avatar || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => {
    setForm((s) => ({ ...s, [f]: e.target.value }));
    setErrors((er) => ({ ...er, [f]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    if (form.avatar && !isUrl(form.avatar)) errs.avatar = 'Enter a valid image URL';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const res = await authApi.updateMe({ name: form.name.trim(), phone: form.phone.trim(), avatar: form.avatar.trim() });
      setUser(res.data);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
      setErrors(fieldErrors(err.details));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <div className="flex items-center gap-4">
        {form.avatar && isUrl(form.avatar) ? (
          <img src={form.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700">{user.name.charAt(0)}</span>
        )}
        <div>
          <h2 className="font-semibold">Personal information</h2>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
      </div>
      <FormField label="Full name" htmlFor="name" error={errors.name} required>
        <input id="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} maxLength={50} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Email" htmlFor="email" hint="Email cannot be changed">
          <input id="email" className="input" value={user.email} disabled />
        </FormField>
        <FormField label="Mobile number" htmlFor="phone" error={errors.phone}>
          <input id="phone" className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} placeholder="Optional" />
        </FormField>
      </div>
      <FormField label="Profile photo URL" htmlFor="avatar" error={errors.avatar} hint="Paste a link to an image (optional)">
        <input id="avatar" className={`input ${errors.avatar ? 'input-error' : ''}`} value={form.avatar} onChange={set('avatar')} placeholder="https://..." />
      </FormField>
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={saving}>{saving && <Spinner size={16} />} Save changes</button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const { startSession } = useAuth();
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => {
    setForm((s) => ({ ...s, [f]: e.target.value }));
    setErrors((er) => ({ ...er, [f]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Current password is required';
    const pe = passwordError(form.newPassword);
    if (pe) errs.newPassword = pe;
    if (form.confirm !== form.newPassword) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      // The server returns a fresh token, because older tokens stop working after a password change.
      startSession(await authApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }));
      toast.success('Password changed');
      setForm(empty);
    } catch (err) {
      if (/current password/i.test(err.message)) setErrors({ currentPassword: err.message });
      else toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="font-semibold">Change password</h2>
      <FormField label="Current password" htmlFor="currentPassword" error={errors.currentPassword}>
        <PasswordInput id="currentPassword" value={form.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="New password" htmlFor="newPassword" error={errors.newPassword}>
          <PasswordInput id="newPassword" value={form.newPassword} onChange={set('newPassword')} error={errors.newPassword} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirmPassword" error={errors.confirm}>
          <PasswordInput id="confirmPassword" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        </FormField>
      </div>
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={saving}>{saving && <Spinner size={16} />} Update password</button>
      </div>
    </form>
  );
}
