import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams, Link } from 'react-router-dom'
import { fetchRides } from '../features/ridesSlice'

function RideCard({ ride }) {
  const prefs = { ac: '❄️ AC', music: '🎵 Music', pets: '🐾 Pets', smoking: '🚬 Smoking', luggage: '🧳 Luggage' }
  return (
    <Link to={`/rides/${ride.id}`} className='card block hover:border-primary border-2 transition-all duration-200'>
      <div className='flex items-center justify-between mb-3'>
        <div className='flex items-center gap-2'>
          <div className='w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm'>
            {ride.driver.full_name[0]}
          </div>
          <div>
            <p className='font-medium text-sm'>{ride.driver.full_name}</p>
            <p className='text-xs text-gray-400'>⭐ {ride.driver.rating}</p>
          </div>
        </div>
        <div className='text-right'>
          <div className='text-xl font-bold text-primary'>₹{ride.price_per_seat}</div>
          <div className='text-xs text-gray-400'>per seat</div>
        </div>
      </div>

      <div className='flex items-center gap-2 mb-3'>
        <div className='flex-1'>
          <div className='flex items-center gap-2'>
            <span className='w-2.5 h-2.5 rounded-full bg-primary flex-shrink-0'></span>
            <p className='font-semibold'>{ride.from_city}</p>
          </div>
          <div className='ml-1.5 border-l-2 border-dashed border-gray-200 pl-3 py-1 text-xs text-gray-400'>
            {ride.departure_time?.substring(0, 5)} · {ride.duration_estimate || '~'}
          </div>
          <div className='flex items-center gap-2'>
            <span className='w-2.5 h-2.5 rounded-full bg-secondary flex-shrink-0'></span>
            <p className='font-semibold'>{ride.to_city}</p>
          </div>
        </div>
        <div className='text-right'>
          <div className='text-sm font-medium text-gray-600'>{ride.departure_date}</div>
          <div className='text-xs text-gray-400 mt-1'>
            {ride.available_seats} seat{ride.available_seats !== 1 ? 's' : ''} left
          </div>
        </div>
      </div>

      {ride.preferences?.length > 0 && (
        <div className='flex flex-wrap gap-1.5'>
          {ride.preferences.map(p => (
            <span key={p} className='badge bg-gray-100 text-gray-600 text-xs'>{prefs[p] || p}</span>
          ))}
        </div>
      )}
    </Link>
  )
}

export default function SearchRides() {
  const dispatch = useDispatch()
  const { list: rides, loading, count } = useSelector((s) => s.rides)
  const [searchParams, setSearchParams] = useSearchParams()

  const [filters, setFilters] = useState({
    from_city: searchParams.get('from_city') || '',
    to_city: searchParams.get('to_city') || '',
    date: searchParams.get('date') || '',
    seats: 1,
    sort_by: 'departure',
  })

  const applySearch = (params = filters) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    setSearchParams(clean)
    dispatch(fetchRides(clean))
  }

  useEffect(() => {
    if (filters.from_city || filters.to_city || filters.date) applySearch()
  }, [])

  return (
    <div className='max-w-7xl mx-auto px-4 py-8'>
      <h1 className='text-2xl font-bold mb-6'>Find a Ride</h1>

      {/* Search Bar */}
      <div className='card mb-6'>
        <div className='grid grid-cols-1 md:grid-cols-5 gap-3'>
          <input className='input-field' placeholder='From city' value={filters.from_city}
            onChange={e => setFilters({ ...filters, from_city: e.target.value })} />
          <input className='input-field' placeholder='To city' value={filters.to_city}
            onChange={e => setFilters({ ...filters, to_city: e.target.value })} />
          <input type='date' className='input-field' value={filters.date}
            min={new Date().toISOString().split('T')[0]}
            onChange={e => setFilters({ ...filters, date: e.target.value })} />
          <div>
            <div className='flex items-center h-full border border-gray-200 rounded-xl overflow-hidden bg-white'>
              <button type='button'
                onClick={() => setFilters(f => ({ ...f, seats: Math.max(1, f.seats - 1) }))}
                className='px-3 py-3 text-lg font-bold text-gray-500 hover:bg-gray-100 transition-colors'>
                −
              </button>
              <div className='flex-1 text-center'>
                <span className='text-lg font-bold text-gray-900'>{filters.seats}</span>
                <span className='text-xs text-gray-400 ml-1'>seat{filters.seats > 1 ? 's' : ''}</span>
              </div>
              <button type='button'
                onClick={() => setFilters(f => ({ ...f, seats: Math.min(8, f.seats + 1) }))}
                className='px-3 py-3 text-lg font-bold text-gray-500 hover:bg-gray-100 transition-colors'>
                +
              </button>
            </div>
          </div>
          <select className='input-field' value={filters.sort_by}
            onChange={e => setFilters({ ...filters, sort_by: e.target.value })}>
            <option value='departure'>Sort: Departure</option>
            <option value='price_asc'>Price: Low to High</option>
            <option value='price_desc'>Price: High to Low</option>
            <option value='rating'>Highest Rated</option>
          </select>
        </div>
        <button onClick={() => applySearch()} className='btn-primary w-full mt-3'>🔍 Search</button>
      </div>

      {/* Results */}
      {loading ? (
        <div className='text-center py-16'>
          <div className='inline-block w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin'></div>
          <p className='text-gray-500 mt-4'>Searching for rides...</p>
        </div>
      ) : rides.length === 0 ? (
        <div className='text-center py-16'>
          <div className='text-5xl mb-4'>🚗</div>
          <h3 className='text-xl font-semibold mb-2'>No rides found</h3>
          <p className='text-gray-500'>Try different dates or routes.</p>
        </div>
      ) : (
        <>
          <p className='text-sm text-gray-500 mb-4'>{count} ride{count !== 1 ? 's' : ''} found</p>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
            {rides.map(ride => <RideCard key={ride.id} ride={ride} />)}
          </div>
        </>
      )}
    </div>
  )
}
