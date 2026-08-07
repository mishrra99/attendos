import jwt from 'jsonwebtoken'
import { User } from '../db.js'
import { getJwtSecret } from '../utils/jwtSecret.js'

export const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No token provided.' })
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, getJwtSecret())
    let user = null

    if (decoded.id) {
      try {
        user = await User.findByPk(decoded.id)
      } catch (e) {}

      if (!user) {
        return res.status(401).json({ success: false, message: 'User account no longer exists.' })
      }
    } else {
      return res.status(401).json({ success: false, message: 'Invalid token structure.' })
    }

    const userObj = user.toJSON ? user.toJSON() : user
    if (!userObj.tenantId) userObj.tenantId = userObj.id
    req.user = userObj
    next()
  } catch (error) {
    console.error('❌ Auth middleware error:', error)
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
  }
}
