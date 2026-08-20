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
    <section className="section-padding relative overflow-hidden bg-theme-secondary/40 border-y border-theme" id="terminal">
      {/* Ambient Lighting */}
      <div className="ambient-glow bg-cyan-500/15 top-1/2 -left-20 -translate-y-1/2" />
      <div className="ambient-glow bg-indigo-500/15 top-1/2 -right-20 -translate-y-1/2" />

      <div className="container-narrow mx-auto relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Technical Narrative */}
          <div className="lg:col-span-6 text-left">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 glass border border-cyan-500/30 text-cyan-400">
              Neural Vision Engine
            </span>
            <h2 className="font-outfit text-3xl sm:text-4xl lg:text-5xl font-extrabold text-theme-primary mb-6 tracking-tight">
              Biometrics that work <br />
              <span className="gradient-text">at the speed of light.</span>
            </h2>
            <p className="text-theme-secondary text-base sm:text-lg leading-relaxed mb-8">
              AttendOS uses lightweight WebAssembly neural networks running right in the client browser. No expensive custom cameras or proprietary readers required.
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center flex-shrink-0 mt-0.5 border border-cyan-500/20">
                  <Cpu size={16} />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-sm text-theme-primary">
                    128-D Vector Embeddings
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Images are converted to irreversible mathematical vectors. Raw facial images are never stored unencrypted.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0 mt-0.5 border border-indigo-500/20">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-sm text-theme-primary">
                    Hardware Liveness & Anti-Spoofing
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Micro-expression and depth checks prevent fraud from printed photos, screen replays, or proxy attempts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5 border border-emerald-500/20">
                  <Zap size={16} />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-sm text-theme-primary">
                    Sub-Second Verification
                  </h4>
                  <p className="text-xs text-theme-secondary leading-relaxed mt-0.5">
                    Average verification latency of 180–240ms enables high-throughput shift clock-ins without bottlenecks.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <button
                onClick={runSimulation}
                disabled={scanState !== 'idle'}
                className="btn-primary text-xs py-3 px-6 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
              >
                <ScanFace size={16} />
                <span>{scanState === 'idle' ? 'Trigger Simulator Scan' : 'Simulation Running...'}</span>
              </button>
              <span className="text-[11px] text-theme-tertiary">Interactive demonstration</span>
            </div>
          </div>

          {/* Right Column: Interactive Terminal HUD */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md glass-card rounded-2xl p-5 border border-cyan-500/30 shadow-2xl relative">
              {/* Terminal Title Bar */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-theme">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-xs font-mono font-bold text-cyan-400">CAMERA TERMINAL KIOSK</span>
                </div>
                <span className="text-[10px] font-mono text-theme-tertiary uppercase">Status: Ready</span>
              </div>

              {/* Camera Scanner Viewport */}
              <div className="relative w-full h-72 rounded-xl overflow-hidden bg-theme-primary border border-theme flex items-center justify-center p-4">
                {/* Background Grid */}
                <div className="absolute inset-0 hologram-grid opacity-25" />

                {/* Idle View */}
                {scanState === 'idle' && (
                  <div className="flex flex-col items-center text-center z-10">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-cyan-400/50 flex items-center justify-center mb-3">
                      <ScanFace size={36} className="text-cyan-400" />
                    </div>
                    <p className="text-xs font-mono text-theme-secondary">Position face within camera view</p>
                    <button
                      onClick={runSimulation}
                      className="mt-4 px-4 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-bold transition-all"
                    >
                      Start Recognition Demo
                    </button>
                  </div>
                )}

                {/* Scanning View */}
                {scanState === 'scanning' && (
                  <div className="relative w-full h-full flex flex-col items-center justify-center z-10">
                    {/* Laser Sweep */}
                    <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-laser shadow-[0_0_15px_#00F0FF]" />

                    {/* Target Reticle */}
                    <div className="relative w-36 h-36 rounded-2xl border-2 border-cyan-400 flex items-center justify-center animate-pulse">
                      <ScanFace size={48} className="text-cyan-400" />
                    </div>

                    <div className="mt-4 text-center">
                      <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded border border-cyan-500/30">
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
                    <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                      <CheckCircle2 size={36} className="text-emerald-400" />
                    </div>
                    <div className="text-sm font-bold text-theme-primary mb-0.5">Identity Verified</div>
                    <div className="text-xs text-emerald-400 font-mono">Attendance Marked — On Time</div>
                    <div className="mt-3 px-3 py-1 rounded bg-theme-secondary border border-theme text-[10px] font-mono text-theme-tertiary">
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
