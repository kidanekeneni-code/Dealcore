import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase'
import { useTheme } from '../context/ThemeContext'
import { useNavigate } from 'react-router-dom'

const FONTS = [
  { name: 'Inter', label: 'Inter (Default)' },
  { name: 'Poppins', label: 'Poppins (Modern)' },
  { name: 'Playfair Display', label: 'Playfair Display (Elegant)' },
  { name: 'Roboto', label: 'Roboto (Clean)' }
]

function Settings() {
  const navigate = useNavigate()
  const { colors, isDark, setIsDark, bgImage, setBgImage, bgBlur, setBgBlur, fontFamily, setFontFamily } = useTheme()
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('appearance')
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' })
  const [passwordMsg, setPasswordMsg] = useState('')
  const [bgColor, setBgColor] = useState(() => localStorage.getItem('bgColor') || colors.bg)
  const fileRef = useRef(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) navigate('/')
      setUser(data.user)
    })
  }, [navigate])

  async function handleChangePassword(e) {
    e.preventDefault()
    if (passwordForm.newPass !== passwordForm.confirm) {
      setPasswordMsg('❌ Passwords do not match')
      return
    }
    if (passwordForm.newPass.length < 6) {
      setPasswordMsg('❌ Password must be at least 6 characters')
      return
    }
    const { error } = await supabase.auth.updateUser({ password: passwordForm.newPass })
    if (error) {
      setPasswordMsg('❌ ' + error.message)
    } else {
      setPasswordMsg('✅ Password changed successfully!')
      setPasswordForm({ current: '', newPass: '', confirm: '' })
    }
  }

  function handleBgImageUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setBgImage(ev.target.result)
    }
    reader.readAsDataURL(file)
  }

  function removeBgImage() {
    setBgImage('')
    localStorage.removeItem('bgImage')
  }

  const card = {
    backgroundColor: colors.card,
    borderRadius: '16px',
    padding: '25px',
    marginBottom: '20px',
    border: `1px solid ${colors.accent}`,
    boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
  }

  const tabBtn = (tab) => ({
    padding: '10px 20px', borderRadius: '10px',
    border: 'none', cursor: 'pointer',
    backgroundColor: activeTab === tab ? colors.accent : 'transparent',
    color: activeTab === tab ? colors.cream : colors.textSub,
    fontWeight: activeTab === tab ? '700' : '400',
    fontSize: '14px', transition: 'all 0.2s'
  })

  const inputSt = {
    width: '100%', padding: '12px 15px',
    borderRadius: '10px', border: `1px solid ${colors.inputBorder}`,
    backgroundColor: colors.input, color: colors.text,
    fontSize: '15px', marginBottom: '14px',
    boxSizing: 'border-box', fontFamily: 'inherit'
  }

  return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', color: colors.text }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '30px 20px' }}>
        <h2 style={{ marginBottom: '25px', fontSize: '26px' }}>⚙️ Settings</h2>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: '8px', marginBottom: '25px',
          backgroundColor: colors.card, padding: '6px',
          borderRadius: '14px', border: `1px solid ${colors.accent}`
        }}>
          {[
            { id: 'appearance', label: '🎨 Appearance' },
            { id: 'password', label: '🔒 Password' },
            { id: 'font', label: '✏️ Font' }
          ].map(tab => (
            <button key={tab.id} style={tabBtn(tab.id)} onClick={() => setActiveTab(tab.id)}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Appearance Tab */}
        {activeTab === 'appearance' && (
          <div className="slide-up">
            {/* Theme */}
            <div style={card}>
              <h3 style={{ marginBottom: '15px', color: colors.gold }}>Theme</h3>
              <div style={{ display: 'flex', gap: '12px' }}>
                {[
                  { label: '🌙 Dark', value: true },
                  { label: '☀️ Light', value: false }
                ].map(opt => (
                  <button
                    key={opt.label}
                    onClick={() => setIsDark(opt.value)}
                    style={{
                      flex: 1, padding: '14px',
                      borderRadius: '12px', border: `2px solid`,
                      borderColor: isDark === opt.value ? colors.gold : colors.accent,
                      backgroundColor: isDark === opt.value ? colors.accent : 'transparent',
                      color: colors.text, cursor: 'pointer',
                      fontWeight: '600', fontSize: '15px', transition: 'all 0.2s'
                    }}
                  >{opt.label}</button>
                ))}
              </div>
            </div>

            {/* Background Image */}
            <div style={card}>
              <h3 style={{ marginBottom: '6px', color: colors.gold }}>Background Image</h3>
              <p style={{ color: colors.textSub, fontSize: '14px', marginBottom: '20px' }}>
                Set a custom background image for your experience
              </p>

              {bgImage ? (
                <div style={{ opacity: 1 }}>
                  <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', marginBottom: '15px' }}>
                    <img src={bgImage} alt="Background preview"
                      style={{
                        width: '100%', height: '160px', objectFit: 'cover',
                        filter: `blur(${bgBlur}px)`, transition: 'filter 0.3s'
                      }} />
                    <div style={{
                      position: 'absolute', inset: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontSize: '18px', fontWeight: 'bold',
                      textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                    }}>
                      Preview
                    </div>
                  </div>

                  <label style={{ color: colors.text, fontSize: '14px', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
                    Blur: {bgBlur}px
                  </label>
                  <input
                    type="range" min="0" max="20" value={bgBlur}
                    onChange={e => setBgBlur(parseInt(e.target.value))}
                    style={{ width: '100%', marginBottom: '15px', accentColor: colors.gold }}
                  />

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => fileRef.current?.click()}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        backgroundColor: colors.accent, color: colors.cream,
                        border: 'none', cursor: 'pointer', fontSize: '14px'
                      }}
                    >Change Image</button>
                    <button
                      onClick={removeBgImage}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        backgroundColor: 'rgba(231,76,60,0.2)',
                        color: '#ff6b6b', border: 'none', cursor: 'pointer', fontSize: '14px'
                      }}
                    >Remove</button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileRef.current?.click()}
                  style={{
                    border: `2px dashed ${colors.accent}`,
                    borderRadius: '12px', padding: '40px',
                    textAlign: 'center', cursor: 'pointer',
                    transition: 'border-color 0.2s'
                  }}
                >
                  <p style={{ fontSize: '35px', marginBottom: '10px' }}>🖼️</p>
                  <p style={{ color: colors.gold, fontWeight: '600' }}>Click to upload background image</p>
                  <p style={{ color: colors.textSub, fontSize: '13px', marginTop: '5px' }}>JPG, PNG supported</p>
                </div>
              )}

              <input ref={fileRef} type="file" accept="image/*"
                onChange={handleBgImageUpload} style={{ display: 'none' }} />
            </div>

            {/* Background Color */}
            <div style={card}>
              <h3 style={{ marginBottom: '15px', color: colors.gold }}>Background Color</h3>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Forest', color: '#051F20' },
                  { label: 'Midnight', color: '#0a0a1a' },
                  { label: 'Cream', color: '#DAF1DE' },
                  { label: 'Sage', color: '#8EB69B' },
                  { label: 'Charcoal', color: '#1a1a2e' },
                  { label: 'Custom', color: null }
                ].map(opt => (
                  <div key={opt.label} style={{ textAlign: 'center' }}>
                    {opt.color ? (
                      <div
                        onClick={() => { setBgColor(opt.color); document.body.style.backgroundColor = opt.color; localStorage.setItem('bgColor', opt.color) }}
                        style={{
                          width: '50px', height: '50px',
                          borderRadius: '12px', backgroundColor: opt.color,
                          cursor: 'pointer', border: `3px solid`,
                          borderColor: bgColor === opt.color ? colors.gold : 'transparent',
                          transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                        }}
                      />
                    ) : (
                      <input
                        type="color" value={bgColor}
                        onChange={e => { setBgColor(e.target.value); document.body.style.backgroundColor = e.target.value; localStorage.setItem('bgColor', e.target.value) }}
                        style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', cursor: 'pointer', padding: 0 }}
                      />
                    )}
                    <p style={{ fontSize: '11px', color: colors.textSub, marginTop: '4px' }}>{opt.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Password Tab */}
        {activeTab === 'password' && (
          <div className="slide-up" style={card}>
            <h3 style={{ marginBottom: '6px', color: colors.gold }}>Change Password</h3>
            <p style={{ color: colors.textSub, fontSize: '14px', marginBottom: '20px' }}>
              Your new password will be sent to your email for confirmation
            </p>

            {passwordMsg && (
              <div style={{
                padding: '12px', borderRadius: '8px', marginBottom: '15px', fontSize: '14px',
                backgroundColor: passwordMsg.includes('✅') ? 'rgba(76,175,80,0.15)' : 'rgba(231,76,60,0.15)',
                color: passwordMsg.includes('✅') ? '#4CAF50' : '#ff6b6b',
                border: `1px solid ${passwordMsg.includes('✅') ? 'rgba(76,175,80,0.3)' : 'rgba(231,76,60,0.3)'}`
              }}>{passwordMsg}</div>
            )}

            <form onSubmit={handleChangePassword}>
              <label style={{ color: colors.text, fontSize: '14px', fontWeight: '600', display: 'block', marginBottom: '6px' }}>
                New Password
              </label>
              <input
                style={inputSt} type="password"
                placeholder="New password (min 6 characters)"
                value={passwordForm.newPass}
                onChange={e => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                required minLength={6}
              />

              <label style={{ color: colors.text, fontSize: '14px', fontWeight: '600', display: 'block', marginBottom: '6px' }}>
                Confirm New Password
              </label>
              <input
                style={inputSt} type="password"
                placeholder="Confirm new password"
                value={passwordForm.confirm}
                onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                required
              />

              <button type="submit" style={{
                width: '100%', padding: '14px',
                background: `linear-gradient(135deg, ${colors.accent}, ${colors.green})`,
                color: colors.cream, border: 'none',
                borderRadius: '10px', fontSize: '15px',
                cursor: 'pointer', fontWeight: '700'
              }}>
                Update Password
              </button>
            </form>
          </div>
        )}

        {/* Font Tab */}
        {activeTab === 'font' && (
          <div className="slide-up" style={card}>
            <h3 style={{ marginBottom: '6px', color: colors.gold }}>Choose Font</h3>
            <p style={{ color: colors.textSub, fontSize: '14px', marginBottom: '20px' }}>
              Select your preferred font style
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {FONTS.map(font => (
                <div
                  key={font.name}
                  onClick={() => setFontFamily(font.name)}
                  style={{
                    padding: '15px 20px', borderRadius: '12px',
                    border: `2px solid`,
                    borderColor: fontFamily === font.name ? colors.gold : colors.accent,
                    cursor: 'pointer', transition: 'all 0.2s',
                    backgroundColor: fontFamily === font.name ? colors.accent + '50' : 'transparent',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}
                >
                  <span style={{ fontFamily: font.name, fontSize: '17px', color: colors.text }}>
                    {font.label}
                  </span>
                  {fontFamily === font.name && (
                    <span style={{ color: colors.gold, fontSize: '18px' }}>✓</span>
                  )}
                </div>
              ))}

              {/* Upload Custom Font Container */}
              <div style={{ marginTop: '20px', padding: '20px', backgroundColor: colors.accent + '20', borderRadius: '12px', border: `1px solid ${colors.accent}` }}>
                <h4 style={{ color: colors.gold, marginBottom: '8px' }}>Upload Custom Font</h4>
                <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '12px' }}>
                  Upload a .ttf or .otf font file from your device
                </p>
                <input
                  type="file"
                  accept=".ttf,.otf,.woff,.woff2"
                  onChange={async (e) => {
                    const file = e.target.files[0]
                    if (!file) return
                    const url = URL.createObjectURL(file)
                    const fontName = file.name.replace(/\.[^/.]+$/, '')
                    const style = document.createElement('style')
                    style.textContent = `@font-face { font-family: '${fontName}'; src: url('${url}'); }`
                    document.head.appendChild(style)
                    setFontFamily(fontName)
                  }}
                  style={{
                    display: 'block', width: '100%', padding: '10px',
                    backgroundColor: colors.input, color: colors.text,
                    border: `1px solid ${colors.inputBorder}`,
                    borderRadius: '8px', cursor: 'pointer'
                  }}
                />
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Settings