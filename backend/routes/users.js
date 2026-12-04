const express = require('express')
const bcrypt = require('bcryptjs')
const router = express.Router()
const prisma = require('../lib/prisma')
const authenticate = require('../middleware/authenticate')
const authorize = require('../middleware/authorize')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_ROLES = ['Administrator', 'Technician', 'Employee']
const SAFE_USER_FIELDS = {
  id: true,
  name: true,
  email: true,
  role: true,
  department: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}

router.use(authenticate, authorize('Administrator'))

function validId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function validProfileFields({ name, email, department }) {
  return (
    typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 120 &&
    typeof email === 'string' && email.trim().length <= 254 && EMAIL_PATTERN.test(email.trim()) &&
    typeof department === 'string' && department.trim().length > 0 && department.trim().length <= 120
  )
}

router.get('/', async (request, response) => {
  try {
    const users = await prisma.user.findMany({
      select: SAFE_USER_FIELDS,
      orderBy: { createdAt: 'asc' },
    })
    return response.json(users)
  } catch (error) {
    console.error('Error listing users:', error)
    return response.status(500).json({ error: 'Failed to list users' })
  }
})

router.post('/', async (request, response) => {
  const { name, email, department, role, password } = request.body || {}
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!validProfileFields({ name, email: normalizedEmail, department })) {
    return response.status(400).json({ error: 'Valid name, email, and department are required' })
  }
  if (!VALID_ROLES.includes(role)) {
    return response.status(400).json({ error: 'A valid role is required' })
  }
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ error: 'Password must be between 12 and 72 UTF-8 bytes' })
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        department: department.trim(),
        role,
        passwordHash,
        status: 'Active',
      },
      select: SAFE_USER_FIELDS,
    })
    return response.status(201).json(user)
  } catch (error) {
    if (error.code === 'P2002') return response.status(409).json({ error: 'A user with that email already exists' })
    console.error('Error creating user:', error)
    return response.status(500).json({ error: 'Failed to create user' })
  }
})

router.put('/:id', async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid user ID' })

  const body = request.body || {}
  const allowedFields = ['name', 'email', 'department', 'role']
  const unsupportedField = Object.keys(body).some((field) => !allowedFields.includes(field))
  if (unsupportedField) return response.status(400).json({ error: 'Only name, email, department, and role may be edited' })

  const data = {}
  if (Object.prototype.hasOwnProperty.call(body, 'name')) data.name = body.name
  if (Object.prototype.hasOwnProperty.call(body, 'email')) {
    data.email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : body.email
  }
  if (Object.prototype.hasOwnProperty.call(body, 'department')) data.department = body.department
  if (Object.prototype.hasOwnProperty.call(body, 'role')) data.role = body.role

  if (Object.keys(data).length === 0) return response.status(400).json({ error: 'At least one editable field is required' })
  if (data.name !== undefined && (typeof data.name !== 'string' || !data.name.trim() || data.name.trim().length > 120)) {
    return response.status(400).json({ error: 'Name must be between 1 and 120 characters' })
  }
  if (data.email !== undefined && (typeof data.email !== 'string' || data.email.length > 254 || !EMAIL_PATTERN.test(data.email))) {
    return response.status(400).json({ error: 'A valid email is required' })
  }
  if (data.department !== undefined && (typeof data.department !== 'string' || !data.department.trim() || data.department.trim().length > 120)) {
    return response.status(400).json({ error: 'Department must be between 1 and 120 characters' })
  }
  if (data.role !== undefined && !VALID_ROLES.includes(data.role)) {
    return response.status(400).json({ error: 'A valid role is required' })
  }

  if (data.name !== undefined) data.name = data.name.trim()
  if (data.department !== undefined) data.department = data.department.trim()

  try {
    const result = await prisma.$transaction(async (transaction) => {
      // Serialize administrator changes so concurrent requests cannot remove the last active admin.
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(2147483647, 21024)::text AS lock`
      const existingUser = await transaction.user.findUnique({ where: { id } })
      if (!existingUser) return { error: 'User not found', status: 404 }

      if (existingUser.status === 'Active' && existingUser.role === 'Administrator' && data.role && data.role !== 'Administrator') {
        const activeAdministrators = await transaction.user.count({ where: { role: 'Administrator', status: 'Active' } })
        if (activeAdministrators <= 1) {
          return { error: 'The last active Administrator cannot be demoted', status: 409 }
        }
      }

      const user = await transaction.user.update({
        where: { id },
        data,
        select: SAFE_USER_FIELDS,
      })
      return { user }
    })
    if (result.error) return response.status(result.status).json({ error: result.error })
    return response.json(result.user)
  } catch (error) {
    if (error.code === 'P2002') return response.status(409).json({ error: 'A user with that email already exists' })
    console.error('Error updating user:', error)
    return response.status(500).json({ error: 'Failed to update user' })
  }
})

router.patch('/:id/status', async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid user ID' })

  const { status } = request.body || {}
  if (!['Active', 'Inactive'].includes(status)) {
    return response.status(400).json({ error: 'Status must be Active or Inactive' })
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(2147483647, 21024)::text AS lock`
      const existingUser = await transaction.user.findUnique({ where: { id } })
      if (!existingUser) return { error: 'User not found', status: 404 }

      if (
        status === 'Inactive' &&
        existingUser.status === 'Active' &&
        existingUser.role === 'Administrator'
      ) {
        const activeAdministrators = await transaction.user.count({ where: { role: 'Administrator', status: 'Active' } })
        if (activeAdministrators <= 1) {
          return { error: 'The last active Administrator cannot be deactivated', status: 409 }
        }
      }

      const user = await transaction.user.update({
        where: { id },
        data: { status },
        select: SAFE_USER_FIELDS,
      })
      return { user }
    })
    if (result.error) return response.status(result.status).json({ error: result.error })
    return response.json(result.user)
  } catch (error) {
    console.error('Error changing user status:', error)
    return response.status(500).json({ error: 'Failed to change user status' })
  }
})

module.exports = router
