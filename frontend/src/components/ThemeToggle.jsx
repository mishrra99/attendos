import { motion } from 'framer-motion'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <motion.button
      onClick={toggleTheme}
      className="relative w-14 h-7 rounded-full p-0.5 transition-colors duration-300"
      style={{
        background: theme === 'dark'
          ? 'linear-gradient(135deg, #1a1a2e, #2d2d44)'
          : 'linear-gradient(135deg, #fcd34d, #f59e0b)',
        border: '1px solid var(--border-primary)',
      }}
      whileTap={{ scale: 0.95 }}
      aria-label="Toggle theme"
      id="theme-toggle"
    >
      <motion.div
        className="w-6 h-6 rounded-full flex items-center justify-center"
        style={{
          background: theme === 'dark' ? '#0A0A0A' : '#ffffff',
          boxShadow: theme === 'dark'
            ? '0 0 12px rgba(0, 191, 255, 0.4)'
            : '0 0 12px rgba(251, 191, 36, 0.4)',
        }}
        animate={{ x: theme === 'dark' ? 0 : 24 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        {theme === 'dark' ? (
          <Moon size={12} className="text-brand-cyan" />
        ) : (
          <Sun size={12} className="text-amber-500" />
        )}
      </motion.div>
    </motion.button>
  )
}
