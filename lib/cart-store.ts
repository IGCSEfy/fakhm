import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getProductBySlug } from "./products";
import { remainingUnits } from "./order-validation";

export type CartItem = {
  productSlug: string;
  productName: string;
  sizeLabel: string;
  /** Display price string, e.g. "45 DHS" */
  priceLabel: string;
  /** Numeric price in cents — refreshed from the catalog when re-added. */
  priceCents: number;
  imageUrl: string;
  /** Legacy Shopify variant ID retained for existing persisted cart entries. */
  shopifyVariantId?: string;
  qty: number;
};

type CartState = {
  items: CartItem[];
  isOpen: boolean;

  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;

  addItem: (item: Omit<CartItem, "qty"> & { qty?: number }) => void;
  removeItem: (productSlug: string, sizeLabel: string) => void;
  updateQty: (productSlug: string, sizeLabel: string, qty: number) => void;
  clear: () => void;
};

const lineKey = (productSlug: string, sizeLabel: string) =>
  `${productSlug}::${sizeLabel}`;

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

      addItem: (incoming) =>
        set((state) => {
          const qty = Math.min(incoming.qty ?? 1, remainingUnits(state.items, incoming.productSlug));
          if (!Number.isInteger(qty) || qty < 1) return { isOpen: true };
          const key = lineKey(incoming.productSlug, incoming.sizeLabel);
          const existingIndex = state.items.findIndex(
            (i) => lineKey(i.productSlug, i.sizeLabel) === key,
          );
          if (existingIndex >= 0) {
            const items = [...state.items];
            items[existingIndex] = {
              ...items[existingIndex],
              // Refresh the price snapshot when an item is re-added.
              shopifyVariantId:
                incoming.shopifyVariantId ??
                items[existingIndex].shopifyVariantId,
              priceCents: incoming.priceCents ?? items[existingIndex].priceCents,
              qty: items[existingIndex].qty + qty,
            };
            return { items, isOpen: true };
          }
          return {
            items: [...state.items, { ...incoming, qty }],
            isOpen: true,
          };
        }),

      removeItem: (productSlug, sizeLabel) =>
        set((state) => ({
          items: state.items.filter(
            (i) =>
              lineKey(i.productSlug, i.sizeLabel) !==
              lineKey(productSlug, sizeLabel),
          ),
        })),

      updateQty: (productSlug, sizeLabel, qty) =>
        set((state) => {
          if (!Number.isInteger(qty)) return state;
          if (qty <= 0) {
            return {
              items: state.items.filter(
                (i) =>
                  lineKey(i.productSlug, i.sizeLabel) !==
                  lineKey(productSlug, sizeLabel),
              ),
            };
          }
          return {
            items: state.items.map((i) =>
              lineKey(i.productSlug, i.sizeLabel) ===
              lineKey(productSlug, sizeLabel)
                ? { ...i, qty: Math.min(qty, i.qty + remainingUnits(state.items, productSlug)) }
                : i,
            ),
          };
        }),

      clear: () => set({ items: [] }),
    }),
    {
      name: "fakhm-oud-cart",
      // Older saved carts may exceed the per-product limit.
      merge: (saved, current) => {
        const items: CartItem[] = [];
        const stored = (saved as Partial<CartState> | undefined)?.items;
        if (!Array.isArray(stored)) return current;
        for (const item of stored) {
          if (!Number.isInteger(item?.qty) || item.qty < 1) continue;
          const qty = Math.min(item.qty, remainingUnits(items, item.productSlug));
          if (!qty) continue;
          const existing = items.find(i => i.productSlug === item.productSlug && i.sizeLabel === item.sizeLabel);
          if (existing) existing.qty += qty;
          else items.push({ ...item, qty });
        }
        return { ...current, items };
      },
      // Only persist items — never persist whether the drawer was open.
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

// ─── Selectors ────────────────────────────────────────────────────────────────

export const selectTotalQty = (state: CartState) =>
  state.items.reduce((sum, i) => sum + i.qty, 0);

export const selectSubtotalCents = (state: CartState) =>
  state.items.reduce(
    (sum, item) =>
      sum + (getProductBySlug(item.productSlug)?.priceCents ?? item.priceCents) * item.qty,
    0,
  );

// ─── Formatters ───────────────────────────────────────────────────────────────

/** Format a fils value as a DHS price string, e.g. "85 DHS". */
export function formatPriceCents(cents: number): string {
  const dhs = Math.round(cents / 100);
  return `${dhs.toLocaleString("en-US")} DHS`;
}

/** Parse a price string like "45 DHS" into fils (4500). */
export function parsePriceToCents(priceLabel: string): number {
  const digits = priceLabel.replace(/[^0-9.]/g, "");
  if (!digits) return 0;
  return Math.round(parseFloat(digits) * 100);
}
