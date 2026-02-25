import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logoutUser } from '../features/authSlice'
import { useState, useEffect } from 'react'

export default function Navbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, access_token } = useSelector((s) => s.auth)
  const [menuOpen, setMenuOpen] = useState(false)
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark'
    }
    return false
  })

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [dark])

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate('/login')
  }

  return (
    <nav className='bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='flex items-center justify-between h-16'>
          {/* Logo */}
          <Link to='/' className='flex items-center gap-2'>
            <div className='w-8 h-8 bg-primary rounded-lg flex items-center justify-center'>
              <span className='text-white font-bold text-sm'>C</span>
            </div>
            <span className='font-bold text-xl text-gray-900'>CarpoolApp</span>
          </Link>

          {/* Desktop Nav */}
          <div className='hidden md:flex items-center gap-6'>
            <Link to='/search' className='text-gray-600 hover:text-primary font-medium transition-colors'>
              Find a Ride
            </Link>
            {access_token && (
              <>
                <Link to='/post-ride' className='text-gray-600 hover:text-primary font-medium transition-colors'>
                  Offer a Ride
                </Link>
                <Link to='/my-bookings' className='text-gray-600 hover:text-primary font-medium transition-colors'>
                  My Bookings
                </Link>
                <Link to='/dashboard' className='text-gray-600 hover:text-primary font-medium transition-colors'>
                  Dashboard
                </Link>
              </>
            )}
            {user?.is_staff && (
              <Link to='/admin' className='text-gray-600 hover:text-primary font-medium transition-colors'>
                Admin
              </Link>
            )}
          </div>

          {/* Dark Mode Toggle + Auth Buttons */}
          <div className='hidden md:flex items-center gap-3'>
            <button onClick={() => setDark(!dark)}
              className={`theme-toggle ${dark ? 'dark-mode' : 'light'}`}
              title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              <div className='knob'>
                {dark ? (
                  <svg fill='currentColor' viewBox='0 0 20 20'>
                    <path d='M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z' />
                  </svg>
                ) : (
                  <svg fill='currentColor' viewBox='0 0 20 20'>
                    <path fillRule='evenodd' d='M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z' clipRule='evenodd' />
                  </svg>
                )}
              </div>
              <span className='label-text'>{dark ? 'DARK\nMODE' : 'LIGHT\nMODE'}</span>
            </button>
            {access_token ? (
              <div className='flex items-center gap-3'>
                <Link to='/profile' className='flex items-center gap-2 hover:opacity-80'>
                  {user?.profile_picture_url ? (
                    <img src={user.profile_picture_url} className='w-8 h-8 rounded-full object-cover' alt='' />
                  ) : (
                    <div className='w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-sm'>
                      {user?.full_name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <span className='text-sm font-medium text-gray-700'>{user?.full_name?.split(' ')[0]}</span>
                </Link>
                <button onClick={handleLogout} className='btn-outline text-sm px-4 py-2'>
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link to='/login' className='text-gray-600 hover:text-primary font-medium'>Login</Link>
                <Link to='/register' className='btn-primary text-sm px-4 py-2'>Sign Up</Link>
              </>
            )}
          </div>

          {/* Mobile menu button + dark mode */}
          <div className='flex md:hidden items-center gap-2'>
            <button onClick={() => setDark(!dark)}
              className={`theme-toggle ${dark ? 'dark-mode' : 'light'}`}>
              <div className='knob'>
                {dark ? (
                  <svg fill='currentColor' viewBox='0 0 20 20'>
                    <path d='M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z' />
                  </svg>
                ) : (
                  <svg fill='currentColor' viewBox='0 0 20 20'>
                    <path fillRule='evenodd' d='M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z' clipRule='evenodd' />
                  </svg>
                )}
              </div>
              <span className='label-text'>{dark ? 'DARK\nMODE' : 'LIGHT\nMODE'}</span>
            </button>
            <button className='p-2' onClick={() => setMenuOpen(!menuOpen)}>
              <div className='space-y-1.5'>
                <span className='block w-6 h-0.5 bg-gray-700'></span>
                <span className='block w-6 h-0.5 bg-gray-700'></span>
                <span className='block w-6 h-0.5 bg-gray-700'></span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className='md:hidden pb-4 space-y-2 border-t border-gray-100 pt-4'>
            <Link to='/search' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>Find a Ride</Link>
            {access_token && (
              <>
                <Link to='/post-ride' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>Offer a Ride</Link>
                <Link to='/my-bookings' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>My Bookings</Link>
                <Link to='/dashboard' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>Dashboard</Link>
                <Link to='/profile' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>Profile</Link>
                <button onClick={handleLogout} className='block w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg'>Logout</button>
              </>
            )}
            {!access_token && (
              <>
                <Link to='/login' className='block px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-lg'>Login</Link>
                <Link to='/register' className='block px-4 py-2 text-primary font-semibold hover:bg-primary-light rounded-lg'>Sign Up</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}
