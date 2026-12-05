import { Component, useEffect } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui/States';

// Only logged-in users (optionally with one of `roles`) may see the nested routes.
// This is for UX only — the API enforces the same rules on every request.
export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;
  return <Outlet />;
}

// Login/register pages: logged-in users are sent to their dashboard.
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/account'} replace />;
  return <Outlet />;
}

function Forbidden() {
  const { user } = useAuth();
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
      <ShieldAlert size={48} className="text-amber-500" />
      <h1 className="mt-4 text-2xl font-bold">Access denied</h1>
      <p className="mt-2 max-w-md text-slate-600">
        Your account ({user.role}) does not have permission to view this page.
      </p>
      <Link to={user.role === 'admin' ? '/admin' : '/'} className="btn btn-primary mt-6">
        Go to {user.role === 'admin' ? 'admin dashboard' : 'home'}
      </Link>
    </div>
  );
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers make scrollTo() return a Promise, and an effect
  // may only return a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Shows a friendly message instead of a blank page if any component crashes.
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('UI crashed:', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 max-w-md text-slate-600">{String(this.state.error.message || this.state.error)}</p>
        <button className="btn btn-primary mt-6" onClick={() => window.location.assign('/')}>Reload app</button>
      </div>
    );
  }
}
