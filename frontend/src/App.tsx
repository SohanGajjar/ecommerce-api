import { Route, Routes } from 'react-router-dom';

import { Layout } from './components/Layout.js';
import { CartPage } from './pages/CartPage.js';
import { CheckoutPage } from './pages/CheckoutPage.js';
import { HomePage } from './pages/HomePage.js';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.js';
import { ShopPage } from './pages/ShopPage.js';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/orders/:orderId" element={<OrderConfirmationPage />} />
      </Route>
    </Routes>
  );
}
