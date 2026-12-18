import { useState } from 'react'
import { supabase } from '../supabase'
import { useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'

function Landing() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    password: '', account_type: 'individual', language: 'en'
  })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
      if (error) throw error
      navigate('/explore')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  async function handleSignup(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({ email: form.email, password: form.password })
      if (authError) throw authError
      await supabase.from('users').insert({
        id: authData.user.id, full_name: form.full_name,
        email: form.email, phone: form.phone,
        account_type: form.account_type, language: form.language
      })
      setMode('login'); setError('')
      alert('Account created! Please login.')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  const inp = {
    width: '100%', padding: '13px 16px', marginBottom: '14px',
    borderRadius: '12px', border: '1px solid #235347',
    backgroundColor: '#0B2B26', color: '#DAF1DE',
    fontSize: '15px', boxSizing: 'border-box',
    fontFamily: 'inherit', outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s'
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #051F20 0%, #0B2B26 50%, #163B32 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px', position: 'relative', overflow: 'hidden'
    }}>
      {/* Animated background blobs */}
      {[
        { top: '-15%', right: '-10%', size: '500px', color: 'rgba(142,182,155,0.06)' },
        { bottom: '-20%', left: '-10%', size: '600px', color: 'rgba(201,168,76,0.05)' },
        { top: '40%', left: '-5%', size: '300px', color: 'rgba(142,182,155,0.04)' },
      ].map((b, i) => (
        <div key={i} style={{
          position: 'absolute',
          top: b.top, bottom: b.bottom,
          left: b.left, right: b.right,
          width: b.size, height: b.size,
          borderRadius: '50%',
          background: b.color,
          pointerEvents: 'none',
          animation: `float${i} ${6 + i * 2}s ease-in-out infinite`
        }} />
      ))}

      <style>{`
        @keyframes float0 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-20px,20px)} }
        @keyframes float1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(20px,-20px)} }
        @keyframes float2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-10px,30px)} }
        @keyframes rotateLogo { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        @keyframes glowPulse { 0%,100%{box-shadow:0 0 30px rgba(201,168,76,0.4),0 0 60px rgba(142,182,155,0.2)} 50%{box-shadow:0 0 50px rgba(201,168,76,0.7),0 0 100px rgba(142,182,155,0.4)} }
      `}</style>

      <div style={{
        display: 'flex', width: '100%', maxWidth: '1050px',
        borderRadius: '28px', overflow: 'hidden',
        boxShadow: '0 40px 100px rgba(0,0,0,0.6)',
        border: '1px solid rgba(142,182,155,0.15)',
        animation: 'slideUp 0.6s ease'
      }}>

        {/* Left Panel */}
        <div style={{
          flex: 1, background: 'linear-gradient(160deg, #051F20, #0B2B26, #163B32)',
          padding: '60px 50px', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: 'radial-gradient(circle at 30% 70%, rgba(201,168,76,0.08) 0%, transparent 60%)',
            pointerEvents: 'none'
          }} />

          {/* Circular Logo */}
          <div style={{
            width: '160px', height: '160px', borderRadius: '50%',
            overflow: 'hidden', marginBottom: '30px',
            border: '3px solid #C9A84C',
            animation: 'glowPulse 3s ease-in-out infinite',
            position: 'relative', zIndex: 1,
            background: 'linear-gradient(135deg, #0B2B26, #163B32)'
          }}>
            <img src={logo} alt="DealCore"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={e => {
                e.target.style.display = 'none'
                e.target.parentElement.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:60px">🏪</div>'
              }}
            />
          </div>

          <span style={{
            fontSize: '12px', letterSpacing: '5px',
            color: '#C9A84C', textTransform: 'uppercase',
            fontWeight: '700', marginBottom: '10px',
            position: 'relative', zIndex: 1
          }}>Welcome to</span>

          <h1 style={{
            fontSize: '56px', fontWeight: '900',
            color: '#DAF1DE', lineHeight: 1.05,
            fontFamily: 'Playfair Display, serif',
            textAlign: 'center', marginBottom: '15px',
            position: 'relative', zIndex: 1
          }}>
            Deal<span style={{
              color: '#C9A84C',
              textShadow: '0 0 20px rgba(201,168,76,0.5)'
            }}>Core</span>
          </h1>

          <p style={{
            color: '#8EB69B', fontSize: '16px',
            lineHeight: '1.7', textAlign: 'center',
            maxWidth: '300px', marginBottom: '35px',
            position: 'relative', zIndex: 1,
            fontStyle: 'italic'
          }}>
            "Where Every Dream Finds its Ground, and Awaits its Journey."
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', position: 'relative', zIndex: 1 }}>
            {[
              { icon: '🤖', text: 'AI-powered buyer matching' },
              { icon: '🔒', text: 'Verified sellers & secure deals' },
              { icon: '💬', text: 'Real-time chat & video calls' },
              { icon: '📊', text: 'Live market analytics' }
            ].map((item, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '12px 16px', borderRadius: '12px',
                backgroundColor: 'rgba(142,182,155,0.08)',
                border: '1px solid rgba(142,182,155,0.15)',
                transition: 'all 0.2s'
              }}>
                <span style={{
                  width: '38px', height: '38px', borderRadius: '10px',
                  backgroundColor: 'rgba(201,168,76,0.15)',
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '20px', flexShrink: 0
                }}>{item.icon}</span>
                <span style={{ color: '#DAF1DE', fontSize: '14px', fontWeight: '500' }}>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel */}
        <div style={{
          width: '420px', backgroundColor: '#051F20',
          padding: '50px 40px', display: 'flex',
          flexDirection: 'column', justifyContent: 'center',
          borderLeft: '1px solid rgba(142,182,155,0.1)'
        }}>
          {/* Tab switcher */}
          <div style={{
            display: 'flex', backgroundColor: '#0B2B26',
            borderRadius: '14px', padding: '5px', marginBottom: '30px',
            border: '1px solid #163B32'
          }}>
            {['login', 'signup'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError('') }} style={{
                flex: 1, padding: '11px', borderRadius: '11px',
                border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '700',
                transition: 'all 0.3s ease',
                backgroundColor: mode === m ? '#235347' : 'transparent',
                color: mode === m ? '#DAF1DE' : '#8EB69B',
                boxShadow: mode === m ? '0 2px 10px rgba(0,0,0,0.3)' : 'none'
              }}>{m === 'login' ? '🔑 Login' : '✨ Sign Up'}</button>
            ))}
          </div>

          <h2 style={{ color: '#DAF1DE', fontSize: '22px', fontWeight: '800', marginBottom: '5px' }}>
            {mode === 'login' ? 'Welcome back 👋' : 'Join DealCore ✨'}
          </h2>
          <p style={{ color: '#8EB69B', fontSize: '14px', marginBottom: '25px' }}>
            {mode === 'login' ? 'Enter your credentials to continue' : 'Create your free account today'}
          </p>

          {error && (
            <div style={{
              backgroundColor: 'rgba(231,76,60,0.15)', border: '1px solid rgba(231,76,60,0.3)',
              borderRadius: '10px', padding: '12px', color: '#ff6b6b',
              fontSize: '14px', marginBottom: '20px'
            }}>{error}</div>
          )}

          <form onSubmit={mode === 'login' ? handleLogin : handleSignup}>
            {mode === 'signup' && (
              <>
                <input style={inp} type="text" name="full_name" placeholder="Full Name" value={form.full_name} onChange={handleChange} required />
                <input style={inp} type="tel" name="phone" placeholder="Phone Number" value={form.phone} onChange={handleChange} />
                <select style={inp} name="account_type" value={form.account_type} onChange={handleChange}>
                  <option value="individual">Individual Account</option>
                  <option value="business">Business Account</option>
                </select>
                <select style={inp} name="language" value={form.language} onChange={handleChange}>
                  <option value="en">English</option>
                  <option value="am">Amharic (አማርኛ)</option>
                  <option value="or">Afaan Oromoo</option>
                </select>
              </>
            )}
            <input style={inp} type="email" name="email" placeholder="Email Address" value={form.email} onChange={handleChange} required />
            <input style={inp} type="password" name="password" placeholder="Password" value={form.password} onChange={handleChange} required />

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '15px',
              background: 'linear-gradient(135deg, #235347, #163B32)',
              color: '#DAF1DE', border: '1px solid #8EB69B',
              borderRadius: '12px', fontSize: '16px', cursor: 'pointer',
              fontWeight: '800', marginTop: '5px', letterSpacing: '0.5px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              transition: 'all 0.3s ease',
              opacity: loading ? 0.7 : 1
            }}>
              {loading ? '...' : mode === 'login' ? 'Login to DealCore' : 'Create Account'}
            </button>
          </form>

          <p style={{ color: '#8EB69B', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <span onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}
              style={{ color: '#C9A84C', cursor: 'pointer', fontWeight: '700' }}>
              {mode === 'login' ? 'Sign up here' : 'Login here'}
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Landing