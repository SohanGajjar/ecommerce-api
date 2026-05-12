import { NavLink, Outlet } from 'react-router-dom';

import { useCart } from '../context/cart-context.js';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `nav-link${isActive ? ' nav-link--active' : ''}`;

export function Layout() {
  const cart = useCart();

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar__brand">
          <NavLink to="/" className="brand-link">
            Ridge Supply Co.
          </NavLink>
          <p className="brand-tagline">Small storefront demo.</p>
        </div>

        <nav className="top-bar__nav" aria-label="Primary">
          <NavLink to="/" className={linkClass} end>
            Home
          </NavLink>
          <NavLink to="/shop" className={linkClass}>
            Shop
          </NavLink>
          <NavLink to="/cart" className={linkClass}>
            Cart{cart.totalQuantity > 0 ? ` (${cart.totalQuantity})` : ''}
          </NavLink>
          <NavLink to="/checkout" className={linkClass}>
            Checkout
          </NavLink>
        </nav>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="footer">
        <p>
          Dev API <code>:3040</code> (proxied as <code>/v1</code>) · UI <code>:5173</code> · cart lives in
          the browser until checkout.
        </p>
      </footer>
    </div>
  );
}
