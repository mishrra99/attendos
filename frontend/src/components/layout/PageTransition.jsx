import { motion } from 'framer-motion';

const animations = {
  initial: { opacity: 0, x: -20, filter: 'blur(10px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, x: 20, filter: 'blur(10px)' },
};

export default function PageTransition({ children }) {
  return (
    <motion.div
      variants={animations}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full relative"
    >
      {/* Cinematic Glass Slicer Overlay (Entrance) */}
      <motion.div 
        className="fixed inset-0 z-[100] pointer-events-none bg-indigo-500/10 backdrop-blur-3xl"
        initial={{ x: '0%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
      />
      
      {children}
    </motion.div>
  );
}
