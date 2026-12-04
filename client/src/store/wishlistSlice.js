import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../lib/api'

export const fetchWishlist = createAsyncThunk(
  'wishlist/fetchWishlist',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/wishlist')
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to fetch wishlist')
    }
  },
)

export const addToWishlist = createAsyncThunk(
  'wishlist/addToWishlist',
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/wishlist', { productId })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to add to wishlist')
    }
  },
)

export const removeFromWishlist = createAsyncThunk(
  'wishlist/removeFromWishlist',
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/wishlist/${productId}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to remove from wishlist')
    }
  },
)

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    items: [],
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    const handlePending = (state) => {
      state.loading = true
    }
    const handleWishlistFulfilled = (state, action) => {
      state.loading = false
      // API envelope: { success, message, data: { items: [...] } }
      const payload = action.payload
      state.items = payload.data?.items ?? payload.items ?? state.items
    }
    const handleRejected = (state) => {
      state.loading = false
    }

    builder
      .addCase(fetchWishlist.pending, handlePending)
      .addCase(fetchWishlist.fulfilled, handleWishlistFulfilled)
      .addCase(fetchWishlist.rejected, handleRejected)

      .addCase(addToWishlist.pending, handlePending)
      .addCase(addToWishlist.fulfilled, handleWishlistFulfilled)
      .addCase(addToWishlist.rejected, handleRejected)

      .addCase(removeFromWishlist.pending, handlePending)
      .addCase(removeFromWishlist.fulfilled, handleWishlistFulfilled)
      .addCase(removeFromWishlist.rejected, handleRejected)
  },
})

export const selectWishlistItems = (state) => state.wishlist.items
export const selectIsInWishlist = (productId) => (state) =>
  state.wishlist.items.some(
    (item) => (item.productId ?? item._id ?? item.id) === productId,
  )

export default wishlistSlice.reducer
