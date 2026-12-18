import { useEffect, useState, useRef } from 'react'
import { supabase } from '../supabase'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { usePageStyles } from '../hooks/usePageStyles'

function ChatRoom() {
  const { colors } = usePageStyles()
  const { listing_id, other_user_id } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [listing, setListing] = useState(null)
  const [otherUser, setOtherUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [otherTyping, setOtherTyping] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState({})
  const [showVideoCall, setShowVideoCall] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const channelRef = useRef(null)

  useEffect(() => {
    async function loadChat() {
      const { data: authData } = await supabase.auth.getUser()
      if (!authData.user) { navigate('/login'); return }
      setUser(authData.user)

      const { data: listingData } = await supabase
        .from('listings')
        .select('title, photos, price, seller_id')
        .eq('id', listing_id)
        .single()
      setListing(listingData)

      const { data: otherUserData } = await supabase
        .from('users')
        .select('full_name, phone, is_verified')
        .eq('id', other_user_id)
        .single()
      setOtherUser(otherUserData)

      await loadMessages(authData.user.id)
      setLoading(false)

      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('receiver_id', authData.user.id)
        .eq('sender_id', other_user_id)
        .eq('listing_id', listing_id)

      // Set up presence + typing + realtime
      setupRealtimeChannel(authData.user)
    }
    loadChat()

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
    }
  }, [listing_id, other_user_id])

  function setupRealtimeChannel(currentUser) {
    const channel = supabase.channel(`chat:${listing_id}:${[currentUser.id, other_user_id].sort().join(':')}`, {
      config: {
        presence: { key: currentUser.id },
        broadcast: { self: false }
      }
    })

    // New messages
    channel.on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `listing_id=eq.${listing_id}`
    }, (payload) => {
      const newMsg = payload.new
      if (
        (newMsg.sender_id === currentUser.id && newMsg.receiver_id === other_user_id) ||
        (newMsg.sender_id === other_user_id && newMsg.receiver_id === currentUser.id)
      ) {
        setMessages(prev => {
          if (prev.find(m => m.id === newMsg.id)) return prev
          return [...prev, newMsg]
        })
        setTimeout(scrollToBottom, 100)
      }
    })

    // Typing indicator
    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (payload.user_id !== currentUser.id) {
        setOtherTyping(payload.is_typing)
      }
    })

    // Presence (online/offline)
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      const online = {}
      Object.keys(state).forEach(key => {
        online[key] = true
      })
      setOnlineUsers(online)
    })

    channel.on('presence', { event: 'join' }, ({ key }) => {
      setOnlineUsers(prev => ({ ...prev, [key]: true }))
    })

    channel.on('presence', { event: 'leave' }, ({ key }) => {
      setOnlineUsers(prev => {
        const updated = { ...prev }
        delete updated[key]
        return updated
      })
    })

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ user_id: currentUser.id, online_at: new Date().toISOString() })
      }
    })

    channelRef.current = channel
  }

  async function loadMessages(userId) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('listing_id', listing_id)
      .or(
        `and(sender_id.eq.${userId},receiver_id.eq.${other_user_id}),` +
        `and(sender_id.eq.${other_user_id},receiver_id.eq.${userId})`
      )
      .order('sent_at', { ascending: true })

    setMessages(data || [])
    setTimeout(scrollToBottom, 100)
  }

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  function handleTyping(e) {
    setNewMessage(e.target.value)

    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { user_id: user.id, is_typing: true }
      })
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'typing',
          payload: { user_id: user.id, is_typing: false }
        })
      }
    }, 2000)
  }

  async function sendMessage() {
    if (!newMessage.trim() || !user || sending) return
    setSending(true)

    const content = newMessage.trim()
    setNewMessage('')

    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { user_id: user.id, is_typing: false }
      })
    }

    const { error } = await supabase
      .from('messages')
      .insert({
        sender_id: user.id,
        receiver_id: other_user_id,
        listing_id: listing_id,
        content: content,
        is_read: false
      })

    if (error) console.error('Send error:', error)
    setSending(false)
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0]
    if (!file || !user) return

    setUploadingFile(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)

      const isVideo = file.type.startsWith('video/')
      const isImage = file.type.startsWith('image/')
      const uploadType = isVideo ? 'video' : isImage ? 'image' : 'raw'

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/${uploadType}/upload`,
        { method: 'POST', body: formData }
      )
      const data = await res.json()
      const fileUrl = data.secure_url

      const fileType = isVideo ? '📹 VIDEO' : isImage ? '📷 IMAGE' : '📎 FILE'
      const content = `${fileType}::${file.name}::${fileUrl}`

      await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: other_user_id,
        listing_id: listing_id,
        content: content,
        is_read: false
      })

    } catch (err) {
      console.error('File upload error:', err)
      alert('File upload failed. Please try again.')
    } finally {
      setUploadingFile(false)
      e.target.value = ''
    }
  }

  function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function formatTime(date) {
    return new Date(date).toLocaleTimeString('en-ET', {
      hour: '2-digit', minute: '2-digit'
    })
  }

  function isOtherOnline() {
    return !!onlineUsers[other_user_id]
  }

  function renderMessage(content) {
    if (content.startsWith('📷 IMAGE::')) {
      const parts = content.split('::')
      const url = parts[2]
      return (
        <div>
          <img
            src={url} alt="Shared image"
            style={{ maxWidth: '220px', borderRadius: '8px', cursor: 'pointer' }}
            onClick={() => window.open(url, '_blank')}
          />
        </div>
      )
    }
    if (content.startsWith('📹 VIDEO::')) {
      const parts = content.split('::')
      const url = parts[2]
      return (
        <video controls style={{ maxWidth: '220px', borderRadius: '8px' }}>
          <source src={url} />
        </video>
      )
    }
    if (content.startsWith('📎 FILE::')) {
      const parts = content.split('::')
      const name = parts[1]
      const url = parts[2]
      return (
        <a href={url} target="_blank" rel="noreferrer"
          style={{ color: 'inherit', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>📎</span>
          <span style={{ textDecoration: 'underline' }}>{name}</span>
        </a>
      )
    }
    return <p style={{ margin: 0 }}>{content}</p>
  }

  function getVideoRoomName() {
    const ids = [listing_id, user?.id, other_user_id].join('-').replace(/[^a-zA-Z0-9]/g, '').substring(0, 30)
    return `marketplace-${ids}`
  }

  const styles = {
    container: {
      maxWidth: '100%',
      width: '100%',
      margin: '0 auto',
      height: 'calc(100vh - 70px)',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: colors.card
    },
    header: {
      backgroundColor: colors.text, color: colors.card,
      padding: '15px 20px', display: 'flex',
      alignItems: 'center', gap: '15px'
    },
    headerImage: {
      width: '45px', height: '45px',
      borderRadius: '8px', objectFit: 'cover',
      backgroundColor: colors.inputBorder, flexShrink: 0
    },
    headerInfo: { flex: 1 },
    headerName: { fontWeight: 'bold', fontSize: '16px', marginBottom: '2px' },
    onlineDot: {
      display: 'inline-block', width: '8px', height: '8px',
      borderRadius: '50%', marginRight: '6px'
    },
    messagesArea: {
      flex: 1, overflowY: 'auto',
      padding: '20px', backgroundColor: colors.cardBorder ? `${colors.cardBorder}15` : '#f5f5f5',
      display: 'flex', flexDirection: 'column', gap: '10px'
    },
    myMessage: {
      alignSelf: 'flex-end', backgroundColor: colors.accent || '#4CAF50',
      color: 'white', padding: '10px 15px',
      borderRadius: '18px 18px 4px 18px',
      maxWidth: '70%', wordBreak: 'break-word'
    },
    theirMessage: {
      alignSelf: 'flex-start', backgroundColor: colors.card,
      color: colors.text, padding: '10px 15px',
      borderRadius: '18px 18px 18px 4px',
      maxWidth: '70%', wordBreak: 'break-word',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      border: `1px solid ${colors.inputBorder}`
    },
    msgTime: { fontSize: '11px', marginTop: '4px', opacity: 0.7 },
    typingBubble: {
      alignSelf: 'flex-start', backgroundColor: colors.card,
      padding: '10px 15px', borderRadius: '18px 18px 18px 4px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      color: colors.textSub, fontSize: '14px', fontStyle: 'italic',
      border: `1px solid ${colors.inputBorder}`
    },
    inputArea: {
      padding: '12px 15px', backgroundColor: colors.card,
      borderTop: `1px solid ${colors.inputBorder}`,
      display: 'flex', gap: '8px', alignItems: 'flex-end'
    },
    input: {
      flex: 1, padding: '10px 14px',
      borderRadius: '24px', border: `1px solid ${colors.inputBorder}`,
      fontSize: '15px', outline: 'none',
      resize: 'none', maxHeight: '100px',
      fontFamily: 'inherit', backgroundColor: colors.card, color: colors.text
    },
    sendBtn: {
      padding: '10px 18px', backgroundColor: colors.accent || '#4CAF50',
      color: 'white', border: 'none',
      borderRadius: '24px', cursor: 'pointer',
      fontWeight: 'bold', fontSize: '15px', flexShrink: 0
    },
    iconBtn: {
      padding: '10px', backgroundColor: 'transparent',
      border: 'none', cursor: 'pointer',
      fontSize: '20px', flexShrink: 0, borderRadius: '50%',
      color: colors.text
    },
    videoCallBtn: {
      padding: '8px 14px', backgroundColor: '#1a73e8',
      color: 'white', border: 'none',
      borderRadius: '6px', cursor: 'pointer',
      fontWeight: 'bold', fontSize: '14px'
    },
    phoneBar: {
      backgroundColor: colors.cardBorder ? `${colors.cardBorder}30` : '#e8f5e9', 
      padding: '8px 20px', display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', borderBottom: `1px solid ${colors.inputBorder}`
    },
    videoOverlay: {
      position: 'fixed', top: 0, left: 0,
      width: '100%', height: '100%',
      backgroundColor: '#000', zIndex: 1000,
      display: 'flex', flexDirection: 'column'
    },
    videoHeader: {
      padding: '15px 20px', backgroundColor: colors.text,
      color: colors.card, display: 'flex',
      justifyContent: 'space-between', alignItems: 'center'
    }
  }

  if (loading) return <p style={{ textAlign: 'center', marginTop: '50px', color: colors.textSub }}>Loading chat...</p>

  return (
    <div style={styles.container}>

      {/* Video Call Overlay */}
      {showVideoCall && (
        <div style={styles.videoOverlay}>
          <div style={styles.videoHeader}>
            <span>📹 Video Call with {otherUser?.full_name}</span>
            <button
              onClick={() => setShowVideoCall(false)}
              style={{ ...styles.videoCallBtn, backgroundColor: '#e74c3c' }}
            >
              End Call
            </button>
          </div>
          <iframe
            src={`https://meet.jit.si/${getVideoRoomName()}#userInfo.displayName="${user?.email}"`}
            style={{ flex: 1, border: 'none' }}
            allow="camera; microphone; fullscreen; display-capture"
            title="Video Call"
          />
        </div>
      )}

      {/* Header */}
      <div style={styles.header}>
        <Link to="/chats" style={{ color: colors.card, textDecoration: 'none', fontSize: '20px' }}>←</Link>
        {listing?.photos?.length > 0 ? (
          <img src={listing.photos[0]} alt="" style={styles.headerImage} />
        ) : (
          <div style={{
            ...styles.headerImage,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', color: colors.card
          }}>📦</div>
        )}
        <div style={styles.headerInfo}>
          <p style={styles.headerName}>
            {otherUser?.full_name} {otherUser?.is_verified && '✅'}
          </p>
          <p style={{ fontSize: '13px', margin: 0, color: colors.card, opacity: 0.8 }}>
            <span style={{
              ...styles.onlineDot,
              backgroundColor: isOtherOnline() ? '#4CAF50' : '#999'
            }} />
            {isOtherOnline() ? 'Online' : 'Offline'}
            {' · '}{listing?.title}
          </p>
        </div>
        <button
          style={styles.videoCallBtn}
          onClick={() => setShowVideoCall(true)}
        >
          📹 Call
        </button>
      </div>

      {/* Phone number bar */}
      {otherUser?.phone && (
        <div style={styles.phoneBar}>
          <span style={{ color: colors.text, fontSize: '14px', fontWeight: '600' }}>
            📞 {otherUser.phone}
          </span>
          <a href={`tel:${otherUser.phone}`} style={{ textDecoration: 'none' }}>
            <button style={{
              padding: '5px 12px', backgroundColor: colors.accent || '#4CAF50',
              color: 'white', border: 'none',
              borderRadius: '6px', cursor: 'pointer', fontSize: '13px'
            }}>Call</button>
          </a>
        </div>
      )}

      {/* Messages Area */}
      <div style={styles.messagesArea}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: colors.textSub, marginTop: '40px' }}>
            <p style={{ fontSize: '30px' }}>👋</p>
            <p>Start the conversation!</p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={msg.sender_id === user?.id ? styles.myMessage : styles.theirMessage}>
              {renderMessage(msg.content)}
              <p style={styles.msgTime}>
                {formatTime(msg.sent_at)}
                {msg.sender_id === user?.id && (
                  <span style={{ marginLeft: '4px' }}>
                    {msg.is_read ? ' ✓✓' : ' ✓'}
                  </span>
                )}
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {otherTyping && (
          <div style={styles.typingBubble}>
            {otherUser?.full_name} is typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={styles.inputArea}>
        <button
          style={styles.iconBtn}
          onClick={() => document.getElementById('fileInput').click()}
          title="Send file"
          disabled={uploadingFile}
        >
          {uploadingFile ? '⏳' : '📎'}
        </button>

        <button
          style={styles.iconBtn}
          onClick={() => document.getElementById('imageInput').click()}
          title="Send image or video"
          disabled={uploadingFile}
        >
          {uploadingFile ? '⏳' : '📷'}
        </button>

        <input
          id="fileInput"
          type="file"
          accept=".pdf,.doc,.docx,.txt,.zip,.xls,.xlsx"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />

        <input
          id="imageInput"
          type="file"
          accept="image/*,video/*"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />

        <textarea
          style={styles.input}
          placeholder="Type a message..."
          value={newMessage}
          onChange={handleTyping}
          onKeyPress={handleKeyPress}
          rows={1}
        />

        <button
          style={{ ...styles.sendBtn, opacity: (sending || !newMessage.trim()) ? 0.6 : 1 }}
          onClick={sendMessage}
          disabled={sending || !newMessage.trim()}
        >
          Send
        </button>
      </div>
    </div>
  )
}

export default ChatRoom