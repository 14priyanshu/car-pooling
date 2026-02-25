import { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchProfile } from '../features/authSlice'
import { toast } from 'react-toastify'
import * as api from '../api/api'

export default function Profile() {
  const dispatch = useDispatch()
  const { user } = useSelector((s) => s.auth)
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '' })
  const [driverForm, setDriverForm] = useState({ car_model: '', car_number: '', car_color: '', preferences: [] })
  const [profilePic, setProfilePic] = useState(null)
  const [loading, setLoading] = useState({ profile: false, driver: false })
  const [tab, setTab] = useState('profile')
  const PREFS = ['ac', 'music', 'pets', 'smoking', 'luggage']
  const PREF_LABELS = { ac: '❄️ AC', music: '🎵 Music', pets: '🐾 Pets', smoking: '🚬 Smoking', luggage: '🧳 Luggage' }

  useEffect(() => {
    if (user) {
      setProfileForm({ full_name: user.full_name || '', phone: user.phone || '' })
    }
    api.getDriverProfile().then(({ data }) => {
      setDriverForm({
        car_model: data.car_model || '',
        car_number: data.car_number || '',
        car_color: data.car_color || '',
        preferences: data.preferences || [],
      })
    }).catch(() => {})
  }, [user])

  const saveProfile = async (e) => {
    e.preventDefault()
    setLoading(l => ({ ...l, profile: true }))
    try {
      const fd = new FormData()
      fd.append('full_name', profileForm.full_name)
      fd.append('phone', profileForm.phone)
      if (profilePic) fd.append('profile_picture', profilePic)
      await api.updateProfile(fd)
      await dispatch(fetchProfile())
      toast.success('Profile updated!')
    } catch (err) {
      const errors = err.response?.data
      if (errors) Object.values(errors).flat().forEach(m => toast.error(m))
      else toast.error('Update failed')
    } finally {
      setLoading(l => ({ ...l, profile: false }))
    }
  }

  const saveDriver = async (e) => {
    e.preventDefault()
    setLoading(l => ({ ...l, driver: true }))
    try {
      await api.updateDriverProfile(driverForm)
      toast.success('Car details saved!')
    } catch (err) {
      const errors = err.response?.data
      if (errors) Object.values(errors).flat().forEach(m => toast.error(m))
      else toast.error('Failed to save car details')
    } finally {
      setLoading(l => ({ ...l, driver: false }))
    }
  }

  const togglePref = (p) => setDriverForm(f => ({
    ...f,
    preferences: f.preferences.includes(p) ? f.preferences.filter(x => x !== p) : [...f.preferences, p]
  }))

  return (
    <div className='max-w-2xl mx-auto px-4 py-8'>
      <div className='flex items-center gap-4 mb-8'>
        <div className='w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold overflow-hidden'>
          {user?.profile_picture_url
            ? <img src={user.profile_picture_url} className='w-full h-full object-cover' alt='' />
            : user?.full_name?.[0]?.toUpperCase() || 'U'
          }
        </div>
        <div>
          <h1 className='text-2xl font-bold'>{user?.full_name}</h1>
          <p className='text-gray-500'>{user?.email}</p>
          <div className='flex items-center gap-2 mt-1'>
            <span className='badge bg-yellow-100 text-yellow-700 text-xs'>⭐ {user?.rating}</span>
            {user?.is_verified && <span className='badge bg-green-100 text-green-700 text-xs'>✓ Verified</span>}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className='flex gap-2 mb-6 border-b border-gray-200'>
        {['profile', 'driver', 'security'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-3 px-4 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${tab === t ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t === 'profile' ? '👤 Profile' : t === 'driver' ? '🚗 Car Details' : '🔒 Security'}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className='card space-y-4'>
          <h3 className='font-semibold'>Personal Information</h3>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Profile Picture</label>
            <input type='file' accept='image/*' className='input-field'
              onChange={e => setProfilePic(e.target.files[0])} />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Full Name</label>
            <input className='input-field' value={profileForm.full_name}
              onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })} required />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Email</label>
            <input className='input-field bg-gray-50' value={user?.email || ''} disabled />
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-1'>Phone</label>
            <input className='input-field' value={profileForm.phone}
              onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })} />
          </div>
          <button type='submit' disabled={loading.profile} className='btn-primary w-full'>
            {loading.profile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {tab === 'driver' && (
        <form onSubmit={saveDriver} className='card space-y-4'>
          <h3 className='font-semibold'>Car Details</h3>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Car Model</label>
              <input className='input-field' placeholder='Swift Dzire' value={driverForm.car_model}
                onChange={e => setDriverForm({ ...driverForm, car_model: e.target.value })} required />
            </div>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Number Plate</label>
              <input className='input-field' placeholder='DL 5S AB 1234' value={driverForm.car_number}
                onChange={e => setDriverForm({ ...driverForm, car_number: e.target.value })} required />
            </div>
            <div className='col-span-2'>
              <label className='block text-sm font-medium text-gray-700 mb-1'>Car Color</label>
              <input className='input-field' placeholder='White' value={driverForm.car_color}
                onChange={e => setDriverForm({ ...driverForm, car_color: e.target.value })} />
            </div>
          </div>
          <div>
            <label className='block text-sm font-medium text-gray-700 mb-2'>Preferences</label>
            <div className='flex flex-wrap gap-2'>
              {PREFS.map(p => (
                <button key={p} type='button' onClick={() => togglePref(p)}
                  className={`badge cursor-pointer border-2 ${driverForm.preferences.includes(p) ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>
                  {PREF_LABELS[p]}
                </button>
              ))}
            </div>
          </div>
          <button type='submit' disabled={loading.driver} className='btn-primary w-full'>
            {loading.driver ? 'Saving...' : 'Save Car Details'}
          </button>
        </form>
      )}

      {tab === 'security' && (
        <ChangePasswordForm />
      )}
    </div>
  )
}

function ChangePasswordForm() {
  const [form, setForm] = useState({ old_password: '', new_password: '', new_password2: '' })
  const [loading, setLoading] = useState(false)
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.new_password !== form.new_password2) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await api.changePassword(form)
      toast.success('Password changed!')
      setForm({ old_password: '', new_password: '', new_password2: '' })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password')
    } finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit} className='card space-y-4'>
      <h3 className='font-semibold'>Change Password</h3>
      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>Current Password</label>
        <input type='password' className='input-field' value={form.old_password}
          onChange={e => setForm({ ...form, old_password: e.target.value })} required />
      </div>
      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>New Password</label>
        <input type='password' className='input-field' value={form.new_password}
          onChange={e => setForm({ ...form, new_password: e.target.value })} required minLength={8} />
      </div>
      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>Confirm New Password</label>
        <input type='password' className='input-field' value={form.new_password2}
          onChange={e => setForm({ ...form, new_password2: e.target.value })} required />
      </div>
      <button type='submit' disabled={loading} className='btn-primary w-full'>
        {loading ? 'Changing...' : 'Change Password'}
      </button>
    </form>
  )
}
