import { useState } from 'react'
import { supabase } from '../supabase'
import { useNavigate, Link } from 'react-router-dom'

function SignUp() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    account_type: 'individual',
    language: 'en'
  })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Step 1: Create auth account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password
      })

      if (authError) throw authError

      // Step 2: Save extra user info to users table
      const { error: dbError } = await supabase.from('users').insert({
        id: authData.user.id,
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        account_type: form.account_type,
        language: form.language
      })

      if (dbError) throw dbError

      alert('Account created! Please check your email to verify.')
      navigate('/login')

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const styles = {
    container: {
      maxWidth: '450px',
      margin: '50px auto',
      padding: '40px',
      backgroundColor: '#f9f9f9',
      borderRadius: '12px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
    },
    title: {
      textAlign: 'center',
      marginBottom: '30px',
      color: '#1a1a2e'
    },
    input: {
      width: '100%',
      padding: '12px',
      marginBottom: '15px',
      borderRadius: '8px',
      border: '1px solid #ddd',
      fontSize: '16px',
      boxSizing: 'border-box'
    },
    select: {
      width: '100%',
      padding: '12px',
      marginBottom: '15px',
      borderRadius: '8px',
      border: '1px solid #ddd',
      fontSize: '16px',
      boxSizing: 'border-box'
    },
    button: {
      width: '100%',
      padding: '14px',
      backgroundColor: '#4CAF50',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '16px',
      cursor: 'pointer',
      fontWeight: 'bold'
    },
    error: {
      color: 'red',
      marginBottom: '15px',
      textAlign: 'center'
    },
    link: {
      textAlign: 'center',
      marginTop: '20px',
      color: '#666'
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Create Account</h2>

      {error && <p style={styles.error}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <input
          style={styles.input}
          type="text"
          name="full_name"
          placeholder="Full Name"
          value={form.full_name}
          onChange={handleChange}
          required
        />
        <input
          style={styles.input}
          type="email"
          name="email"
          placeholder="Email Address"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          style={styles.input}
          type="tel"
          name="phone"
          placeholder="Phone Number"
          value={form.phone}
          onChange={handleChange}
        />
        <input
          style={styles.input}
          type="password"
          name="password"
          placeholder="Password (min 6 characters)"
          value={form.password}
          onChange={handleChange}
          required
          minLength={6}
        />
        <select
          style={styles.select}
          name="account_type"
          value={form.account_type}
          onChange={handleChange}
        >
          <option value="individual">Individual Account</option>
          <option value="business">Business Account</option>
        </select>
        <select
          style={styles.select}
          name="language"
          value={form.language}
          onChange={handleChange}
        >
          <option value="en">English</option>
          <option value="am">Amharic (አማርኛ)</option>
          <option value="or">Afaan Oromoo</option>
        </select>

        <button
          style={styles.button}
          type="submit"
          disabled={loading}
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p style={styles.link}>
        Already have an account? <Link to="/login">Login here</Link>
      </p>
    </div>
  )
}

export default SignUp