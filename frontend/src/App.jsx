import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useTheme } from './context/ThemeContext'
import Landing from './pages/Landing'
import Explore from './pages/Explore'
import CreateListing from './pages/CreateListing'
import ListingDetail from './pages/ListingDetail'
import BuyerPreferences from './pages/BuyerPreferences'
import MyMatches from './pages/MyMatches'
import ChatList from './pages/ChatList'
import ChatRoom from './pages/ChatRoom'
import Dashboard from './pages/Dashboard'
import Verification from './pages/Verification'
import Settings from './pages/Settings'
import Market from './pages/Market'
import UserProfile from './pages/UserProfile'
import Navbar from './components/Navbar'

function ProtectedRoute({ children, user }) {
  if (user === null) return <Navigate to="/" replace />
  if (user === undefined) return null
  return children
}

function App() {
  const [user, setUser] = useState(undefined)
  const { colors, bgImage, bgBlur } = useTheme()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user || null))
    supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null))
  }, [])

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: colors.bg,
      color: colors.text,
      fontFamily: 'inherit',
      position: 'relative',
      ...(bgImage ? {
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center'
      } : {})
    }}>
      {bgImage && (
        <div style={{
          position: 'fixed', inset: 0,
          backdropFilter: `blur(${bgBlur}px)`,
          backgroundColor: colors.overlay,
          zIndex: 0, pointerEvents: 'none'
        }} />
      )}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <BrowserRouter>
          {user && <Navbar />}
          <Routes>
            <Route path="/" element={user ? <Navigate to="/explore" replace /> : <Landing />} />
            <Route path="/explore" element={<ProtectedRoute user={user}><Explore /></ProtectedRoute>} />
            <Route path="/listing/:id" element={<ProtectedRoute user={user}><ListingDetail /></ProtectedRoute>} />
            <Route path="/create-listing" element={<ProtectedRoute user={user}><CreateListing /></ProtectedRoute>} />
            <Route path="/buyer-preferences" element={<ProtectedRoute user={user}><BuyerPreferences /></ProtectedRoute>} />
            <Route path="/my-matches" element={<ProtectedRoute user={user}><MyMatches /></ProtectedRoute>} />
            <Route path="/chats" element={<ProtectedRoute user={user}><ChatList /></ProtectedRoute>} />
            <Route path="/chat/:listing_id/:other_user_id" element={<ProtectedRoute user={user}><ChatRoom /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute user={user}><Dashboard /></ProtectedRoute>} />
            <Route path="/verification" element={<ProtectedRoute user={user}><Verification /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute user={user}><Settings /></ProtectedRoute>} />
            <Route path="/market" element={<ProtectedRoute user={user}><Market /></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute user={user}><UserProfile /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </div>
    </div>
  )
}

export default App