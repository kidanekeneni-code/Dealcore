import { useTheme } from '../context/ThemeContext'

export function usePageStyles() {
  const { colors } = useTheme()

  return {
    page: {
      backgroundColor: colors.bg,
      minHeight: '100vh',
      color: colors.text,
      padding: '25px 20px'
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: '16px',
      padding: '25px',
      border: `1px solid ${colors.cardBorder}`,
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
      marginBottom: '20px'
    },
    input: {
      width: '100%',
      padding: '12px 15px',
      borderRadius: '10px',
      border: `1px solid ${colors.inputBorder}`,
      backgroundColor: colors.input,
      color: colors.text,
      fontSize: '15px',
      boxSizing: 'border-box',
      fontFamily: 'inherit',
      outline: 'none'
    },
    select: {
      width: '100%',
      padding: '12px 15px',
      borderRadius: '10px',
      border: `1px solid ${colors.inputBorder}`,
      backgroundColor: colors.input,
      color: colors.text,
      fontSize: '15px',
      boxSizing: 'border-box',
      cursor: 'pointer'
    },
    button: {
      padding: '12px 24px',
      background: `linear-gradient(135deg, ${colors.accent}, ${colors.green})`,
      color: colors.cream,
      border: 'none',
      borderRadius: '10px',
      fontSize: '15px',
      cursor: 'pointer',
      fontWeight: '700',
      transition: 'all 0.2s'
    },
    label: {
      display: 'block',
      marginBottom: '6px',
      fontWeight: '600',
      fontSize: '14px',
      color: colors.text
    },
    title: {
      fontSize: '24px',
      fontWeight: '800',
      color: colors.text,
      marginBottom: '5px'
    },
    subtitle: {
      color: colors.textSub,
      fontSize: '14px',
      marginBottom: '25px'
    },
    colors
  }
}