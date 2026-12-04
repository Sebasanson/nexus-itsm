const express = require('express')
const router = express.Router()
const prisma = require('../lib/prisma')
const authenticate = require('../middleware/authenticate')
const authorize = require('../middleware/authorize')

const ASSET_MANAGERS = ['Administrator', 'Technician']

router.use(authenticate)

function validId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

router.get('/', authorize(...ASSET_MANAGERS), async (request, response) => {
  try {
    const assets = await prisma.asset.findMany({
      include: {
        history: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return response.json(assets)
  } catch (error) {
    console.error('Error retrieving assets:', error)
    return response.status(500).json({ error: 'Failed to retrieve assets' })
  }
})

router.post('/', authorize('Administrator'), async (request, response) => {
  try {
    const { assetTag, name, type, assignedTo, status } = request.body || {}

    if (
      typeof assetTag !== 'string' || !assetTag.trim() ||
      typeof name !== 'string' || !name.trim() ||
      typeof type !== 'string' || !type.trim()
    ) {
      return response.status(400).json({ error: 'Asset tag, name, and type are required' })
    }

    const asset = await prisma.asset.create({
      data: {
        assetTag: assetTag.trim(),
        name: name.trim(),
        type: type.trim(),
        assignedTo: assignedTo || null,
        status: status || 'Available',
        history: {
          create: {
            action: 'Created',
            details: `Asset ${assetTag.trim()} was created`,
            performedBy: request.authUser.name,
          },
        },
      },
      include: { history: true },
    })

    return response.status(201).json(asset)
  } catch (error) {
    console.error('Error creating asset:', error)
    return response.status(500).json({ error: 'Failed to create asset' })
  }
})

router.put('/:id', authorize(...ASSET_MANAGERS), async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid asset ID' })

  try {
    const existingAsset = await prisma.asset.findUnique({ where: { id } })
    if (!existingAsset) return response.status(404).json({ error: 'Asset not found' })

    const body = request.body || {}
    const isTechnician = request.authUser.role === 'Technician'

    if (isTechnician) {
      const protectedFields = ['assetTag', 'name', 'type']
      const attemptsToChangeProtectedField = protectedFields.some(
        (field) => Object.prototype.hasOwnProperty.call(body, field) && body[field] !== existingAsset[field],
      )
      if (attemptsToChangeProtectedField) {
        return response.status(403).json({ error: 'Technicians may only change asset assignment or status' })
      }
    }

    const oldAssignedTo = existingAsset.assignedTo || 'Unassigned'
    const newAssignedTo = Object.prototype.hasOwnProperty.call(body, 'assignedTo')
      ? (body.assignedTo || 'Unassigned')
      : oldAssignedTo
    const newStatus = body.status ?? existingAsset.status
    const historyEntries = []
    const performedBy = request.authUser.name

    if (oldAssignedTo !== newAssignedTo) {
      historyEntries.push({
        action: newAssignedTo === 'Unassigned' ? 'Returned' : 'Assigned',
        details: newAssignedTo === 'Unassigned'
          ? `Unassigned from ${oldAssignedTo}`
          : `Assigned to ${newAssignedTo}`,
        performedBy,
      })
    }

    if (existingAsset.status !== newStatus) {
      const knownStatusActions = {
        Maintenance: ['Maintenance', 'Asset moved into Maintenance'],
        Retired: ['Retired', 'Asset marked as Retired'],
        Available: ['Available', 'Asset marked as Available'],
      }
      const [action, details] = knownStatusActions[newStatus] || [
        'Status Changed',
        `Status changed from ${existingAsset.status} to ${newStatus}`,
      ]
      historyEntries.push({ action, details, performedBy })
    }

    const data = {
      assignedTo: newAssignedTo === 'Unassigned' ? null : newAssignedTo,
      status: newStatus,
      history: { create: historyEntries },
    }

    if (!isTechnician) {
      if (Object.prototype.hasOwnProperty.call(body, 'assetTag')) data.assetTag = body.assetTag
      if (Object.prototype.hasOwnProperty.call(body, 'name')) data.name = body.name
      if (Object.prototype.hasOwnProperty.call(body, 'type')) data.type = body.type
    }

    const asset = await prisma.asset.update({
      where: { id },
      data,
      include: { history: { orderBy: { createdAt: 'desc' } } },
    })

    return response.json(asset)
  } catch (error) {
    console.error('Error updating asset:', error)
    return response.status(500).json({ error: 'Failed to update asset' })
  }
})

router.delete('/:id', authorize('Administrator'), async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid asset ID' })

  try {
    const existingAsset = await prisma.asset.findUnique({ where: { id }, select: { id: true } })
    if (!existingAsset) return response.status(404).json({ error: 'Asset not found' })

    await prisma.asset.delete({ where: { id } })
    return response.json({ message: 'Asset deleted successfully' })
  } catch (error) {
    console.error('Error deleting asset:', error)
    return response.status(500).json({ error: 'Failed to delete asset' })
  }
})

module.exports = router
