/**
 * Catalog — the server-facing product source.
 *
 * Product details and prices live in lib/products.ts. Keeping this source
 * independent of Shopify prevents a stale Shopify price from changing what a
 * customer sees or what the COD order endpoint records.
 */

import { products as content, type Product } from "./products";

/** Full catalog from the product source of truth. */
export async function getCatalog(): Promise<Product[]> {
  return content.map((product) => ({ ...product, availableForSale: true }));
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const all = await getCatalog();
  return all.find((p) => p.slug === slug);
}

export async function getRelatedProducts(
  slug: string,
  limit = 3,
): Promise<Product[]> {
  const all = await getCatalog();
  return all.filter((p) => p.slug !== slug).slice(0, limit);
}
