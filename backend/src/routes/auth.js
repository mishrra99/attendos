import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { User } from '../db.js'

const router = Router()

// POST /api/register
router.post('/register-company', async (req, res) => {
  const { name, email, password } = req.body

  try {
    const existingUser = await User.findOne({ where: { email } })
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists.' })
    }

    const user = await User.create({ name, email, password })
    
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' })

    res.status(201).json({
      success: true,
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      },
      message: 'Registration successful.'
    })
  } catch (error) {
    console.error('❌ Registration error:', error)
    res.status(500).json({ success: false, message: 'Server error during registration.' })
  }
})

// POST /api/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body

  try {
    const user = await User.findOne({ where: { email } })
    if (!user || !(await user.validPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' })
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '24h' })

    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      },
      message: 'Login successful.'
    })
  } catch (error) {
    console.error('❌ Login error:', error)
    res.status(500).json({ success: false, message: 'Server error during login.' })
  }
})

// Middleware to protect routes
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) return res.status(401).json({ success: false, message: 'Access denied. No token provided.' })

  jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Invalid or expired token.' })
    req.user = user
    next()
  })
}

export default router
