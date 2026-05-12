export interface CatalogProduct {
  id: string;
  name: string;
  description: string;
  priceCents: number;
}

/**
 * Static catalog for the exercise; later this becomes repository-backed data.
 */
export const CATALOG_PRODUCTS: readonly CatalogProduct[] = [
  {
    id: 'sku-notebook',
    name: 'Field notebook',
    description: 'Lay-flat binding, dot grid, 192 pages.',
    priceCents: 1899,
  },
  {
    id: 'sku-mug',
    name: 'Ceramic camp mug',
    description: '12oz, dishwasher safe, insulated handle.',
    priceCents: 2499,
  },
  {
    id: 'sku-tote',
    name: 'Canvas market tote',
    description: 'Reinforced straps, interior pocket.',
    priceCents: 3299,
  },
] as const;

export function catalogById(): Map<string, CatalogProduct> {
  return new Map(CATALOG_PRODUCTS.map((product) => [product.id, product]));
}
