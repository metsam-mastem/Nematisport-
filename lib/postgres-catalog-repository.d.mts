export interface PostgresCatalogVariant {
  id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price_toman: number;
  stock_quantity: number;
}
export interface PostgresCatalogProduct {
  id: string;
  slug: string;
  name_fa: string;
  name_en: string;
  description_fa: string | null;
  category: string;
  product_variants: PostgresCatalogVariant[];
}
export interface PostgresCatalogQueryable {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}
export function listActiveProducts(queryable: PostgresCatalogQueryable): Promise<PostgresCatalogProduct[]>;
