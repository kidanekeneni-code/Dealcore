import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { useNavigate } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

const CATEGORIES = {
  'Real Estate': ['Land', 'House', 'Apartment', 'Commercial Space', 'Office'],
  'Vehicles': ['Car', 'Truck', 'Motorcycle', 'Bus', 'Tractor'],
  'Electronics': ['Phone', 'Laptop', 'TV', 'Camera', 'Other Electronics'],
  'Business': ['Restaurant', 'Shop', 'Factory', 'Farm Business', 'Other Business'],
  'Agriculture': ['Farm Land', 'Livestock', 'Crops', 'Farm Equipment'],
  'Jobs & Services': ['Full Time Job', 'Part Time Job', 'Freelance', 'Service'],
  'Other': ['Furniture', 'Clothing', 'Books', 'Sports', 'Other']
}

const CITIES = [
  'Addis Ababa', 'Dire Dawa', 'Mekelle', 'Gondar', 'Hawassa',
  'Bahir Dar', 'Jimma', 'Adama', 'Jijiga', 'Shashamane'
]

function CreateListing() {
  const { colors } = usePageStyles()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState([])
  const [photoPreviews, setPhotoPreviews] = useState([])
  const [uploadProgress, setUploadProgress] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Real Estate',
    subcategory: 'Land',
    price: '',
    price_type: 'fixed',
    location_city: 'Addis Ababa',
    location_region: ''
  })

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) { navigate('/login'); return }
      setUser(data.user)
    }
    checkUser()
  }, [navigate])

  function handleChange(e) {
    const { name, value } = e.target
    if (name === 'category') {
      setForm({ ...form, category: value, subcategory: CATEGORIES[value][0] })
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  function handlePhotoChange(e) {
    const files = Array.from(e.target.files)
    if (files.length + photos.length > 10) {
      setError('Maximum 10 photos allowed')
      return
    }
    setPhotos([...photos, ...files])
    const previews = files.map(f => URL.createObjectURL(f))
    setPhotoPreviews([...photoPreviews, ...previews])
  }

  function removePhoto(index) {
    // Revoke object URL to prevent memory leaks
    if (photoPreviews[index]) {
      URL.revokeObjectURL(photoPreviews[index])
    }
    setPhotos(photos.filter((_, i) => i !== index))
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== index))
  }

  async function uploadPhoto(file) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    )
    const data = await res.json()
    return data.secure_url
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.title || !form.price || !form.description) {
      setError('Please fill in all required fields')
      return
    }
    setLoading(true)
    setError('')

    try {
      // Upload all photos
      let photoUrls = []
      if (photos.length > 0) {
        for (let i = 0; i < photos.length; i++) {
          setUploadProgress(`Uploading photo ${i + 1} of ${photos.length}...`)
          const url = await uploadPhoto(photos[i])
          photoUrls.push(url)
        }
      }

      setUploadProgress('Saving listing...')

      // Save listing to database
      const { data, error: dbError } = await supabase
        .from('listings')
        .insert({
          seller_id: user.id,
          title: form.title,
          description: form.description,
          category: form.category,
          subcategory: form.subcategory,
          price: parseFloat(form.price),
          price_type: form.price_type,
          location_city: form.location_city,
          location_region: form.location_region,
          photos: photoUrls,
          status: 'active'
        })
        .select()
        .single()

      if (dbError) throw dbError

      // Trigger AI matching
      setUploadProgress('Finding matching buyers...')
      console.log('Triggering AI match for listing:', data.id)

      try {
        const matchResponse = await fetch('http://localhost:5000/api/match-listing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ listing_id: data.id })
        })
        const matchResult = await matchResponse.json()
        console.log('Match result:', matchResult)
        alert(`✅ Listing posted! ${matchResult.message}`)
      } catch (matchError) {
        console.log('Matching error:', matchError)
        alert('✅ Listing posted successfully!')
      }

      navigate('/listings')

    } catch (err) {
      setError('Failed to post listing: ' + err.message)
    } finally {
      setLoading(false)
      setUploadProgress('')
    }
  }

  const styles = {
    container: { maxWidth: '700px', margin: '30px auto', padding: '20px' },
    card: {
      backgroundColor: colors.card, borderRadius: '12px',
      padding: '30px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', marginBottom: '20px'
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
    textarea: {
      width: '100%', padding: '12px', marginBottom: '20px',
      borderRadius: '8px', border: `1px solid ${colors.inputBorder}`,
      fontSize: '16px', boxSizing: 'border-box',
      minHeight: '120px', resize: 'vertical', backgroundColor: colors.card, color: colors.text
    },
    button: {
      width: '100%', padding: '14px', backgroundColor: colors.accent || '#4CAF50',
      color: 'white', border: 'none', borderRadius: '8px',
      fontSize: '18px', cursor: 'pointer', fontWeight: 'bold'
    },
    photoGrid: {
      display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '10px', marginBottom: '20px'
    },
    photoItem: { position: 'relative', aspectRatio: '1', borderRadius: '8px', overflow: 'hidden' },
    removeBtn: {
      position: 'absolute', top: '5px', right: '5px',
      backgroundColor: 'red', color: 'white', border: 'none',
      borderRadius: '50%', width: '24px', height: '24px',
      cursor: 'pointer', fontSize: '14px'
    },
    uploadBox: {
      border: `2px dashed ${colors.accent || '#4CAF50'}`, borderRadius: '12px',
      padding: '30px', textAlign: 'center', cursor: 'pointer',
      marginBottom: '20px', backgroundColor: colors.cardBorder ? `${colors.cardBorder}20` : '#f0fff0'
    },
    row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
    error: { color: 'red', marginBottom: '15px' },
    progress: { color: colors.accent || '#4CAF50', marginBottom: '15px', textAlign: 'center', fontWeight: 'bold' }
  }

  return (
    <div style={styles.container}>
      <h2 style={{ color: colors.text, marginBottom: '20px' }}>📦 Post a New Listing</h2>

      {error && <p style={styles.error}>❌ {error}</p>}
      {uploadProgress && <p style={styles.progress}>⏳ {uploadProgress}</p>}

      <form onSubmit={handleSubmit}>
        <div style={styles.card}>
          <h3 style={{ marginBottom: '20px', color: colors.text }}>Basic Information</h3>
          <label style={styles.label}>Title *</label>
          <input style={styles.input} name="title"
            placeholder="e.g. 3 bedroom house in Bole, Addis Ababa"
            value={form.title} onChange={handleChange} required />

          <label style={styles.label}>Description *</label>
          <textarea style={styles.textarea} name="description"
            placeholder="Describe what you are selling in detail..."
            value={form.description} onChange={handleChange} required />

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
              <label style={styles.label}>Subcategory *</label>
              <select style={styles.select} name="subcategory" value={form.subcategory} onChange={handleChange}>
                {CATEGORIES[form.category].map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div style={styles.card}>
          <h3 style={{ marginBottom: '20px', color: colors.text }}>Price & Location</h3>
          <div style={styles.row}>
            <div>
              <label style={styles.label}>Price (ETB) *</label>
              <input style={styles.input} name="price" type="number"
                placeholder="e.g. 500000" value={form.price} onChange={handleChange} required />
            </div>
            <div>
              <label style={styles.label}>Price Type *</label>
              <select style={styles.select} name="price_type" value={form.price_type} onChange={handleChange}>
                <option value="fixed">Fixed Price</option>
                <option value="negotiable">Negotiable</option>
              </select>
            </div>
          </div>
          <div style={styles.row}>
            <div>
              <label style={styles.label}>City *</label>
              <select style={styles.select} name="location_city" value={form.location_city} onChange={handleChange}>
                {CITIES.map(city => <option key={city} value={city}>{city}</option>)}
              </select>
            </div>
            <div>
              <label style={styles.label}>Specific Area</label>
              <input style={styles.input} name="location_region"
                placeholder="e.g. Bole, Kazanchis"
                value={form.location_region} onChange={handleChange} />
            </div>
          </div>
        </div>

        <div style={styles.card}>
          <h3 style={{ marginBottom: '20px', color: colors.text }}>Photos (up to 10)</h3>
          {photoPreviews.length > 0 && (
            <div style={styles.photoGrid}>
              {photoPreviews.map((preview, index) => (
                <div key={index} style={styles.photoItem}>
                  <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" style={styles.removeBtn} onClick={() => removePhoto(index)}>×</button>
                </div>
              ))}
            </div>
          )}
          {photos.length < 10 && (
            <div style={styles.uploadBox} onClick={() => document.getElementById('photoInput').click()}>
              <p style={{ fontSize: '30px' }}>📸</p>
              <p style={{ color: colors.textSub, fontWeight: 'bold' }}>Click to add photos</p>
            </div>
          )}
          <input id="photoInput" type="file" accept="image/*"
            multiple onChange={handlePhotoChange} style={{ display: 'none' }} />
        </div>

        <button style={styles.button} type="submit" disabled={loading}>
          {loading ? '⏳ Posting...' : '🚀 Post Listing'}
        </button>
      </form>
    </div>
  )
}

export default CreateListing