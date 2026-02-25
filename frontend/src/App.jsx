/**
 * App.jsx — Root component
 * All routes defined here. ProtectedRoute guards JWT-authenticated pages.
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProfile } from './features/authSlice'

import Layout from './components/Layout'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'

// Pages
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyOTP from './pages/VerifyOTP'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import PostRide from './pages/PostRide'
import SearchRides from './pages/SearchRides'
import RideDetail from './pages/RideDetail'
import MyBookings from './pages/MyBookings'
import Payment from './pages/Payment'
import Chat from './pages/Chat'
import AdminPanel from './pages/AdminPanel'

export default function App() {
  const dispatch = useDispatch()
  const { access_token } = useSelector((s) => s.auth)

  // Restore user profile on page refresh
  useEffect(() => {
    if (access_token) dispatch(fetchProfile())
  }, [access_token, dispatch])

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path='/' element={<Layout />}>
          <Route index element={<Home />} />
          <Route path='login' element={<Login />} />
          <Route path='register' element={<Register />} />
          <Route path='verify-otp' element={<VerifyOTP />} />
          <Route path='forgot-password' element={<ForgotPassword />} />
          <Route path='reset-password' element={<ResetPassword />} />
          <Route path='search' element={<SearchRides />} />
          <Route path='rides/:id' element={<RideDetail />} />

          {/* Protected routes — require login */}
          <Route element={<ProtectedRoute />}>
            <Route path='dashboard' element={<Dashboard />} />
            <Route path='profile' element={<Profile />} />
            <Route path='post-ride' element={<PostRide />} />
            <Route path='my-bookings' element={<MyBookings />} />
            <Route path='payment/:bookingId' element={<Payment />} />
            <Route path='chat/:rideId' element={<Chat />} />
          </Route>

          {/* Admin-only route */}
          <Route element={<AdminRoute />}>
            <Route path='admin' element={<AdminPanel />} />
          </Route>

          <Route path='*' element={<Navigate to='/' replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
