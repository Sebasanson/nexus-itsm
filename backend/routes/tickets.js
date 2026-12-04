const express = require('express')
const router = express.Router()
const prisma = require('../lib/prisma')
const authenticate = require('../middleware/authenticate')
const authorize = require('../middleware/authorize')

const STAFF_ROLES = ['Administrator', 'Technician']
const ALL_ROLES = ['Administrator', 'Technician', 'Employee']
const COMMENT_INCLUDE = {
  comments: { orderBy: { createdAt: 'asc' } },
}

router.use(authenticate)

function isEmployee(request) {
  return request.authUser.role === 'Employee'
}

function validId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function employeeOwnershipFilter(request) {
  return isEmployee(request) ? { requesterUserId: request.authUser.id } : {}
}

async function findVisibleTicket(request, id) {
  return prisma.ticket.findFirst({
    where: { id, ...employeeOwnershipFilter(request) },
  })
}

// Legacy requester names do not establish ownership. Employees only see tickets
// with a requesterUserId that matches their authenticated account.
router.get('/', async (request, response) => {
  try {
    const tickets = await prisma.ticket.findMany({
      where: employeeOwnershipFilter(request),
      include: COMMENT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    })

    return response.json(tickets)
  } catch (error) {
    console.error('Error fetching tickets:', error)
    return response.status(500).json({ error: 'Failed to fetch tickets' })
  }
})

// Employees can create tickets, but their identity and ownership are always
// derived from the authenticated account rather than request body values.
router.post('/', authorize(...ALL_ROLES), async (request, response) => {
  try {
    const {
      title,
      description,
      category,
      priority,
      status,
      requester,
      assignedTo,
    } = request.body || {}

    if (
      typeof title !== 'string' || !title.trim() ||
      typeof description !== 'string' || !description.trim() ||
      typeof category !== 'string' || !category.trim()
    ) {
      return response.status(400).json({ error: 'Title, description, and category are required' })
    }

    const employee = isEmployee(request)
    if (!employee && (typeof requester !== 'string' || !requester.trim())) {
      return response.status(400).json({ error: 'Requester is required' })
    }

    const ticket = await prisma.$transaction(async (transaction) => {
      // PostgreSQL sequences stay unique under concurrent creates and do not reuse numbers after deletes.
      const [counter] = await transaction.$queryRaw`SELECT nextval('ticket_number_seq') AS "nextNumber"`
      return transaction.ticket.create({
        data: {
          ticketNumber: `INC-${counter.nextNumber}`,
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          priority: employee ? 'Medium' : (priority || 'Medium'),
          status: employee ? 'Open' : (status || 'Open'),
          requester: employee ? request.authUser.name : requester.trim(),
          requesterUserId: employee ? request.authUser.id : null,
          assignedTo: employee ? null : (assignedTo || null),
        },
      })
    })

    return response.status(201).json(ticket)
  } catch (error) {
    console.error('Error creating ticket:', error)
    return response.status(500).json({ error: 'Failed to create ticket' })
  }
})

router.get('/:id', async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid ticket ID' })

  try {
    const ticket = await prisma.ticket.findFirst({
      where: { id, ...employeeOwnershipFilter(request) },
      include: COMMENT_INCLUDE,
    })

    if (!ticket) return response.status(404).json({ error: 'Ticket not found' })
    return response.json(ticket)
  } catch (error) {
    console.error('Error fetching ticket:', error)
    return response.status(500).json({ error: 'Failed to fetch ticket' })
  }
})

// Technicians may change only status, priority, and assignment. Existing clients
// may send unchanged fields with PUT; attempted changes to protected fields fail.
router.put('/:id', authorize(...STAFF_ROLES), async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid ticket ID' })

  try {
    const existingTicket = await prisma.ticket.findUnique({ where: { id } })
    if (!existingTicket) return response.status(404).json({ error: 'Ticket not found' })

    const body = request.body || {}
    const staffEditableFields = ['priority', 'status', 'assignedTo']
    const fullEditableFields = [
      'ticketNumber', 'title', 'description', 'category', 'priority', 'status', 'requester', 'assignedTo',
    ]
    const editableFields = request.authUser.role === 'Administrator'
      ? fullEditableFields
      : staffEditableFields

    if (request.authUser.role === 'Technician') {
      const protectedFields = ['ticketNumber', 'title', 'description', 'category', 'requester', 'requesterUserId']
      const attemptsToChangeProtectedField = protectedFields.some(
        (field) => Object.prototype.hasOwnProperty.call(body, field) && body[field] !== existingTicket[field],
      )
      if (attemptsToChangeProtectedField) {
        return response.status(403).json({ error: 'Technicians may only change ticket status, priority, or assignment' })
      }
    }

    const data = {}
    for (const field of editableFields) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        data[field] = field === 'assignedTo' ? (body[field] || null) : body[field]
      }
    }

    if (Object.keys(data).length === 0) {
      return response.status(400).json({ error: 'No permitted ticket changes were provided' })
    }

    const ticket = await prisma.ticket.update({ where: { id }, data })
    return response.json(ticket)
  } catch (error) {
    console.error('Error updating ticket:', error)
    return response.status(500).json({ error: 'Failed to update ticket' })
  }
})

router.delete('/:id', authorize('Administrator'), async (request, response) => {
  const id = validId(request.params.id)
  if (!id) return response.status(400).json({ error: 'Invalid ticket ID' })

  try {
    const existingTicket = await prisma.ticket.findUnique({ where: { id } })
    if (!existingTicket) return response.status(404).json({ error: 'Ticket not found' })

    await prisma.ticket.delete({ where: { id } })
    return response.json({ message: 'Ticket deleted successfully' })
  } catch (error) {
    console.error('Error deleting ticket:', error)
    return response.status(500).json({ error: 'Failed to delete ticket' })
  }
})

router.get('/:id/comments', async (request, response) => {
  const ticketId = validId(request.params.id)
  if (!ticketId) return response.status(400).json({ error: 'Invalid ticket ID' })

  try {
    const ticket = await findVisibleTicket(request, ticketId)
    if (!ticket) return response.status(404).json({ error: 'Ticket not found' })

    const comments = await prisma.ticketComment.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
    })
    return response.json(comments)
  } catch (error) {
    console.error('Error fetching comments:', error)
    return response.status(500).json({ error: 'Failed to fetch comments' })
  }
})

router.post('/:id/comments', authorize(...ALL_ROLES), async (request, response) => {
  const ticketId = validId(request.params.id)
  if (!ticketId) return response.status(400).json({ error: 'Invalid ticket ID' })

  const { message } = request.body || {}
  if (typeof message !== 'string' || !message.trim()) {
    return response.status(400).json({ error: 'Message is required' })
  }

  try {
    const ticket = await findVisibleTicket(request, ticketId)
    if (!ticket) return response.status(404).json({ error: 'Ticket not found' })

    const comment = await prisma.ticketComment.create({
      data: {
        ticketId,
        message: message.trim(),
        author: request.authUser.name,
      },
    })
    return response.status(201).json(comment)
  } catch (error) {
    console.error('Error creating comment:', error)
    return response.status(500).json({ error: 'Failed to create comment' })
  }
})

module.exports = router
