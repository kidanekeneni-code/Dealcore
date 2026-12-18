import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { Link, useNavigate } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

function ChatList() {
  const navigate = useNavigate()
  const { page, card, colors, title, subtitle } = usePageStyles()
  const [user, setUser] = useState(null)
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) { navigate('/'); return }
      setUser(authData.user)

      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${authData.user.id},receiver_id.eq.${authData.user.id}`)
        .order('sent_at', { ascending: false })

      if (!messages) { setLoading(false); return }

      const convMap = {}
      for (const msg of messages) {
        const otherId = msg.sender_id === authData.user.id ? msg.receiver_id : msg.sender_id
        const key = `${msg.listing_id}_${otherId}`
        if (!convMap[key]) {
          convMap[key] = {
            listing_id: msg.listing_id, other_user_id: otherId,
            last_message: msg.content, last_time: msg.sent_at,
            unread: (!msg.is_read && msg.receiver_id === authData.user.id) ? 1 : 0
          }
        } else if (!msg.is_read && msg.receiver_id === authData.user.id) {
          convMap[key].unread++
        }
      }

      const convList = []
      for (const key of Object.keys(convMap)) {
        const conv = convMap[key]
        const { data: listing } = await supabase.from('listings').select('title, photos').eq('id', conv.listing_id).single()
        const { data: otherUser } = await supabase.from('users').select('full_name, is_verified').eq('id', conv.other_user_id).single()
        convList.push({ ...conv, listing, otherUser })
      }

      setConversations(convList)
      setLoading(false)
    }
    load()
  }, [])

  function timeAgo(date) {
    const s = Math.floor((new Date() - new Date(date)) / 1000)
    if (s < 60) return 'now'
    if (s < 3600) return `${Math.floor(s / 60)}m`
    if (s < 86400) return `${Math.floor(s / 3600)}h`
    return `${Math.floor(s / 86400)}d`
  }

  function truncateMsg(msg) {
    if (msg.startsWith('📷 IMAGE::')) return '📷 Image'
    if (msg.startsWith('📹 VIDEO::')) return '📹 Video'
    if (msg.startsWith('📎 FILE::')) return '📎 File'
    return msg.length > 40 ? msg.substring(0, 40) + '...' : msg
  }

  return (
    <div style={page}>
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <h2 style={title}>💬 Conversations</h2>
        <p style={subtitle}>Your active chats with buyers and sellers</p>

        {loading ? (
          <p style={{ textAlign: 'center', color: colors.textSub }}>Loading...</p>
        ) : conversations.length === 0 ? (
          <div style={{ ...card, textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '50px', marginBottom: '15px' }}>💬</p>
            <p style={{ fontSize: '18px', color: colors.text, fontWeight: '600', marginBottom: '10px' }}>No conversations yet</p>
            <p style={{ color: colors.textSub, marginBottom: '25px' }}>Start chatting from a listing page</p>
            <Link to="/explore">
              <button style={{
                padding: '12px 24px', backgroundColor: colors.accent,
                color: colors.cream, border: 'none',
                borderRadius: '10px', cursor: 'pointer', fontWeight: '700'
              }}>Browse Listings</button>
            </Link>
          </div>
        ) : (
          conversations.map((conv, i) => (
            <Link key={i} to={`/chat/${conv.listing_id}/${conv.other_user_id}`} style={{ textDecoration: 'none' }}>
              <div className="card-hover" style={{
                ...card, display: 'flex', alignItems: 'center',
                gap: '15px', padding: '15px 20px',
                borderLeft: conv.unread > 0 ? `3px solid ${colors.gold}` : `3px solid transparent`
              }}>
                {conv.listing?.photos?.length > 0 ? (
                  <img src={conv.listing.photos[0]} alt=""
                    style={{ width: '55px', height: '55px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                ) : (
                  <div style={{
                    width: '55px', height: '55px', borderRadius: '10px',
                    backgroundColor: colors.accent + '50',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '22px', flexShrink: 0
                  }}>📦</div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: '700', fontSize: '15px', color: colors.text, marginBottom: '3px' }}>
                    {conv.otherUser?.full_name || 'User'}
                    {conv.otherUser?.is_verified && ' ✅'}
                  </p>
                  <p style={{ color: colors.gold, fontSize: '13px', marginBottom: '3px' }}>
                    {conv.listing?.title}
                  </p>
                  <p style={{ color: colors.textSub, fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {truncateMsg(conv.last_message)}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', flexShrink: 0 }}>
                  <span style={{ color: colors.textSub, fontSize: '12px' }}>{timeAgo(conv.last_time)}</span>
                  {conv.unread > 0 && (
                    <span style={{
                      backgroundColor: colors.gold, color: '#051F20',
                      borderRadius: '50%', width: '22px', height: '22px',
                      fontSize: '12px', fontWeight: '800',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>{conv.unread}</span>
                  )}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

export default ChatList