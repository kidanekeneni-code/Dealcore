import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { Link, useNavigate } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

function MyMatches() {
  const navigate = useNavigate()
  const { page, card, colors, title, subtitle } = usePageStyles()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) { navigate('/'); return }
      setUser(authData.user)

      const { data } = await supabase
        .from('matches')
        .select('*, listings(*)')
        .eq('buyer_id', authData.user.id)
        .order('match_score', { ascending: false })

      // Mark as notified
      await supabase.from('matches')
        .update({ is_notified: true })
        .eq('buyer_id', authData.user.id)
        .eq('is_notified', false)

      setMatches(data || [])
      setLoading(false)
    }
    load()
  }, [])

  function formatPrice(p) {
    return new Intl.NumberFormat('en-ET').format(p) + ' ETB'
  }

  function scoreColor(s) {
    if (s >= 80) return { bg: 'rgba(76,175,80,0.2)', text: '#4CAF50' }
    if (s >= 60) return { bg: 'rgba(201,168,76,0.2)', text: '#C9A84C' }
    return { bg: 'rgba(231,76,60,0.2)', text: '#ff6b6b' }
  }

  if (loading) return (
    <div style={{ ...page, textAlign: 'center', paddingTop: '80px' }}>
      <p style={{ color: colors.textSub }}>Loading matches...</p>
    </div>
  )

  return (
    <div style={page}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <h2 style={title}>🎯 My AI Matches</h2>
        <p style={subtitle}>Listings the AI found matching your preferences</p>

        {matches.length === 0 ? (
          <div style={{ ...card, textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '50px', marginBottom: '15px' }}>🤖</p>
            <p style={{ fontSize: '18px', color: colors.text, marginBottom: '10px', fontWeight: '600' }}>No matches yet</p>
            <p style={{ color: colors.textSub, marginBottom: '25px' }}>Set your preferences and AI will find matches!</p>
            <Link to="/buyer-preferences">
              <button style={{
                padding: '12px 24px', backgroundColor: colors.accent,
                color: colors.cream, border: 'none', borderRadius: '10px',
                cursor: 'pointer', fontWeight: '700'
              }}>Set Preferences</button>
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '18px' }}>
            {matches.map(match => {
              const sc = scoreColor(match.match_score)
              return (
                <Link key={match.id} to={`/listing/${match.listing_id}`} style={{ textDecoration: 'none' }}>
                  <div className="card-hover" style={{
                    backgroundColor: colors.card, borderRadius: '14px',
                    overflow: 'hidden', border: `1px solid ${colors.cardBorder}`,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
                  }}>
                    {match.listings?.photos?.length > 0 ? (
                      <img src={match.listings.photos[0]} alt=""
                        style={{ width: '100%', height: '170px', objectFit: 'cover' }} />
                    ) : (
                      <div style={{
                        width: '100%', height: '170px',
                        backgroundColor: colors.accent + '40',
                        display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '45px'
                      }}>📦</div>
                    )}
                    <div style={{ padding: '15px' }}>
                      <div style={{
                        display: 'inline-block', padding: '4px 12px',
                        borderRadius: '20px', fontSize: '13px', fontWeight: '700',
                        backgroundColor: sc.bg, color: sc.text, marginBottom: '10px'
                      }}>🤖 {match.match_score}% Match</div>
                      <p style={{ fontWeight: '700', fontSize: '15px', color: colors.text, marginBottom: '6px' }}>
                        {match.listings?.title}
                      </p>
                      <p style={{ color: colors.gold, fontWeight: '700', fontSize: '16px' }}>
                        {match.listings?.price ? formatPrice(match.listings.price) : ''}
                      </p>
                      <p style={{ color: colors.textSub, fontSize: '13px', marginTop: '4px' }}>
                        📍 {match.listings?.location_city}
                      </p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default MyMatches