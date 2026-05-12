import { useQuery } from '@tanstack/react-query';

import { getProducts } from '../api/client.js';
import type { CatalogProduct } from '../api/types.js';
import { useCart } from '../context/cart-context.js';
import { formatMoney } from '../lib/money.js';

export function ShopPage() {
  const cart = useCart();

  const products = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  return (
    <section className="stack">
      <header className="page-header">
        <h1>Shop</h1>
        <p className="lede">Hard-coded products, but the checkout path is real.</p>
      </header>

      {products.isLoading ? <p>Loading catalog…</p> : null}
      {products.isError ? (
        <p className="text-error">Couldn&apos;t load the catalog — check the API.</p>
      ) : null}

      {products.isSuccess ? (
        <div className="product-grid">
          {products.data.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={(qty) => cart.add(product.id, qty)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ProductCard({
  product,
  onAdd,
}: {
  product: CatalogProduct;
  onAdd: (quantity: number) => void;
}) {
  return (
    <article className="product-card">
      <div className="product-card__body">
        <h2>{product.name}</h2>
        <p className="muted">{product.description}</p>
        <p className="price">{formatMoney(product.priceCents)}</p>
      </div>
      <div className="product-card__actions">
        <button type="button" className="button" onClick={() => onAdd(1)}>
          Add to cart
        </button>
      </div>
    </article>
  );
}
