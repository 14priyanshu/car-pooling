import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import * as api from '../api/api'

const PREFS = ['ac', 'music', 'pets', 'smoking', 'luggage']
const PREF_LABELS = { ac: '❄️ AC', music: '🎵 Music', pets: '🐾 Pets Allowed', smoking: '🚬 Smoking', luggage: '🧳 Extra Luggage' }

export default function PostRide() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    from_city: '', to_city: '', from_address: '', to_address: '',
    departure_date: '', departure_time: '', estimated_arrival_time: '',
    total_seats: 2, price_per_seat: '', max_back_seat: 2, instant_booking: true,
    preferences: [], description: '',
  })
  const [loading, setLoading] = useState(false)
  const today = new Date().toISOString().split('T')[0]

  const togglePref = (p) => setForm(f => ({
    ...f,
    preferences: f.preferences.includes(p) ? f.preferences.filter(x => x !== p) : [...f.preferences, p]
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validate: departure time must not be in the past if date is today
    if (form.departure_date === today && form.departure_time) {
      const now = new Date()
      const [hh, mm] = form.departure_time.split(':')
      const dep = new Date()
      dep.setHours(Number(hh), Number(mm), 0, 0)
      if (dep <= now) {
        toast.error('Departure time cannot be in the past')
        return
      }
    }

    // Validate: arrival time must be after departure time
    if (form.departure_time && form.estimated_arrival_time) {
      if (form.estimated_arrival_time <= form.departure_time) {
        toast.error('Arrival time must be after departure time')
        return
      }
    }

    setLoading(true)
    try {
      const { data } = await api.postRide(form)
      toast.success('Ride posted successfully!')
      navigate(`/rides/${data.id}`)
    } catch (err) {
      const errors = err.response?.data
      if (errors) Object.values(errors).flat().forEach(msg => toast.error(msg))
      else toast.error('Failed to post ride. Do you have an owner profile?')
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className='max-w-2xl mx-auto px-4 py-8'>
      <div className='mb-8'>
        <h1 className='text-3xl font-bold'>Offer a Ride</h1>
        <p className='text-gray-500 mt-1'>Share your journey and split the costs.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className='space-y-6'>
          {/* Route */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>🗺️ Route</h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>From City *</label>
                <input className='input-field' placeholder='Delhi' value={form.from_city}
                  onChange={e => setForm({...form, from_city: e.target.value})} required />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>To City *</label>
                <input className='input-field' placeholder='Mumbai' value={form.to_city}
                  onChange={e => setForm({...form, to_city: e.target.value})} required />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Pickup Address</label>
                <input className='input-field' placeholder='e.g. Connaught Place' value={form.from_address}
                  onChange={e => setForm({...form, from_address: e.target.value})} />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Drop Address</label>
                <input className='input-field' placeholder='e.g. Bandra Station' value={form.to_address}
                  onChange={e => setForm({...form, to_address: e.target.value})} />
              </div>
            </div>
          </div>

          {/* Schedule */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>📅 Schedule</h3>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Date *</label>
                <input type='date' className='input-field' min={today} value={form.departure_date}
                  onChange={e => setForm({...form, departure_date: e.target.value})} required />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Departure Time *</label>
                <input type='time' className='input-field' value={form.departure_time}
                  onChange={e => setForm({...form, departure_time: e.target.value})} required />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Arrival Time</label>
                <input type='time' className='input-field' value={form.estimated_arrival_time}
                  min={form.departure_time || undefined}
                  onChange={e => setForm({...form, estimated_arrival_time: e.target.value})} />
              </div>
            </div>
          </div>

          {/* Pricing & Seats */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>💺 Seats & Price</h3>
            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Available Seats *</label>
                <select className='input-field' value={form.total_seats}
                  onChange={e => setForm({...form, total_seats: Number(e.target.value)})}>
                  {[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>Price per Seat *</label>
                <div className='relative'>
                  <span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-lg'>₹</span>
                  <input type='number' className='input-field pl-9' placeholder='350' min='1' step='10'
                    value={form.price_per_seat}
                    onChange={e => setForm({...form, price_per_seat: e.target.value})} required />
                </div>
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>✨ Comfort Options</h3>
            <div className='flex flex-wrap gap-3'>
              {PREFS.map(p => (
                <button key={p} type='button'
                  onClick={() => togglePref(p)}
                  className={`badge cursor-pointer border-2 transition-all ${
                    form.preferences.includes(p)
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-primary'
                  }`}>
                  {PREF_LABELS[p]}
                </button>
              ))}
            </div>
          </div>

          {/* Ride Settings */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>⚙️ Ride Settings</h3>
            <div className='space-y-5'>
              {/* Max back seat */}
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>Max passengers at back seat</label>
                <div className='flex items-center gap-3'>
                  {[1, 2, 3].map(n => (
                    <button key={n} type='button'
                      onClick={() => setForm({...form, max_back_seat: n})}
                      className={`w-12 h-12 rounded-xl font-bold text-lg transition-all ${
                        form.max_back_seat === n
                          ? 'bg-primary text-white shadow-md'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      {n}
                    </button>
                  ))}
                </div>
                <p className='text-xs text-gray-400 mt-1'>Limit how many passengers can sit at the back</p>
              </div>

              {/* Booking type */}
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>Booking type</label>
                <div className='grid grid-cols-2 gap-3'>
                  <button type='button'
                    onClick={() => setForm({...form, instant_booking: true})}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      form.instant_booking
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <span className='text-2xl block mb-1'>⚡</span>
                    <p className='font-semibold text-sm'>Instant Booking</p>
                    <p className='text-xs text-gray-500 mt-0.5'>Passengers are confirmed immediately</p>
                  </button>
                  <button type='button'
                    onClick={() => setForm({...form, instant_booking: false})}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      !form.instant_booking
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <span className='text-2xl block mb-1'>✋</span>
                    <p className='font-semibold text-sm'>Approval Required</p>
                    <p className='text-xs text-gray-500 mt-0.5'>You approve each booking manually</p>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Note */}
          <div className='card'>
            <h3 className='font-semibold mb-4'>📝 Note for Passengers</h3>
            <textarea className='input-field' rows={3} placeholder='Any special info for passengers...'
              value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>

          <button type='submit' disabled={loading} className='btn-primary w-full text-lg py-4'>
            {loading ? 'Posting ride...' : '🚗 Post Ride'}
          </button>
        </div>
      </form>
    </div>
  )
}
