import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useSoundEffect } from '../../hooks/useSoundEffect'

const faqs = [
  {
    question: 'How does the AI face recognition work?',
    answer: 'Our AI uses advanced computer vision models to verify employee identity through facial biometrics. Simply register each employee once with a selfie — the system handles the rest. It works in varying lighting conditions and even with masks.',
  },
  {
    question: 'Is my company data secure?',
    answer: 'Absolutely. We use AES-256 encryption at rest and TLS 1.3 in transit. Our infrastructure is SOC2 Type II certified and GDPR compliant. Data is stored in geographically distributed cloud servers with 99.99% uptime SLA. We never share your data with third parties.',
  },
  {
    question: 'Can I integrate AttendOS with my existing HR tools?',
    answer: 'Yes! AttendOS offers REST APIs and native integrations with popular HR platforms like BambooHR, Workday, SAP SuccessFactors, and Slack. Our Pro and Enterprise plans include dedicated integration support.',
  },
  {
    question: 'How long does setup take?',
    answer: 'Most teams are up and running in under 10 minutes. Create your workspace, invite employees via email or CSV import, and you are ready to track attendance. No hardware installation needed — everything runs in the cloud.',
  },
  {
    question: 'What happens if an employee does not have a smartphone?',
    answer: 'AttendOS supports multiple check-in methods: face recognition, QR code scanning, GPS-based, NFC tags, and even manual admin entry. Employees can use shared tablets or kiosks at your office entry points.',
  },
  {
    question: 'Can I try AttendOS for free?',
    answer: 'Yes! We offer a 14-day free trial on all plans with full features — no credit card required. You can also start with our Starter plan at just $9/month to get familiar with the platform.',
  },
  {
    question: 'Do you support multi-location and remote teams?',
    answer: 'Absolutely. AttendOS is built for distributed workforces. Track attendance across multiple offices, remote workers, and field teams — all from a single dashboard. GPS and IP-based verification ensure location accuracy.',
  },
  {
    question: 'What kind of support do you offer?',
    answer: 'Starter plans get email support. Pro plans include priority chat and email with 4-hour response time. Enterprise customers get a dedicated account manager, phone support, and custom onboarding sessions.',
  },
]

function FAQItem({ question, answer, isOpen, onToggle }) {
  const { playSound } = useSoundEffect();

  const handleToggle = () => {
    if (isOpen) {
      playSound('collapse');
    } else {
      playSound('expand');
    }
    onToggle();
  };

  return (
    <div
      className="glass-card overflow-hidden cursor-pointer"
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
          <ChevronDown size={18} style={{ color: 'var(--accent-primary)' }} />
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
              <p className="text-sm text-theme-secondary leading-relaxed">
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
  const [openIndex, setOpenIndex] = useState(null)

  return (
    <section className="section-padding relative" id="faq">
      <div className="container-narrow mx-auto max-w-3xl">
        {/* Section Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <span
            className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4"
            style={{
              background: 'var(--bg-glass)',
              border: '1px solid var(--border-glow)',
              color: 'var(--accent-primary)',
            }}
          >
            FAQ
          </span>
          <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-bold text-theme-primary mb-4">
            Frequently asked{' '}
            <span className="gradient-text">questions</span>
          </h2>
          <p className="text-theme-secondary text-lg">
            Got questions? We have answers. Can't find what you need? Contact our support team.
          </p>
        </motion.div>

        {/* FAQ Items */}
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
            >
              <FAQItem
                question={faq.question}
                answer={faq.answer}
                isOpen={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
