import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthCard, { PasswordInput } from './AuthCard';
import FormField from '../../components/ui/FormField';
import { Spinner } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { authApi } from '../../services/api';
import { passwordError } from '../../utils/validators';

export default function ResetPassword() {
  useDocumentTitle('Reset password');
  const { token } = useParams();
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    const pe = passwordError(form.password);
    if (pe) errs.password = pe;
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setServerError('');
    try {
      const user = startSession(await authApi.resetPassword(token, form.password));
      toast.success('Password reset. You are now logged in.');
      navigate(user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Set a new password" footer={<Link to="/login" className="link">Back to log in</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError && (
          <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">
            {serverError} <Link to="/forgot-password" className="underline">Request a new link</Link>
          </div>
        )}
        <FormField label="New password" htmlFor="password" error={errors.password} hint="At least 6 characters, with a letter and a number">
          <PasswordInput id="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={errors.password} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirm" error={errors.confirm}>
          <PasswordInput id="confirm" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} error={errors.confirm} autoComplete="new-password" />
        </FormField>
        <button className="btn btn-primary w-full py-3" disabled={loading}>
          {loading && <Spinner size={18} />} Reset password
        </button>
      </form>
    </AuthCard>
  );
}
