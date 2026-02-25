import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loginUser } from '../features/authSlice'

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { error } = useSelector((s) => s.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const from = location.state?.from?.pathname || '/dashboard'

  const needsVerification = error && (
    error.toLowerCase().includes('verify your email') ||
    error.toLowerCase().includes('verify your phone')
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const result = await dispatch(loginUser(form))
    if (loginUser.fulfilled.match(result)) {
      navigate(from, { replace: true })
    }
    setLoading(false)
  }

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4'>
      <div className='max-w-md w-full'>
        <div className='text-center mb-8'>
          <div className='w-14 h-14 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4'>
            <span className='text-white font-bold text-2xl'>C</span>
          </div>
          <h1 className='text-3xl font-bold'>Welcome back</h1>
          <p className='text-gray-500 mt-2'>Sign in to your CarpoolApp account</p>
        </div>

        {/* Verification banner */}
        {needsVerification && (
          <div className='bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4'>
            <div className='flex items-start gap-3'>
              <span className='text-2xl'>⚠️</span>
              <div className='flex-1'>
                <p className='font-semibold text-yellow-800'>Account not verified</p>
                <p className='text-sm text-yellow-700 mt-1'>
                  You need to verify your email and phone before you can log in.
                  Check the Django terminal for your OTP codes.
                </p>
                <Link
                  to={`/verify-otp?email=${encodeURIComponent(form.email)}`}
                  className='inline-block mt-3 bg-yellow-500 text-white font-semibold px-5 py-2 rounded-xl hover:bg-yellow-600 transition-colors text-sm'
                >
                  ✉️ Verify Now
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className='card'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Email Address</label>
              <input type='email' className='input-field' placeholder='john@example.com'
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className='flex justify-between text-sm font-medium text-gray-700 mb-1'>
                Password
                <Link to='/forgot-password' className='text-primary text-xs hover:underline'>Forgot password?</Link>
              </label>
              <input type='password' className='input-field' placeholder='Your password'
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <button type='submit' disabled={loading} className='btn-primary w-full mt-2'>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className='text-center text-sm text-gray-500 mt-4'>
            Don't have an account?{' '}
            <Link to='/register' className='text-primary font-semibold hover:underline'>Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
