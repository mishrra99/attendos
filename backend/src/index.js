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

const app = express()
const PORT = process.env.PORT || 5001

// Initialize Database


// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL,          // Vercel URL (set in Render env)
  ].filter(Boolean),
  credentials: true,
}))
app.use(express.json())

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AttendOS API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  })
})

// Routes
app.use('/api', authRoutes)
app.use('/api/user', userRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/admin', authenticateToken, adminRoutes)
app.use('/api', newsletterRoutes)
app.use(portalApp)

// Error handler
app.use(errorHandler)

// Initialize Database and Start Intervals
Promise.all([initDB(), initPortalDB()]).then(() => {
  console.log('📈 Starting Portal background jobs...');
  setInterval(checkAndMarkAbsent, 5 * 60 * 1000);
  setInterval(checkAndMarkHalfDay, 5 * 60 * 1000);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 AttendOS API running on http://localhost:${PORT}`)
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`)
})
