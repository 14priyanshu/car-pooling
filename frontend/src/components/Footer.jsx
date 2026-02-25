import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className='bg-gray-900 text-gray-400 py-12 mt-auto'>
      <div className='max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8'>
        <div>
          <h3 className='text-white font-bold text-lg mb-3'>CarpoolApp</h3>
          <p className='text-sm'>Share rides, save money, reduce your carbon footprint.</p>
        </div>
        <div>
          <h4 className='text-white font-semibold mb-3'>Travellers</h4>
          <ul className='space-y-2 text-sm'>
            <li><Link to='/search' className='hover:text-white transition-colors'>Find a ride</Link></li>
            <li><Link to='/my-bookings' className='hover:text-white transition-colors'>My bookings</Link></li>
          </ul>
        </div>
        <div>
          <h4 className='text-white font-semibold mb-3'>Owners</h4>
          <ul className='space-y-2 text-sm'>
            <li><Link to='/post-ride' className='hover:text-white transition-colors'>Offer a ride</Link></li>
            <li><Link to='/dashboard' className='hover:text-white transition-colors'>Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className='text-white font-semibold mb-3'>Company</h4>
          <ul className='space-y-2 text-sm'>
            <li><span className='hover:text-white cursor-pointer'>About</span></li>
            <li><span className='hover:text-white cursor-pointer'>Safety</span></li>
            <li><span className='hover:text-white cursor-pointer'>Privacy Policy</span></li>
          </ul>
        </div>
      </div>
      <div className='max-w-7xl mx-auto px-4 mt-8 pt-8 border-t border-gray-800 text-center text-sm'>
        © 2025 CarpoolApp. All rights reserved.
      </div>
    </footer>
  )
}
