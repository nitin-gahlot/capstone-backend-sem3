import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthCard, { PasswordInput } from './AuthCard';
import FormField from '../../components/ui/FormField';
import { Spinner } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { isEmail } from '../../utils/validators';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@shopnest.dev', password: 'Customer@123' },
  { label: 'Admin', email: 'admin@shopnest.dev', password: 'Admin@123' },
];

export default function Login() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password) errs.password = 'Password is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setServerError('');
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const from = location.state?.from?.pathname;
      // Send users back where they came from, unless it's a page their role can't open.
      const fallback = user.role === 'admin' ? '/admin' : '/';
      const allowed = from && (user.role === 'admin' ? from.startsWith('/admin') || from.startsWith('/products') : !from.startsWith('/admin'));
      navigate(allowed ? from + (location.state.from.search || '') : fallback, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your ShopNest account"
      footer={<>New to ShopNest? <Link to="/register" className="link">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{serverError}</div>}
        <FormField label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" value={form.password} onChange={set('password')} error={errors.password} />
        </FormField>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="link text-sm">Forgot password?</Link>
        </div>
        <button className="btn btn-primary w-full py-3" disabled={loading}>
          {loading && <Spinner size={18} />} Log in
        </button>
      </form>

      <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Demo accounts</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setForm({ email: a.email, password: a.password });
                setErrors({});
              }}
            >
              Fill {a.label}
            </button>
          ))}
        </div>
      </div>
    </AuthCard>
  );
}
