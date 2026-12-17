import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Product } from '../types';
import { wishlistService } from '../services/wishlistService';
import { logoutUser } from './authSlice';

interface WishlistState {
  items: Product[];
  loading: boolean;
  error: string | null;
}

const initialState: WishlistState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchWishlist = createAsyncThunk('wishlist/fetchWishlist', async (_, { rejectWithValue }) => {
  try {
    const items = await wishlistService.getWishlist();
    return items;
  } catch (error: any) {
    return rejectWithValue(error.message);
  }
});

export const toggleWishlistItem = createAsyncThunk(
  'wishlist/toggleWishlistItem',
  async (product: Product, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { wishlist: WishlistState };
      const exists = state.wishlist.items.some((i) => i._id === product._id);

      if (exists) {
        await wishlistService.removeFromWishlist(product._id);
        return { productId: product._id, action: 'removed' };
      } else {
        await wishlistService.addToWishlist(product._id);
        return { product, action: 'added' };
      }
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const clearWishlistItems = createAsyncThunk(
  'wishlist/clearWishlistItems',
  async (_, { getState }) => {
    const state = getState() as { wishlist: WishlistState };
    await Promise.allSettled(
      state.wishlist.items.map((item) => wishlistService.removeFromWishlist(item._id))
    );
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    clearWishlist: (state) => {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchWishlist.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchWishlist.fulfilled, (state, action) => {
      state.items = action.payload;
      state.loading = false;
      state.error = null;
    });
    builder.addCase(fetchWishlist.rejected, (state, action) => {
      state.loading = false;
      state.error = (action.payload as string) || 'Failed to load wishlist';
    });
    builder.addCase(toggleWishlistItem.fulfilled, (state, action) => {
      if (action.payload.action === 'removed') {
        state.items = state.items.filter((i) => i._id !== action.payload.productId);
      } else if (action.payload.action === 'added' && action.payload.product) {
        if (!state.items.some((i) => i._id === action.payload.product!._id)) {
          state.items.push(action.payload.product);
        }
      }
    });
    builder.addCase(clearWishlistItems.fulfilled, (state) => {
      state.items = [];
      state.loading = false;
      state.error = null;
    });
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.items = [];
      state.loading = false;
      state.error = null;
    });
    builder.addCase(logoutUser.rejected, (state) => {
      state.items = [];
      state.loading = false;
      state.error = null;
    });
  },
});

export const { clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
