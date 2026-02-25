import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import * as api from '../api/api'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', password2: '',
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.password2) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await api.register(form)
      toast.success('Account created! Please verify your Email & Phone OTP.')
      // Pass email via state so VerifyOTP page knows who to verify
      navigate('/verify-otp', { state: { email: form.email } })
    } catch (err) {
      const errors = err.response?.data
      if (errors) {
        Object.values(errors).flat().forEach(msg => toast.error(msg))
      } else {
        toast.error('Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4'>
      <div className='max-w-md w-full'>
        <div className='text-center mb-8'>
          <div className='w-14 h-14 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4'>
            <span className='text-white font-bold text-2xl'>C</span>
          </div>
          <h1 className='text-3xl font-bold text-gray-900'>Create an account</h1>
          <p className='text-gray-500 mt-2'>Join thousands of travellers today</p>
        </div>

        <div className='card'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Full Name</label>
              <input name='full_name' className='input-field' placeholder='John Doe'
                value={form.full_name} onChange={handleChange} required />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Email Address</label>
              <input name='email' type='email' className='input-field' placeholder='john@example.com'
                value={form.email} onChange={handleChange} required />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Phone Number <span className='text-gray-400 text-xs'>(international format +91...)</span>
              </label>
              <input name='phone' className='input-field' placeholder='+919876543210'
                value={form.phone} onChange={handleChange} required />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Password</label>
              <input name='password' type='password' className='input-field' placeholder='Min 8 characters'
                value={form.password} onChange={handleChange} required minLength={8} />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Confirm Password</label>
              <input name='password2' type='password' className='input-field' placeholder='Repeat password'
                value={form.password2} onChange={handleChange} required />
            </div>

            <button type='submit' disabled={loading} className='btn-primary w-full mt-2'>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className='text-center text-sm text-gray-500 mt-4'>
            Already have an account?{' '}
            <Link to='/login' className='text-primary font-semibold hover:underline'>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
