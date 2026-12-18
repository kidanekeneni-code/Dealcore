import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { Link } from 'react-router-dom'

const CITIES = [
  'All Cities', 'Addis Ababa', 'Dire Dawa', 'Mekelle', 'Gondar',
  'Hawassa', 'Bahir Dar', 'Jimma', 'Adama', 'Jijiga', 'Shashamane'
]

const CATEGORIES = ['All', 'Real Estate', 'Vehicles', 'Electronics', 'Business', 'Agriculture', 'Jobs & Services', 'Other']

function Listings() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [city, setCity] = useState('All Cities')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    fetchListings()
  }, [category, city])

  async function fetchListings() {
    setLoading(true)
    let query = supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (category !== 'All') query = query.eq('category', category)
    if (city !== 'All Cities') query = query.eq('location_city', city)

    const { data } = await query
    setListings(data || [])
    setLoading(false)
  }

  const filtered = listings.filter(l => {
    const matchSearch = l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.description.toLowerCase().includes(search.toLowerCase())
    const matchMin = minPrice === '' || l.price >= parseFloat(minPrice)
    const matchMax = maxPrice === '' || l.price <= parseFloat(maxPrice)
    return matchSearch && matchMin && matchMax
  })

  function formatPrice(price) {
    return new Intl.NumberFormat('en-ET').format(price) + ' ETB'
  }

  const styles = {
    container: { maxWidth: '1100px', margin: '0 auto', padding: '20px' },
    filters: {
      backgroundColor: '#f9f9f9',
      padding: '20px',
      borderRadius: '12px',
      marginBottom: '20px',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
      gap: '12px'
    },
    input: {
      padding: '10px',
      borderRadius: '8px',
      border: '1px solid #ddd',
      fontSize: '14px',
      width: '100%',
      boxSizing: 'border-box'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: '20px'
    },
    card: {
      backgroundColor: 'white',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      textDecoration: 'none',
      color: 'inherit',
      display: 'block',
      transition: 'transform 0.2s'
    },
    image: {
      width: '100%',
      height: '200px',
      objectFit: 'cover',
      backgroundColor: '#f0f0f0'
    },
    cardBody: { padding: '15px' },
    title: { fontWeight: 'bold', fontSize: '16px', marginBottom: '8px', color: '#1a1a2e' },
    price: { color: '#4CAF50', fontWeight: 'bold', fontSize: '18px', marginBottom: '6px' },
    location: { color: '#999', fontSize: '14px', marginBottom: '6px' },
    badge: {
      display: 'inline-block',
      padding: '3px 10px',
      borderRadius: '20px',
      fontSize: '12px',
      backgroundColor: '#e8f5e9',
      color: '#4CAF50'
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={{ color: '#1a1a2e', marginBottom: '20px' }}>🛒 Browse Listings</h2>

      {/* Filters */}
      <div style={styles.filters}>
        <input
          style={styles.input}
          placeholder="🔍 Search listings..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select style={styles.input} value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select style={styles.input} value={city} onChange={e => setCity(e.target.value)}>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          style={styles.input}
          type="number"
          placeholder="Min Price (ETB)"
          value={minPrice}
          onChange={e => setMinPrice(e.target.value)}
        />
        <input
          style={styles.input}
          type="number"
          placeholder="Max Price (ETB)"
          value={maxPrice}
          onChange={e => setMaxPrice(e.target.value)}
        />
      </div>

      {/* Results count */}
      <p style={{ color: '#666', marginBottom: '15px' }}>
        {filtered.length} listing{filtered.length !== 1 ? 's' : ''} found
      </p>

      {/* Listings Grid */}
      {loading ? (
        <p style={{ textAlign: 'center', color: '#666' }}>Loading listings...</p>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#999' }}>
          <p style={{ fontSize: '40px' }}>📭</p>
          <p>No listings found. Be the first to post!</p>
          <Link to="/create-listing">
            <button style={{
              marginTop: '15px',
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}>Post a Listing</button>
          </Link>
        </div>
      ) : (
        <div style={styles.grid}>
          {filtered.map(listing => (
            <Link key={listing.id} to={`/listing/${listing.id}`} style={styles.card}>
              {listing.photos && listing.photos.length > 0 ? (
                <img src={listing.photos[0]} alt={listing.title} style={styles.image} />
              ) : (
                <div style={{ ...styles.image, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '50px' }}>
                  📦
                </div>
              )}
              <div style={styles.cardBody}>
                <p style={styles.title}>{listing.title}</p>
                <p style={styles.price}>{formatPrice(listing.price)}</p>
                <p style={styles.location}>📍 {listing.location_city}{listing.location_region ? `, ${listing.location_region}` : ''}</p>
                <span style={styles.badge}>{listing.category}</span>
                {listing.price_type === 'negotiable' && (
                  <span style={{ ...styles.badge, backgroundColor: '#fff3e0', color: 'orange', marginLeft: '6px' }}>
                    Negotiable
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default Listings