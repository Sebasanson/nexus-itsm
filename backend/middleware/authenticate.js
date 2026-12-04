const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')
const { COOKIE_NAME, getJwtSecret } = require('../lib/authConfig')

function readCookie(request, cookieName) {
  const cookieHeader = request.headers.cookie
  if (!cookieHeader) return null

  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=')
    if (separatorIndex < 0) continue

    const name = part.slice(0, separatorIndex).trim()
    if (name !== cookieName) continue

    try {
      return decodeURIComponent(part.slice(separatorIndex + 1).trim())
    } catch {
      return null
    }
  }

  return null
}

async function authenticate(request, response, next) {
  const token = readCookie(request, COOKIE_NAME)
  if (!token) {
    return response.status(401).json({ error: 'Authentication required' })
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'nexus-itsm',
      audience: 'nexus-itsm-client',
    })
    const userId = Number(payload.sub)

    if (!Number.isInteger(userId) || userId <= 0) {
      return response.status(401).json({ error: 'Authentication required' })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        status: true,
      },
    })

    if (!user || user.status !== 'Active') {
      return response.status(401).json({ error: 'Authentication required' })
    }

    request.authUser = user
    return next()
  } catch {
    return response.status(401).json({ error: 'Authentication required' })
  }
}

module.exports = authenticate
