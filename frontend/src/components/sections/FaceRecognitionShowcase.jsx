import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ScanFace, CheckCircle2, ShieldCheck, Cpu, Zap, Activity, Clock } from 'lucide-react'

export default function FaceRecognitionShowcase() {
  const [scanState, setScanState] = useState('idle') // idle, scanning, verified

  const runSimulation = () => {
    setScanState('scanning')
    setTimeout(() => {
      setScanState('verified')
      setTimeout(() => {
        setScanState('idle')
      }, 4000)
    }, 2000)
  }

  return (
    <section className="section-padding relative overflow-hidden bg-theme-secondary/60 border-y border-theme" id="terminal">
      <div className="ambient-glow bg-[#c2512d]/14 top-1/2 -left-24 -translate-y-1/2" />
      <div className="ambient-glow bg-[#246353]/14 top-1/2 -right-24 -translate-y-1/2" />

      <div className="container-narrow mx-auto relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Technical Narrative */}
          <div className="lg:col-span-6 text-left">
            <span className="eyebrow mb-4">
              Neural Vision Engine
            </span>
            <h2 className="font-outfit text-3xl sm:text-4xl lg:text-[2.7rem] font-semibold text-theme-primary mb-6 tracking-[-0.035em]">
              Biometrics that work <br />
              <span className="gradient-text">at the speed of light.</span>
            </h2>
            <p className="text-theme-secondary text-base sm:text-lg leading-relaxed mb-8">
              AttendOS uses lightweight WebAssembly neural networks running right in the client browser. No expensive custom cameras or proprietary readers required.
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl nm-inset text-[var(--accent)] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Cpu size={17} />
                </div>
                <div>
                  <h4 className="font-outfit font-semibold text-sm text-theme-primary">
                    128-D Vector Embeddings
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Images are converted to irreversible mathematical vectors. Raw facial images are never stored unencrypted.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl nm-inset text-[var(--sage)] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <ShieldCheck size={17} />
                </div>
                <div>
                  <h4 className="font-outfit font-semibold text-sm text-theme-primary">
                    Hardware Liveness & Anti-Spoofing
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Micro-expression and depth checks prevent fraud from printed photos, screen replays, or proxy attempts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl nm-inset text-[var(--ochre)] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Zap size={17} />
                </div>
                <div>
                  <h4 className="font-outfit font-semibold text-sm text-theme-primary">
                    Sub-Second Verification
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Average verification latency of 180–240ms enables high-throughput shift clock-ins without bottlenecks.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={runSimulation}
                disabled={scanState !== 'idle'}
                className="btn-primary text-xs py-3 px-6 disabled:opacity-50"
              >
                <ScanFace size={16} />
                <span>{scanState === 'idle' ? 'Trigger Simulator Scan' : 'Simulation Running...'}</span>
              </button>
              <span className="text-[11px] text-theme-tertiary font-mono">Interactive demonstration</span>
            </div>
          </div>

          {/* Right Column: Machined Ceramic Kiosk Terminal */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md glass-card rounded-[30px] p-5 relative">
              {/* Terminal Title Bar */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-theme">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
                  <span className="text-xs font-mono font-semibold text-theme-primary">CAMERA TERMINAL KIOSK</span>
                </div>
                <span className="text-[10px] font-mono text-theme-tertiary uppercase">Status: Ready</span>
              </div>

              {/* Camera Scanner Recessed Hardware Screen */}
              <div className="relative w-full h-72 rounded-2xl overflow-hidden nm-screen flex items-center justify-center p-4">
                {/* Background Dot Grid */}
                <div className="absolute inset-0 dot-grid opacity-70" />

                {/* Idle View */}
                {scanState === 'idle' && (
                  <div className="flex flex-col items-center text-center z-10">
                    <div className="relative w-24 h-24 rounded-full flex items-center justify-center mb-3">
                      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-spin-slow" fill="none" aria-hidden="true">
                        <circle cx="50" cy="50" r="46" stroke="rgba(244,241,234,0.28)" strokeWidth="1.2" strokeDasharray="4 6" />
                        <path d="M50 4 A46 46 0 0 1 92 32" stroke="#e0714d" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      <ScanFace size={36} className="text-[#f4f1ea]" />
                    </div>
                    <p className="text-xs font-mono text-[#d0cac0]">Position face within camera view</p>
                    <button
                      onClick={runSimulation}
                      className="mt-4 px-4 py-1.5 rounded-full bg-[#e0714d] hover:bg-[#ea8360] text-[#191816] text-xs font-semibold transition-all"
                    >
                      Start Recognition Demo
                    </button>
                  </div>
                )}

                {/* Scanning View */}
                {scanState === 'scanning' && (
                  <div className="relative w-full h-full flex flex-col items-center justify-center z-10">
                    <div className="absolute left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#e0714d] to-transparent animate-laser" />
                    <div className="relative w-36 h-36 rounded-full flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-[#e0714d]/50 animate-radar-pulse" />
                      <svg viewBox="0 0 150 150" className="absolute inset-0 w-full h-full animate-spin-slow" fill="none" aria-hidden="true">
                        <circle cx="75" cy="75" r="70" stroke="#e0714d" strokeWidth="2" strokeDasharray="16 10" />
                      </svg>
                      <ScanFace size={46} className="text-[#f4f1ea]" />
                    </div>
                    <div className="mt-4 text-center">
                      <span className="text-xs font-mono font-semibold text-[#f49b7d] bg-white/10 px-3 py-1 rounded-full border border-white/15">
                        Analyzing 128 Landmarks...
                      </span>
                    </div>
                  </div>
                )}

                {/* Verified View */}
                {scanState === 'verified' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center text-center z-10"
                  >
                    <div className="w-16 h-16 rounded-full bg-[#58bea5]/20 border-2 border-[#58bea5] flex items-center justify-center mb-3">
                      <CheckCircle2 size={36} className="text-[#58bea5]" />
                    </div>
                    <div className="text-sm font-semibold text-[#f4f1ea] mb-0.5">Identity Verified</div>
                    <div className="text-xs text-[#58bea5] font-mono">Attendance Marked — On Time</div>
                    <div className="mt-3 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-mono text-[#d0cac0]">
                      Match Confidence: 99.9% • Latency: 210ms
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Terminal Bottom Controls */}
              <div className="mt-4 flex items-center justify-between text-[11px] font-mono text-theme-tertiary pt-2 border-t border-theme">
                <span>Hardware: Active</span>
                <span>Anti-Spoofing: Level 2</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
