import { motion } from 'framer-motion'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <motion.button
      onClick={toggleTheme}
      type="button"
      className="relative w-14 h-8 rounded-full p-1 transition-all duration-300 select-none flex items-center cursor-pointer border border-[var(--border)] bg-[var(--surface)]"
      style={{
        boxShadow: 'var(--nm-in-sm)'
      }}
      whileTap={{ scale: 0.94 }}
      aria-label="Toggle theme"
      id="theme-toggle"
    >
      {/* Tactile Neumorphic Ceramic Sliding Thumb */}
      <motion.div
        className="w-6 h-6 rounded-full flex items-center justify-center pointer-events-none bg-[var(--surface-bright)] border border-[var(--border)]"
        style={{
          boxShadow: 'var(--nm-out-sm)'
        }}
        animate={{ x: isDark ? 24 : 0 }}
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
      >
        {isDark ? (
          <Moon size={12} className="text-[var(--accent)]" />
        ) : (
          <Sun size={12} className="text-[var(--ochre)]" />
        )}
      </motion.div>
    </motion.button>
  )
}
