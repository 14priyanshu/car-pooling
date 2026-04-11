import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as api from '../api/api'
import { toast } from 'react-toastify'

export const createBooking = createAsyncThunk(
  'booking/create', async (data, { rejectWithValue }) => {
    try {
      const { data: res } = await api.createBooking(data)
      return res
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.error ||
        Object.values(err.response?.data || {}).flat().join(', ') ||
        'Booking failed'
      )
    }
  }
)

export const fetchMyBookings = createAsyncThunk('booking/fetchMy', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.getMyBookings()
    return data.results || data
  } catch (err) {
    return rejectWithValue(err.response?.data || 'Failed to fetch bookings')
  }
})

export const cancelBooking = createAsyncThunk('booking/cancel', async (id) => {
  await api.cancelBooking(id)
  return id
})

const bookingSlice = createSlice({
  name: 'booking',
  initialState: { list: [], current: null, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createBooking.pending, (state) => { state.loading = true; state.error = null })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.loading = false
        state.current = action.payload
        toast.success('Booking created! Proceed to payment.')
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
        toast.error(action.payload)
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.list = Array.isArray(action.payload) ? action.payload : []
      })
      .addCase(fetchMyBookings.rejected, (state) => {
        state.list = []
      })
      .addCase(cancelBooking.fulfilled, (state, action) => {
        const idx = state.list.findIndex(b => b.id === action.payload)
        if (idx !== -1) state.list[idx].status = 'cancelled'
        toast.success('Booking cancelled.')
      })
  },
})

export default bookingSlice.reducer
