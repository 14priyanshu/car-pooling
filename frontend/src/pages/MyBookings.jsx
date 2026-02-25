import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchMyBookings, cancelBooking } from '../features/bookingSlice'

const STATUS_STYLES = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
  completed: 'bg-blue-100 text-blue-700',
}

export default function MyBookings() {
  const dispatch = useDispatch()
  const { list: bookings, loading } = useSelector((s) => s.booking)

  useEffect(() => { dispatch(fetchMyBookings()) }, [dispatch])

  const handleCancel = async (id) => {
    if (window.confirm('Cancel this booking?')) dispatch(cancelBooking(id))
  }

  return (
    <div className='max-w-4xl mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-6'>My Bookings</h1>

      {bookings.length === 0 ? (
        <div className='text-center py-16'>
          <div className='text-5xl mb-4'>🎫</div>
          <h3 className='text-xl font-semibold mb-2'>No bookings yet</h3>
          <p className='text-gray-500 mb-4'>Find and book your first ride!</p>
          <Link to='/search' className='btn-primary'>Find a Ride</Link>
        </div>
      ) : (
        <div className='space-y-4'>
          {bookings.map(b => (
            <div key={b.id} className='card'>
              <div className='flex items-start justify-between'>
                <div className='flex-1'>
                  <div className='flex items-center gap-3 mb-2'>
                    <h3 className='font-semibold text-lg'>
                      {b.ride.from_city} → {b.ride.to_city}
                    </h3>
                    <span className={`badge text-xs ${STATUS_STYLES[b.status] || 'bg-gray-100 text-gray-600'}`}>
                      {b.status}
                    </span>
                  </div>
                  <div className='text-sm text-gray-500 space-y-1'>
                    <p>📅 {b.ride.departure_date} at {b.ride.departure_time?.substring(0, 5)}</p>
                    <p>👤 Owner: {b.ride.driver.full_name} (⭐{b.ride.driver.rating})</p>
                    <p>💺 {b.seats_booked} seat{b.seats_booked > 1 ? 's' : ''} · 💰 ₹{b.total_price}</p>
                    <p className={`font-medium ${b.payment_status === 'succeeded' ? 'text-green-600' : 'text-yellow-600'}`}>
                      Payment: {b.payment_status || 'unpaid'}
                    </p>
                  </div>
                </div>

                <div className='flex flex-col gap-2 ml-4'>
                  <Link to={`/rides/${b.ride.id}`} className='btn-outline text-sm px-3 py-1.5'>
                    View Ride
                  </Link>
                  {b.status === 'pending' && (
                    <Link to={`/payment/${b.id}`} className='btn-primary text-sm px-3 py-1.5 text-center'>
                      Pay Now
                    </Link>
                  )}
                  {b.status === 'confirmed' && (
                    <Link to={`/chat/${b.ride.id}`} className='btn-outline text-sm px-3 py-1.5 text-center'>
                      💬 Chat
                    </Link>
                  )}
                  {['pending', 'confirmed'].includes(b.status) && (
                    <button onClick={() => handleCancel(b.id)}
                      className='text-sm text-red-500 hover:text-red-700 text-center border border-red-200 rounded-xl px-3 py-1.5'>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
