import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useFetch';

export default function NotFound({ title = 'Page not found', message = "The page you're looking for doesn't exist or has been moved." }) {
  useDocumentTitle('Not found');
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <Compass size={56} className="text-brand-500" />
      <p className="mt-4 text-sm font-semibold tracking-widest text-brand-600 uppercase">404</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-2 max-w-md text-slate-600">{message}</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn btn-primary">Go home</Link>
        <Link to="/products" className="btn btn-secondary">Browse products</Link>
      </div>
    </div>
  );
}
