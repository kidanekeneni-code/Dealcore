import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

function ListingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { colors } = useTheme()
  const [listing, setListing] = useState(null)
  const [seller, setSeller] = useState(null)
  const [currentPhoto, setCurrentPhoto] = useState(0)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [reportMsg, setReportMsg] = useState('')

  useEffect(() => {
    let isMounted = true

    async function fetchAll() {
      try {
        const { data: authData } = await supabase.auth.getUser()
        if (!isMounted) return
        setUser(authData?.user || null)

        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .eq('id', id)
          .single()

        if (error) throw error

        if (data && isMounted) {
          setListing(data)

          const { data: sellerData } = await supabase
            .from('users')
            .select('id, full_name, phone, email, is_verified, account_type, profile_photo, bio')
            .eq('id', data.seller_id)
            .single()
          
          if (isMounted) {
            setSeller(sellerData)
            await loadComments()
          }
        }
      } catch (err) {
        console.error('Error fetching listing details:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchAll()

    return () => {
      isMounted = false
    }
  }, [id])

  async function loadComments() {
    const { data, error } = await supabase
      .from('community_posts')
      .select('id, content, created_at, user_id, users(full_name, is_verified, profile_photo)')
      .eq('listing_id', id)
      .order('created_at', { ascending: false })

    if (!error) setComments(data || [])
    else console.error('Load comments error:', error)
  }

  async function submitComment(e) {
    e.preventDefault()
    if (!newComment.trim() || !user) return
    setSubmittingComment(true)

    const { error } = await supabase
      .from('community_posts')
      .insert({
        user_id: user.id,
        content: newComment.trim(),
        listing_id: id
      })

    if (!error) {
      setNewComment('')
      await loadComments()
    } else {
      console.error('Comment error:', error)
      alert('Failed to post comment: ' + error.message)
    }
    setSubmittingComment(false)
  }

  async function reportListing() {
    if (!user) return
    const reason = prompt('Reason for reporting (Fake, Scam, Inappropriate, Wrong category):')
    if (!reason) return
    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      reported_listing_id: id,
      reason
    })
    if (!error) setReportMsg('✅ Report submitted. Thank you!')
    else setReportMsg('❌ Failed: ' + error.message)
  }

  function formatPrice(price) {
    return new Intl.NumberFormat('en-ET').format(price || 0) + ' ETB'
  }

  function formatDate(date) {
    if (!date) return ''
    return new Date(date).toLocaleDateString('en-ET', {
      year: 'numeric', month: 'long', day: 'numeric'
    })
  }

  function timeAgo(date) {
    if (!date) return ''
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const card = {
    backgroundColor: colors.card,
    borderRadius: '16px',
    padding: '25px',
    border: `1px solid ${colors.cardBorder}`,
    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
    marginBottom: '16px'
  }

  const inp = {
    width: '100%', padding: '12px 15px',
    borderRadius: '10px', border: `1px solid ${colors.inputBorder}`,
    backgroundColor: colors.input, color: colors.text,
    fontSize: '15px', boxSizing: 'border-box',
    fontFamily: 'inherit', outline: 'none',
    resize: 'vertical', minHeight: '85px'
  }

  if (loading) return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '40px', marginBottom: '15px' }}>⏳</p>
        <p style={{ color: colors.textSub }}>Loading listing...</p>
      </div>
    </div>
  )

  if (!listing) return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '40px', marginBottom: '15px' }}>❌</p>
        <p style={{ color: colors.text, fontSize: '18px' }}>Listing not found</p>
        <Link to="/explore">
          <button style={{ marginTop: '15px', padding: '12px 24px', backgroundColor: colors.accent, color: colors.cream, border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Back to Explore
          </button>
        </Link>
      </div>
    </div>
  )

  return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', color: colors.text }}>
      <div style={{ maxWidth: '1050px', margin: '0 auto', padding: '30px 20px' }}>

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          style={{
            background: 'none', border: `1px solid ${colors.cardBorder}`,
            color: colors.textSub, padding: '8px 16px', borderRadius: '10px',
            cursor: 'pointer', fontSize: '14px', marginBottom: '20px',
            display: 'flex', alignItems: 'center', gap: '6px',
            transition: 'all 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.borderColor = colors.gold}
          onMouseOut={e => e.currentTarget.style.borderColor = colors.cardBorder}
        >
          ← Back
        </button>

        <h1 style={{ fontSize: '26px', fontWeight: '900', color: colors.text, marginBottom: '20px', lineHeight: '1.3' }}>
          {listing.title}
        </h1>

        {/* Photos / Videos */}
        {listing.photos?.length > 0 || listing.videos?.length > 0 ? (
          <div style={{ borderRadius: '16px', overflow: 'hidden', marginBottom: '25px', backgroundColor: colors.card }}>
            {/* Main media */}
            {listing.videos?.length > 0 && currentPhoto >= (listing.photos?.length || 0) ? (
              <video
                controls autoPlay
                style={{ width: '100%', maxHeight: '480px', objectFit: 'contain', backgroundColor: '#000' }}
              >
                <source src={listing.videos[currentPhoto - (listing.photos?.length || 0)]} />
                Your browser does not support video.
              </video>
            ) : (
              <img
                src={listing.photos?.[currentPhoto]}
                alt={listing.title}
                style={{ width: '100%', maxHeight: '480px', objectFit: 'cover', display: 'block' }}
              />
            )}

            {/* Thumbnails */}
            {(listing.photos?.length > 1 || listing.videos?.length > 0) && (
              <div style={{ display: 'flex', gap: '8px', padding: '12px', flexWrap: 'wrap', backgroundColor: colors.card }}>
                {listing.photos?.map((photo, index) => (
                  <img
                    key={index}
                    src={photo}
                    alt=""
                    onClick={() => setCurrentPhoto(index)}
                    style={{
                      width: '70px', height: '70px', objectFit: 'cover',
                      borderRadius: '8px', cursor: 'pointer',
                      border: currentPhoto === index ? `3px solid ${colors.gold}` : `2px solid ${colors.cardBorder}`,
                      transition: 'all 0.2s',
                      boxShadow: currentPhoto === index ? `0 0 10px ${colors.gold}60` : 'none'
                    }}
                  />
                ))}
                {listing.videos?.map((video, index) => (
                  <div
                    key={`v${index}`}
                    onClick={() => setCurrentPhoto((listing.photos?.length || 0) + index)}
                    style={{
                      width: '70px', height: '70px', borderRadius: '8px', cursor: 'pointer',
                      backgroundColor: colors.accent,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '24px',
                      border: currentPhoto === (listing.photos?.length || 0) + index
                        ? `3px solid ${colors.gold}` : `2px solid ${colors.cardBorder}`,
                      transition: 'all 0.2s'
                    }}
                  >
                    🎬
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{
            borderRadius: '16px', height: '320px', marginBottom: '25px',
            backgroundColor: colors.card, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '70px', border: `1px solid ${colors.cardBorder}`
          }}>
            📦
          </div>
        )}

        {/* Main Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '20px',
          alignItems: 'start'
        }}>

          {/* LEFT COLUMN */}
          <div>

            {/* Price & Details Card */}
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '15px' }}>
                <div>
                  <p style={{ fontSize: '32px', fontWeight: '900', color: colors.gold, lineHeight: 1, marginBottom: '6px' }}>
                    {formatPrice(listing.price)}
                    {listing.price_type === 'negotiable' && (
                      <span style={{ fontSize: '15px', color: 'orange', marginLeft: '12px', fontWeight: '600' }}>
                        Negotiable
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={reportListing}
                  style={{
                    padding: '6px 14px', backgroundColor: 'rgba(231,76,60,0.1)',
                    color: '#ff6b6b', border: '1px solid rgba(231,76,60,0.3)',
                    borderRadius: '8px', cursor: 'pointer', fontSize: '13px'
                  }}
                >
                  ⚠️ Report
                </button>
              </div>

              {reportMsg && (
                <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '12px' }}>{reportMsg}</p>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                {[listing.category, listing.subcategory].filter(Boolean).map(tag => (
                  <span key={tag} style={{
                    padding: '5px 14px', borderRadius: '20px',
                    backgroundColor: colors.accent + '40',
                    color: colors.green, fontSize: '13px', fontWeight: '700',
                    border: `1px solid ${colors.accent}`
                  }}>{tag}</span>
                ))}
                {listing.price_type === 'negotiable' && (
                  <span style={{
                    padding: '5px 14px', borderRadius: '20px',
                    backgroundColor: 'rgba(201,168,76,0.15)',
                    color: colors.gold, fontSize: '13px', fontWeight: '700',
                    border: `1px solid ${colors.gold}40`
                  }}>Negotiable</span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <p style={{ color: colors.textSub, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📍</span>
                  {listing.location_city}{listing.location_region ? `, ${listing.location_region}` : ''}
                </p>
                <p style={{ color: colors.textSub, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📅</span>
                  Posted {formatDate(listing.created_at)}
                </p>
                {listing.latitude && listing.longitude && (
                  <p style={{ color: '#4CAF50', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📌</span>
                    Exact GPS location available
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div style={card}>
              <h3 style={{ color: colors.text, marginBottom: '15px', fontSize: '17px', fontWeight: '700' }}>
                📝 Description
              </h3>
              <p style={{ color: colors.textSub, lineHeight: '1.8', whiteSpace: 'pre-wrap', fontSize: '15px' }}>
                {listing.description}
              </p>
            </div>

            {/* Google Maps Section */}
            {listing.latitude && listing.longitude && (
              <div style={card}>
                <h3 style={{ color: colors.gold, marginBottom: '6px', fontSize: '17px', fontWeight: '700' }}>
                  🗺️ Property Location
                </h3>
                <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '15px' }}>
                  Exact location provided by seller. Click below to get directions.
                </p>

                {/* Google Maps Embed */}
                <div style={{
                  borderRadius: '12px', overflow: 'hidden',
                  border: `2px solid ${colors.accent}`,
                  marginBottom: '14px',
                  boxShadow: `0 4px 20px rgba(0,0,0,0.2)`
                }}>
                  <iframe
                    title="Property Location on Google Maps"
                    width="100%"
                    height="300"
                    style={{ border: 0, display: 'block' }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://maps.google.com/maps?q=${listing.latitude},${listing.longitude}&z=16&output=embed&hl=en`}
                  />
                </div>

                {/* Coordinates display */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', flexWrap: 'wrap', gap: '10px',
                  padding: '12px 15px', borderRadius: '10px',
                  backgroundColor: colors.accent + '20',
                  border: `1px solid ${colors.accent}`,
                  marginBottom: '12px'
                }}>
                  <div>
                    <p style={{ color: colors.textSub, fontSize: '12px', marginBottom: '2px' }}>GPS Coordinates</p>
                    <p style={{ color: colors.text, fontSize: '14px', fontWeight: '700' }}>
                      {Number(listing.latitude).toFixed(6)}, {Number(listing.longitude).toFixed(6)}
                    </p>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(`${listing.latitude},${listing.longitude}`).then(() => alert('Coordinates copied!'))}
                    style={{
                      padding: '7px 14px', backgroundColor: colors.accent,
                      color: colors.cream, border: 'none',
                      borderRadius: '8px', cursor: 'pointer', fontSize: '13px'
                    }}
                  >
                    📋 Copy
                  </button>
                </div>

                {/* Direction Buttons */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${listing.latitude},${listing.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, textDecoration: 'none' }}
                  >
                    <button style={{
                      width: '100%', padding: '13px',
                      background: `linear-gradient(135deg, #163B32, #235347)`,
                      color: '#DAF1DE', border: `1px solid ${colors.accent}`,
                      borderRadius: '10px', cursor: 'pointer',
                      fontWeight: '700', fontSize: '14px',
                      display: 'flex', alignItems: 'center',
                      justifyContent: 'center', gap: '8px',
                      transition: 'all 0.2s',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                    }}
                      onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                      onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      🗺️ Get Directions (Google Maps)
                    </button>
                  </a>

                  <a
                    href={`https://maps.apple.com/?daddr=${listing.latitude},${listing.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ textDecoration: 'none' }}
                  >
                    <button style={{
                      padding: '13px 18px',
                      backgroundColor: colors.card,
                      color: colors.text,
                      border: `1px solid ${colors.cardBorder}`,
                      borderRadius: '10px', cursor: 'pointer',
                      fontSize: '14px', fontWeight: '700',
                      display: 'flex', alignItems: 'center', gap: '6px',
                      transition: 'all 0.2s'
                    }}
                      onMouseOver={e => e.currentTarget.style.borderColor = colors.gold}
                      onMouseOut={e => e.currentTarget.style.borderColor = colors.cardBorder}
                    >
                      🍎 Apple Maps
                    </button>
                  </a>
                </div>
              </div>
            )}

            {/* Comments Section */}
            <div style={card}>
              <h3 style={{ color: colors.text, marginBottom: '20px', fontSize: '17px', fontWeight: '700' }}>
                💬 Comments ({comments.length})
              </h3>

              {user ? (
                <form onSubmit={submitComment} style={{ marginBottom: '25px' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '50%',
                      backgroundColor: colors.accent, flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '18px', border: `2px solid ${colors.gold}`
                    }}>👤</div>
                    <div style={{ flex: 1 }}>
                      <textarea
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        placeholder="Write a comment..."
                        style={inp}
                      />
                      <button
                        type="submit"
                        disabled={submittingComment || !newComment.trim()}
                        style={{
                          marginTop: '10px', padding: '10px 22px',
                          background: submittingComment || !newComment.trim()
                            ? colors.cardBorder
                            : `linear-gradient(135deg, ${colors.accent}, ${colors.green})`,
                          color: colors.cream, border: 'none',
                          borderRadius: '10px', cursor: submittingComment || !newComment.trim() ? 'not-allowed' : 'pointer',
                          fontWeight: '700', fontSize: '14px',
                          transition: 'all 0.2s'
                        }}
                      >
                        {submittingComment ? '⏳ Posting...' : '💬 Post Comment'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div style={{
                  padding: '15px', borderRadius: '10px', marginBottom: '20px',
                  backgroundColor: colors.accent + '20', border: `1px solid ${colors.accent}`,
                  textAlign: 'center'
                }}>
                  <p style={{ color: colors.textSub, fontSize: '14px' }}>
                    <Link to="/" style={{ color: colors.gold, fontWeight: '700' }}>Login</Link> to leave a comment
                  </p>
                </div>
              )}

              {/* Comments List */}
              {comments.length === 0 ? (
                <div style={{ textMedium: 'center', padding: '30px', color: colors.textSub }}>
                  <p style={{ fontSize: '30px', marginBottom: '8px', textAlign: 'center' }}>💬</p>
                  <p style={{ textAlign: 'center' }}>No comments yet. Be the first!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {comments.map(comment => (
                    <div key={comment.id} style={{
                      display: 'flex', gap: '12px',
                      padding: '15px', borderRadius: '12px',
                      backgroundColor: colors.cardBorder + '40',
                      border: `1px solid ${colors.cardBorder}`,
                      transition: 'background 0.2s'
                    }}>
                      <div
                        onClick={() => navigate(`/profile/${comment.user_id}`)}
                        style={{
                          width: '40px', height: '40px', borderRadius: '50%',
                          backgroundColor: colors.accent, flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '18px', overflow: 'hidden', cursor: 'pointer',
                          border: `2px solid ${colors.gold}`,
                          transition: 'transform 0.2s'
                        }}
                        onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        {comment.users?.profile_photo
                          ? <img src={comment.users.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : '👤'
                        }
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span
                            onClick={() => navigate(`/profile/${comment.user_id}`)}
                            style={{ fontWeight: '700', fontSize: '14px', color: colors.text, cursor: 'pointer' }}
                            onMouseOver={e => e.currentTarget.style.color = colors.gold}
                            onMouseOut={e => e.currentTarget.style.color = colors.text}
                          >
                            {comment.users?.full_name || 'User'}
                            {comment.users?.is_verified && (
                              <span style={{ color: '#4CAF50', fontSize: '12px', marginLeft: '6px' }}>✅</span>
                            )}
                          </span>
                          <span style={{ color: colors.textSub, fontSize: '12px' }}>
                            {timeAgo(comment.created_at)}
                          </span>
                        </div>
                        <p style={{ color: colors.textSub, lineHeight: '1.6', fontSize: '14px' }}>
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div>

            {/* Seller Card */}
            <div style={card}>
              <h3 style={{ color: colors.text, marginBottom: '18px', fontSize: '17px', fontWeight: '700' }}>
                👤 Seller Information
              </h3>
              {seller && (
                <>
                  {/* Seller Avatar */}
                  <div
                    onClick={() => navigate(`/profile/${seller.id}`)}
                    style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px', cursor: 'pointer' }}
                  >
                    <div style={{
                      width: '60px', height: '60px', borderRadius: '50%',
                      backgroundColor: colors.accent, overflow: 'hidden',
                      border: `3px solid ${colors.gold}`, flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '24px', transition: 'transform 0.2s',
                      boxShadow: `0 0 15px ${colors.gold}40`
                    }}
                      onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      {seller.profile_photo
                        ? <img src={seller.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : '👤'
                      }
                    </div>
                    <div>
                      <p style={{ fontWeight: '800', fontSize: '16px', color: colors.text }}>
                        {seller.full_name}
                      </p>
                      {seller.is_verified && (
                        <span style={{
                          display: 'inline-block', fontSize: '12px', color: '#4CAF50',
                          backgroundColor: 'rgba(76,175,80,0.15)',
                          padding: '2px 10px', borderRadius: '10px', marginTop: '3px'
                        }}>✅ Verified</span>
                      )}
                    </div>
                  </div>

                  {/* Seller Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${colors.cardBorder}` }}>
                      <span style={{ color: colors.textSub, fontSize: '13px' }}>Account Type</span>
                      <span style={{ color: colors.text, fontSize: '13px', fontWeight: '700', textTransform: 'capitalize' }}>{seller.account_type}</span>
                    </div>
                    {seller.email && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${colors.cardBorder}` }}>
                        <span style={{ color: colors.textSub, fontSize: '13px' }}>✉️ Email</span>
                        <span style={{ color: colors.gold, fontSize: '13px', fontWeight: '600' }}>{seller.email}</span>
                      </div>
                    )}
                    {seller.phone && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${colors.cardBorder}` }}>
                        <span style={{ color: colors.textSub, fontSize: '13px' }}>📞 Phone</span>
                        <span style={{ color: colors.text, fontSize: '13px', fontWeight: '700' }}>{seller.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  {user && user.id !== listing.seller_id && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <Link to={`/chat/${listing.id}/${listing.seller_id}`} style={{ textDecoration: 'none' }}>
                        <button style={{
                          width: '100%', padding: '13px',
                          background: `linear-gradient(135deg, ${colors.accent}, ${colors.green})`,
                          color: colors.cream, border: 'none',
                          borderRadius: '10px', cursor: 'pointer',
                          fontWeight: '700', fontSize: '15px',
                          display: 'flex', alignItems: 'center',
                          justifyContent: 'center', gap: '8px',
                          transition: 'all 0.2s',
                          boxShadow: `0 4px 15px ${colors.accent}60`
                        }}
                          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                          💬 Chat with Seller
                        </button>
                      </Link>

                      {seller.phone && (
                        <a href={`tel:${seller.phone}`} style={{ textDecoration: 'none' }}>
                          <button style={{
                            width: '100%', padding: '13px',
                            backgroundColor: colors.card,
                            color: colors.text,
                            border: `1px solid ${colors.cardBorder}`,
                            borderRadius: '10px', cursor: 'pointer',
                            fontWeight: '700', fontSize: '15px',
                            display: 'flex', alignItems: 'center',
                            justifyContent: 'center', gap: '8px',
                            transition: 'all 0.2s'
                          }}
                            onMouseOver={e => e.currentTarget.style.borderColor = colors.gold}
                            onMouseOut={e => e.currentTarget.style.borderColor = colors.cardBorder}
                          >
                            📞 Call Seller
                          </button>
                        </a>
                      )}

                      <button
                        onClick={() => navigate(`/profile/${seller.id}`)}
                        style={{
                          width: '100%', padding: '11px',
                          backgroundColor: 'transparent',
                          color: colors.gold,
                          border: `1px solid ${colors.gold}50`,
                          borderRadius: '10px', cursor: 'pointer',
                          fontWeight: '700', fontSize: '14px',
                          transition: 'all 0.2s'
                        }}
                        onMouseOver={e => { e.currentTarget.style.backgroundColor = colors.gold + '15' }}
                        onMouseOut={e => { e.currentTarget.style.backgroundColor = 'transparent' }}
                      >
                        👁️ View Seller Profile
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Safety Tips */}
            <div style={card}>
              <h4 style={{ color: colors.gold, marginBottom: '12px', fontSize: '15px', fontWeight: '700' }}>
                ⚠️ Safety Tips
              </h4>
              <ul style={{ paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  'Meet in a public place',
                  'Inspect before paying',
                  'Never pay in advance',
                  'Verify seller identity',
                  'Report suspicious listings'
                ].map((tip, i) => (
                  <li key={i} style={{ color: colors.textSub, fontSize: '13px', lineHeight: '1.5' }}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default ListingDetail