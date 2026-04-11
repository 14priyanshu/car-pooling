import { useEffect, useState } from 'react'
import api from '../api/axiosInstance'
import { toast } from 'react-toastify'

export default function AdminPanel() {
  const [tab, setTab] = useState('users')
  const [users, setUsers] = useState([])
  const [rides, setRides] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(false)

  const load = async (t = tab) => {
    setLoading(true)
    try {
      if (t === 'users') {
        const { data } = await api.get('/admin/users/')
        setUsers(data.results || data)
      } else if (t === 'rides') {
        const { data } = await api.get('/admin/rides/')
        setRides(data.results || data)
      } else {
        const { data } = await api.get('/admin/bookings/')
        setBookings(data.results || data)
      }
    } catch { toast.error('Failed to load data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [tab])

  const blockUser = async (id, isBlocked) => {
    try {
      await api.post(`/admin/users/${id}/${isBlocked ? 'unblock' : 'block'}/`)
      toast.success(`User ${isBlocked ? 'unblocked' : 'blocked'}`)
      load('users')
    } catch { toast.error('Action failed') }
  }

  const deleteRide = async (id) => {
    if (!window.confirm('Delete this ride?')) return
    try {
      await api.delete(`/admin/rides/${id}/`)
      toast.success('Ride deleted')
      load('rides')
    } catch { toast.error('Delete failed') }
  }

  const tabs = ['users', 'rides', 'bookings']

  return (
    <div className='max-w-7xl mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-6'>⚙️ Admin Panel</h1>

      {/* Tab bar */}
      <div className='flex gap-2 mb-6 border-b border-gray-200'>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-3 px-4 text-sm font-medium capitalize border-b-2 -mb-px transition-colors ${tab === t ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t === 'users' ? '👥' : t === 'rides' ? '🚗' : '🎫'} {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className='text-center py-12'>
          <div className='w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto'></div>
        </div>
      ) : (
        <>
          {/* Users */}
          {tab === 'users' && (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase'>
                    <th className='px-4 py-3'>ID</th>
                    <th className='px-4 py-3'>Name</th>
                    <th className='px-4 py-3'>Email</th>
                    <th className='px-4 py-3'>Phone</th>
                    <th className='px-4 py-3'>Verified</th>
                    <th className='px-4 py-3'>Status</th>
                    <th className='px-4 py-3'>Actions</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100'>
                  {users.map(u => (
                    <tr key={u.id} className='hover:bg-gray-50'>
                      <td className='px-4 py-3 text-gray-400'>{u.id}</td>
                      <td className='px-4 py-3 font-medium'>{u.full_name}</td>
                      <td className='px-4 py-3'>{u.email}</td>
                      <td className='px-4 py-3'>{u.phone}</td>
                      <td className='px-4 py-3'>
                        <span className={`badge text-xs ${u.is_verified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {u.is_verified ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className='px-4 py-3'>
                        <span className={`badge text-xs ${u.is_blocked ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                          {u.is_blocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td className='px-4 py-3'>
                        <button onClick={() => blockUser(u.id, u.is_blocked)}
                          className={`text-xs font-medium px-3 py-1 rounded-lg border ${!u.is_blocked ? 'border-red-200 text-red-500 hover:bg-red-50' : 'border-green-200 text-green-600 hover:bg-green-50'}`}>
                          {u.is_blocked ? 'Unblock' : 'Block'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <p className='text-center text-gray-400 py-8'>No users found</p>}
            </div>
          )}

          {/* Rides */}
          {tab === 'rides' && (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase'>
                    <th className='px-4 py-3'>ID</th>
                    <th className='px-4 py-3'>Route</th>
                    <th className='px-4 py-3'>Owner</th>
                    <th className='px-4 py-3'>Date</th>
                    <th className='px-4 py-3'>Seats</th>
                    <th className='px-4 py-3'>Price</th>
                    <th className='px-4 py-3'>Status</th>
                    <th className='px-4 py-3'>Actions</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100'>
                  {rides.map(r => (
                    <tr key={r.id} className='hover:bg-gray-50'>
                      <td className='px-4 py-3 text-gray-400'>{r.id}</td>
                      <td className='px-4 py-3 font-medium'>{r.from_city} → {r.to_city}</td>
                      <td className='px-4 py-3'>{r.driver?.full_name}</td>
                      <td className='px-4 py-3'>{r.departure_date}</td>
                      <td className='px-4 py-3'>{r.available_seats}/{r.total_seats}</td>
                      <td className='px-4 py-3'>₹{r.price_per_seat}</td>
                      <td className='px-4 py-3'>
                        <span className={`badge text-xs ${r.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className='px-4 py-3'>
                        <button onClick={() => deleteRide(r.id)}
                          className='text-xs font-medium px-3 py-1 rounded-lg border border-red-200 text-red-500 hover:bg-red-50'>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rides.length === 0 && <p className='text-center text-gray-400 py-8'>No rides found</p>}
            </div>
          )}

          {/* Bookings */}
          {tab === 'bookings' && (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase'>
                    <th className='px-4 py-3'>ID</th>
                    <th className='px-4 py-3'>Passenger</th>
                    <th className='px-4 py-3'>Route</th>
                    <th className='px-4 py-3'>Seats</th>
                    <th className='px-4 py-3'>Total</th>
                    <th className='px-4 py-3'>Status</th>
                    <th className='px-4 py-3'>Payment</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100'>
                  {bookings.map(b => (
                    <tr key={b.id} className='hover:bg-gray-50'>
                      <td className='px-4 py-3 text-gray-400'>{b.id}</td>
                      <td className='px-4 py-3 font-medium'>{b.passenger?.full_name}</td>
                      <td className='px-4 py-3'>{b.ride?.from_city} → {b.ride?.to_city}</td>
                      <td className='px-4 py-3'>{b.seats_booked}</td>
                      <td className='px-4 py-3'>₹{b.total_price}</td>
                      <td className='px-4 py-3'>
                        <span className={`badge text-xs ${b.status === 'confirmed' ? 'bg-green-100 text-green-700' : b.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className='px-4 py-3'>
                        <span className={`badge text-xs ${b.payment_status === 'succeeded' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {b.payment_status || 'unpaid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bookings.length === 0 && <p className='text-center text-gray-400 py-8'>No bookings found</p>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
