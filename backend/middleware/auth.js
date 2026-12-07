import { verifySession } from '../utils/session.js'

function bearer(req) {
  return /^Bearer (\S+)$/i.exec(req.headers.authorization || '')?.[1]
}

export const authenticateToken = (req, res, next) => {
  const token = bearer(req)
  if (!token) return res.status(401).json({ error: 'Access token required' })
  try {
    req.user = verifySession(token)
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' })
  }
  next()
}

export const optionalAuth = (req, res, next) => {
  const token = bearer(req)
  if (token) {
    try { req.user = verifySession(token) } catch { /* Treat invalid tokens as anonymous. */ }
  }
  next()
}
