/**
 * VerifyOTP page.
 * 
 * Flow:
 * 1. User lands here after registration (email passed via router state)
 * 2. Two separate OTP forms: email OTP + phone OTP
 * 3. On each successful verify → checks is_fully_verified
 * 4. When both verified → tokens arrive in response → auto-login → /dashboard
 * 5. Resend button invalidates old OTP and generates fresh one
 */
import { useState } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setTokens, fetchProfile } from '../features/authSlice'
import { toast } from 'react-toastify'
import * as api from '../api/api'

function OTPInput({ value, onChange }) {
  return (
    <input
      className='input-field text-center text-2xl font-bold tracking-[0.5em] h-14'
      maxLength={6}
      placeholder='------'
      value={value}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
    />
  )
}

export default function VerifyOTP() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const dispatch = useDispatch()
  const email = location.state?.email || searchParams.get('email') || ''

  const [emailOtp, setEmailOtp] = useState('')
  const [phoneOtp, setPhoneOtp] = useState('')
  const [verified, setVerified] = useState({ email: false, phone: false })
  const [loading, setLoading] = useState({ email: false, phone: false, resend: '' })

  const verify = async (type, code) => {
    if (code.length !== 6) { toast.error('Enter a 6-digit OTP'); return }
    setLoading(p => ({ ...p, [type]: true }))
    try {
      const { data } = await api.verifyOTP({ email, otp_type: type, code })
      setVerified(p => ({ ...p, [type]: true }))
      toast.success(data.message)

      if (data.is_fully_verified && data.tokens) {
        dispatch(setTokens(data.tokens))
        await dispatch(fetchProfile())
        toast.success('All verified! Redirecting to dashboard...')
        setTimeout(() => navigate('/dashboard'), 1500)
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid OTP')
    } finally {
      setLoading(p => ({ ...p, [type]: false }))
    }
  }

  const resend = async (type) => {
    setLoading(p => ({ ...p, resend: type }))
    try {
      await api.resendOTP({ email, otp_type: type })
      toast.success(`New ${type} OTP sent!`)
    } catch (err) {
      toast.error('Failed to resend OTP')
    } finally {
      setLoading(p => ({ ...p, resend: '' }))
    }
  }

  if (!email) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <p className='text-gray-500'>No registration email found.</p>
          <a href='/register' className='text-primary font-semibold'>Go back to Register</a>
        </div>
      </div>
    )
  }

  return (
    <div className='min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4'>
      <div className='max-w-md w-full'>
        <div className='text-center mb-8'>
          <div className='text-4xl mb-3'>📱</div>
          <h1 className='text-3xl font-bold'>Verify Your Account</h1>
          <p className='text-gray-500 mt-2'>
            We sent OTP codes to <strong>{email}</strong> and your phone.
          </p>
        </div>

        <div className='space-y-6'>
          {/* Email OTP */}
          <div className='card'>
            <div className='flex items-center gap-3 mb-4'>
              <span className='text-2xl'>📧</span>
              <div>
                <h3 className='font-semibold'>Email Verification</h3>
                <p className='text-sm text-gray-500'>Check your Django server terminal for OTP code</p>
              </div>
              {verified.email && <span className='ml-auto badge bg-green-100 text-green-700'>✓ Verified</span>}
            </div>
            {!verified.email && (
              <>
                <OTPInput value={emailOtp} onChange={setEmailOtp} />
                <div className='flex gap-3 mt-3'>
                  <button onClick={() => verify('email', emailOtp)} disabled={loading.email}
                    className='btn-primary flex-1'>
                    {loading.email ? 'Verifying...' : 'Verify Email'}
                  </button>
                  <button onClick={() => resend('email')} disabled={loading.resend === 'email'}
                    className='btn-outline px-4'>
                    Resend
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Phone OTP */}
          <div className='card'>
            <div className='flex items-center gap-3 mb-4'>
              <span className='text-2xl'>📞</span>
              <div>
                <h3 className='font-semibold'>Phone Verification</h3>
                <p className='text-sm text-gray-500'>Check your Django server terminal for OTP code</p>
              </div>
              {verified.phone && <span className='ml-auto badge bg-green-100 text-green-700'>✓ Verified</span>}
            </div>
            {!verified.phone && (
              <>
                <OTPInput value={phoneOtp} onChange={setPhoneOtp} />
                <div className='flex gap-3 mt-3'>
                  <button onClick={() => verify('phone', phoneOtp)} disabled={loading.phone}
                    className='btn-primary flex-1'>
                    {loading.phone ? 'Verifying...' : 'Verify Phone'}
                  </button>
                  <button onClick={() => resend('phone')} disabled={loading.resend === 'phone'}
                    className='btn-outline px-4'>
                    Resend
                  </button>
                </div>
              </>
            )}
          </div>

          {verified.email && verified.phone && (
            <div className='text-center text-green-600 font-semibold animate-pulse'>
              ✅ All verified! Redirecting...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
