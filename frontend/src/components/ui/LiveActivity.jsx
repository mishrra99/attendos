import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, User, Activity } from 'lucide-react';

const MOCK_EVENTS = [
  { name: 'Sarah J.', action: 'Checked in', location: 'London Hub' },
  { name: 'Mark R.', action: 'Started Shift', location: 'New York HQ' },
  { name: 'Alex P.', action: 'Face Verified', location: 'Remote (Berlin)' },
  { name: 'Elena K.', action: 'Checked in', location: 'Tokyo Office' },
  { name: 'David W.', action: 'Shift Ended', location: 'Texas Hub' },
  { name: 'Priya S.', action: 'Attendance Synced', location: 'Mumbai HQ' },
];

export default function LiveActivity() {
  const [event, setEvent] = useState(null);

  useEffect(() => {
    const triggerEvent = () => {
      const randomEvent = MOCK_EVENTS[Math.floor(Math.random() * MOCK_EVENTS.length)];
      setEvent({ ...randomEvent, id: Date.now() });
      
      // Auto-hide after 5 seconds
      setTimeout(() => setEvent(null), 5000);
    };

    // Initial delay
    const initialTimer = setTimeout(triggerEvent, 3000);
    
    // Repeat every 15-20 seconds
    const interval = setInterval(triggerEvent, 18000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="fixed bottom-6 left-6 z-[9999] pointer-events-none">
      <AnimatePresence>
        {event && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.9, filter: 'blur(10px)', transition: { duration: 0.3 } }}
            className="glass-card p-4 flex items-center gap-4 border border-white/10 shadow-2xl relative overflow-hidden group"
            style={{ minWidth: '240px' }}
          >
            {/* Pulsing Background Glow */}
            <div className="absolute inset-0 bg-indigo-500/5 animate-pulse" />
            
            <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center relative">
              <User size={18} className="text-indigo-400" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0a0a0c] animate-bounce" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white/90">{event.name}</span>
                <span className="text-[10px] text-indigo-400 font-mono flex items-center gap-1">
                  <Activity size={10} /> LIVE
                </span>
              </div>
              <span className="text-xs text-slate-400">{event.action}</span>
              <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-500">
                <MapPin size={10} />
                <span>{event.location}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
