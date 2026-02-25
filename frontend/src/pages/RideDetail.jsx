import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchRideDetail } from '../features/ridesSlice'
import { createBooking } from '../features/bookingSlice'
import { toast } from 'react-toastify'
import * as api from '../api/api'

const PREFS = { ac: '❄️ AC', music: '🎵 Music', pets: '🐾 Pets', smoking: '🚬 Smoking', luggage: '🧳 Extra Luggage' }

export default function RideDetail() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { currentRide: ride, loading } = useSelector((s) => s.rides)
  const { access_token, user } = useSelector((s) => s.auth)
  const { loading: bookingLoading } = useSelector((s) => s.booking)
  const [seatsWanted, setSeatsWanted] = useState(1)
  const [reviews, setReviews] = useState([])

  useEffect(() => {
    dispatch(fetchRideDetail(id))
    api.getChatHistory(id).catch(() => {}) // prefetch
  }, [id, dispatch])

  const handleBook = async () => {
    if (!access_token) { navigate('/login', { state: { from: { pathname: `/rides/${id}` } } }); return }
    const result = await dispatch(createBooking({ ride_id: Number(id), seats_booked: seatsWanted }))
    if (createBooking.fulfilled.match(result)) {
      navigate(`/payment/${result.payload.id}`)
    }
  }

  if (loading || !ride) return (
    <div className='min-h-screen flex items-center justify-center'>
      <div className='w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin'></div>
    </div>
  )

  const isDriver = user?.id === ride.driver.id
  const isBooked = ride.is_booked_by_me

  return (
    <div className='max-w-4xl mx-auto px-4 py-8'>
      <button onClick={() => navigate(-1)} className='text-primary flex items-center gap-1 mb-6 hover:opacity-70'>
        ← Back
      </button>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        {/* Main info */}
        <div className='md:col-span-2 space-y-6'>
          <div className='card'>
            <div className='flex items-center gap-2 text-sm text-gray-500 mb-2'>
              <span>{ride.departure_date}</span> · <span>{ride.departure_time?.substring(0, 5)}</span>
              {ride.duration_estimate && <span className='badge bg-gray-100 text-gray-600'>{ride.duration_estimate}</span>}
            </div>

            <div className='space-y-4'>
              <div className='flex items-center gap-3'>
                <div className='flex flex-col items-center gap-1'>
                  <span className='w-3 h-3 rounded-full bg-primary'></span>
                  <span className='w-0.5 h-8 bg-gray-200'></span>
                  <span className='w-3 h-3 rounded-full bg-secondary'></span>
                </div>
                <div className='flex-1'>
                  <div className='mb-4'>
                    <p className='text-xl font-bold'>{ride.from_city}</p>
                    {ride.from_address && <p className='text-sm text-gray-500'>{ride.from_address}</p>}
                  </div>
                  <div>
                    <p className='text-xl font-bold'>{ride.to_city}</p>
                    {ride.to_address && <p className='text-sm text-gray-500'>{ride.to_address}</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Driver info */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>Ride Owner</h3>
            <div className='flex items-center gap-4'>
              <div className='w-14 h-14 rounded-full bg-primary flex items-center justify-center text-white font-bold text-xl'>
                {ride.driver.full_name[0]}
              </div>
              <div>
                <p className='font-semibold text-lg'>{ride.driver.full_name}</p>
                <p className='text-sm text-gray-500'>⭐ {ride.driver.rating} rating · {ride.driver.total_rides} rides</p>
              </div>
            </div>
          </div>

          {/* Preferences */}
          {ride.preferences?.length > 0 && (
            <div className='card'>
              <h3 className='font-semibold mb-3'>Comfort & Preferences</h3>
              <div className='flex flex-wrap gap-2'>
                {ride.preferences.map(p => (
                  <span key={p} className='badge bg-primary-light text-primary-dark border border-primary/20'>
                    {PREFS[p] || p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {ride.description && (
            <div className='card'>
              <h3 className='font-semibold mb-2'>Owner's Note</h3>
              <p className='text-gray-600 text-sm'>{ride.description}</p>
            </div>
          )}

          {/* Chat (for booked users) */}
          {(isBooked || isDriver) && (
            <button onClick={() => navigate(`/chat/${id}`)}
              className='btn-outline w-full flex items-center justify-center gap-2'>
              💬 Open Chat with {isDriver ? 'passengers' : 'owner'}
            </button>
          )}
        </div>

        {/* Booking Panel */}
        <div>
          <div className='card sticky top-24'>
            <div className='text-center mb-4'>
              <div className='text-3xl font-bold text-primary'>₹{ride.price_per_seat}</div>
              <div className='text-sm text-gray-500'>per seat</div>
            </div>

            <div className='bg-gray-50 rounded-xl p-3 mb-4 space-y-2 text-sm'>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Available seats</span>
                <span className='font-semibold'>{ride.available_seats}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-gray-500'>Status</span>
                <span className={`badge text-xs ${ride.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {ride.status}
                </span>
              </div>
            </div>

            {!isDriver && !isBooked && ride.status === 'active' && ride.available_seats > 0 ? (
              <>
                <div className='mb-4'>
                  <label className='block text-sm font-medium text-gray-700 mb-1'>Seats needed</label>
                  <select className='input-field' value={seatsWanted}
                    onChange={e => setSeatsWanted(Number(e.target.value))}>
                    {Array.from({ length: Math.min(ride.available_seats, 4) }, (_, i) => i + 1).map(n => (
                      <option key={n} value={n}>{n} seat{n > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
                <div className='flex justify-between text-sm mb-4 font-semibold'>
                  <span>Total</span>
                  <span className='text-primary'>₹{(ride.price_per_seat * seatsWanted).toFixed(2)}</span>
                </div>
                <button onClick={handleBook} disabled={bookingLoading} className='btn-primary w-full'>
                  {bookingLoading ? 'Booking...' : 'Book Now'}
                </button>
              </>
            ) : isBooked ? (
              <div className='text-center text-green-600 font-semibold py-3 bg-green-50 rounded-xl'>
                ✅ Already Booked
              </div>
            ) : isDriver ? (
              <div className='text-center text-blue-600 font-semibold py-3 bg-blue-50 rounded-xl'>
                🚗 This is your ride
              </div>
            ) : (
              <div className='text-center text-gray-500 py-3 bg-gray-50 rounded-xl'>
                {ride.status === 'full' ? '🔴 Fully Booked' : '❌ Not Available'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
