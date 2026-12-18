import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

const CATEGORIES = {
  'Real Estate': { icon: '🏠', subcategories: ['Land', 'House', 'Apartment', 'Commercial Space', 'Office'] },
  'Vehicles': { icon: '🚗', subcategories: ['Car', 'Truck', 'Motorcycle', 'Bus', 'Tractor'] },
  'Electronics': { icon: '📱', subcategories: ['Phone', 'Laptop', 'TV', 'Camera', 'Other Electronics'] },
  'Business': { icon: '🏢', subcategories: ['Restaurant', 'Shop', 'Factory', 'Farm Business'] },
  'Agriculture': { icon: '🌾', subcategories: ['Farm Land', 'Livestock', 'Crops', 'Farm Equipment'] },
  'Jobs & Services': { icon: '💼', subcategories: ['Full Time Job', 'Part Time Job', 'Freelance', 'Service'] },
  'Other': { icon: '📦', subcategories: ['Furniture', 'Clothing', 'Books', 'Sports'] }
}

const SORT_OPTIONS = [
  { value: 'newest', label: '🕐 Newest First' },
  { value: 'oldest', label: '🕐 Oldest First' },
  { value: 'price_asc', label: '💰 Price: Low to High' },
  { value: 'price_desc', label: '💰 Price: High to Low' },
  { value: 'title_asc', label: '🔤 Name: A to Z' },
  { value: 'title_desc', label: '🔤 Name: Z to A' }
]

const CITIES = ['All Cities', 'Addis Ababa', 'Dire Dawa', 'Mekelle', 'Gondar', 'Hawassa', 'Bahir Dar', 'Jimma', 'Adama']

function Explore() {
  const { colors } = useTheme()
  const [view, setView] = useState('categories') // 'categories' | 'subcategories' | 'listings'
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedSub, setSelectedSub] = useState(null)
  const [listings, setListings] = useState([])
  const [allListings, setAllListings] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [city, setCity] = useState('All Cities')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Load all listings initially
  useEffect(() => {
    async function loadAll() {
      const { data } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
      setAllListings(data || [])
    }
    loadAll()
  }, [])

  async function fetchListings(category, sub) {
    setLoading(true)
    let query = supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .eq('category', category)

    if (sub) query = query.eq('subcategory', sub)

    const { data } = await query
    setListings(data || [])
    setLoading(false)
  }

  function handleCategoryClick(cat) {
    setSelectedCategory(cat)
    setView('subcategories')
  }

  function handleSubClick(sub) {
    setSelectedSub(sub)
    fetchListings(selectedCategory, sub)
    setView('listings')
  }

  function handleShowAll() {
    setSelectedSub(null)
    fetchListings(selectedCategory, null)
    setView('listings')
  }

  function sortListings(list) {
    const sorted = [...list]
    switch (sort) {
      case 'price_asc': return sorted.sort((a, b) => a.price - b.price)
      case 'price_desc': return sorted.sort((a, b) => b.price - a.price)
      case 'title_asc': return sorted.sort((a, b) => a.title.localeCompare(b.title))
      case 'title_desc': return sorted.sort((a, b) => b.title.localeCompare(a.title))
      case 'oldest': return sorted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      default: return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    }
  }

  function filterListings(list) {
    return list.filter(l => {
      const matchSearch = !search || l.title.toLowerCase().includes(search.toLowerCase()) ||
        l.description?.toLowerCase().includes(search.toLowerCase())
      const matchCity = city === 'All Cities' || l.location_city === city
      const matchMin = !minPrice || l.price >= parseFloat(minPrice)
      const matchMax = !maxPrice || l.price <= parseFloat(maxPrice)
      return matchSearch && matchCity && matchMin && matchMax
    })
  }

  const displayListings = sortListings(filterListings(view === 'listings' ? listings : allListings))

  function formatPrice(price) {
    return new Intl.NumberFormat('en-ET').format(price) + ' ETB'
  }

  const cardStyle = {
    backgroundColor: colors.card,
    borderRadius: '14px', overflow: 'hidden',
    boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
    transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    cursor: 'pointer', color: colors.text, display: 'block',
    border: `1px solid ${colors.cardBorder}`
  }

  return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', color: colors.text }}>
      <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '25px 20px' }}>

        {/* Search bar always visible */}
        <div style={{
          display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap'
        }}>
          <div style={{ flex: 1, position: 'relative', minWidth: '200px' }}>
            <span style={{
              position: 'absolute', left: '14px', top: '50%',
              transform: 'translateY(-50%)', fontSize: '18px'
            }}>🔍</span>
            <input
              style={{
                width: '100%', padding: '12px 15px 12px 44px',
                borderRadius: '12px', border: `1px solid ${colors.inputBorder}`,
                backgroundColor: colors.input, color: colors.text,
                fontSize: '15px', boxSizing: 'border-box'
              }}
              placeholder="Search anything..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
            style={{
              padding: '12px 15px', borderRadius: '12px',
              border: `1px solid ${colors.inputBorder}`,
              backgroundColor: colors.input, color: colors.text,
              fontSize: '14px', cursor: 'pointer'
            }}
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          <button
            onClick={() => setShowFilters(!showFilters)}
            style={{
              padding: '12px 18px', borderRadius: '12px',
              border: `1px solid ${colors.inputBorder}`,
              backgroundColor: showFilters ? colors.accent : colors.input,
              color: colors.text, cursor: 'pointer', fontSize: '14px'
            }}
          >
            🎛️ Filters
          </button>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="slide-up" style={{
            backgroundColor: colors.card, borderRadius: '14px',
            padding: '20px', marginBottom: '20px',
            border: `1px solid ${colors.accent}`,
            display: 'flex', gap: '15px', flexWrap: 'wrap'
          }}>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label style={{ fontSize: '13px', color: colors.textSub, display: 'block', marginBottom: '6px' }}>City</label>
              <select
                value={city} onChange={e => setCity(e.target.value)}
                style={{
                  width: '100%', padding: '10px', borderRadius: '8px',
                  border: `1px solid ${colors.inputBorder}`,
                  backgroundColor: colors.input, color: colors.text
                }}
              >
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: '120px' }}>
              <label style={{ fontSize: '13px', color: colors.textSub, display: 'block', marginBottom: '6px' }}>Min Price</label>
              <input
                type="number" placeholder="0" value={minPrice}
                onChange={e => setMinPrice(e.target.value)}
                style={{
                  width: '100%', padding: '10px', borderRadius: '8px',
                  border: `1px solid ${colors.inputBorder}`,
                  backgroundColor: colors.input, color: colors.text, boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ flex: 1, minWidth: '120px' }}>
              <label style={{ fontSize: '13px', color: colors.textSub, display: 'block', marginBottom: '6px' }}>Max Price</label>
              <input
                type="number" placeholder="Any" value={maxPrice}
                onChange={e => setMaxPrice(e.target.value)}
                style={{
                  width: '100%', padding: '10px', borderRadius: '8px',
                  border: `1px solid ${colors.inputBorder}`,
                  backgroundColor: colors.input, color: colors.text, boxSizing: 'border-box'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                onClick={() => { setCity('All Cities'); setMinPrice(''); setMaxPrice(''); setSearch('') }}
                style={{
                  padding: '10px 15px', borderRadius: '8px',
                  backgroundColor: 'rgba(231,76,60,0.2)', color: '#ff6b6b',
                  border: 'none', cursor: 'pointer', fontSize: '13px'
                }}
              >Clear</button>
            </div>
          </div>
        )}

        {/* Breadcrumb */}
        {view !== 'categories' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', fontSize: '14px' }}>
            <span
              onClick={() => setView('categories')}
              style={{ color: colors.gold, cursor: 'pointer' }}
            >All Categories</span>
            {selectedCategory && (
              <>
                <span style={{ color: colors.textSub }}>›</span>
                <span
                  onClick={() => setView('subcategories')}
                  style={{ color: view === 'subcategories' ? colors.text : colors.gold, cursor: 'pointer' }}
                >{selectedCategory}</span>
              </>
            )}
            {selectedSub && (
              <>
                <span style={{ color: colors.textSub }}>›</span>
                <span style={{ color: colors.text }}>{selectedSub}</span>
              </>
            )}
          </div>
        )}

        {/* Main content */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>

          {/* Left sidebar - always show categories */}
          <div style={{
            width: '200px', flexShrink: 0,
            backgroundColor: colors.card, borderRadius: '14px',
            padding: '12px', border: `1px solid ${colors.cardBorder}`
          }}>
            <p style={{
              fontSize: '11px', fontWeight: '700',
              color: colors.textSub, textTransform: 'uppercase',
              letterSpacing: '1px', padding: '8px 10px', marginBottom: '4px'
            }}>Categories</p>
            {Object.keys(CATEGORIES).map(cat => (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                style={{
                  width: '100%', padding: '10px 12px',
                  borderRadius: '10px', border: 'none',
                  cursor: 'pointer', textAlign: 'left',
                  fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px',
                  backgroundColor: selectedCategory === cat ? colors.accent : 'transparent',
                  color: selectedCategory === cat ? colors.cream : colors.text,
                  fontWeight: selectedCategory === cat ? '700' : '400',
                  transition: 'all 0.2s', marginBottom: '2px'
                }}
                onMouseOver={e => { if (selectedCategory !== cat) e.currentTarget.style.backgroundColor = colors.accent + '40' }}
                onMouseOut={e => { if (selectedCategory !== cat) e.currentTarget.style.backgroundColor = 'transparent' }}
              >
                <span>{CATEGORIES[cat].icon}</span>
                <span>{cat}</span>
              </button>
            ))}
          </div>

          {/* Right content */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* CATEGORIES VIEW - big grid */}
            {view === 'categories' && (
              <div className="fade-in">
                <h3 style={{ marginBottom: '20px', fontSize: '20px' }}>
                  {search ? `Results for "${search}"` : 'All Listings'}
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '15px'
                }}>
                  {displayListings.length === 0 ? (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px', color: colors.textSub }}>
                      <p style={{ fontSize: '40px', marginBottom: '10px' }}>📭</p>
                      <p>No listings found</p>
                    </div>
                  ) : displayListings.map(listing => (
                    <Link key={listing.id} to={`/listing/${listing.id}`}
                      className="card-hover"
                      style={cardStyle}
                    >
                      {listing.photos?.length > 0 ? (
                        <img src={listing.photos[0]} alt={listing.title}
                          style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
                      ) : (
                        <div style={{
                          width: '100%', height: '160px',
                          backgroundColor: colors.accent + '50',
                          display: 'flex', alignItems: 'center',
                          justifyContent: 'center', fontSize: '40px'
                        }}>{CATEGORIES[listing.category]?.icon || '📦'}</div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <p style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', color: colors.text }}>
                          {listing.title}
                        </p>
                        <p style={{ color: colors.gold, fontWeight: '700', marginBottom: '4px', fontSize: '15px' }}>
                          {formatPrice(listing.price)}
                        </p>
                        <p style={{ color: colors.textSub, fontSize: '12px' }}>
                          📍 {listing.location_city}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* SUBCATEGORIES VIEW */}
            {view === 'subcategories' && selectedCategory && (
              <div className="fade-in">
                <h3 style={{ marginBottom: '20px', fontSize: '20px' }}>
                  {CATEGORIES[selectedCategory].icon} {selectedCategory}
                </h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
                  gap: '12px', marginBottom: '25px'
                }}>
                  <button
                    onClick={handleShowAll}
                    className="card-hover"
                    style={{
                      padding: '25px 15px', borderRadius: '14px',
                      border: `2px solid ${colors.gold}`,
                      backgroundColor: colors.accent + '30',
                      cursor: 'pointer', textAlign: 'center', color: colors.text
                    }}
                  >
                    <p style={{ fontSize: '30px', marginBottom: '8px' }}>🔍</p>
                    <p style={{ fontWeight: '700', fontSize: '14px', color: colors.gold }}>Show All</p>
                  </button>

                  {CATEGORIES[selectedCategory].subcategories.map(sub => (
                    <button
                      key={sub}
                      onClick={() => handleSubClick(sub)}
                      className="card-hover"
                      style={{
                        padding: '25px 15px', borderRadius: '14px',
                        border: `1px solid ${colors.cardBorder}`,
                        backgroundColor: colors.card,
                        cursor: 'pointer', textAlign: 'center', color: colors.text,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={e => e.currentTarget.style.borderColor = colors.gold}
                      onMouseOut={e => e.currentTarget.style.borderColor = colors.cardBorder}
                    >
                      <p style={{ fontSize: '28px', marginBottom: '8px' }}>
                        {CATEGORIES[selectedCategory].icon}
                      </p>
                      <p style={{ fontWeight: '600', fontSize: '14px' }}>{sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* LISTINGS VIEW */}
            {view === 'listings' && (
              <div className="fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <h3 style={{ fontSize: '18px' }}>
                    {selectedSub || selectedCategory} — {loading ? '...' : `${displayListings.length} listings`}
                  </h3>
                </div>

                {loading ? (
                  <p style={{ textAlign: 'center', color: colors.textSub, padding: '40px' }}>Loading...</p>
                ) : displayListings.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px', color: colors.textSub }}>
                    <p style={{ fontSize: '40px', marginBottom: '10px' }}>📭</p>
                    <p>No listings in this category yet</p>
                    <Link to="/create-listing">
                      <button style={{
                        marginTop: '15px', padding: '12px 24px',
                        backgroundColor: colors.accent, color: colors.cream,
                        border: 'none', borderRadius: '8px', cursor: 'pointer'
                      }}>Be the first to post!</button>
                    </Link>
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '15px'
                  }}>
                    {displayListings.map(listing => (
                      <Link key={listing.id} to={`/listing/${listing.id}`}
                        className="card-hover"
                        style={cardStyle}
                      >
                        {listing.photos?.length > 0 ? (
                          <img src={listing.photos[0]} alt={listing.title}
                            style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
                        ) : (
                          <div style={{
                            width: '100%', height: '160px',
                            backgroundColor: colors.accent + '50',
                            display: 'flex', alignItems: 'center',
                            justifyContent: 'center', fontSize: '40px'
                          }}>{CATEGORIES[selectedCategory]?.icon || '📦'}</div>
                        )}
                        <div style={{ padding: '12px' }}>
                          <p style={{ fontWeight: '600', fontSize: '14px', marginBottom: '6px', color: colors.text }}>
                            {listing.title}
                          </p>
                          <p style={{ color: colors.gold, fontWeight: '700', marginBottom: '4px', fontSize: '15px' }}>
                            {formatPrice(listing.price)}
                          </p>
                          <p style={{ color: colors.textSub, fontSize: '12px' }}>
                            📍 {listing.location_city}
                          </p>
                          {listing.price_type === 'negotiable' && (
                            <span style={{
                              fontSize: '11px', padding: '2px 8px',
                              backgroundColor: 'rgba(201,168,76,0.2)',
                              color: colors.gold, borderRadius: '10px',
                              display: 'inline-block', marginTop: '4px'
                            }}>Negotiable</span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Explore