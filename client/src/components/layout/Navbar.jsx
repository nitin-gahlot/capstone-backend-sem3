import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Menu, Search, ShoppingBag, ShoppingCart, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShop } from '../../context/ShopContext';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
        <ShoppingBag size={20} />
      </span>
      Shop<span className="-ml-2 text-brand-600">Nest</span>
    </Link>
  );
}

function SearchBox({ className = '', onDone }) {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('search') || '');
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/products?search=${encodeURIComponent(q.trim())}` : '/products');
    onDone?.();
  };
  return (
    <form onSubmit={submit} className={`relative ${className}`} role="search">
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search products, brands..."
        className="input pl-10"
        aria-label="Search products"
        maxLength={80}
      />
    </form>
  );
}

function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const onLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full p-1 pr-3 hover:bg-slate-100" aria-expanded={open}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-sm font-medium lg:block">{user.name.split(' ')[0]}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link to={isAdmin ? '/admin' : '/account'} onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
            <LayoutDashboard size={16} /> {isAdmin ? 'Admin dashboard' : 'My account'}
          </Link>
          {!isAdmin && (
            <Link to="/account/orders" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
              <ShoppingBag size={16} /> My orders
            </Link>
          )}
          <Link to={isAdmin ? '/admin/settings' : '/account/settings'} onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50">
            <User size={16} /> Profile & settings
          </Link>
          <button onClick={onLogout} className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

const navClass = ({ isActive }) => `text-sm font-medium ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, isAdmin, isCustomer } = useAuth();
  const { cart, wishlist } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />
        <nav className="ml-6 hidden items-center gap-6 md:flex">
          <NavLink to="/products" className={navClass}>Shop</NavLink>
          <NavLink to="/categories" className={navClass}>Categories</NavLink>
          {isAdmin && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
        </nav>
        <SearchBox className="ml-auto hidden max-w-sm flex-1 md:block" />

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {(isCustomer || !user) && (
            <>
              <Link to="/account/wishlist" className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Wishlist">
                <Heart size={22} />
                {wishlist.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {wishlist.length}
                  </span>
                )}
              </Link>
              <Link to="/cart" className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Cart">
                <ShoppingCart size={22} />
                {cart.itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                    {cart.itemCount}
                  </span>
                )}
              </Link>
            </>
          )}
          {user ? (
            <UserMenu />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-primary">Sign up</Link>
            </div>
          )}
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <div className="container-page space-y-3 py-4">
            <SearchBox onDone={() => setMobileOpen(false)} />
            <nav className="flex flex-col gap-1">
              <NavLink to="/products" className="rounded-lg px-3 py-2 font-medium hover:bg-slate-50">Shop all products</NavLink>
              <NavLink to="/categories" className="rounded-lg px-3 py-2 font-medium hover:bg-slate-50">Categories</NavLink>
              {isAdmin && <NavLink to="/admin" className="rounded-lg px-3 py-2 font-medium hover:bg-slate-50">Admin dashboard</NavLink>}
              {isCustomer && <NavLink to="/account" className="rounded-lg px-3 py-2 font-medium hover:bg-slate-50">My account</NavLink>}
            </nav>
            {!user && (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="btn btn-secondary">Log in</Link>
                <Link to="/register" className="btn btn-primary">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
