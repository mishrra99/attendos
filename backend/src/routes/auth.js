import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { User } from '../db.js'
import { authLimiter } from '../middleware/rateLimiter.js'
import { getJwtSecret } from '../utils/jwtSecret.js'

const router = Router()

// POST /api/register
router.post('/register-company', authLimiter, async (req, res) => {
  const { name, email, password } = req.body

  try {
    const existingUser = await User.findOne({ where: { email } })
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists.' })
    }

    const user = await User.create({ name, email, password, role: 'admin' })
    
    const token = jwt.sign({ id: user.id, role: user.role || 'admin', tenantId: user.tenantId || user.id }, getJwtSecret(), { expiresIn: '24h' })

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
router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body

  try {
    const user = await User.findOne({ where: { email } })
    if (!user || !(await user.validPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' })
    }

    const token = jwt.sign({ id: user.id, role: user.role || 'admin', tenantId: user.tenantId || user.id }, getJwtSecret(), { expiresIn: '24h' })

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

// Euclidean distance helper for 128-float face descriptors
const euclideanDistance = (arr1, arr2) => {
  if (!arr1 || !arr2 || arr1.length !== arr2.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < arr1.length; i++) {
    const diff = arr1[i] - arr2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
};

// POST /api/face-login — Unrestricted face login for any registered user/admin
router.post('/face-login', authLimiter, async (req, res) => {
  const { descriptor } = req.body;
  if (!descriptor || !Array.isArray(descriptor) || descriptor.length !== 128) {
    return res.status(400).json({ success: false, message: 'Invalid face descriptor format.' });
  }

  try {
    const Op = (await import('sequelize')).Op;
    const users = await User.findAll({
      where: {
        faceDescriptor: { [Op.ne]: null }
      }
    });

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No Face ID has been set up yet on this account. Please sign in with password first and set up Face ID in account settings.'
      });
    }

    let bestMatch = null;
    let minDistance = Infinity;

    for (const user of users) {
      const stored = typeof user.faceDescriptor === 'string' ? JSON.parse(user.faceDescriptor) : user.faceDescriptor;
      const dist = euclideanDistance(descriptor, stored);
      if (dist < minDistance) {
        minDistance = dist;
        bestMatch = user;
      }
    }

    // Threshold 0.45 for strict matching
    if (!bestMatch || minDistance >= 0.45) {
      return res.status(401).json({
        success: false,
        message: 'Face not recognized. Please sign in with email and password or enroll your face in account settings.'
      });
    }

    const token = jwt.sign({ id: bestMatch.id, role: bestMatch.role || 'user', tenantId: bestMatch.tenantId || bestMatch.id }, getJwtSecret(), { expiresIn: '24h' });

    res.json({
      success: true,
      data: {
        token,
        user: { id: bestMatch.id, name: bestMatch.name, email: bestMatch.email, role: bestMatch.role }
      },
      message: `Welcome back, ${bestMatch.name.split(' ')[0]}!`
    });
  } catch (error) {
    console.error('❌ Face login error:', error);
    res.status(500).json({ success: false, message: 'Server error during face authentication.' });
  }
})

// Middleware to protect routes
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) return res.status(401).json({ success: false, message: 'Access denied. No token provided.' })

  jwt.verify(token, getJwtSecret(), (err, user) => {
    if (err) return res.status(403).json({ success: false, message: 'Invalid or expired token.' })
    req.user = user
    next()
  })
}

export default router
