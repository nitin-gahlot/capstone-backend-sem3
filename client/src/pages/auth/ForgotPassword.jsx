import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import AuthCard from './AuthCard';
import FormField from '../../components/ui/FormField';
import { Spinner } from '../../components/ui/States';
import { useDocumentTitle } from '../../hooks/useFetch';
import { authApi } from '../../services/api';
import { isEmail } from '../../utils/validators';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEmail(email)) return setError('Enter a valid email address');
    setLoading(true);
    setError('');
    try {
      setResult(await authApi.forgotPassword(email.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // The API returns the link directly only in development (no email service is configured).
  const resetPath = result?.data?.resetUrl ? new URL(result.data.resetUrl).pathname : null;

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email and we'll create a reset link."
      footer={<Link to="/login" className="link">Back to log in</Link>}
    >
      {result ? (
        <div className="text-center">
          <MailCheck size={40} className="mx-auto text-emerald-500" />
          <p className="mt-3 text-sm text-slate-600">{result.message}</p>
          {resetPath && (
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-left text-sm">
              <p className="font-semibold text-amber-900">Demo mode</p>
              <p className="mt-1 text-amber-800">No email service is configured, so here is your reset link (valid for 15 minutes):</p>
              <Link to={resetPath} className="btn btn-primary mt-3 w-full">Reset my password</Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField label="Email" htmlFor="email" error={error}>
            <input id="email" type="email" className={`input ${error ? 'input-error' : ''}`} value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="you@example.com" />
          </FormField>
          <button className="btn btn-primary w-full py-3" disabled={loading}>
            {loading && <Spinner size={18} />} Send reset link
          </button>
        </form>
      )}
    </AuthCard>
  );
}
