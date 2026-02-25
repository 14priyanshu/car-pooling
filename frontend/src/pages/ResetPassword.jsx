import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import * as api from '../api/api'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [form, setForm] = useState({ password: '', password2: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.password2) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await api.resetPassword({ token, ...form })
      toast.success('Password reset successfully!')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reset failed. Link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) return (
    <div className='min-h-screen flex items-center justify-center'>
      <div className='text-center'><p className='text-red-500 mb-3'>Invalid or missing reset token.</p>
      <Link to='/forgot-password' className='text-primary font-semibold'>Request a new link</Link></div>
    </div>
  )

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4'>
      <div className='max-w-md w-full'>
        <div className='text-center mb-8'>
          <div className='text-4xl mb-3'>🔑</div>
          <h1 className='text-3xl font-bold'>Reset Password</h1>
          <p className='text-gray-500 mt-2'>Enter your new password below.</p>
        </div>
        <div className='card'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>New Password</label>
              <input type='password' className='input-field' placeholder='Min 8 characters'
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                required minLength={8} />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Confirm Password</label>
              <input type='password' className='input-field' placeholder='Repeat password'
                value={form.password2} onChange={e => setForm({ ...form, password2: e.target.value })}
                required />
            </div>
            <button type='submit' disabled={loading} className='btn-primary w-full'>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
