"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GuestCartItem {
  productId: string;
  variantId?: string | null;
  name: string;
  slug: string;
  imageUrl?: string | null;
  variantName?: string | null;
  unitPrice: number;
  quantity: number;
  weightKg?: number | null;
}

export interface SavedCustomerDetails {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingStreet: string;
  shippingLandmark: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
}

interface GuestStoreState {
  cart: GuestCartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  recentSearches: string[];
  savedDetails: SavedCustomerDetails | null;
  isCartOpen: boolean;
  /** Increments on every add-to-cart so the navbar can replay its pop animation. */
  cartPulse: number;

  setCartOpen: (open: boolean) => void;
  addToCart: (item: GuestCartItem) => void;
  updateCartQuantity: (productId: string, variantId: string | null | undefined, quantity: number) => void;
  removeFromCart: (productId: string, variantId?: string | null) => void;
  clearCart: () => void;

  toggleWishlist: (productId: string) => void;
  addRecentlyViewed: (productId: string) => void;
  addRecentSearch: (query: string) => void;
  setSavedDetails: (details: SavedCustomerDetails | null) => void;
}

export const useGuestStore = create<GuestStoreState>()(
  persist(
    (set, get) => ({
      cart: [],
      wishlist: [],
      recentlyViewed: [],
      recentSearches: [],
      savedDetails: null,
      isCartOpen: false,
      cartPulse: 0,

      setCartOpen: (open) => set({ isCartOpen: open }),

      addToCart: (item) => {
        const existing = get().cart.find(
          (c) => c.productId === item.productId && (c.variantId ?? null) === (item.variantId ?? null)
        );
        if (existing) {
          set({
            cart: get().cart.map((c) =>
              c.productId === item.productId && (c.variantId ?? null) === (item.variantId ?? null)
                ? { ...c, quantity: c.quantity + item.quantity }
                : c
            ),
            cartPulse: get().cartPulse + 1,
          });
        } else {
          set({ cart: [...get().cart, item], cartPulse: get().cartPulse + 1 });
        }
      },

      updateCartQuantity: (productId, variantId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(productId, variantId);
          return;
        }
        set({
          cart: get().cart.map((c) =>
            c.productId === productId && (c.variantId ?? null) === (variantId ?? null)
              ? { ...c, quantity }
              : c
          ),
        });
      },

      removeFromCart: (productId, variantId) => {
        set({
          cart: get().cart.filter(
            (c) => !(c.productId === productId && (c.variantId ?? null) === (variantId ?? null))
          ),
        });
      },

      clearCart: () => set({ cart: [] }),

      toggleWishlist: (productId) => {
        const current = get().wishlist;
        if (current.includes(productId)) {
          set({ wishlist: current.filter((id) => id !== productId) });
        } else {
          set({ wishlist: [...current, productId] });
        }
      },

      addRecentlyViewed: (productId) => {
        const filtered = get().recentlyViewed.filter((id) => id !== productId);
        set({ recentlyViewed: [productId, ...filtered].slice(0, 12) });
      },

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        const filtered = get().recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
        set({ recentSearches: [trimmed, ...filtered].slice(0, 8) });
      },

      setSavedDetails: (details) => set({ savedDetails: details }),
    }),
    {
      name: "greennest-guest-store",
      partialize: (state) => ({
        cart: state.cart,
        wishlist: state.wishlist,
        recentlyViewed: state.recentlyViewed,
        recentSearches: state.recentSearches,
        savedDetails: state.savedDetails,
      }),
    }
  )
);
