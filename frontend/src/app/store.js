/**
 * Redux store configuration.
 * Slices:
 *   auth    — current user, tokens, loading, errors
 *   rides   — ride list, search results, current ride detail
 *   booking — user's bookings
 */
import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/authSlice'
import ridesReducer from '../features/ridesSlice'
import bookingReducer from '../features/bookingSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    rides: ridesReducer,
    booking: bookingReducer,
  },
})
