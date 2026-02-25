import api from './axiosInstance'

// ─── Auth API ─────────────────────────────────────────────────────────────
export const register = (data) => api.post('/auth/register/', data)
export const login = (data) => api.post('/auth/login/', data)
export const logout = (refresh) => api.post('/auth/logout/', { refresh })
export const verifyOTP = (data) => api.post('/auth/verify-otp/', data)
export const resendOTP = (data) => api.post('/auth/resend-otp/', data)
export const forgotPassword = (email) => api.post('/auth/forgot-password/', { email })
export const resetPassword = (data) => api.post('/auth/reset-password/', data)
export const changePassword = (data) => api.put('/auth/change-password/', data)
export const refreshToken = (refresh) => api.post('/auth/token/refresh/', { refresh })

// ─── Profile API ──────────────────────────────────────────────────────────
export const getProfile = () => api.get('/auth/profile/')
export const updateProfile = (data) => api.patch('/auth/profile/', data, {
  headers: { 'Content-Type': 'multipart/form-data' },
})
export const getDriverProfile = () => api.get('/auth/driver-profile/')
export const updateDriverProfile = (data) => api.patch('/auth/driver-profile/', data, {
  headers: { 'Content-Type': 'multipart/form-data' },
})

// ─── Rides API ────────────────────────────────────────────────────────────
export const searchRides = (params) => api.get('/rides/', { params })
export const getRide = (id) => api.get(`/rides/${id}/`)
export const postRide = (data) => api.post('/rides/', data)
export const updateRide = (id, data) => api.patch(`/rides/${id}/`, data)
export const deleteRide = (id) => api.delete(`/rides/${id}/`)
export const getMyRides = () => api.get('/rides/my/')

// ─── Bookings API ─────────────────────────────────────────────────────────
export const createBooking = (data) => api.post('/rides/bookings/', data)
export const getMyBookings = () => api.get('/rides/bookings/my/')
export const cancelBooking = (id) => api.post(`/rides/bookings/${id}/cancel/`)
export const leaveReview = (bookingId, data) =>
  api.post(`/rides/bookings/${bookingId}/review/`, data)

// ─── Payments API ─────────────────────────────────────────────────────────
export const createPaymentIntent = (bookingId) =>
  api.post('/payments/create-intent/', { booking_id: bookingId })
export const confirmPayment = (paymentId, simulateFailure = false) =>
  api.post('/payments/confirm/', { payment_id: paymentId, simulate_failure: simulateFailure })
export const getPayments = () => api.get('/payments/')

// ─── Chat API ─────────────────────────────────────────────────────────────
export const getChatHistory = (rideId) => api.get(`/chat/${rideId}/messages/`)
