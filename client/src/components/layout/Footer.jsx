import { Link } from 'react-router-dom';
import { Logo } from './Navbar';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-slate-500">
            A full-stack e-commerce capstone project built with React, Node.js, Express and MongoDB.
          </p>
          <p className="mt-3 inline-block rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
            Demo store — payments are simulated, no real orders are shipped.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/products" className="hover:text-brand-700">All products</Link></li>
            <li><Link to="/categories" className="hover:text-brand-700">Categories</Link></li>
            <li><Link to="/products?sort=rating" className="hover:text-brand-700">Top rated</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/account" className="hover:text-brand-700">My account</Link></li>
            <li><Link to="/account/orders" className="hover:text-brand-700">Track orders</Link></li>
            <li><Link to="/cart" className="hover:text-brand-700">Cart</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} ShopNest · Capstone Project
      </div>
    </footer>
  );
}
