import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ from_city: '', to_city: '', date: '' })

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams(form).toString()
    navigate(`/search?${params}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className='bg-gradient-to-br from-primary to-primary-dark text-white py-20 px-4'>
        <div className='max-w-4xl mx-auto text-center'>
          <h1 className='text-4xl md:text-6xl font-extrabold mb-4 leading-tight'>
            Your ride, <span className='text-yellow-300'>shared.</span>
          </h1>
          <p className='text-xl text-white/80 mb-10'>
            Travel comfortably, save money, and meet great people along the way.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSearch} className='bg-white rounded-2xl shadow-xl p-6 text-left'>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              <div>
                <label className='block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider'>From</label>
                <input
                  className='input-field'
                  placeholder='Delhi'
                  value={form.from_city}
                  onChange={e => setForm({ ...form, from_city: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className='block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider'>To</label>
                <input
                  className='input-field'
                  placeholder='Mumbai'
                  value={form.to_city}
                  onChange={e => setForm({ ...form, to_city: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className='block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider'>Date</label>
                <input
                  type='date'
                  className='input-field'
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>
            <button type='submit' className='btn-primary w-full mt-4 text-lg py-4'>
              🔍 Search Rides
            </button>
          </form>
        </div>
      </section>

      {/* Stats Section */}
      <section className='py-16 bg-white'>
        <div className='max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 text-center'>
          {[
            { value: '50K+', label: 'Rides Shared', icon: '🚗' },
            { value: '120K+', label: 'Happy Users', icon: '😊' },
            { value: '₹2Cr+', label: 'Money Saved', icon: '💰' },
          ].map(stat => (
            <div key={stat.label} className='card text-center'>
              <div className='text-4xl mb-2'>{stat.icon}</div>
              <div className='text-3xl font-bold text-primary'>{stat.value}</div>
              <div className='text-gray-500 mt-1'>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className='py-16 bg-gray-50 px-4'>
        <div className='max-w-6xl mx-auto'>
          <h2 className='text-3xl font-bold text-center mb-12'>How CarpoolApp Works</h2>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
            {[
              { step: '01', title: 'Search a ride', desc: 'Enter your destination and travel date to find available rides instantly.', icon: '🔍' },
              { step: '02', title: 'Book your seat', desc: 'Pick an owner, choose your seats, and confirm your booking securely.', icon: '🎫' },
              { step: '03', title: 'Travel together', desc: 'Meet the owner, enjoy the journey, and pay a fair contribution.', icon: '🛣️' },
            ].map(item => (
              <div key={item.step} className='card text-center'>
                <div className='text-4xl mb-3'>{item.icon}</div>
                <div className='text-xs font-bold text-primary mb-1'>STEP {item.step}</div>
                <h3 className='text-xl font-semibold mb-2'>{item.title}</h3>
                <p className='text-gray-500 text-sm'>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className='py-16 bg-primary text-white text-center px-4'>
        <h2 className='text-3xl font-bold mb-4'>Ready to start your journey?</h2>
        <p className='text-white/80 mb-8 text-lg'>Join thousands of travellers sharing rides every day.</p>
        <div className='flex gap-4 justify-center'>
          <Link to='/register' className='bg-white text-primary font-bold px-8 py-3 rounded-xl hover:bg-gray-100 transition-colors'>
            Sign Up Free
          </Link>
          <Link to='/post-ride' className='border-2 border-white text-white font-bold px-8 py-3 rounded-xl hover:bg-white hover:text-primary transition-all'>
            Offer a Ride
          </Link>
        </div>
      </section>
    </div>
  )
}
