import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../lib/api'

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login', credentials)
      const token = data.data?.token ?? data.token
      if (token) localStorage.setItem('token', token)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Login failed')
    }
  },
)

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (userData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/register', userData)
      const token = data.data?.token ?? data.token
      if (token) localStorage.setItem('token', token)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Registration failed')
    }
  },
)

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Proceed with local logout even if the server call fails.
    } finally {
      localStorage.removeItem('token')
    }
  },
)

export const fetchMe = createAsyncThunk(
  'auth/fetchMe',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/auth/me')
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message ?? 'Failed to fetch user')
    }
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: localStorage.getItem('token'),
    loading: false,
    error: null,
  },
  reducers: {
    clearError(state) {
      state.error = null
    },
    setCredentials(state, action) {
      const { user, token } = action.payload
      state.user = user
      state.token = token
      if (token) {
        localStorage.setItem('token', token)
      }
    },
  },
  extraReducers: (builder) => {
    // loginUser
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        // API envelope: { success, data: { user, token } }
        const payload = action.payload
        state.user = payload.data?.user ?? payload.user
        state.token = payload.data?.token ?? payload.token
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })

    // registerUser
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false
        const payload = action.payload
        state.user = payload.data?.user ?? payload.user
        state.token = payload.data?.token ?? payload.token
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })

    // logoutUser
    builder
      .addCase(logoutUser.pending, (state) => {
        state.loading = true
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false
        state.user = null
        state.token = null
      })
      .addCase(logoutUser.rejected, (state) => {
        state.loading = false
        state.user = null
        state.token = null
      })

    // fetchMe
    builder
      .addCase(fetchMe.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.loading = false
        const payload = action.payload
        state.user = payload.data?.user ?? payload.user
      })
      .addCase(fetchMe.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { clearError, setCredentials } = authSlice.actions

export const selectUser = (state) => state.auth.user
export const selectIsAuthenticated = (state) => Boolean(state.auth.token)
export const selectIsAdmin = (state) => state.auth.user?.role === 'admin'
export const selectAuthLoading = (state) => state.auth.loading

export default authSlice.reducer
