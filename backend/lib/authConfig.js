const COOKIE_NAME = 'nexus_auth'
const TOKEN_LIFETIME_SECONDS = 60 * 60 * 8

function getJwtSecret() {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value at least 32 characters long')
  }

  return secret
}

function getCookieOptions() {
  const sameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase()
  const allowedSameSiteValues = ['lax', 'strict', 'none']

  if (!allowedSameSiteValues.includes(sameSite)) {
    throw new Error('COOKIE_SAME_SITE must be lax, strict, or none')
  }

  const secure = process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true'

  if (sameSite === 'none' && !secure) {
    throw new Error('COOKIE_SAME_SITE=none requires secure cookies and HTTPS')
  }

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  }
}

module.exports = {
  COOKIE_NAME,
  TOKEN_LIFETIME_SECONDS,
  getCookieOptions,
  getJwtSecret,
}
