import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import * as api from '../api/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.forgotPassword(email)
      setSent(true)
      toast.success('Reset link sent! Check your email.')
    } catch {
      toast.error('Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4'>
      <div className='max-w-md w-full'>
        <div className='text-center mb-8'>
          <div className='text-4xl mb-3'>🔐</div>
          <h1 className='text-3xl font-bold'>Forgot Password?</h1>
          <p className='text-gray-500 mt-2'>Enter your email and we'll send a reset link.</p>
        </div>
        <div className='card'>
          {sent ? (
            <div className='text-center py-6'>
              <div className='text-5xl mb-4'>📬</div>
              <h3 className='text-xl font-semibold mb-2'>Check your inbox</h3>
              <p className='text-gray-500 mb-4'>We've sent a password reset link to <strong>{email}</strong></p>
              <Link to='/login' className='text-primary font-semibold hover:underline'>Back to Login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Email Address</label>
                <input type='email' className='input-field' placeholder='john@example.com'
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <button type='submit' disabled={loading} className='btn-primary w-full'>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <p className='text-center text-sm text-gray-500'>
                <Link to='/login' className='text-primary hover:underline'>← Back to Login</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
