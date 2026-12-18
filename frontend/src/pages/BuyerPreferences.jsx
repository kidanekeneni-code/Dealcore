import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { useNavigate, Link } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

const CATEGORIES = {
  'Real Estate': ['Any', 'Land', 'House', 'Apartment', 'Commercial Space'],
  'Vehicles': ['Any', 'Car', 'Truck', 'Motorcycle', 'Bus'],
  'Electronics': ['Any', 'Phone', 'Laptop', 'TV', 'Camera'],
  'Business': ['Any', 'Restaurant', 'Shop', 'Factory', 'Farm Business'],
  'Agriculture': ['Any', 'Farm Land', 'Livestock', 'Crops'],
  'Jobs & Services': ['Any', 'Full Time Job', 'Part Time Job', 'Freelance'],
  'Other': ['Any', 'Furniture', 'Clothing', 'Books']
}

const CITIES = [
  'Any City', 'Addis Ababa', 'Dire Dawa', 'Mekelle', 'Gondar',
  'Hawassa', 'Bahir Dar', 'Jimma', 'Adama', 'Jijiga'
]

function BuyerPreferences() {
  const { colors } = usePageStyles()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [existingPreferences, setExistingPreferences] = useState([])

  const [form, setForm] = useState({
    category: 'Real Estate',
    subcategory: 'Any',
    min_price: '',
    max_price: '',
    location_city: 'Any City',
    keywords: '',
    notification_frequency: 'instant'
  })

  useEffect(() => {
    async function loadData() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) { navigate('/login'); return }
      setUser(data.user)

      const { data: prefs } = await supabase
        .from('buyer_preferences')
        .select('*')
        .eq('buyer_id', data.user.id)

      setExistingPreferences(prefs || [])
    }
    loadData()
  }, [navigate])

  function handleChange(e) {
    const { name, value } = e.target
    if (name === 'category') {
      setForm({ ...form, category: value, subcategory: 'Any' })
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const keywordsArray = form.keywords
        ? form.keywords.split(',').map(k => k.trim()).filter(k => k)
        : []

      const { error: dbError } = await supabase
        .from('buyer_preferences')
        .insert({
          buyer_id: user.id,
          category: form.category,
          subcategory: form.subcategory === 'Any' ? null : form.subcategory,
          min_price: form.min_price ? parseFloat(form.min_price) : null,
          max_price: form.max_price ? parseFloat(form.max_price) : null,
          location_city: form.location_city === 'Any City' ? null : form.location_city,
          keywords: keywordsArray,
          notification_frequency: form.notification_frequency
        })

      if (dbError) throw dbError

      setSuccess('✅ Preference saved! You will be notified when matching listings appear.')

      const { data: prefs } = await supabase
        .from('buyer_preferences')
        .select('*')
        .eq('buyer_id', user.id)
      setExistingPreferences(prefs || [])

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function deletePreference(id) {
    await supabase.from('buyer_preferences').delete().eq('id', id)
    setExistingPreferences(existingPreferences.filter(p => p.id !== id))
  }

  const styles = {
    container: { maxWidth: '700px', margin: '30px auto', padding: '20px' },
    card: {
      backgroundColor: colors.card,
      borderRadius: '12px',
      padding: '30px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      marginBottom: '20px',
      border: `1px solid ${colors.inputBorder}`
    },
    label: { display: 'block', marginBottom: '6px', fontWeight: 'bold', color: colors.text },
    input: {
      width: '100%', padding: '12px', marginBottom: '20px',
      borderRadius: '8px', border: `1px solid ${colors.inputBorder}`,
      fontSize: '16px', boxSizing: 'border-box', backgroundColor: colors.card, color: colors.text
    },
    select: {
      width: '100%', padding: '12px', marginBottom: '20px',
      borderRadius: '8px', border: `1px solid ${colors.inputBorder}`,
      fontSize: '16px', boxSizing: 'border-box', backgroundColor: colors.card, color: colors.text
    },
    button: {
      width: '100%', padding: '14px',
      backgroundColor: colors.accent || '#4CAF50', color: 'white',
      border: 'none', borderRadius: '8px',
      fontSize: '16px', cursor: 'pointer', fontWeight: 'bold'
    },
    row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
    prefCard: {
      backgroundColor: colors.card, borderRadius: '8px',
      padding: '15px', marginBottom: '10px',
      border: `1px solid ${colors.inputBorder}`,
      display: 'flex', justifyContent: 'space-between', alignItems: 'center'
    },
    deleteBtn: {
      backgroundColor: '#e74c3c', color: 'white',
      border: 'none', borderRadius: '6px',
      padding: '6px 12px', cursor: 'pointer'
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={{ color: colors.text, marginBottom: '5px' }}>🔔 Buyer Preferences</h2>
      <p style={{ color: colors.textSub, marginBottom: '20px' }}>
        Tell us what you're looking for and we'll notify you when a match appears
      </p>

      {/* Existing Preferences */}
      {existingPreferences.length > 0 && (
        <div style={styles.card}>
          <h3 style={{ marginBottom: '15px', color: colors.text }}>Your Active Preferences ({existingPreferences.length})</h3>
          {existingPreferences.map(pref => (
            <div key={pref.id} style={styles.prefCard}>
              <div>
                <p style={{ fontWeight: 'bold', marginBottom: '4px', color: colors.text }}>
                  {pref.category} {pref.subcategory ? `→ ${pref.subcategory}` : ''}
                </p>
                <p style={{ color: colors.textSub, fontSize: '14px' }}>
                  {pref.location_city || 'Any city'} •
                  {pref.min_price ? ` ${pref.min_price.toLocaleString()}` : ' 0'} -
                  {pref.max_price ? ` ${pref.max_price.toLocaleString()} ETB` : ' any price'}
                </p>
                {pref.keywords && pref.keywords.length > 0 && (
                  <p style={{ color: colors.textSub, opacity: 0.8, fontSize: '13px' }}>
                    Keywords: {pref.keywords.join(', ')}
                  </p>
                )}
              </div>
              <button style={styles.deleteBtn} onClick={() => deletePreference(pref.id)}>
                Delete
              </button>
            </div>
          ))}
          <Link to="/my-matches">
            <button style={{ ...styles.button, marginTop: '10px' }}>
              View My Matches
            </button>
          </Link>
        </div>
      )}

      {/* Add New Preference */}
      <div style={styles.card}>
        <h3 style={{ marginBottom: '20px', color: colors.text }}>+ Add New Preference</h3>

        {error && <p style={{ color: 'red', marginBottom: '15px' }}>{error}</p>}
        {success && <p style={{ color: 'green', marginBottom: '15px' }}>{success}</p>}

        <form onSubmit={handleSubmit}>
          <div style={styles.row}>
            <div>
              <label style={styles.label}>Category *</label>
              <select style={styles.select} name="category" value={form.category} onChange={handleChange}>
                {Object.keys(CATEGORIES).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={styles.label}>Subcategory</label>
              <select style={styles.select} name="subcategory" value={form.subcategory} onChange={handleChange}>
                {CATEGORIES[form.category].map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={styles.row}>
            <div>
              <label style={styles.label}>Min Price (ETB)</label>
              <input style={styles.input} type="number" name="min_price"
                placeholder="e.g. 100000" value={form.min_price} onChange={handleChange} />
            </div>
            <div>
              <label style={styles.label}>Max Price (ETB)</label>
              <input style={styles.input} type="number" name="max_price"
                placeholder="e.g. 1000000" value={form.max_price} onChange={handleChange} />
            </div>
          </div>

          <label style={styles.label}>Preferred City</label>
          <select style={styles.select} name="location_city" value={form.location_city} onChange={handleChange}>
            {CITIES.map(city => <option key={city} value={city}>{city}</option>)}
          </select>

          <label style={styles.label}>Keywords (comma separated)</label>
          <input style={styles.input} name="keywords"
            placeholder="e.g. corner plot, near school, automatic"
            value={form.keywords} onChange={handleChange} />

          <label style={styles.label}>Notification Frequency</label>
          <select style={styles.select} name="notification_frequency"
            value={form.notification_frequency} onChange={handleChange}>
            <option value="instant">Instant — notify me immediately</option>
            <option value="daily">Daily digest — once per day</option>
          </select>

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Saving...' : '💾 Save Preference'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default BuyerPreferences