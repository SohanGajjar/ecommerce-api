import { useMutation, useQuery } from '@tanstack/react-query';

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

  const addMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      cart.add(productId, quantity);
    },
  });

  return (
    <section className="stack">
      <header className="page-header">
        <h1>Shop</h1>
        <p className="lede">Everything ships from the demo warehouse instantly (because it is fake).</p>
      </header>

      {products.isLoading ? <p>Loading catalog…</p> : null}
      {products.isError ? (
        <p className="text-error">Could not load products. Is the API running?</p>
      ) : null}

      {products.isSuccess ? (
        <div className="product-grid">
          {products.data.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              busy={addMutation.isPending && addMutation.variables?.productId === product.id}
              onAdd={(quantity) => addMutation.mutate({ productId: product.id, quantity })}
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
  busy,
}: {
  product: CatalogProduct;
  onAdd: (quantity: number) => void;
  busy: boolean;
}) {
  return (
    <article className="product-card">
      <div className="product-card__body">
        <h2>{product.name}</h2>
        <p className="muted">{product.description}</p>
        <p className="price">{formatMoney(product.priceCents)}</p>
      </div>
      <div className="product-card__actions">
        <button type="button" className="button" disabled={busy} onClick={() => onAdd(1)}>
          {busy ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
