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
      className="relative w-14 h-7.5 rounded-full p-1 transition-all duration-300 select-none flex items-center cursor-pointer border border-slate-300/80 dark:border-white/10 shadow-sm"
      style={{
        background: isDark 
          ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.8), rgba(30, 41, 59, 0.9))' 
          : 'linear-gradient(135deg, rgba(241, 245, 249, 0.95), rgba(226, 232, 240, 0.95))',
        boxShadow: isDark 
          ? 'inset 0 2px 4px rgba(0,0,0,0.4), 0 0 10px rgba(0, 240, 255, 0.15)' 
          : 'inset 0 2px 4px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.05)'
      }}
      whileTap={{ scale: 0.94 }}
      aria-label="Toggle theme"
      id="theme-toggle"
    >
      {/* Floating Liquid Glass Sliding Orb with Single Active Icon */}
      <motion.div
        className="w-5.5 h-5.5 rounded-full flex items-center justify-center pointer-events-none"
        style={{
          background: isDark
            ? 'rgba(15, 23, 42, 0.95)'
            : 'rgba(255, 255, 255, 1)',
          border: isDark
            ? '1px solid rgba(0, 240, 255, 0.4)'
            : '1px solid rgba(255, 255, 255, 1)',
          boxShadow: isDark
            ? 'inset 0 1px 0 rgba(255, 255, 255, 0.3), 0 2px 8px rgba(0, 240, 255, 0.3)'
            : 'inset 0 1px 1px rgba(255, 255, 255, 1), 0 2px 8px rgba(148, 160, 181, 0.35)',
        }}
        animate={{ x: isDark ? 24 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      >
        {isDark ? (
          <Moon size={12} className="text-cyan-400 drop-shadow-[0_0_6px_rgba(0,240,255,0.7)]" />
        ) : (
          <Sun size={12} className="text-amber-500 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]" />
        )}
      </motion.div>
    </motion.button>
  )
}
