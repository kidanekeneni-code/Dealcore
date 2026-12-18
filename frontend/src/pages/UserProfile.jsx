import { useEffect, useState, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { usePageStyles } from '../hooks/usePageStyles'

const PORTFOLIO_TAGS = ['Portfolio', 'My Work', 'Achievements', 'Reviews', 'About Me', 'Services', 'Contact']

function UserProfile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { colors, page } = usePageStyles()
  const [profile, setProfile] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [listings, setListings] = useState([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [activeTab, setActiveTab] = useState('listings')
  const [stats, setStats] = useState({ listings: 0, followers: 0, following: 0, deals: 0 })
  const scrollRef = useRef(null)
  const [scrolling, setScrolling] = useState(true)
  const [scrollPos, setScrollPos] = useState(0)

  useEffect(() => {
    loadAll()
  }, [userId])

  // Auto-scroll portfolio tags
  useEffect(() => {
    if (!scrolling) return
    const interval = setInterval(() => {
      setScrollPos(prev => {
        const maxScroll = PORTFOLIO_TAGS.length * 120
        return prev >= maxScroll ? 0 : prev + 1
      })
    }, 20)
    return () => clearInterval(interval)
  }, [scrolling])

  async function loadAll() {
    const { data: authData } = await supabase.auth.getUser()
    setCurrentUser(authData.user)

    const { data: prof } = await supabase.from('users').select('*').eq('id', userId).single()
    setProfile(prof)

    const { data: userListings } = await supabase
      .from('listings').select('*').eq('seller_id', userId).eq('status', 'active')
      .order('created_at', { ascending: false })
    setListings(userListings || [])

    const { count: followersCount } = await supabase
      .from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId)
    const { count: followingCount } = await supabase
      .from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId)

    if (authData.user) {
      const { data: followData } = await supabase
        .from('follows').select('id').eq('follower_id', authData.user.id).eq('following_id', userId).single()
      setIsFollowing(!!followData)
    }

    setStats({
      listings: userListings?.length || 0,
      followers: followersCount || 0,
      following: followingCount || 0,
      deals: 0
    })
    setLoading(false)
  }

  async function toggleFollow() {
    if (!currentUser) return
    if (isFollowing) {
      await supabase.from('follows').delete().eq('follower_id', currentUser.id).eq('following_id', userId)
      setIsFollowing(false)
      setStats(s => ({ ...s, followers: s.followers - 1 }))
    } else {
      await supabase.from('follows').insert({ follower_id: currentUser.id, following_id: userId })
      setIsFollowing(true)
      setStats(s => ({ ...s, followers: s.followers + 1 }))
    }
  }

  function formatPrice(p) { return new Intl.NumberFormat('en-ET').format(p) + ' ETB' }

  if (loading) return <div style={{ ...page, textAlign: 'center', paddingTop: '80px' }}><p style={{ color: colors.textSub }}>Loading profile...</p></div>
  if (!profile) return <div style={{ ...page, textAlign: 'center', paddingTop: '80px' }}><p style={{ color: colors.textSub }}>User not found</p></div>

  const isOwnProfile = currentUser?.id === userId
  const isPrivate = profile.is_private && !isOwnProfile && !isFollowing

  return (
    <div style={{ ...page, padding: 0, backgroundColor: colors.bg }}>

      {/* Photo lightbox */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhoto(null)}
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)',
            zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'fadeIn 0.2s ease', cursor: 'pointer'
          }}
        >
          <img src={selectedPhoto} alt="" style={{
            maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain',
            borderRadius: '16px', boxShadow: '0 0 100px rgba(201,168,76,0.3)'
          }} />
          <button onClick={() => setSelectedPhoto(null)} style={{
            position: 'absolute', top: '20px', right: '20px',
            background: 'rgba(255,255,255,0.1)', border: 'none',
            color: 'white', fontSize: '24px', cursor: 'pointer',
            borderRadius: '50%', width: '44px', height: '44px'
          }}>×</button>
        </div>
      )}

      {/* Cover / Hero */}
      <div style={{
        height: '220px', position: 'relative', overflow: 'hidden',
        background: `linear-gradient(135deg, #051F20, #0B2B26, #163B32, #235347)`
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(circle at 30% 50%, rgba(201,168,76,0.15), transparent 60%)'
        }} />
        {/* Decorative circles */}
        {[1, 2, 3].map(i => (
          <div key={i} style={{
            position: 'absolute',
            right: `${i * 8}%`, top: `${i * 15}%`,
            width: `${i * 80}px`, height: `${i * 80}px`,
            borderRadius: '50%', border: `1px solid rgba(201,168,76,${0.15 - i * 0.03})`,
            pointerEvents: 'none'
          }} />
        ))}
      </div>

      {/* Profile Card */}
      <div style={{ maxWidth: '950px', margin: '-80px auto 0', padding: '0 20px 40px', position: 'relative', zIndex: 1 }}>
        <div style={{
          backgroundColor: colors.card, borderRadius: '24px',
          padding: '30px', border: `1px solid ${colors.cardBorder}`,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '25px', flexWrap: 'wrap' }}>

            {/* Avatar */}
            <div
              onClick={() => profile.profile_photo && setSelectedPhoto(profile.profile_photo)}
              style={{
                width: '110px', height: '110px', borderRadius: '50%',
                border: `4px solid ${colors.gold}`,
                overflow: 'hidden', flexShrink: 0, cursor: profile.profile_photo ? 'pointer' : 'default',
                boxShadow: `0 0 30px rgba(201,168,76,0.4)`,
                transition: 'transform 0.3s, box-shadow 0.3s',
                marginTop: '-55px', backgroundColor: colors.accent,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '40px'
              }}
              onMouseOver={e => { if (profile.profile_photo) { e.currentTarget.style.transform = 'scale(1.05)'; e.currentTarget.style.boxShadow = `0 0 50px rgba(201,168,76,0.6)` } }}
              onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = `0 0 30px rgba(201,168,76,0.4)` }}
            >
              {profile.profile_photo
                ? <img src={profile.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : '👤'
              }
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '24px', fontWeight: '900', color: colors.text }}>
                  {profile.full_name}
                </h2>
                {profile.is_verified && (
                  <span style={{
                    backgroundColor: 'rgba(76,175,80,0.15)', color: '#4CAF50',
                    padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '700'
                  }}>✅ Verified</span>
                )}
                {profile.account_type === 'business' && (
                  <span style={{
                    backgroundColor: `${colors.gold}20`, color: colors.gold,
                    padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '700'
                  }}>🏢 Business</span>
                )}
              </div>
              {profile.bio && (
                <p style={{ color: colors.textSub, fontSize: '14px', marginTop: '8px', lineHeight: '1.6' }}>
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Actions */}
            {!isOwnProfile && (
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={toggleFollow} style={{
                  padding: '10px 24px', borderRadius: '12px',
                  border: `2px solid ${isFollowing ? colors.accent : colors.gold}`,
                  backgroundColor: isFollowing ? 'transparent' : colors.gold,
                  color: isFollowing ? colors.text : '#051F20',
                  cursor: 'pointer', fontWeight: '700', fontSize: '14px',
                  transition: 'all 0.2s'
                }}>
                  {isFollowing ? 'Following ✓' : '+ Follow'}
                </button>
                <Link to={`/chat/direct/${userId}`}>
                  <button style={{
                    padding: '10px 20px', borderRadius: '12px',
                    backgroundColor: colors.accent, color: colors.cream,
                    border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '14px'
                  }}>💬 Message</button>
                </Link>
              </div>
            )}
            {isOwnProfile && (
              <Link to="/dashboard">
                <button style={{
                  padding: '10px 20px', borderRadius: '12px',
                  backgroundColor: colors.accent, color: colors.cream,
                  border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '14px'
                }}>✏️ Edit Profile</button>
              </Link>
            )}
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: '30px', marginTop: '25px', paddingTop: '20px', borderTop: `1px solid ${colors.cardBorder}`, flexWrap: 'wrap' }}>
            {[
              { label: 'Listings', value: stats.listings },
              { label: 'Followers', value: stats.followers },
              { label: 'Following', value: stats.following },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '22px', fontWeight: '900', color: colors.gold }}>{s.value}</p>
                <p style={{ color: colors.textSub, fontSize: '13px' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Scrolling Portfolio Tags */}
        <div style={{
          marginTop: '20px', overflow: 'hidden',
          backgroundColor: colors.card, borderRadius: '16px',
          padding: '18px 0', border: `1px solid ${colors.cardBorder}`,
          cursor: 'pointer'
        }}
          onMouseEnter={() => setScrolling(false)}
          onMouseLeave={() => setScrolling(true)}
        >
          <div style={{
            display: 'flex', gap: '20px',
            transform: `translateX(-${scrollPos}px)`,
            transition: scrolling ? 'none' : 'transform 0.1s',
            whiteSpace: 'nowrap'
          }}>
            {[...PORTFOLIO_TAGS, ...PORTFOLIO_TAGS, ...PORTFOLIO_TAGS].map((tag, i) => (
              <div key={i} style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                padding: '8px 20px', borderRadius: '30px',
                backgroundColor: colors.accent + '40',
                border: `1px solid ${colors.accent}`,
                color: colors.gold, fontSize: '14px', fontWeight: '700',
                flexShrink: 0, transition: 'all 0.2s',
                cursor: 'default'
              }}
                onMouseOver={e => { e.currentTarget.style.backgroundColor = colors.accent; e.currentTarget.style.transform = 'scale(1.1)' }}
                onMouseOut={e => { e.currentTarget.style.backgroundColor = colors.accent + '40'; e.currentTarget.style.transform = 'scale(1)' }}
              >
                <span>✦</span> {tag}
              </div>
            ))}
          </div>
        </div>

        {/* Private account message */}
        {isPrivate ? (
          <div style={{
            backgroundColor: colors.card, borderRadius: '20px',
            padding: '60px', textAlign: 'center', marginTop: '20px',
            border: `1px solid ${colors.cardBorder}`
          }}>
            <p style={{ fontSize: '40px', marginBottom: '15px' }}>🔒</p>
            <p style={{ color: colors.text, fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>Private Account</p>
            <p style={{ color: colors.textSub }}>Follow this user to see their listings and activity</p>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '20px', backgroundColor: colors.card, padding: '6px', borderRadius: '14px', border: `1px solid ${colors.cardBorder}` }}>
              {['listings', 'photos', 'about'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} style={{
                  flex: 1, padding: '10px', borderRadius: '10px',
                  border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '700',
                  backgroundColor: activeTab === tab ? colors.accent : 'transparent',
                  color: activeTab === tab ? colors.cream : colors.textSub,
                  textTransform: 'capitalize', transition: 'all 0.2s'
                }}>
                  {tab === 'listings' ? '📦 Listings' : tab === 'photos' ? '📸 Photos' : 'ℹ️ About'}
                </button>
              ))}
            </div>

            {/* Listings Tab */}
            {activeTab === 'listings' && (
              <div className="fade-in" style={{ marginTop: '20px' }}>
                {listings.length === 0 ? (
                  <div style={{ backgroundColor: colors.card, borderRadius: '16px', padding: '50px', textAlign: 'center', border: `1px solid ${colors.cardBorder}` }}>
                    <p style={{ fontSize: '35px', marginBottom: '10px' }}>📭</p>
                    <p style={{ color: colors.textSub }}>No listings yet</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
                    {listings.map(listing => (
                      <Link key={listing.id} to={`/listing/${listing.id}`} style={{ textDecoration: 'none' }}>
                        <div className="card-hover" style={{
                          backgroundColor: colors.card, borderRadius: '14px',
                          overflow: 'hidden', border: `1px solid ${colors.cardBorder}`
                        }}>
                          {listing.photos?.length > 0
                            ? <img src={listing.photos[0]} alt="" style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
                            : <div style={{ width: '100%', height: '160px', backgroundColor: colors.accent + '40', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '35px' }}>📦</div>
                          }
                          <div style={{ padding: '14px' }}>
                            <p style={{ fontWeight: '700', color: colors.text, marginBottom: '6px', fontSize: '14px' }}>{listing.title}</p>
                            <p style={{ color: colors.gold, fontWeight: '700', fontSize: '15px' }}>{formatPrice(listing.price)}</p>
                            <p style={{ color: colors.textSub, fontSize: '12px', marginTop: '4px' }}>📍 {listing.location_city}</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Photos Tab */}
            {activeTab === 'photos' && (
              <div className="fade-in" style={{ marginTop: '20px' }}>
                {/* Profile photos */}
                <div style={{ backgroundColor: colors.card, borderRadius: '16px', padding: '20px', border: `1px solid ${colors.cardBorder}`, marginBottom: '15px' }}>
                  <h4 style={{ color: colors.gold, marginBottom: '15px' }}>Profile Pictures</h4>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    {[profile.profile_photo, ...(profile.profile_pictures || [])].filter(Boolean).map((photo, i) => (
                      <img key={i} src={photo} alt="" onClick={() => setSelectedPhoto(photo)}
                        style={{
                          width: '90px', height: '90px', objectFit: 'cover',
                          borderRadius: '12px', cursor: 'pointer',
                          border: `2px solid ${colors.cardBorder}`,
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.08)'; e.currentTarget.style.borderColor = colors.gold }}
                        onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.borderColor = colors.cardBorder }}
                      />
                    ))}
                    {[profile.profile_photo, ...(profile.profile_pictures || [])].filter(Boolean).length === 0 && (
                      <p style={{ color: colors.textSub, fontSize: '14px' }}>No photos yet</p>
                    )}
                  </div>
                </div>

                {/* Listing photos */}
                <div style={{ backgroundColor: colors.card, borderRadius: '16px', padding: '20px', border: `1px solid ${colors.cardBorder}` }}>
                  <h4 style={{ color: colors.gold, marginBottom: '15px' }}>Listing Photos</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' }}>
                    {listings.flatMap(l => l.photos || []).map((photo, i) => (
                      <img key={i} src={photo} alt="" onClick={() => setSelectedPhoto(photo)}
                        style={{
                          width: '100%', aspectRatio: '1', objectFit: 'cover',
                          borderRadius: '10px', cursor: 'pointer',
                          border: `2px solid ${colors.cardBorder}`,
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.05)'; e.currentTarget.style.borderColor = colors.gold }}
                        onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.borderColor = colors.cardBorder }}
                      />
                    ))}
                    {listings.flatMap(l => l.photos || []).length === 0 && (
                      <p style={{ color: colors.textSub, fontSize: '14px' }}>No listing photos yet</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* About Tab */}
            {activeTab === 'about' && (
              <div className="fade-in" style={{ marginTop: '20px' }}>
                <div style={{ backgroundColor: colors.card, borderRadius: '16px', padding: '25px', border: `1px solid ${colors.cardBorder}` }}>
                  <h4 style={{ color: colors.gold, marginBottom: '20px' }}>About {profile.full_name}</h4>
                  {[
                    { label: 'Account Type', value: profile.account_type, icon: '👤' },
                    { label: 'Member Since', value: new Date(profile.created_at).toLocaleDateString('en-ET', { year: 'numeric', month: 'long' }), icon: '📅' },
                    { label: 'Verification', value: profile.is_verified ? 'Verified ✅' : 'Not Verified', icon: '🔐' },
                    { label: 'Total Listings', value: stats.listings, icon: '📦' },
                    { label: 'Followers', value: stats.followers, icon: '👥' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '12px 0', borderBottom: `1px solid ${colors.cardBorder}` }}>
                      <span style={{ fontSize: '20px', width: '30px' }}>{item.icon}</span>
                      <span style={{ color: colors.textSub, fontSize: '14px', flex: 1 }}>{item.label}</span>
                      <span style={{ color: colors.text, fontWeight: '700', fontSize: '14px', textTransform: 'capitalize' }}>{item.value}</span>
                    </div>
                  ))}
                  {profile.bio && (
                    <div style={{ marginTop: '20px' }}>
                      <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '8px' }}>Bio</p>
                      <p style={{ color: colors.text, lineHeight: '1.7' }}>{profile.bio}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default UserProfile