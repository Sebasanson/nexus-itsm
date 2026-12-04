process.env.NEXUS_ENV = 'demo'

const bcrypt = require('bcryptjs')
const loadEnvironment = require('../lib/loadEnvironment')

const DEMO_DATABASE = 'nexus_itsm_demo'
const PASSWORD_FIELDS = [
  'DEMO_ADMIN_PASSWORD',
  'DEMO_TECHNICIAN_PASSWORD',
  'DEMO_JAMES_PASSWORD',
  'DEMO_SARAH_PASSWORD',
]

class DemoSeedError extends Error {}

let currentSeedStep = 'environment selection'

const SAFE_ERROR_NAMES = new Set([
  'DemoSeedError',
  'Error',
  'PrismaClientInitializationError',
  'PrismaClientKnownRequestError',
  'PrismaClientUnknownRequestError',
  'PrismaClientValidationError',
  'TypeError',
])

function safeErrorDetails(error) {
  const name = SAFE_ERROR_NAMES.has(error?.name) ? error.name : 'Error'
  const code = typeof error?.code === 'string' && /^[A-Z][0-9]{4}$/.test(error.code)
    ? error.code
    : null

  if (error instanceof DemoSeedError) {
    return { name, code, message: error.message }
  }

  if (code) {
    return { name, code, message: 'A Prisma database operation failed; detailed error text was withheld.' }
  }

  if (name === 'PrismaClientInitializationError') {
    return { name, code, message: 'Prisma could not initialize its database connection; detailed error text was withheld.' }
  }

  return { name, code, message: 'An unexpected error occurred; detailed error text was withheld.' }
}

function date(value) {
  return new Date(value)
}

const accounts = [
  { key: 'admin', name: 'Avery Stone', email: 'avery.stone@nexus-demo.test', role: 'Administrator', department: 'IT' },
  { key: 'technician', name: 'Alex Morgan', email: 'alex.morgan@nexus-demo.test', role: 'Technician', department: 'IT Support' },
  { key: 'james', name: 'James Wilson', email: 'james.wilson@nexus-demo.test', role: 'Employee', department: 'Operations' },
  { key: 'sarah', name: 'Sarah Johnson', email: 'sarah.johnson@nexus-demo.test', role: 'Employee', department: 'Finance' },
]

const tickets = [
  {
    requesterKey: 'james', title: 'Wi-Fi drops in the east wing',
    description: 'The laptop connects to the east-wing wireless network, then loses connection every few minutes. Other network services are unaffected.',
    category: 'Network', priority: 'Medium', status: 'Open', assignedTo: null,
    createdAt: '2026-11-12T08:20:00.000Z',
    comments: [
      { authorKey: 'james', message: 'The connection drops most often during morning meetings. Reconnecting works for a short time.', createdAt: '2026-11-12T08:35:00.000Z' },
      { authorKey: 'technician', message: 'Thanks for the details. I have recorded the affected area and will check the nearby access point logs.', createdAt: '2026-11-12T09:10:00.000Z' },
    ],
  },
  {
    requesterKey: 'sarah', title: 'Finance printer jams on duplex jobs',
    description: 'The shared LaserJet printer feeds single-sided pages correctly but jams when printing double-sided reports.',
    category: 'Hardware', priority: 'High', status: 'In Progress', assignedTo: 'Alex Morgan',
    createdAt: '2026-11-14T08:00:00.000Z',
    comments: [
      { authorKey: 'sarah', message: 'The jam occurs on the second side of longer reports. I have switched to single-sided printing for now.', createdAt: '2026-11-14T08:15:00.000Z' },
      { authorKey: 'technician', message: 'I reproduced the feed issue and am inspecting the duplex path and pickup rollers.', createdAt: '2026-11-14T09:00:00.000Z' },
      { authorKey: 'sarah', message: 'Single-sided printing is a workable temporary option. Please let me know when the test is ready.', createdAt: '2026-11-14T10:20:00.000Z' },
    ],
  },
  {
    requesterKey: 'james', title: 'VPN disconnects after laptop sleep',
    description: 'After waking the laptop from sleep, the VPN reports connected but internal file shares do not respond until the VPN is restarted.',
    category: 'Network', priority: 'High', status: 'Resolved', assignedTo: 'Alex Morgan',
    createdAt: '2026-11-16T08:40:00.000Z',
    comments: [
      { authorKey: 'james', message: 'This has happened after sleep several times this week. Restarting the VPN restores access.', createdAt: '2026-11-16T08:55:00.000Z' },
      { authorKey: 'technician', message: 'I refreshed the VPN profile and adjusted its reconnect behavior after sleep. Please test after your next break.', createdAt: '2026-11-16T10:10:00.000Z' },
      { authorKey: 'james', message: 'I tested it twice this afternoon and the file share reconnected without restarting the VPN.', createdAt: '2026-11-16T14:25:00.000Z' },
    ],
  },
  {
    requesterKey: 'sarah', title: 'Acrobat opens without Pro tools',
    description: 'Acrobat launches in Reader mode on the finance workstation, so Sarah cannot combine or redact documents needed for month-end review.',
    category: 'Software', priority: 'Low', status: 'Open', assignedTo: null,
    createdAt: '2026-11-18T09:15:00.000Z',
    comments: [
      { authorKey: 'sarah', message: 'The application opens normally, but the edit and combine tools are missing. The work can wait until the license is reviewed.', createdAt: '2026-11-18T09:30:00.000Z' },
      { authorKey: 'technician', message: 'I have added this to the software-license review queue and will update you when a seat is available.', createdAt: '2026-11-18T10:05:00.000Z' },
    ],
  },
  {
    requesterKey: 'james', title: 'Repeated MFA prompts during sign-in',
    description: 'The employee receives repeated multi-factor prompts while signing into the work portal. No verification codes or credentials are included in this request.',
    category: 'Security', priority: 'Critical', status: 'In Progress', assignedTo: 'Alex Morgan',
    createdAt: '2026-11-20T07:30:00.000Z',
    comments: [
      { authorKey: 'james', message: 'The prompt repeats after approval and the portal returns to the sign-in page. I have not shared any verification codes.', createdAt: '2026-11-20T07:42:00.000Z' },
      { authorKey: 'technician', message: 'I am reviewing the sign-in and conditional-access events for this session. Please continue to keep verification codes private.', createdAt: '2026-11-20T08:15:00.000Z' },
      { authorKey: 'technician', message: 'The event trail points to a repeated session challenge. I am coordinating the policy check and will post an update here.', createdAt: '2026-11-20T09:40:00.000Z' },
    ],
  },
  {
    requesterKey: 'sarah', title: 'Project share opens read-only',
    description: 'Sarah can open the project share but cannot save edits to the monthly planning workbook, although she is a member of the project team.',
    category: 'Accounts', priority: 'Medium', status: 'Resolved', assignedTo: 'Alex Morgan',
    createdAt: '2026-11-22T08:50:00.000Z',
    comments: [
      { authorKey: 'sarah', message: 'The workbook opens read-only on my workstation. Other team members can edit it.', createdAt: '2026-11-22T09:05:00.000Z' },
      { authorKey: 'technician', message: 'I corrected the project group membership and verified edit access with a test file. The share is available for updates now.', createdAt: '2026-11-22T11:35:00.000Z' },
    ],
  },
]

const assets = [
  {
    assetTag: 'AST-DEMO-001', name: 'Latitude 7440', type: 'Laptop', assignedTo: 'James Wilson', status: 'In Use',
    createdAt: '2026-11-05T10:00:00.000Z',
    history: [
      { action: 'Created', details: 'Asset AST-DEMO-001 was added to the demo inventory', performedBy: 'Avery Stone', createdAt: '2026-11-05T10:00:00.000Z' },
      { action: 'Assigned', details: 'Assigned to James Wilson', performedBy: 'Alex Morgan', createdAt: '2026-11-05T14:00:00.000Z' },
    ],
  },
  {
    assetTag: 'AST-DEMO-002', name: 'ThinkPad T14', type: 'Laptop', assignedTo: 'Sarah Johnson', status: 'In Use',
    createdAt: '2026-11-05T10:15:00.000Z',
    history: [
      { action: 'Created', details: 'Asset AST-DEMO-002 was added to the demo inventory', performedBy: 'Avery Stone', createdAt: '2026-11-05T10:15:00.000Z' },
      { action: 'Assigned', details: 'Assigned to Sarah Johnson', performedBy: 'Alex Morgan', createdAt: '2026-11-06T09:00:00.000Z' },
    ],
  },
  {
    assetTag: 'AST-DEMO-003', name: 'LaserJet Pro M404', type: 'Printer', assignedTo: null, status: 'Maintenance',
    createdAt: '2026-11-07T11:00:00.000Z',
    history: [
      { action: 'Created', details: 'Asset AST-DEMO-003 was added to the demo inventory', performedBy: 'Avery Stone', createdAt: '2026-11-07T11:00:00.000Z' },
      { action: 'Assigned', details: 'Assigned to Sarah Johnson', performedBy: 'Alex Morgan', createdAt: '2026-11-07T12:00:00.000Z' },
      { action: 'Returned', details: 'Unassigned from Sarah Johnson', performedBy: 'Alex Morgan', createdAt: '2026-11-08T09:00:00.000Z' },
      { action: 'Maintenance', details: 'Asset moved into Maintenance', performedBy: 'Alex Morgan', createdAt: '2026-11-08T09:05:00.000Z' },
    ],
  },
  {
    assetTag: 'AST-DEMO-004', name: 'UltraSharp 27 Monitor', type: 'Monitor', assignedTo: null, status: 'Available',
    createdAt: '2026-11-09T10:00:00.000Z',
    history: [
      { action: 'Created', details: 'Asset AST-DEMO-004 was added to the demo inventory', performedBy: 'Avery Stone', createdAt: '2026-11-09T10:00:00.000Z' },
      { action: 'Assigned', details: 'Assigned to James Wilson', performedBy: 'Alex Morgan', createdAt: '2026-11-09T12:00:00.000Z' },
      { action: 'Returned', details: 'Unassigned from James Wilson', performedBy: 'Alex Morgan', createdAt: '2026-11-10T08:00:00.000Z' },
      { action: 'Available', details: 'Asset marked as Available', performedBy: 'Alex Morgan', createdAt: '2026-11-10T08:05:00.000Z' },
    ],
  },
  {
    assetTag: 'AST-DEMO-005', name: 'OptiPlex 7010 Workstation', type: 'Desktop', assignedTo: 'Alex Morgan', status: 'In Use',
    createdAt: '2026-11-11T13:00:00.000Z',
    history: [
      { action: 'Created', details: 'Asset AST-DEMO-005 was added to the demo inventory', performedBy: 'Avery Stone', createdAt: '2026-11-11T13:00:00.000Z' },
      { action: 'Assigned', details: 'Assigned to Alex Morgan', performedBy: 'Avery Stone', createdAt: '2026-11-12T09:00:00.000Z' },
    ],
  },
]

async function main() {
  currentSeedStep = 'environment selection and configuration validation'
  const selectedEnvironment = loadEnvironment()
  if (selectedEnvironment !== 'demo') {
    throw new DemoSeedError('Refusing to seed because the selected environment is not demo.')
  }

  const passwords = PASSWORD_FIELDS.map((name) => process.env[name])
  currentSeedStep = 'demo password configuration validation'
  if (passwords.some((value) => typeof value !== 'string' || Buffer.byteLength(value, 'utf8') < 12 || Buffer.byteLength(value, 'utf8') > 72)) {
    throw new DemoSeedError('Set all four demo account passwords in the ignored backend/.env.demo file. Each must be 12–72 UTF-8 bytes.')
  }
  if (new Set(passwords).size !== passwords.length) {
    throw new DemoSeedError('The four demo account passwords must be distinct.')
  }

  const prisma = require('../lib/prisma')
  try {
    currentSeedStep = 'verify connected database is the demo database'
    const [database] = await prisma.$queryRaw`SELECT current_database() AS "name"`
    if (database.name !== DEMO_DATABASE) {
      throw new DemoSeedError('Refusing to seed: the connected database is not the isolated demo database.')
    }

    currentSeedStep = 'hash demo account passwords'
    const passwordHashes = await Promise.all(passwords.map((password) => bcrypt.hash(password, 12)))
    const result = await prisma.$transaction(async (transaction) => {
      currentSeedStep = 'acquire demo seed transaction lock'
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(2147483647, 62026)::text AS "lock"`

      currentSeedStep = 'verify required demo schema objects'
      const [schema] = await transaction.$queryRaw`
        SELECT
          to_regclass('public."User"')::text AS "userTable",
          to_regclass('public."Ticket"')::text AS "ticketTable",
          to_regclass('public."TicketComment"')::text AS "commentTable",
          to_regclass('public."Asset"')::text AS "assetTable",
          to_regclass('public."AssetHistory"')::text AS "historyTable",
          to_regclass('public.ticket_number_seq')::text AS "ticketSequence"
      `
      if (Object.values(schema).some((value) => value === null)) {
        throw new DemoSeedError('Demo schema is not ready. Apply the demo Prisma migrations before seeding.')
      }

      currentSeedStep = 'check demo database is empty'
      const [userCount, ticketCount, commentCount, assetCount, historyCount] = await Promise.all([
        transaction.user.count(),
        transaction.ticket.count(),
        transaction.ticketComment.count(),
        transaction.asset.count(),
        transaction.assetHistory.count(),
      ])
      if ([userCount, ticketCount, commentCount, assetCount, historyCount].some((count) => count !== 0)) {
        throw new DemoSeedError('The demo database contains application data already. No records were changed; inspect it before seeding.')
      }

      const userIds = {}
      for (let index = 0; index < accounts.length; index += 1) {
        const account = accounts[index]
        currentSeedStep = `create demo ${account.role} account ${index + 1} of ${accounts.length}`
        const user = await transaction.user.create({
          data: {
            name: account.name,
            email: account.email,
            role: account.role,
            department: account.department,
            status: 'Active',
            passwordHash: passwordHashes[index],
          },
          select: { id: true },
        })
        userIds[account.key] = user.id
      }

      for (const ticketData of tickets) {
        currentSeedStep = 'allocate next ticket number'
        const [counter] = await transaction.$queryRaw`SELECT nextval('ticket_number_seq') AS "nextNumber"`
        currentSeedStep = `create demo ticket ${tickets.indexOf(ticketData) + 1} of ${tickets.length} with comments`
        await transaction.ticket.create({
          data: {
            ticketNumber: `INC-${counter.nextNumber}`,
            title: ticketData.title,
            description: ticketData.description,
            category: ticketData.category,
            priority: ticketData.priority,
            status: ticketData.status,
            requester: accounts.find((account) => account.key === ticketData.requesterKey).name,
            requesterUserId: userIds[ticketData.requesterKey],
            assignedTo: ticketData.assignedTo,
            createdAt: date(ticketData.createdAt),
            comments: {
              create: ticketData.comments.map((comment) => ({
                message: comment.message,
                author: accounts.find((account) => account.key === comment.authorKey).name,
                createdAt: date(comment.createdAt),
              })),
            },
          },
        })
      }

      for (const asset of assets) {
        currentSeedStep = `create asset ${asset.assetTag} with history`
        await transaction.asset.create({
          data: {
            assetTag: asset.assetTag,
            name: asset.name,
            type: asset.type,
            assignedTo: asset.assignedTo,
            status: asset.status,
            createdAt: date(asset.createdAt),
            history: {
              create: asset.history.map((entry) => ({
                action: entry.action,
                details: entry.details,
                performedBy: entry.performedBy,
                createdAt: date(entry.createdAt),
              })),
            },
          },
        })
      }

      return {
        users: accounts.length,
        tickets: tickets.length,
        comments: tickets.reduce((total, ticket) => total + ticket.comments.length, 0),
        assets: assets.length,
        assetHistory: assets.reduce((total, asset) => total + asset.history.length, 0),
      }
    })

    currentSeedStep = 'completed'
    console.log(`Demo seed completed in ${selectedEnvironment}: ${result.users} users, ${result.tickets} tickets, ${result.comments} comments, ${result.assets} assets, ${result.assetHistory} asset-history entries.`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  const details = safeErrorDetails(error)
  console.error(`Demo seed stopped at step: ${currentSeedStep}.`)
  console.error(`Error name: ${details.name}${details.code ? `; Prisma code: ${details.code}` : ''}.`)
  console.error(`Safe error message: ${details.message}`)
  process.exitCode = 1
})
