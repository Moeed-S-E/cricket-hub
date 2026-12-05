import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api, { cachedGet, peekCache, peekProduct } from '../lib/api'

export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await cachedGet('/products', { params })
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to fetch products')
    }
  },
)

export const fetchProduct = createAsyncThunk(
  'products/fetchProduct',
  async (idOrSlug, { rejectWithValue }) => {
    try {
      const { data } = await cachedGet(`/products/${idOrSlug}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to fetch product')
    }
  },
)

const productSlice = createSlice({
  name: 'products',
  initialState: {
    items: [],
    current: null,
    meta: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.error = null
        // Cached list: show it immediately (it is refreshed by the thunk if expired)
        const hit = peekCache('/products', { params: action.meta.arg ?? {} })
        if (hit) {
          const d = hit.data
          state.items = d.data?.products ?? d.products ?? d.items ?? []
          state.meta = d.meta ?? d.data?.meta ?? null
          state.loading = false
        } else {
          state.loading = true
        }
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false
        // API envelope: { success, message, data: { products: [...] }, meta: {...} }
        const payload = action.payload
        state.items = payload.data?.products ?? payload.products ?? payload.items ?? []
        state.meta = payload.meta ?? payload.data?.meta ?? null
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })

      .addCase(fetchProduct.pending, (state, action) => {
        state.error = null
        // Show cached detail, else the list summary, instead of a blank skeleton
        const slug = action.meta.arg
        const hit = peekCache(`/products/${slug}`)
        const d = hit?.data
        const seed = d ? (d.data?.product ?? d.product ?? d) : peekProduct(slug)
        state.current = seed ?? null
        state.loading = !seed
      })
      .addCase(fetchProduct.fulfilled, (state, action) => {
        state.loading = false
        const payload = action.payload
        state.current = payload.data?.product ?? payload.product ?? payload
      })
      .addCase(fetchProduct.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const selectProducts = (state) => state.products.items
export const selectCurrentProduct = (state) => state.products.current
export const selectProductsMeta = (state) => state.products.meta
export const selectProductsLoading = (state) => state.products.loading

export default productSlice.reducer
