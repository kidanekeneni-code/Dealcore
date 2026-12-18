import { useEffect, useState, useRef } from 'react'
import { supabase } from '../supabase'
import { useNavigate, Link } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

function Dashboard() {
  const navigate = useNavigate()
  const { page, card, colors } = usePageStyles()
  const [profile, setProfile] = useState(null)
  const [myListings, setMyListings] = useState([])
  const [myMatches, setMyMatches] = useState([])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: '', phone: '', bio: '', is_private: false })
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) { navigate('/'); return }

      const { data: prof } = await supabase.from('users').select('*').eq('id', authData.user.id).single()
      setProfile(prof)
      setForm({ full_name: prof?.full_name || '', phone: prof?.phone || '', bio: prof?.bio || '', is_private: prof?.is_private || false })

      const { data: listings } = await supabase.from('listings').select('*').eq('seller_id', authData.user.id).order('created_at', { ascending: false })
      setMyListings(listings || [])

      const { data: matches } = await supabase.from('matches').select('*, listings(title, price)').eq('buyer_id', authData.user.id).order('match_score', { ascending: false }).limit(5)
      setMyMatches(matches || [])
    }
    load()
  }, [])

  async function uploadProfilePhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingPhoto(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
      const res = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body: fd })
      const data = await res.json()
      await supabase.from('users').update({ profile_photo: data.secure_url }).eq('id', profile.id)
      setProfile(prev => ({ ...prev, profile_photo: data.secure_url }))
      setMsg('✅ Profile photo updated!')
    } catch { setMsg('❌ Upload failed') }
    finally { setUploadingPhoto(false) }
  }

  async function saveProfile(e) {
    e.preventDefault()
    setSaving(true)
    const { error } = await supabase.from('users').update(form).eq('id', profile.id)
    if (!error) { setProfile(prev => ({ ...prev, ...form })); setEditing(false); setMsg('✅ Profile saved!') }
    else setMsg('❌ ' + error.message)
    setSaving(false)
  }

  function formatPrice(p) { return new Intl.NumberFormat('en-ET').format(p) + ' ETB' }

  if (!profile) return <div style={{ ...page, textAlign: 'center', paddingTop: '80px' }}><p>Loading...</p></div>

  const inp = {
    width: '100%', padding: '12px 15px', marginBottom: '14px',
    borderRadius: '10px', border: `1px solid ${colors.inputBorder}`,
    backgroundColor: colors.input, color: colors.text,
    fontSize: '15px', boxSizing: 'border-box', fontFamily: 'inherit'
  }

  return (
    <div style={{ ...page, backgroundColor: colors.bg }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        <h2 style={{ fontSize: '26px', fontWeight: '900', color: colors.text, marginBottom: '25px' }}>
          My <span style={{ color: colors.gold }}>Dashboard</span>
        </h2>

        {msg && (
          <div style={{
            padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '14px',
            backgroundColor: msg.includes('✅') ? 'rgba(76,175,80,0.15)' : 'rgba(231,76,60,0.15)',
            color: msg.includes('✅') ? '#4CAF50' : '#ff6b6b',
            border: `1px solid ${msg.includes('✅') ? 'rgba(76,175,80,0.3)' : 'rgba(231,76,60,0.3)'}`
          }}>{msg}</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>

          {/* Left - Profile Card */}
          <div>
            <div style={card}>
              {/* Profile Photo */}
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <div
                    onClick={() => fileRef.current?.click()}
                    style={{
                      width: '100px', height: '100px', borderRadius: '50%',
                      border: `3px solid ${colors.gold}`,
                      overflow: 'hidden', cursor: 'pointer', margin: '0 auto',
                      backgroundColor: colors.accent,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '35px', transition: 'all 0.2s',
                      boxShadow: `0 0 25px rgba(201,168,76,0.3)`
                    }}
                    onMouseOver={e => e.currentTarget.style.boxShadow = `0 0 40px rgba(201,168,76,0.5)`}
                    onMouseOut={e => e.currentTarget.style.boxShadow = `0 0 25px rgba(201,168,76,0.3)`}
                  >
                    {profile.profile_photo
                      ? <img src={profile.profile_photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : '👤'
                    }
                  </div>
                  <div style={{
                    position: 'absolute', bottom: '0', right: '0',
                    backgroundColor: colors.gold, borderRadius: '50%',
                    width: '28px', height: '28px', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', fontSize: '14px', border: `2px solid ${colors.card}`
                  }} onClick={() => fileRef.current?.click()}>
                    {uploadingPhoto ? '⏳' : '📷'}
                  </div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={uploadProfilePhoto} style={{ display: 'none' }} />
                <p style={{ color: colors.textSub, fontSize: '12px', marginTop: '8px' }}>Click to change photo</p>
              </div>

              {!editing ? (
                <div>
                  <p style={{ fontWeight: '800', fontSize: '18px', color: colors.text, textAlign: 'center', marginBottom: '4px' }}>{profile.full_name}</p>
                  <p style={{ color: colors.textSub, fontSize: '13px', textAlign: 'center', marginBottom: '15px' }}>{profile.email}</p>
                  {profile.bio && <p style={{ color: colors.textSub, fontSize: '14px', textAlign: 'center', fontStyle: 'italic', marginBottom: '15px', lineHeight: '1.6' }}>{profile.bio}</p>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                    {[
                      { label: 'Phone', value: profile.phone || 'Not set' },
                      { label: 'Type', value: profile.account_type, capitalize: true },
                      { label: 'Status', value: profile.is_verified ? '✅ Verified' : '⏳ Pending' },
                      { label: 'Privacy', value: profile.is_private ? '🔒 Private' : '🌍 Public' }
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${colors.cardBorder}` }}>
                        <span style={{ color: colors.textSub, fontSize: '13px' }}>{item.label}</span>
                        <span style={{ color: colors.text, fontSize: '13px', fontWeight: '600', textTransform: item.capitalize ? 'capitalize' : 'none' }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setEditing(true)} style={{
                    width: '100%', padding: '12px',
                    background: `linear-gradient(135deg, ${colors.accent}, ${colors.green})`,
                    color: colors.cream, border: 'none', borderRadius: '10px',
                    cursor: 'pointer', fontWeight: '700', marginBottom: '10px'
                  }}>✏️ Edit Profile</button>
                  <Link to={`/profile/${profile.id}`}>
                    <button style={{
                      width: '100%', padding: '12px',
                      backgroundColor: 'transparent', color: colors.gold,
                      border: `1px solid ${colors.gold}`, borderRadius: '10px',
                      cursor: 'pointer', fontWeight: '700'
                    }}>👁️ View My Profile</button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={saveProfile}>
                  <label style={{ color: colors.textSub, fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Full Name</label>
                  <input style={inp} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                  <label style={{ color: colors.textSub, fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Phone</label>
                  <input style={inp} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  <label style={{ color: colors.textSub, fontSize: '12px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>Bio</label>
                  <textarea style={{ ...inp, minHeight: '80px', resize: 'vertical' }} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Tell people about yourself..." />
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: colors.text, fontSize: '14px', marginBottom: '15px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_private} onChange={e => setForm({ ...form, is_private: e.target.checked })} />
                    Private Account 🔒
                  </label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" disabled={saving} style={{
                      flex: 1, padding: '12px', backgroundColor: colors.gold,
                      color: '#051F20', border: 'none', borderRadius: '10px',
                      cursor: 'pointer', fontWeight: '800'
                    }}>{saving ? '...' : '💾 Save'}</button>
                    <button type="button" onClick={() => setEditing(false)} style={{
                      flex: 1, padding: '12px', backgroundColor: 'transparent',
                      color: colors.textSub, border: `1px solid ${colors.cardBorder}`,
                      borderRadius: '10px', cursor: 'pointer'
                    }}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right - Stats + Listings */}
          <div>
            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
              {[
                { label: 'My Listings', value: myListings.length, icon: '📦', color: colors.gold },
                { label: 'My Matches', value: myMatches.length, icon: '🎯', color: colors.green },
                { label: 'Sold', value: myListings.filter(l => l.status === 'sold').length, icon: '✅', color: '#4CAF50' }
              ].map((s, i) => (
                <div key={i} style={{ ...card, textAlign: 'center', padding: '20px', borderLeft: `3px solid ${s.color}` }}>
                  <p style={{ fontSize: '28px', marginBottom: '5px' }}>{s.icon}</p>
                  <p style={{ fontSize: '24px', fontWeight: '900', color: s.color }}>{s.value}</p>
                  <p style={{ color: colors.textSub, fontSize: '13px' }}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* My Listings */}
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ color: colors.text, fontSize: '16px', fontWeight: '700' }}>📦 My Listings</h3>
                <Link to="/create-listing">
                  <button style={{
                    padding: '8px 16px', backgroundColor: colors.gold,
                    color: '#051F20', border: 'none', borderRadius: '8px',
                    cursor: 'pointer', fontWeight: '700', fontSize: '13px'
                  }}>+ New Listing</button>
                </Link>
              </div>
              {myListings.length === 0 ? (
                <p style={{ color: colors.textSub, textAlign: 'center', padding: '30px' }}>No listings yet</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {myListings.slice(0, 5).map(listing => (
                    <Link key={listing.id} to={`/listing/${listing.id}`} style={{ textDecoration: 'none' }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: '14px',
                        padding: '12px', borderRadius: '12px',
                        backgroundColor: colors.cardBorder + '40',
                        transition: 'background 0.2s'
                      }}
                        onMouseOver={e => e.currentTarget.style.backgroundColor = colors.accent + '30'}
                        onMouseOut={e => e.currentTarget.style.backgroundColor = colors.cardBorder + '40'}
                      >
                        {listing.photos?.length > 0
                          ? <img src={listing.photos[0]} alt="" style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                          : <div style={{ width: '48px', height: '48px', borderRadius: '8px', backgroundColor: colors.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>📦</div>
                        }
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontWeight: '700', color: colors.text, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{listing.title}</p>
                          <p style={{ color: colors.gold, fontSize: '13px', fontWeight: '700' }}>{formatPrice(listing.price)}</p>
                        </div>
                        <span style={{
                          fontSize: '11px', padding: '3px 10px', borderRadius: '10px', fontWeight: '700',
                          backgroundColor: listing.status === 'active' ? 'rgba(76,175,80,0.2)' : 'rgba(231,76,60,0.2)',
                          color: listing.status === 'active' ? '#4CAF50' : '#ff6b6b'
                        }}>{listing.status}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard