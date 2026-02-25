import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as api from '../api/api'

export const fetchRides = createAsyncThunk('rides/fetchRides', async (params) => {
  const { data } = await api.searchRides(params)
  return data
})

export const fetchRideDetail = createAsyncThunk('rides/fetchDetail', async (id) => {
  const { data } = await api.getRide(id)
  return data
})

export const fetchMyRides = createAsyncThunk('rides/fetchMyRides', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.getMyRides()
    return data.results || data
  } catch (err) {
    return rejectWithValue(err.response?.data || 'Failed to fetch rides')
  }
})

const ridesSlice = createSlice({
  name: 'rides',
  initialState: {
    list: [],
    count: 0,
    next: null,
    previous: null,
    currentRide: null,
    myRides: [],
    loading: false,
    error: null,
  },
  reducers: {
    updateRideSeat: (state, action) => {
      // Called by WebSocket seat_update event
      const { ride_id, available_seats } = action.payload
      const ride = state.list.find(r => r.id === ride_id)
      if (ride) ride.available_seats = available_seats
      if (state.currentRide?.id === ride_id)
        state.currentRide.available_seats = available_seats
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRides.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchRides.fulfilled, (state, action) => {
        state.loading = false
        state.list = action.payload.results || action.payload || []
        state.count = action.payload.count || state.list.length
        state.next = action.payload.next || null
        state.previous = action.payload.previous || null
      })
      .addCase(fetchRides.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchRideDetail.pending, (state) => { state.loading = true })
      .addCase(fetchRideDetail.fulfilled, (state, action) => {
        state.loading = false
        state.currentRide = action.payload
      })
      .addCase(fetchMyRides.fulfilled, (state, action) => {
        state.myRides = action.payload
      })
  },
})

export const { updateRideSeat } = ridesSlice.actions
export default ridesSlice.reducer
