import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') !== 'light')
  const [bgImage, setBgImage] = useState(() => localStorage.getItem('bgImage') || '')
  const [bgBlur, setBgBlur] = useState(() => parseInt(localStorage.getItem('bgBlur') || '0'))
  const [bgColor, setBgColor] = useState(() => localStorage.getItem('bgColor') || '')
  const [fontFamily, setFontFamily] = useState(() => localStorage.getItem('fontFamily') || 'Inter')

  useEffect(() => { localStorage.setItem('theme', isDark ? 'dark' : 'light') }, [isDark])
  useEffect(() => { localStorage.setItem('bgImage', bgImage) }, [bgImage])
  useEffect(() => { localStorage.setItem('bgBlur', bgBlur) }, [bgBlur])
  useEffect(() => { localStorage.setItem('bgColor', bgColor); if (bgColor && !bgImage) document.body.style.backgroundColor = bgColor }, [bgColor, bgImage])
  useEffect(() => { localStorage.setItem('fontFamily', fontFamily); document.body.style.fontFamily = fontFamily + ', sans-serif' }, [fontFamily])

  const dark = {
    bg: bgColor || '#051F20',
    card: '#0B2B26',
    cardBorder: '#163B32',
    navbar: '#051F20',
    text: '#DAF1DE',
    textSub: '#8EB69B',
    input: '#163B32',
    inputBorder: '#235347',
    green: '#8EB69B',
    greenDark: '#163B32',
    gold: '#C9A84C',
    cream: '#DAF1DE',
    accent: '#235347',
    highlight: '#8EB69B',
    overlay: 'rgba(5,31,32,0.85)'
  }

  const light = {
    bg: bgColor || '#DAF1DE',
    card: '#ffffff',
    cardBorder: '#8EB69B',
    navbar: '#0B2B26',
    text: '#051F20',
    textSub: '#235347',
    input: '#ffffff',
    inputBorder: '#8EB69B',
    green: '#163B32',
    greenDark: '#051F20',
    gold: '#C9A84C',
    cream: '#DAF1DE',
    accent: '#8EB69B',
    highlight: '#235347',
    overlay: 'rgba(218,241,222,0.85)'
  }

  const colors = isDark ? dark : light

  return (
    <ThemeContext.Provider value={{
      isDark, setIsDark,
      bgImage, setBgImage,
      bgBlur, setBgBlur,
      bgColor, setBgColor,
      fontFamily, setFontFamily,
      colors
    }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}