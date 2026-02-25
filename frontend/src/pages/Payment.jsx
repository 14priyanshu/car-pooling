/**
 * Payment page — mock Stripe flow.
 *
 * Payment steps:
 * 1. Load booking details
 * 2. User clicks "Pay" → POST /api/payments/create-intent/ → get payment_id
 * 3. User clicks "Confirm" → POST /api/payments/confirm/
 *    - Backend marks payment succeeded and confirms booking
 *    - Passes simulate_failure to test failure path
 */
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import * as api from '../api/api'

export default function Payment() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const { list: bookings } = useSelector((s) => s.booking)
  const booking = bookings.find(b => String(b.id) === bookingId)
  const [step, setStep] = useState('review') // review | processing | success | failed
  const [paymentId, setPaymentId] = useState(null)
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' })
  const [simulateFailure, setSimulateFailure] = useState(false)

  useEffect(() => {
    if (!booking && bookings.length > 0) {
      toast.error('Booking not found')
      navigate('/my-bookings')
    }
  }, [booking, bookings])

  const handleCreateIntent = async (e) => {
    e.preventDefault()
    if (!card.number || !card.expiry || !card.cvv || !card.name) {
      toast.error('Fill all card details')
      return
    }
    setStep('processing')
    try {
      const { data } = await api.createPaymentIntent(bookingId)
      setPaymentId(data.payment_id)
      // Simulate card processing delay
      await new Promise(r => setTimeout(r, 2000))
      const { data: confirmData } = await api.confirmPayment(data.payment_id, simulateFailure)
      if (confirmData.status === 'succeeded') {
        setStep('success')
        toast.success('Payment successful! Booking confirmed.')
      } else {
        setStep('failed')
        toast.error('Payment failed.')
      }
    } catch (err) {
      setStep('failed')
      toast.error(err.response?.data?.error || 'Payment error. Try again.')
    }
  }

  if (!booking) return (
    <div className='min-h-screen flex items-center justify-center'>
      <div className='w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin'></div>
    </div>
  )

  return (
    <div className='max-w-md mx-auto px-4 py-8'>
      <h1 className='text-2xl font-bold mb-6'>🔒 Secure Payment</h1>

      {/* Order summary */}
      <div className='card mb-6'>
        <h3 className='font-semibold mb-3'>Order Summary</h3>
        <div className='space-y-2 text-sm'>
          <div className='flex justify-between'><span className='text-gray-500'>Route</span>
            <span>{booking.ride.from_city} → {booking.ride.to_city}</span></div>
          <div className='flex justify-between'><span className='text-gray-500'>Date</span>
            <span>{booking.ride.departure_date}</span></div>
          <div className='flex justify-between'><span className='text-gray-500'>Seats</span>
            <span>{booking.seats_booked}</span></div>
          <div className='flex justify-between font-semibold text-base pt-2 border-t border-gray-100'>
            <span>Total</span><span className='text-primary'>₹{booking.total_price}</span></div>
        </div>
      </div>

      {step === 'review' && (
        <form onSubmit={handleCreateIntent} className='card space-y-4'>
          <h3 className='font-semibold'>💳 Card Details</h3>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Cardholder Name</label>
            <input className='input-field' placeholder='John Doe' value={card.name}
              onChange={e => setCard({ ...card, name: e.target.value })} />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Card Number</label>
            <input className='input-field font-mono' placeholder='4242 4242 4242 4242' maxLength={19}
              value={card.number}
              onChange={e => {
                let v = e.target.value.replace(/\D/g, '').slice(0, 16)
                v = v.replace(/(\d{4})/g, '$1 ').trim()
                setCard({ ...card, number: v })
              }} />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Expiry</label>
              <input className='input-field' placeholder='MM/YY' maxLength={5}
                value={card.expiry}
                onChange={e => {
                  let v = e.target.value.replace(/\D/g, '').slice(0, 4)
                  if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2)
                  setCard({ ...card, expiry: v })
                }} />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>CVV</label>
              <input className='input-field' placeholder='123' maxLength={3} type='password'
                value={card.cvv} onChange={e => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '') })} />
            </div>
          </div>

          {/* Dev helper */}
          <label className='flex items-center gap-2 text-sm text-red-500 cursor-pointer'>
            <input type='checkbox' checked={simulateFailure}
              onChange={e => setSimulateFailure(e.target.checked)} />
            [Dev] Simulate payment failure
          </label>

          <button type='submit' className='btn-primary w-full text-lg py-4'>
            💳 Pay ₹{booking.total_price}
          </button>
          <p className='text-center text-xs text-gray-400'>
            🔒 Secured by mock Stripe. No real charges.
          </p>
        </form>
      )}

      {step === 'processing' && (
        <div className='card text-center py-12'>
          <div className='inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4'></div>
          <h3 className='text-xl font-semibold'>Processing Payment...</h3>
          <p className='text-gray-500 mt-2'>Please do not close this page.</p>
        </div>
      )}

      {step === 'success' && (
        <div className='card text-center py-12'>
          <div className='text-6xl mb-4'>✅</div>
          <h3 className='text-2xl font-bold text-green-600'>Payment Successful!</h3>
          <p className='text-gray-500 mt-2 mb-6'>Your booking is now confirmed.</p>
          <div className='flex gap-3 justify-center'>
            <button onClick={() => navigate('/my-bookings')} className='btn-primary'>My Bookings</button>
            <button onClick={() => navigate('/search')} className='btn-outline'>Find More Rides</button>
          </div>
        </div>
      )}

      {step === 'failed' && (
        <div className='card text-center py-12'>
          <div className='text-6xl mb-4'>❌</div>
          <h3 className='text-2xl font-bold text-red-600'>Payment Failed</h3>
          <p className='text-gray-500 mt-2 mb-6'>Your card was declined. Please try again.</p>
          <div className='flex gap-3 justify-center'>
            <button onClick={() => setStep('review')} className='btn-primary'>Try Again</button>
            <button onClick={() => navigate('/my-bookings')} className='btn-outline'>My Bookings</button>
          </div>
        </div>
      )}
    </div>
  )
}
