/**
 * Auth Redux slice.
 * State: { user, access_token, refresh_token, loading, error }
 * Tokens persisted in localStorage for page refresh persistence.
 */
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as authApi from '../api/api'
import { toast } from 'react-toastify'

// ─── Async Thunks ────────────────────────────────────────────────────────
export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await authApi.login(credentials)
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Login failed')
  }
})

export const logoutUser = createAsyncThunk('auth/logout', async (_, { getState }) => {
  const refresh = localStorage.getItem('refresh_token')
  try { await authApi.logout(refresh) } catch (_) {}
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
})

export const fetchProfile = createAsyncThunk('auth/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const { data } = await authApi.getProfile()
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data)
  }
})

// ─── Slice ────────────────────────────────────────────────────────────────
const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    access_token: localStorage.getItem('access_token') || null,
    refresh_token: localStorage.getItem('refresh_token') || null,
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => { state.error = null },
    setTokens: (state, action) => {
      state.access_token = action.payload.access
      state.refresh_token = action.payload.refresh
      localStorage.setItem('access_token', action.payload.access)
      localStorage.setItem('refresh_token', action.payload.refresh)
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => { state.loading = true; state.error = null })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.access_token = action.payload.access
        state.refresh_token = action.payload.refresh
        toast.success(`Welcome back, ${action.payload.user.full_name}!`)
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
        toast.error(action.payload)
      })
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null
        state.access_token = null
        state.refresh_token = null
      })
      // Fetch profile
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.user = action.payload
      })
  },
})

export const { clearError, setTokens } = authSlice.actions
export default authSlice.reducer
