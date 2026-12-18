import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import { useNavigate } from 'react-router-dom'

function Verification() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) {
        navigate('/login')
        return
      }
      setUser(data.user)

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single()

      setUserProfile(profile)
    }
    loadUser()
  }, [])

  function handleFileChange(e) {
    const selected = e.target.files[0]
    if (selected) {
      setFile(selected)
      setPreview(URL.createObjectURL(selected))
    }
  }

  async function uploadToCloudinary(file) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/auto/upload`,
      { method: 'POST', body: formData }
    )
    const data = await response.json()
    return data.secure_url
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) {
      setError('Please select a file to upload')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Upload file to Cloudinary
      const fileUrl = await uploadToCloudinary(file)

      // Save URL to users table
      const { error: dbError } = await supabase
        .from('users')
        .update({
          verification_document: fileUrl,
          is_verified: false
        })
        .eq('id', user.id)

      if (dbError) throw dbError

      setSuccess('✅ Document uploaded successfully! Admin will review and verify your account soon.')
      setFile(null)
      setPreview(null)

    } catch (err) {
      setError('Upload failed: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const styles = {
    container: {
      maxWidth: '550px',
      margin: '40px auto',
      padding: '40px',
      backgroundColor: '#f9f9f9',
      borderRadius: '12px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
    },
    title: { textAlign: 'center', color: '#1a1a2e', marginBottom: '10px' },
    subtitle: { textAlign: 'center', color: '#666', marginBottom: '30px' },
    uploadBox: {
      border: '2px dashed #4CAF50',
      borderRadius: '12px',
      padding: '40px',
      textAlign: 'center',
      cursor: 'pointer',
      marginBottom: '20px',
      backgroundColor: '#f0fff0'
    },
    preview: {
      width: '100%',
      maxHeight: '200px',
      objectFit: 'contain',
      borderRadius: '8px',
      marginBottom: '20px'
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
    error: { color: 'red', marginBottom: '15px', textAlign: 'center' },
    success: { color: 'green', marginBottom: '15px', textAlign: 'center', fontSize: '16px' },
    status: {
      padding: '15px',
      borderRadius: '8px',
      marginBottom: '20px',
      textAlign: 'center',
      fontWeight: 'bold'
    }
  }

  if (!userProfile) return <p style={{ textAlign: 'center', marginTop: '50px' }}>Loading...</p>

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Identity Verification</h2>
      <p style={styles.subtitle}>
        Upload your {userProfile.account_type === 'business' ? 'Business License' : 'National ID'} to get verified
      </p>

      {/* Verification Status */}
      <div style={{
        ...styles.status,
        backgroundColor: userProfile.is_verified ? '#e8f5e9' : '#fff3e0',
        color: userProfile.is_verified ? 'green' : 'orange'
      }}>
        {userProfile.is_verified
          ? '✅ Your account is verified!'
          : userProfile.verification_document
            ? '⏳ Document uploaded — Pending admin review'
            : '❌ Not verified yet — Please upload your document'}
      </div>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      {!userProfile.is_verified && (
        <form onSubmit={handleSubmit}>
          <div style={styles.uploadBox} onClick={() => document.getElementById('fileInput').click()}>
            {preview ? (
              <img src={preview} alt="Preview" style={styles.preview} />
            ) : (
              <>
                <p style={{ fontSize: '40px' }}>📄</p>
                <p style={{ color: '#4CAF50', fontWeight: 'bold' }}>Click to upload document</p>
                <p style={{ color: '#999', fontSize: '14px' }}>
                  {userProfile.account_type === 'business'
                    ? 'Business License or TIN Certificate'
                    : 'National ID (front side)'}
                </p>
                <p style={{ color: '#999', fontSize: '12px' }}>JPG, PNG or PDF — Max 10MB</p>
              </>
            )}
          </div>

          <input
            id="fileInput"
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {file && (
            <p style={{ textAlign: 'center', color: '#666', marginBottom: '15px' }}>
              Selected: {file.name}
            </p>
          )}

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Uploading...' : 'Submit for Verification'}
          </button>
        </form>
      )}
    </div>
  )
}

export default Verification