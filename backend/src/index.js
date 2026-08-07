// AttendOS Production Server — Updated 2026-07-29

import dotenv from 'dotenv';

dotenv.config();
import express from 'express'
import cors from 'cors'
import authRoutes, { authenticateToken } from './routes/auth.js'
import paymentRoutes from './routes/payment.js'
import newsletterRoutes from './routes/newsletter.js'
import userRoutes from './routes/user.js'
import adminRoutes from './routes/admin.js'
import portalApp, { initPortalDB, checkAndMarkAbsent, checkAndMarkHalfDay } from './portalOriginal.js'
import { errorHandler } from './middleware/errorHandler.js'
import { initDB } from './db.js'
import { checkExpiredSubscriptions } from './middleware/subscription.js'
import { healSubscriptionCredentials } from './routes/payment.js'
import { Subscription } from './db.js'

const app = express()
const PORT = process.env.PORT || 5001

// ── CORS — production + local origins ──────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'https://attendos.vercel.app',
  'https://attendos.io',
  'https://www.attendos.io',
  process.env.FRONTEND_URL,
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, server-to-server, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.some(o => origin === o || origin.endsWith('.vercel.app'))) {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy: Origin ${origin} is not allowed`));
    }
  },
  credentials: true,
}))
app.use(express.json())

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AttendOS API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  })
})

import cmsRoutes from './routes/cms.js'

// Routes
app.use('/api', authRoutes)
app.use('/api/user', userRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/admin', authenticateToken, adminRoutes)
app.use('/api', newsletterRoutes)
app.use('/api/cms', cmsRoutes)
app.use(portalApp)

// Error handler
app.use(errorHandler)

// ── KEEP-ALIVE: Render free tier 15 min mein sleep ho jaata hai ────────────────
function keepAlive() {
  const backendUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`
  setInterval(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/health`)
      console.log(`⚡ Keep-alive ping: ${res.status}`)
    } catch (e) {
      console.log('⚠️ Keep-alive ping failed:', e.message)
    }
  }, 14 * 60 * 1000) // 14 minutes
}

// ── AUTO-EXPIRY CRON ──────────────────────────────────────────────────────────
function startSubscriptionCron() {
  checkExpiredSubscriptions();
  setInterval(checkExpiredSubscriptions, 60 * 60 * 1000);
  console.log('⏰ Subscription expiry cron started (runs every 60 minutes).');
}

// ── GLOBAL AUTO-HEAL: Sync all existing user portal credentials ──────────────
async function healAllSubscriptions() {
  try {
    const subs = await Subscription.findAll();
    for (const sub of subs) {
      await healSubscriptionCredentials(sub.userId);
    }
    console.log('🔧 All user subscription portal credentials healed & synced.');
  } catch (e) {
    console.warn('⚠️ Subscription heal warning:', e.message);
  }
}

import { startReportCron } from './utils/reportCron.js'

// Initialize Database and Start Intervals
Promise.all([initDB(), initPortalDB()]).then(async () => {
  console.log('📈 Starting Portal background jobs...');
  setInterval(checkAndMarkAbsent, 5 * 60 * 1000);
  setInterval(checkAndMarkHalfDay, 5 * 60 * 1000);
  startSubscriptionCron();
  startReportCron();
  await healAllSubscriptions();
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 AttendOS API running on http://localhost:${PORT}`)
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`)
  // Start keep-alive only in production
  if (process.env.NODE_ENV === 'production') {
    keepAlive()
    console.log('⚡ Keep-alive enabled (Render free tier protection)')
  }
})
