require('../lib/loadEnvironment')()

const bcrypt = require('bcryptjs')
const prisma = require('../lib/prisma')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function main() {
  const name = process.env.INITIAL_ADMIN_NAME?.trim()
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.INITIAL_ADMIN_PASSWORD
  const department = process.env.INITIAL_ADMIN_DEPARTMENT?.trim()

  if (!name || name.length > 120 || !email || !EMAIL_PATTERN.test(email) || !department || department.length > 120) {
    throw new Error('Set valid INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_DEPARTMENT values')
  }

  if (!password || Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('INITIAL_ADMIN_PASSWORD must be between 12 and 72 UTF-8 bytes')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const admin = await prisma.$transaction(async (transaction) => {
    // Serialize setup runs so two simultaneous invocations cannot both pass the one-time check.
    await transaction.$queryRaw`SELECT pg_advisory_xact_lock(2147483647, 21024)::text AS lock`

    const existingAdministrator = await transaction.user.findFirst({
      where: { role: 'Administrator' },
      select: { id: true },
    })

    if (existingAdministrator) {
      throw new Error('An Administrator already exists; refusing to create or replace the initial account')
    }

    const existingEmail = await transaction.user.findUnique({
      where: { email },
      select: { id: true },
    })

    if (existingEmail) {
      throw new Error('That email already belongs to a user; refusing to change the existing account')
    }

    return transaction.user.create({
      data: {
        name,
        email,
        passwordHash,
        department,
        role: 'Administrator',
        status: 'Active',
      },
      select: { id: true, email: true, role: true },
    })
  })

  console.log(`Created initial ${admin.role} account ${admin.email} (user ID ${admin.id}).`)
}

main()
  .catch((error) => {
    console.error(`Initial administrator setup failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
