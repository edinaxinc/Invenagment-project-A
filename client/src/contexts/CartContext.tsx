import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ProductWithRelations, ProductVariant } from "@shared/models/products";

export type PurchaseType = "one-time" | "restock" | "inventory";

export interface CartItem {
  product: ProductWithRelations;
  variant?: ProductVariant;
  quantity: number;
  purchaseType: PurchaseType;
  propertyId?: number;
  unitId?: number;
  notes?: string;
}

export interface CartAddParams {
  product: ProductWithRelations;
  variant?: ProductVariant;
  quantity: number;
  purchaseType: PurchaseType;
  propertyId?: number;
  unitId?: number;
  notes?: string;
}

interface CartContextValue {
  items: CartItem[];
  addToCart: (params: CartAddParams) => void;
  removeFromCart: (productId: number, variantId?: number) => void;
  updateQuantity: (productId: number, variantId: number | undefined, quantity: number) => void;
  clearCart: () => void;
  getItemCount: () => number;
  getTotal: () => number;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_STORAGE_KEY = "procurement-cart";

function getInitialCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(getInitialCart);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  }, [items]);

  const addToCart = useCallback((params: CartAddParams) => {
    const { product, variant, quantity, purchaseType, propertyId, unitId, notes } = params;
    
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          (item.variant?.id ?? null) === (variant?.id ?? null) &&
          item.purchaseType === purchaseType &&
          item.propertyId === propertyId &&
          item.unitId === unitId
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
          notes: notes || updated[existingIndex].notes,
        };
        return updated;
      }

      return [...prev, { product, variant, quantity, purchaseType, propertyId, unitId, notes }];
    });
  }, []);

  const removeFromCart = useCallback((productId: number, variantId?: number) => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(item.product.id === productId &&
            (item.variant?.id ?? null) === (variantId ?? null))
      )
    );
  }, []);

  const updateQuantity = useCallback((productId: number, variantId: number | undefined, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId);
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId &&
        (item.variant?.id ?? null) === (variantId ?? null)
          ? { ...item, quantity }
          : item
      )
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getItemCount = useCallback(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const getTotal = useCallback(() => {
    return items.reduce((sum, item) => {
      const basePrice = parseFloat(item.product.basePrice);
      const adjustment = item.variant ? parseFloat(item.variant.priceAdjustment || "0") : 0;
      return sum + (basePrice + adjustment) * item.quantity;
    }, 0);
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getItemCount,
        getTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
