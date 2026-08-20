import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, HelpCircle, Sparkles, Shield, ScanFace, Zap, Layers } from 'lucide-react'
import { useSoundEffect } from '../../hooks/useSoundEffect'
import LiquidGlassPillSwitcher from '../ui/LiquidGlassPillSwitcher'

const faqCategories = [
  { id: 'all', label: 'All Questions', icon: HelpCircle },
  { id: 'biometrics', label: 'Biometrics & AI', icon: ScanFace },
  { id: 'security', label: 'Security & Cloud', icon: Shield },
  { id: 'pricing', label: 'Pricing & Plans', icon: Zap },
  { id: 'workflows', label: 'Workflows & Crons', icon: Layers },
]

const faqs = [
  {
    category: 'biometrics',
    question: 'How does AttendOS AI Face Recognition protect biometric privacy?',
    answer: 'AttendOS extracts non-reversible 128-dimensional mathematical vector embeddings from facial landmarks. Raw employee selfie images are not stored or transmitted in unencrypted form. Mathematical hashes cannot be reverse-engineered back into original photos.',
  },
  {
    category: 'workflows',
    question: 'Can employees mark attendance without dedicated hardware?',
    answer: 'Yes! AttendOS is 100% cloud-native and works across standard web browsers on iPads, Android tablets, office laptops, or employee mobile smartphones. There is no need to purchase proprietary biometric hardware.',
  },
  {
    category: 'pricing',
    question: 'How does the 7-Day Free Trial work?',
    answer: 'Every organization can activate a 7-day full feature free trial without providing a credit card. You get unlimited employee profiles, neural face biometrics, and full analytics access. When your trial ends, simply choose a paid tier (Starter, Pro, or Enterprise) to continue.',
  },
  {
    category: 'security',
    question: 'How does geofencing ensure attendance accuracy?',
    answer: 'Administrators can configure office or worksite GPS coordinates with a permitted radius (e.g. 100m). When staff check in via smartphone, AttendOS cryptographically verifies device location within the geofence perimeter before registering the clock-in.',
  },
  {
    category: 'workflows',
    question: 'How do automated absent and half-day background crons function?',
    answer: 'AttendOS runs resilient server background jobs every 5 minutes. If an employee has not checked in by the configured shift grace cutoff, the system automatically evaluates their schedule, checks for approved leaves, and marks an absent or half-day status accordingly.',
  },
  {
    category: 'pricing',
    question: 'What are the pricing tiers in Indian Rupees (₹)?',
    answer: 'Starter is ₹799/month (₹7,999/year for up to 25 staff), Pro is ₹2,399/month (₹23,999/year for up to 200 staff + AI Face Recognition), and Enterprise is ₹6,399/month (₹63,999/year with unlimited capacity, multi-admin management, and custom SLAs).',
  },
  {
    category: 'security',
    question: 'Can I export attendance logs for payroll processing?',
    answer: 'Yes. Administrators can generate and download comprehensive attendance logs, shift hours, and punctuality reports in structured Excel (XLSX) and PDF formats at any time.',
  },
  {
    category: 'security',
    question: 'What happens if internet connectivity drops temporarily at our kiosk?',
    answer: 'Our terminal kiosk interface locally buffers check-in attempts and securely syncs verified timestamps with the cloud server as soon as connection is re-established.',
  },
]

function FAQItem({ question, answer, isOpen, onToggle }) {
  const { playSound } = useSoundEffect()

  const handleToggle = () => {
    if (isOpen) {
      playSound('collapse')
    } else {
      playSound('expand')
    }
    onToggle()
  }

  return (
    <div
      className={`liquid-glass-card overflow-hidden cursor-pointer transition-all duration-200 ${
        isOpen ? 'border-cyan-500/40 shadow-lg shadow-cyan-500/10' : 'border-theme'
      }`}
      onClick={handleToggle}
    >
      <div className="flex items-center justify-between p-5">
        <h3 className="font-outfit font-semibold text-theme-primary text-sm sm:text-base pr-4">
          {question}
        </h3>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          className="flex-shrink-0"
        >
          <ChevronDown size={18} className={isOpen ? 'text-cyan-400' : 'text-theme-tertiary'} />
        </motion.div>
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="px-5 pb-5 pt-0">
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed border-t border-theme pt-3">
                {answer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function FAQ() {
  const [activeCategory, setActiveCategory] = useState('all')
  const [openIndex, setOpenIndex] = useState(0)

  const filteredFaqs = activeCategory === 'all'
    ? faqs
    : faqs.filter(f => f.category === activeCategory)

  return (
    <section className="section-padding relative overflow-hidden" id="faq">
      <div className="container-narrow mx-auto max-w-4xl relative z-10">
        {/* Section Header */}
        <div className="text-center mb-10">
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
            Frequently Answered
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-4 tracking-tight">
            Got questions? <span className="gradient-text">We've got answers.</span>
          </h2>
          <p className="text-theme-secondary text-base sm:text-lg leading-relaxed">
            Everything you need to know about AttendOS architecture, privacy standards, and plan capabilities.
          </p>
        </div>

        {/* Liquid Glass Category Filter Pill Bar */}
        <div className="flex justify-center mb-8 overflow-x-auto pb-2">
          <LiquidGlassPillSwitcher
            items={faqCategories}
            activeId={activeCategory}
            onChange={(val) => {
              setActiveCategory(val)
              setOpenIndex(0)
            }}
            size="sm"
            id="faq-category-switcher"
          />
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3.5">
          {filteredFaqs.map((faq, i) => (
            <FAQItem
              key={faq.question}
              question={faq.question}
              answer={faq.answer}
              isOpen={openIndex === i}
              onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
