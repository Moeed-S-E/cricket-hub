import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../lib/api'
import { loginUser, registerUser, logoutUser } from './authSlice'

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
    // Optimistic overlay: { [productId]: true (added) | false (removed) } while a request is in flight
    optimistic: {},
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

    const clearAll = (state) => {
      state.items = []
      state.optimistic = {}
      state.loading = false
    }

    builder
      .addCase(fetchWishlist.pending, handlePending)
      .addCase(fetchWishlist.fulfilled, handleWishlistFulfilled)
      .addCase(fetchWishlist.rejected, handleRejected)

      .addCase(addToWishlist.pending, (state, action) => {
        state.optimistic[action.meta.arg] = true
      })
      .addCase(addToWishlist.fulfilled, (state, action) => {
        delete state.optimistic[action.meta.arg]
        handleWishlistFulfilled(state, action)
      })
      .addCase(addToWishlist.rejected, (state, action) => {
        delete state.optimistic[action.meta.arg]
      })

      .addCase(removeFromWishlist.pending, (state, action) => {
        state.optimistic[action.meta.arg] = false
      })
      .addCase(removeFromWishlist.fulfilled, (state, action) => {
        delete state.optimistic[action.meta.arg]
        handleWishlistFulfilled(state, action)
      })
      .addCase(removeFromWishlist.rejected, (state, action) => {
        delete state.optimistic[action.meta.arg]
      })

      // Reset on auth change so one user's hearts never show for another
      .addCase(loginUser.fulfilled, clearAll)
      .addCase(registerUser.fulfilled, clearAll)
      .addCase(logoutUser.pending, clearAll)
      .addCase(logoutUser.fulfilled, clearAll)
  },
})

export const selectWishlistItems = (state) => state.wishlist.items
export const selectIsInWishlist = (productId) => (state) => {
  const pending = state.wishlist.optimistic[productId]
  if (pending !== undefined) return pending
  // Server entries are { id, product: { id, ... } }
  return state.wishlist.items.some(
    (item) => (item.product?.id ?? item.productId) === productId,
  )
}

export default wishlistSlice.reducer
