import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api, { cachedGet } from '../lib/api'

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
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true
        state.error = null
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

      .addCase(fetchProduct.pending, (state) => {
        state.loading = true
        state.error = null
        state.current = null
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
