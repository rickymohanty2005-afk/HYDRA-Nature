import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CartItem } from '../types';

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  discount: number;
  subtotal: number;
  shippingFee: number;
  tax: number;
  total: number;
  isCartOpen: boolean;
}

const loadSavedCart = (): CartItem[] => {
  try {
    const saved = localStorage.getItem('hydra_cart');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const loadSavedCoupon = (): { code: string | null; discount: number } => {
  try {
    const saved = localStorage.getItem('hydra_coupon');
    return saved ? JSON.parse(saved) : { code: null, discount: 0 };
  } catch {
    return { code: null, discount: 0 };
  }
};

const calculateTotals = (items: CartItem[], discount: number = 0) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = 0; // Free express shipping on all orders
  const tax = 0; // GST reduced / included in formulation prices
  const total = Math.max(0, subtotal - discount);

  return { subtotal, shippingFee, tax, total };
};

const initialItems = loadSavedCart();
const initialCoupon = loadSavedCoupon();
const initialTotals = calculateTotals(initialItems, initialCoupon.discount);

const initialState: CartState = {
  items: initialItems,
  couponCode: initialCoupon.code,
  discount: initialCoupon.discount,
  subtotal: initialTotals.subtotal,
  shippingFee: initialTotals.shippingFee,
  tax: initialTotals.tax,
  total: initialTotals.total,
  isCartOpen: false,
};

const saveCartToStorage = (items: CartItem[]) => {
  try {
    localStorage.setItem('hydra_cart', JSON.stringify(items));
  } catch {
    // Ignore storage quota / private-mode errors
  }
};

const saveCouponToStorage = (code: string | null, discount: number) => {
  try {
    if (code) {
      localStorage.setItem('hydra_coupon', JSON.stringify({ code, discount }));
    } else {
      localStorage.removeItem('hydra_coupon');
    }
  } catch {
    // Ignore storage quota / private-mode errors
  }
};

const normalizeSize = (size?: string): string => (size || '').trim() || 'Standard';

const getMaxStock = (item: CartItem): number | undefined => {
  const stock = item.product?.stock;
  return typeof stock === 'number' && stock > 0 ? stock : undefined;
};

const clearStaleCoupon = (state: CartState) => {
  if (state.couponCode || state.discount > 0) {
    state.couponCode = null;
    state.discount = 0;
    saveCouponToStorage(null, 0);
  }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<CartItem>) => {
      const normalizedSize = normalizeSize(action.payload.size);
      const existing = state.items.find(
        (i) => i.productId === action.payload.productId && normalizeSize(i.size) === normalizedSize
      );

      if (existing) {
        const nextQty = existing.quantity + action.payload.quantity;
        const maxStock = getMaxStock(action.payload) ?? getMaxStock(existing);
        existing.quantity = maxStock ? Math.min(nextQty, maxStock) : nextQty;
        if (action.payload.product) existing.product = action.payload.product;
      } else {
        const maxStock = getMaxStock(action.payload);
        const clampedQty = maxStock
          ? Math.min(Math.max(1, action.payload.quantity), maxStock)
          : Math.max(1, action.payload.quantity);
        state.items.push({ ...action.payload, size: normalizedSize, quantity: clampedQty });
      }

      clearStaleCoupon(state);
      saveCartToStorage(state.items);
      const totals = calculateTotals(state.items, state.discount);
      state.subtotal = totals.subtotal;
      state.shippingFee = totals.shippingFee;
      state.tax = totals.tax;
      state.total = totals.total;
    },

    removeFromCart: (state, action: PayloadAction<{ productId: string; size?: string }>) => {
      const normalizedSize = normalizeSize(action.payload.size);
      state.items = state.items.filter(
        (i) => !(i.productId === action.payload.productId && normalizeSize(i.size) === normalizedSize)
      );

      clearStaleCoupon(state);
      saveCartToStorage(state.items);
      const totals = calculateTotals(state.items, state.discount);
      state.subtotal = totals.subtotal;
      state.shippingFee = totals.shippingFee;
      state.tax = totals.tax;
      state.total = totals.total;
    },

    updateQuantity: (
      state,
      action: PayloadAction<{ productId: string; quantity: number; size?: string }>
    ) => {
      const normalizedSize = normalizeSize(action.payload.size);
      const item = state.items.find(
        (i) => i.productId === action.payload.productId && normalizeSize(i.size) === normalizedSize
      );
      if (item) {
        if (action.payload.quantity <= 0) {
          state.items = state.items.filter(
            (i) => !(i.productId === action.payload.productId && normalizeSize(i.size) === normalizedSize)
          );
        } else {
          const maxStock = getMaxStock(item);
          item.quantity = maxStock ? Math.min(action.payload.quantity, maxStock) : action.payload.quantity;
        }
      }

      clearStaleCoupon(state);
      saveCartToStorage(state.items);
      const totals = calculateTotals(state.items, state.discount);
      state.subtotal = totals.subtotal;
      state.shippingFee = totals.shippingFee;
      state.tax = totals.tax;
      state.total = totals.total;
    },

    applyCoupon: (state, action: PayloadAction<{ code: string; discount: number }>) => {
      state.couponCode = action.payload.code;
      state.discount = action.payload.discount;
      saveCouponToStorage(state.couponCode, state.discount);

      const totals = calculateTotals(state.items, state.discount);
      state.subtotal = totals.subtotal;
      state.shippingFee = totals.shippingFee;
      state.tax = totals.tax;
      state.total = totals.total;
    },

    removeCoupon: (state) => {
      state.couponCode = null;
      state.discount = 0;
      saveCouponToStorage(null, 0);

      const totals = calculateTotals(state.items, 0);
      state.subtotal = totals.subtotal;
      state.shippingFee = totals.shippingFee;
      state.tax = totals.tax;
      state.total = totals.total;
    },

    clearCart: (state) => {
      state.items = [];
      state.couponCode = null;
      state.discount = 0;
      state.subtotal = 0;
      state.shippingFee = 0;
      state.tax = 0;
      state.total = 0;
      try {
        localStorage.removeItem('hydra_cart');
        localStorage.removeItem('hydra_coupon');
      } catch {
        // Ignore storage errors
      }
    },

    toggleCartDrawer: (state, action: PayloadAction<boolean | undefined>) => {
      state.isCartOpen = action.payload !== undefined ? action.payload : !state.isCartOpen;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  applyCoupon,
  removeCoupon,
  clearCart,
  toggleCartDrawer,
} = cartSlice.actions;

export default cartSlice.reducer;
