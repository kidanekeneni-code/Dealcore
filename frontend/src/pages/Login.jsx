import { useState } from 'react'
import { supabase } from '../supabase'
import { useNavigate, Link } from 'react-router-dom'

function Login() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    email: '',
    password: ''
  })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password
      })

      if (error) throw error

      navigate('/')

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Color constants to match your project's dynamic design palette
  const colors = {
    card: '#0a2324',        // Deep container green matching your background theme card tint
    accent: '#0d383a',      // Muted background structure lining
    gold: '#dfb76c',        // Gold brand highlight tone
    text: '#ffffff',        // High visibility white
    textSub: '#b3cbcc',     // Softer secondary text readability color
    input: '#153b3d',       // Structured darker input container color
    inputBorder: '#1c4e51',  // Subtle outline color for form fields
  }

  const styles = {
    // This turns the right side into the structured floating panel container
    container: {
      width: '100%',
      maxWidth: '400px',
      backgroundColor: colors.card,
      borderRadius: '16px',
      padding: '35px 30px',
      border: `1px solid rgba(28, 78, 81, 0.4)`, // Soft premium custom theme outline
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)', // Floating depth enhancement
      boxSizing: 'border-box'
    },
    title: {
      color: colors.text,
      fontSize: '26px',
      fontWeight: '700',
      marginBottom: '6px',
      textAlign: 'left'
    },
    subtitle: {
      color: colors.textSub,
      fontSize: '14px',
      marginBottom: '25px',
      textAlign: 'left'
    },
    label: {
      display: 'block',
      color: colors.text,
      fontSize: '14px',
      fontWeight: '600',
      marginBottom: '6px',
      textAlign: 'left'
    },
    input: {
      width: '100%',
      padding: '12px 16px',
      marginBottom: '20px',
      borderRadius: '10px',
      border: `1px solid ${colors.inputBorder}`,
      backgroundColor: colors.input,
      color: colors.text,
      fontSize: '15px',
      boxSizing: 'border-box',
      outline: 'none'
    },
    button: {
      width: '100%',
      padding: '14px',
      backgroundColor: '#1c4e51', // Matching active theme interface colors
      color: 'white',
      border: 'none',
      borderRadius: '10px',
      fontSize: '16px',
      cursor: 'pointer',
      fontWeight: 'bold',
      marginTop: '10px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
    },
    error: {
      color: '#ff6b6b',
      marginBottom: '15px',
      textAlign: 'left',
      fontSize: '14px'
    },
    link: {
      textAlign: 'center',
      marginTop: '20px',
      color: colors.textSub,
      fontSize: '14px'
    },
    signUpLink: {
      color: colors.gold,
      fontWeight: '600',
      marginLeft: '5px',
      textDecoration: 'none'
    }
  }

  return (
    <div style={styles.container} className="slide-up">
      <h2 style={styles.title}>Welcome back 👋</h2>
      <p style={styles.subtitle}>Enter your credentials to continue</p>

      {error && <p style={styles.error}>❌ {error}</p>}

      <form onSubmit={handleSubmit}>
        <label style={styles.label}>Email Address</label>
        <input
          style={styles.input}
          type="email"
          name="email"
          placeholder="kenenikidane@gmail.com"
          value={form.email}
          onChange={handleChange}
          required
        />
        
        <label style={styles.label}>Password</label>
        <input
          style={styles.input}
          type="password"
          name="password"
          placeholder="••••••"
          value={form.password}
          onChange={handleChange}
          required
        />
        
        <button
          style={styles.button}
          type="submit"
          disabled={loading}
        >
          {loading ? 'Logging in...' : 'Login to DealCore'}
        </button>
      </form>

      <p style={styles.link}>
        Don't have an account? <Link to="/signup" style={styles.signUpLink}>Sign up here</Link>
      </p>
    </div>
  )
}

export default Login