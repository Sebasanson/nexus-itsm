const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')
const authenticate = require('../middleware/authenticate')
const {
  COOKIE_NAME,
  TOKEN_LIFETIME_SECONDS,
  getCookieOptions,
  getJwtSecret,
} = require('../lib/authConfig')

const router = express.Router()
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    status: user.status,
  }
}

router.post('/login', async (request, response) => {
  const { email, password } = request.body || {}

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim().length === 0 ||
    email.trim().length > 254 ||
    !EMAIL_PATTERN.test(email.trim()) ||
    password.length === 0 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return response.status(400).json({ error: 'A valid email and password are required' })
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    })
    const passwordMatches = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false

    if (!user || !passwordMatches || user.status !== 'Active') {
      return response.status(401).json({ error: 'Invalid email or password' })
    }

    const token = jwt.sign({}, getJwtSecret(), {
      algorithm: 'HS256',
      subject: String(user.id),
      issuer: 'nexus-itsm',
      audience: 'nexus-itsm-client',
      expiresIn: TOKEN_LIFETIME_SECONDS,
    })

    response.cookie(COOKIE_NAME, token, getCookieOptions())
    return response.json({ user: toSafeUser(user) })
  } catch (error) {
    console.error('Authentication login failed:', error)
    return response.status(500).json({ error: 'Login could not be completed' })
  }
})

router.post('/logout', (request, response) => {
  const cookieOptions = getCookieOptions()
  delete cookieOptions.maxAge
  response.clearCookie(COOKIE_NAME, cookieOptions)
  return response.json({ message: 'Logged out' })
})

router.get('/me', authenticate, (request, response) => {
  return response.json({ user: request.authUser })
})

module.exports = router
