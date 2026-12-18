import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'
import { supabase } from '../supabase'
import { useTheme } from '../context/ThemeContext'
import logo from '../assets/logo.png'

function Navbar() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [showProfile, setShowProfile] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [unreadChats, setUnreadChats] = useState(0)
  const [unreadNotifs, setUnreadNotifs] = useState(0)
  const [unreadMatches, setUnreadMatches] = useState(0)
  const [notifications, setNotifications] = useState([])
  const { isDark, setIsDark, colors } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const dropdownRef = useRef(null)
  const notifRef = useRef(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setUser(data.user)
        loadProfile(data.user.id)
        loadBadges(data.user.id)
      }
    })
    supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setUser(session.user)
        loadProfile(session.user.id)
        loadBadges(session.user.id)
      } else {
        setUser(null)
        setProfile(null)
      }
    })

    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowProfile(false)
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function loadProfile(userId) {
    const { data } = await supabase.from('users').select('*').eq('id', userId).single()
    setProfile(data)
  }

  async function loadBadges(userId) {
    // Unread chats
    const { count: chatCount } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('receiver_id', userId)
      .eq('is_read', false)
    setUnreadChats(chatCount || 0)

    // Unread notifications
    const { data: notifData, count: notifCount } = await supabase
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(10)
    setUnreadNotifs(notifCount || 0)
    setNotifications(notifData || [])

    // New matches
    const { count: matchCount } = await supabase
      .from('matches')
      .select('*', { count: 'exact', head: true })
      .eq('buyer_id', userId)
      .eq('is_notified', false)
    setUnreadMatches(matchCount || 0)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  function isActive(path) {
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  if (!user) return null

  const navItems = [
    { path: '/explore', icon: '🔍', label: 'Explore', badge: 0 },
    { path: '/create-listing', icon: '➕', label: 'Post', badge: 0 },
    { path: '/my-matches', icon: '🎯', label: 'Matching', badge: unreadMatches },
    { path: '/chats', icon: '💬', label: 'Chats', badge: unreadChats },
     { path: '/market', icon: '📊', label: 'Market', badge: 0 },
  ]

  return (
    <nav style={{
      backgroundColor: colors.navbar + 'f0',
      backdropFilter: 'blur(10px)',
      padding: '0 30px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      height: '65px',
      position: 'sticky', top: 0, zIndex: 100,
      boxShadow: `0 2px 20px rgba(0,0,0,0.4)`,
      borderBottom: `1px solid ${colors.accent}40`
    }}>

      {/* Logo */}
      <Link to="/explore" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
        <img src={logo} alt="DealCore"
          style={{ height: '40px', width: '40px', objectFit: 'contain', borderRadius: '8px' }}
          onError={e => { e.target.style.display = 'none' }}
        />
        <span style={{
          color: colors.cream, fontSize: '20px',
          fontWeight: '800', fontFamily: 'Playfair Display, serif',
          letterSpacing: '0.5px'
        }}>
          Deal<span style={{ color: colors.gold }}>Core</span>
        </span>
      </Link>

      {/* Center Nav with animated indicator */}
      <div style={{ display: 'flex', gap: '5px', alignItems: 'center', position: 'relative' }}>
        {navItems.map(item => {
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: '2px',
                padding: '8px 18px',
                borderRadius: '12px',
                textDecoration: 'none',
                position: 'relative',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundColor: active ? colors.accent + '60' : 'transparent',
              }}
            >
              {/* Golden ball indicator */}
              {active && (
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '8px', height: '8px',
                  borderRadius: '50%',
                  backgroundColor: colors.gold,
                  boxShadow: `0 0 8px ${colors.gold}`,
                  animation: 'pulse 2s infinite'
                }} />
              )}

              {/* Badge */}
              {item.badge > 0 && (
                <div style={{
                  position: 'absolute', top: '2px', right: '8px',
                  backgroundColor: colors.gold,
                  color: '#051F20', borderRadius: '50%',
                  width: '18px', height: '18px',
                  fontSize: '11px', fontWeight: '800',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 0 8px ${colors.gold}80`,
                  animation: 'pulse 2s infinite'
                }}>{item.badge > 9 ? '9+' : item.badge}</div>
              )}

              <span style={{
                fontSize: active ? '22px' : '20px',
                transition: 'font-size 0.3s ease',
                filter: active ? 'drop-shadow(0 0 4px rgba(201,168,76,0.6))' : 'none'
              }}>{item.icon}</span>

              <span style={{
                fontSize: '11px', fontWeight: active ? '700' : '500',
                color: active ? colors.gold : colors.cream,
                transition: 'all 0.3s ease'
              }}>{item.label}</span>

              {/* Active underline */}
              <div style={{
                position: 'absolute', bottom: '2px',
                left: active ? '20%' : '50%',
                width: active ? '60%' : '0%',
                height: '2px',
                backgroundColor: colors.gold,
                borderRadius: '2px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: active ? `0 0 6px ${colors.gold}` : 'none'
              }} />
            </Link>
          )
        })}

        {/* Notifications */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setShowNotifs(!showNotifs); setShowProfile(false) }}
            style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '2px',
              padding: '8px 18px', borderRadius: '12px',
              background: 'none', border: 'none', cursor: 'pointer',
              position: 'relative',
              backgroundColor: showNotifs ? colors.accent + '60' : 'transparent',
              transition: 'all 0.3s ease'
            }}
          >
            {unreadNotifs > 0 && (
              <div style={{
                position: 'absolute', top: '2px', right: '8px',
                backgroundColor: colors.gold, color: '#051F20',
                borderRadius: '50%', width: '18px', height: '18px',
                fontSize: '11px', fontWeight: '800',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 8px ${colors.gold}80`,
                animation: 'pulse 2s infinite'
              }}>{unreadNotifs > 9 ? '9+' : unreadNotifs}</div>
            )}
            <span style={{ fontSize: '20px' }}>🔔</span>
            <span style={{ fontSize: '11px', color: colors.cream, fontWeight: '500' }}>Alerts</span>
          </button>

          {showNotifs && (
            <div className="slide-up" style={{
              position: 'absolute', top: '75px', right: '-80px',
              backgroundColor: colors.card,
              borderRadius: '16px', padding: '12px',
              width: '300px', maxHeight: '400px', overflowY: 'auto',
              boxShadow: '0 15px 50px rgba(0,0,0,0.5)',
              border: `1px solid ${colors.accent}`,
              zIndex: 200
            }}>
              <p style={{ fontWeight: '700', color: colors.text, padding: '8px 10px', marginBottom: '8px', fontSize: '15px' }}>
                🔔 Notifications
              </p>
              {notifications.length === 0 ? (
                <p style={{ color: colors.textSub, fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                  No new notifications
                </p>
              ) : notifications.map(n => (
                <div key={n.id} style={{
                  padding: '10px 12px', borderRadius: '10px',
                  backgroundColor: colors.accent + '30',
                  marginBottom: '6px', fontSize: '14px', color: colors.text,
                  borderLeft: `3px solid ${colors.gold}`
                }}>
                  {n.content}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Theme + Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          onClick={() => setIsDark(!isDark)}
          style={{
            background: 'none',
            border: `1px solid ${colors.accent}`,
            borderRadius: '20px', padding: '6px 12px',
            cursor: 'pointer', color: colors.cream,
            fontSize: '16px', transition: 'all 0.2s'
          }}
        >{isDark ? '☀️' : '🌙'}</button>

        {/* Profile */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setShowProfile(!showProfile); setShowNotifs(false) }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '4px', borderRadius: '20px',
              transition: 'all 0.2s'
            }}
          >
            <div style={{
              width: '38px', height: '38px', borderRadius: '50%',
              backgroundColor: colors.accent,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '18px', overflow: 'hidden',
              border: `2px solid ${showProfile ? colors.gold : colors.accent}`,
              transition: 'border-color 0.3s, transform 0.3s',
              transform: showProfile ? 'scale(1.1)' : 'scale(1)'
            }}>
              {profile?.profile_photo
                ? <img src={profile.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span>👤</span>
              }
            </div>
          </button>

          {showProfile && (
            <div className="slide-up" style={{
              position: 'absolute', top: '52px', right: 0,
              backgroundColor: colors.card,
              borderRadius: '18px', padding: '8px',
              width: '240px',
              boxShadow: '0 15px 50px rgba(0,0,0,0.5)',
              border: `1px solid ${colors.accent}`,
              zIndex: 200
            }}>
              {/* Profile header */}
              <div style={{
                padding: '15px', textAlign: 'center',
                borderBottom: `1px solid ${colors.accent}40`,
                marginBottom: '8px'
              }}>
                <div style={{
                  width: '56px', height: '56px', borderRadius: '50%',
                  margin: '0 auto 10px',
                  backgroundColor: colors.accent,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '26px', overflow: 'hidden',
                  border: `2px solid ${colors.gold}`
                }}>
                  {profile?.profile_photo
                    ? <img src={profile.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span>👤</span>
                  }
                </div>
                <p style={{ color: colors.text, fontWeight: '700', fontSize: '15px' }}>
                  {profile?.full_name || 'User'}
                </p>
                <p style={{ color: colors.textSub, fontSize: '12px', marginTop: '2px' }}>
                  {profile?.email}
                </p>
                {profile?.is_verified && (
                  <span style={{
                    display: 'inline-block', marginTop: '6px',
                    fontSize: '12px', color: '#4CAF50',
                    backgroundColor: 'rgba(76,175,80,0.15)',
                    padding: '2px 10px', borderRadius: '10px'
                  }}>✅ Verified</span>
                )}
              </div>

              {[
                { icon: '👤', label: 'My Profile', path: '/dashboard' },
                { icon: '🔔', label: 'My Preferences', path: '/buyer-preferences' },
                { icon: '✅', label: 'Verification', path: '/verification' },
                { icon: '⚙️', label: 'Settings', path: '/settings' }
              ].map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setShowProfile(false)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '10px 14px', borderRadius: '10px',
                    color: colors.text, textDecoration: 'none',
                    fontSize: '14px', transition: 'background 0.2s'
                  }}
                  onMouseOver={e => e.currentTarget.style.backgroundColor = colors.accent + '50'}
                  onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <span style={{ fontSize: '18px' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}

              <div style={{ borderTop: `1px solid ${colors.accent}40`, marginTop: '8px', paddingTop: '8px' }}>
                <button
                  onClick={handleLogout}
                  style={{
                    width: '100%', padding: '10px 14px',
                    backgroundColor: 'rgba(231,76,60,0.1)',
                    color: '#ff6b6b', border: 'none',
                    borderRadius: '10px', cursor: 'pointer',
                    fontSize: '14px', textAlign: 'left',
                    display: 'flex', alignItems: 'center', gap: '12px',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(231,76,60,0.2)'}
                  onMouseOut={e => e.currentTarget.style.backgroundColor = 'rgba(231,76,60,0.1)'}
                >
                  <span style={{ fontSize: '18px' }}>🚪</span>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar