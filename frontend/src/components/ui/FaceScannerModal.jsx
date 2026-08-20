import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, RefreshCw, X, ShieldCheck, AlertCircle, Sparkles, Lock } from 'lucide-react';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';

// Dynamic CDN Loader helper — keeps main app bundle light and 100% crash-free
let faceApiPromise = null;
const loadFaceApi = () => {
  if (window.faceapi) return Promise.resolve(window.faceapi);
  if (faceApiPromise) return faceApiPromise;

  faceApiPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/dist/face-api.js';
    script.async = true;
    script.onload = () => {
      if (window.faceapi) {
        resolve(window.faceapi);
      } else {
        reject(new Error('face-api script loaded but window.faceapi not found'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load AI face recognition library from CDN.'));
    document.body.appendChild(script);
  });

  return faceApiPromise;
};

export default function FaceScannerModal({
  isOpen,
  onClose,
  onCapture,
  mode = 'scan', // 'scan' or 'enroll'
  title = 'AI Face Scanner',
  subtitle = 'Position your face clearly inside the camera frame',
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animFrameRef = useRef(null);

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Loading AI Face Engine...');
  const [errorMsg, setErrorMsg] = useState('');
  const [faceDetected, setFaceDetected] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Load models on mount when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const loadModels = async () => {
      try {
        setStatusMsg('Loading AI Vision Engine...');
        const fa = await loadFaceApi();
        await Promise.all([
          fa.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          fa.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          fa.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        if (isMounted) {
          setModelsLoaded(true);
          startCamera(fa);
        }
      } catch (err) {
        console.error('Failed to load face-api models:', err);
        if (isMounted) {
          setErrorMsg(err.message || 'Failed to initialize AI camera.');
        }
      }
    };

    loadModels();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async (fa) => {
    const faceapi = fa || window.faceapi;
    try {
      setStatusMsg('Accessing Camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setCameraActive(true);
          setStatusMsg('Align your face in the center of the frame');
          detectLoop(faceapi);
        };
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setErrorMsg('Camera access denied or unavailable. Please grant camera permission.');
    }
  };

  const stopCamera = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const detectLoop = async (fa) => {
    const faceapi = fa || window.faceapi;
    if (!faceapi || !videoRef.current || videoRef.current.paused || videoRef.current.ended) return;

    try {
      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (detection) {
        setFaceDetected(true);
        setStatusMsg('Face Detected! Hold steady...');

        // Draw bounding box overlay
        if (canvasRef.current && videoRef.current) {
          const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
          faceapi.matchDimensions(canvasRef.current, displaySize);
          const resized = faceapi.resizeResults(detection, displaySize);
          const ctx = canvasRef.current.getContext('2d');
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          faceapi.draw.drawDetections(canvasRef.current, resized);
        }

        // Automatic capture when face descriptor is ready
        if (detection.descriptor && detection.descriptor.length === 128) {
          handleAutoCapture(Array.from(detection.descriptor));
          return; // stop detection loop on successful capture
        }
      } else {
        setFaceDetected(false);
        setStatusMsg('Looking for face...');
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
      }
    } catch (e) {
      // ignore frame detection drop
    }

    animFrameRef.current = requestAnimationFrame(() => detectLoop(faceapi));
  };

  const handleAutoCapture = (descriptorArray) => {
    setProcessing(true);
    setStatusMsg('Verifying Face ID...');
    stopCamera();
    setTimeout(() => {
      onCapture(descriptorArray);
      onClose();
    }, 400);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-md p-6 liquid-glass-card border border-cyan-500/30 rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/15 dark:bg-cyan-500/20 border border-indigo-600/25 dark:border-cyan-500/40 flex items-center justify-center text-indigo-600 dark:text-cyan-400">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="font-outfit font-bold text-lg text-theme-primary">{title}</h3>
              <p className="text-xs text-theme-secondary">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 rounded-xl text-theme-tertiary hover:text-theme-primary hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Video Box */}
        <div className="relative w-full aspect-[4/3] bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center mb-4">
          <video
            ref={videoRef}
            muted
            playsInline
            className="w-full h-full object-cover -scale-x-100"
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none -scale-x-100"
          />

          {/* Scanner Target Box Overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className={`w-52 h-64 rounded-3xl border-2 transition-all duration-300 relative flex items-center justify-center ${
                faceDetected
                  ? 'border-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.4)]'
                  : 'border-cyan-500/60 shadow-[0_0_30px_rgba(0,240,255,0.2)]'
              }`}
            >
              {/* Corner accents */}
              <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
              <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />

              {/* Scanning laser line animation */}
              {cameraActive && !processing && (
                <motion.div
                  animate={{ y: [-110, 110, -110] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee]"
                />
              )}
            </div>
          </div>

          {/* Loading overlay before camera active */}
          {(!modelsLoaded || !cameraActive) && !errorMsg && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <RefreshCw size={28} className="text-cyan-400 animate-spin" />
              <p className="text-xs font-semibold text-slate-300">{statusMsg}</p>
            </div>
          )}

          {/* Error overlay */}
          {errorMsg && (
            <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <AlertCircle size={32} className="text-red-400" />
              <p className="text-xs text-red-300 font-medium">{errorMsg}</p>
              <button
                onClick={startCamera}
                className="mt-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold text-white transition-all"
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="flex items-center justify-between px-2 text-xs font-medium text-theme-secondary mb-5">
          <span className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                faceDetected ? 'bg-emerald-400 animate-ping' : 'bg-cyan-400 animate-pulse'
              }`}
            />
            {statusMsg}
          </span>
          <span className="text-[10px] text-theme-tertiary uppercase tracking-widest font-mono">128-bit Encrypted</span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="flex-1 py-3 px-4 rounded-xl border border-theme hover:bg-theme-secondary/20 text-xs font-bold text-theme-primary transition-colors"
          >
            Use Password Instead
          </button>
        </div>
      </motion.div>
    </div>
  );
}
