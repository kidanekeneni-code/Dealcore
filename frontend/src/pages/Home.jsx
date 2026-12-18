import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { useNavigate, Link } from 'react-router-dom'

function Home() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  useEffect(() => {
    async function getUser() {
      const { data } = await supabase.auth.getUser()
      setUser(data.user)
    }
    getUser()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null)
    navigate('/login')
  }

  return (
    <div style={{ padding: '50px', textAlign: 'center' }}>
      <h1>Welcome to the Dealcore</h1>
      <p>Buy and sell anything in Ethiopia</p>

      {user ? (
        /* Fixed the missing '>' right here */
        <div style={{ marginTop: '30px' }}> 
          <p style={{ color: 'green', fontSize: '18px' }}>
            ✅ Logged in as: {user.email}
          </p>
          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', marginTop: '20px' }}>
            <Link to="/verification">
              <button style={{
                padding: '12px 24px',
                backgroundColor: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px'
              }}>
                Upload Verification ID
              </button>
            </Link>
            <Link to="/dashboard">
              <button style={{
                padding: '12px 24px',
                backgroundColor: '#1a1a2e',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px'
              }}>
                My Dashboard
              </button>
            </Link>
            <button
              onClick={handleLogout}
              style={{
                padding: '12px 24px',
                backgroundColor: '#e74c3c',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px'
              }}>
              Logout
            </button>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: '30px' }}>
          <Link to="/signup">
            <button style={{
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px',
              marginRight: '15px'
            }}>
              Get Started
            </button>
          </Link>
          <Link to="/login">
            <button style={{
              padding: '12px 24px',
              backgroundColor: '#1a1a2e',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}>
              Login
            </button>
          </Link>
        </div>
      )}
    </div>
  )
}

export default Home