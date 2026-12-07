import jwt from 'jsonwebtoken'

export const sessionSecret = () => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.trim().length < 32 || secret === 'dev-secret-key') {
    throw new Error('Set JWT_SECRET to a random secret of at least 32 characters')
  }
  return secret
}

export const verifySession = (token) => jwt.verify(token, sessionSecret(), { algorithms: ['HS256'] })

// Database IDs and fallback Telegram IDs use separate namespaces.
export const socketPlayerId = (session) => {
  const { userId, telegramId } = session
  const valid = (id) => /^[1-9]\d{0,19}$/.test(String(id))
  if (!valid(telegramId)) throw new Error('Invalid session identity')
  if (userId != null && !valid(userId)) throw new Error('Invalid session identity')
  return userId == null ? `telegram:${telegramId}` : `user:${userId}`
}
