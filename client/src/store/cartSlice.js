import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../lib/api'
import { logoutUser } from './authSlice'

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/cart')
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to fetch cart')
    }
  },
)

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ productId, size, quantity }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/cart/items', { productId, size, quantity })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to add item')
    }
  },
)

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async ({ itemId, quantity }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}`, { quantity })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to update item')
    }
  },
)

export const removeCartItem = createAsyncThunk(
  'cart/removeCartItem',
  async (itemId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to remove item')
    }
  },
)

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.delete('/cart')
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to clear cart')
    }
  },
)

export const syncCart = createAsyncThunk(
  'cart/syncCart',
  async (guestItems, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/cart/sync', { items: guestItems })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to sync cart')
    }
  },
)

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [],
    summary: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    const handlePending = (state) => {
      state.loading = true
      state.error = null
    }
    const handleRejected = (state, action) => {
      state.loading = false
      state.error = action.payload
    }
    const handleCartFulfilled = (state, action) => {
      state.loading = false
      // API envelope: { success, message, data: { cart: { items, summary } } }
      const payload = action.payload
      const cart = payload.data?.cart ?? payload.data ?? payload
      state.items = cart.items ?? state.items
      state.summary = cart.summary ?? state.summary
    }

    builder
      .addCase(fetchCart.pending, handlePending)
      .addCase(fetchCart.fulfilled, handleCartFulfilled)
      .addCase(fetchCart.rejected, handleRejected)

      .addCase(addToCart.pending, handlePending)
      .addCase(addToCart.fulfilled, handleCartFulfilled)
      .addCase(addToCart.rejected, handleRejected)

      .addCase(updateCartItem.pending, handlePending)
      .addCase(updateCartItem.fulfilled, handleCartFulfilled)
      .addCase(updateCartItem.rejected, handleRejected)

      .addCase(removeCartItem.pending, handlePending)
      .addCase(removeCartItem.fulfilled, handleCartFulfilled)
      .addCase(removeCartItem.rejected, handleRejected)

      .addCase(clearCart.pending, handlePending)
      .addCase(clearCart.fulfilled, (state) => {
        state.loading = false
        state.items = []
        state.summary = null
      })
      .addCase(clearCart.rejected, handleRejected)

      .addCase(syncCart.pending, handlePending)
      .addCase(syncCart.fulfilled, handleCartFulfilled)
      .addCase(syncCart.rejected, handleRejected)

      .addCase(logoutUser.pending, (state) => {
        state.items = []
        state.summary = null
        state.loading = false
      })
  },
})

export const selectCartItems = (state) => state.cart.items
export const selectCartSummary = (state) => state.cart.summary
export const selectCartItemCount = (state) =>
  state.cart.items.reduce((total, item) => total + (item.quantity ?? 1), 0)
export const selectCartLoading = (state) => state.cart.loading

export default cartSlice.reducer
