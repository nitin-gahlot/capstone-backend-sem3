import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthCard, { PasswordInput } from './AuthCard';
import FormField from '../../components/ui/FormField';
import { Spinner } from '../../components/ui/States';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useFetch';
import { fieldErrors, isEmail, passwordError } from '../../utils/validators';

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!isEmail(form.email)) e.email = 'Enter a valid email address';
    const pe = passwordError(form.password);
    if (pe) e.password = pe;
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setServerError('');
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created! Welcome to ShopNest.');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message);
      setErrors(fieldErrors(err.details));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start shopping in less than a minute"
      footer={<>Already have an account? <Link to="/login" className="link">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{serverError}</div>}
        <FormField label="Full name" htmlFor="name" error={errors.name} required>
          <input id="name" autoComplete="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} maxLength={50} placeholder="Your name" />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email} required>
          <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password} hint="At least 6 characters, with a letter and a number" required>
          <PasswordInput id="password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirm" error={errors.confirm} required>
          <PasswordInput id="confirm" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        </FormField>
        <button className="btn btn-primary w-full py-3" disabled={loading}>
          {loading && <Spinner size={18} />} Create account
        </button>
      </form>
    </AuthCard>
  );
}
