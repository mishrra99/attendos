import { motion, useScroll, useTransform } from 'framer-motion';

export default function HolographicHUD() {
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 150]);

  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none select-none overflow-hidden">
      {/* Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(99, 102, 241, 0.2) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(99, 102, 241, 0.2) 1px, transparent 1px)
          `,
          backgroundSize: '100px 100px'
        }}
      />

      {/* Floating Coordinate Particles */}
      <motion.div style={{ y: y1 }} className="absolute top-[20%] left-[10%] flex flex-col gap-1">
        <span className="text-[10px] text-indigo-500/30 font-mono">LAT: 51.5074 N</span>
        <span className="text-[10px] text-indigo-500/30 font-mono">LONG: 0.1278 W</span>
        <div className="w-20 h-[1px] bg-gradient-to-right from-indigo-500/20 to-transparent" />
      </motion.div>

      <motion.div style={{ y: y2 }} className="absolute bottom-[30%] right-[15%] flex flex-col items-end gap-1">
        <span className="text-[10px] text-teal-500/20 font-mono">LIVE_FEED: ACTIVE</span>
        <span className="text-[10px] text-teal-500/20 font-mono">SYNC: 100%</span>
        <div className="w-32 h-[1px] bg-gradient-to-left from-teal-500/20 to-transparent" />
      </motion.div>

      {/* Decorative HUD Circles */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-indigo-500/5 rounded-full" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-indigo-500/5 rounded-full" />
    </div>
  );
}
