import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

export default function HolographicHUD() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const rotateDial = useTransform(scrollYProgress, [0, 1], [0, 90]);

  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none select-none overflow-hidden" aria-hidden="true">
      {/* Top Vernier Scroll Progress Ruler */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
        className="fixed top-0 left-0 right-0 h-[2.5px] z-[60] bg-gradient-to-r from-[var(--accent)] via-[var(--ochre)] to-[var(--sage)]"
      />

      {/* Subtle Warm Architectural Dot Canvas */}
      <div className="absolute inset-0 dot-grid opacity-[0.45]" />

      {/* Scroll-linked Tactile Drafting Ring (Right) */}
      <motion.svg
        style={{ rotate: rotateDial, y: y1 }}
        viewBox="0 0 420 420"
        className="absolute -top-24 -right-28 w-[420px] h-[420px] opacity-[0.14] dark:opacity-[0.12]"
        fill="none"
      >
        <circle cx="210" cy="210" r="196" stroke="var(--ink)" strokeWidth="1" strokeDasharray="3 9" />
        <circle cx="210" cy="210" r="154" stroke="var(--accent)" strokeWidth="1" strokeDasharray="18 10" />
        <circle cx="210" cy="210" r="110" stroke="var(--sage)" strokeWidth="0.8" />
        <line x1="210" y1="6" x2="210" y2="30" stroke="var(--ink)" strokeWidth="1.2" />
        <line x1="210" y1="390" x2="210" y2="414" stroke="var(--ink)" strokeWidth="1.2" />
        <line x1="6" y1="210" x2="30" y2="210" stroke="var(--ink)" strokeWidth="1.2" />
        <line x1="390" y1="210" x2="414" y2="210" stroke="var(--ink)" strokeWidth="1.2" />
      </motion.svg>

      {/* Scroll-linked Tactile Registration Arc (Left) */}
      <motion.svg
        style={{ y: y2 }}
        viewBox="0 0 320 320"
        className="absolute bottom-[12%] -left-24 w-[320px] h-[320px] opacity-[0.12] dark:opacity-[0.1]"
        fill="none"
      >
        <circle cx="160" cy="160" r="144" stroke="var(--ink)" strokeWidth="1" strokeDasharray="2 10" />
        <path d="M160 32 A128 128 0 0 1 288 160" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M160 288 A128 128 0 0 1 32 160" stroke="var(--sage)" strokeWidth="1.2" strokeLinecap="round" />
      </motion.svg>

      {/* Minimal Architectural Registration Marks */}
      <motion.div style={{ y: y1 }} className="hidden md:flex absolute top-[22%] left-[5%] flex-col gap-1 opacity-40">
        <span className="text-[10px] text-[var(--muted)] font-mono tracking-widest">+ REF 01</span>
        <div className="w-16 h-px bg-[var(--border-strong)]" />
      </motion.div>

      <motion.div style={{ y: y2 }} className="hidden md:flex absolute bottom-[26%] right-[5%] flex-col items-end gap-1 opacity-40">
        <span className="text-[10px] text-[var(--muted)] font-mono tracking-widest">SYNC / LIVE +</span>
        <div className="w-20 h-px bg-[var(--border-strong)]" />
      </motion.div>
    </div>
  );
}
