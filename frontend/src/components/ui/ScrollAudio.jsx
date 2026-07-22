import { useEffect, useRef } from 'react';
import { useLenis } from '@studio-freight/react-lenis';
import { useSoundEffect } from '../../hooks/useSoundEffect';

export default function ScrollAudio() {
  const { playSound } = useSoundEffect();
  const lastScrollTime = useRef(0);
  const scrollAccumulator = useRef(0);

  useLenis((lenis) => {
    if (!lenis) return;
    const now = Date.now();
    const velocity = lenis.velocity;
    
    // Decrease threshold for a grainier, continuous scratch feel
    if (Math.abs(velocity) > 0.1 && now - lastScrollTime.current > 45) {
      playSound('scroll');
      lastScrollTime.current = now;
    }
  });

  return null;
}
