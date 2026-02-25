import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchMyRides } from '../features/ridesSlice'
import { fetchMyBookings } from '../features/bookingSlice'

export default function Dashboard() {
  const dispatch = useDispatch()
  const { user } = useSelector((s) => s.auth)
  const { myRides } = useSelector((s) => s.rides)
  const { list: bookings } = useSelector((s) => s.booking)

  useEffect(() => {
    dispatch(fetchMyRides())
    dispatch(fetchMyBookings())
  }, [dispatch])

  const statsCards = [
    { label: 'Rides Offered', value: myRides.length, icon: '🚗', href: '/post-ride', color: 'bg-blue-50 text-blue-700' },
    { label: 'Bookings Made', value: bookings.length, icon: '🎫', href: '/my-bookings', color: 'bg-green-50 text-green-700' },
    { label: 'Rating', value: user?.rating || '5.0', icon: '⭐', href: '/profile', color: 'bg-yellow-50 text-yellow-700' },
    { label: 'Total Rides', value: user?.total_rides || 0, icon: '🛣️', href: '/my-bookings', color: 'bg-purple-50 text-purple-700' },
  ]

  return (
    <div className='max-w-7xl mx-auto px-4 py-8'>
      {/* Greeting */}
      <div className='mb-8'>
        <h1 className='text-3xl font-bold text-gray-900'>
          Good day, {user?.full_name?.split(' ')[0]} 👋
        </h1>
        <p className='text-gray-500 mt-1'>Here's your travel overview.</p>
      </div>

      {/* Verification warning */}
      {(!user?.is_email_verified || !user?.is_phone_verified) && (
        <div className='bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-center gap-3'>
          <span className='text-yellow-500 text-xl'>⚠️</span>
          <div>
            <p className='font-medium text-yellow-800'>Account not fully verified</p>
            <Link to='/verify-otp' className='text-yellow-600 text-sm underline'>Complete verification →</Link>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-8'>
        {statsCards.map(s => (
          <Link key={s.label} to={s.href} className={`card flex flex-col items-start gap-2 hover:shadow-md ${s.color}`}>
            <span className='text-2xl'>{s.icon}</span>
            <div className='text-2xl font-bold'>{s.value}</div>
            <div className='text-sm font-medium opacity-80'>{s.label}</div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 mb-8'>
        <div className='card'>
          <h3 className='font-semibold text-lg mb-4'>Quick Actions</h3>
          <div className='space-y-3'>
            <Link to='/search' className='flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors'>
              <span className='text-2xl'>🔍</span>
              <div><p className='font-medium'>Find a Ride</p><p className='text-sm text-gray-500'>Search available rides</p></div>
            </Link>
            <Link to='/post-ride' className='flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors'>
              <span className='text-2xl'>🚗</span>
              <div><p className='font-medium'>Offer a Ride</p><p className='text-sm text-gray-500'>Post a ride as an owner</p></div>
            </Link>
            <Link to='/profile' className='flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors'>
              <span className='text-2xl'>👤</span>
              <div><p className='font-medium'>Edit Profile</p><p className='text-sm text-gray-500'>Update your details & car info</p></div>
            </Link>
          </div>
        </div>

        {/* Recent rides offered */}
        <div className='card'>
          <div className='flex justify-between items-center mb-4'>
            <h3 className='font-semibold text-lg'>Recent Rides Offered</h3>
            <Link to='/post-ride' className='text-sm text-primary hover:underline'>+ New</Link>
          </div>
          {myRides.length === 0 ? (
            <div className='text-center py-8 text-gray-400'>
              <div className='text-4xl mb-3'>🚗</div>
              <p>No rides posted yet.</p>
              <Link to='/post-ride' className='text-primary text-sm hover:underline'>Post your first ride →</Link>
            </div>
          ) : (
            <div className='space-y-3'>
              {myRides.slice(0, 3).map(r => (
                <Link key={r.id} to={`/rides/${r.id}`} className='flex justify-between items-center p-3 bg-gray-50 rounded-xl hover:bg-primary-light transition-colors'>
                  <div>
                    <p className='font-medium text-sm'>{r.from_city} → {r.to_city}</p>
                    <p className='text-xs text-gray-500'>{r.departure_date} · ₹{r.price_per_seat}/seat</p>
                  </div>
                  <span className={`badge text-xs ${r.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {r.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
