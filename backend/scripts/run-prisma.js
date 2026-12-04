const path = require('node:path')
const { spawnSync } = require('node:child_process')
const loadEnvironment = require('../lib/loadEnvironment')

const environment = process.argv[2]
const prismaArguments = process.argv.slice(3)

if (!['development', 'demo'].includes(environment) || prismaArguments.length === 0) {
  console.error('Usage: node scripts/run-prisma.js <development|demo> <prisma command and arguments>')
  process.exit(1)
}

process.env.NEXUS_ENV = environment
loadEnvironment()

const prismaCli = path.resolve(__dirname, '../node_modules/prisma/build/index.js')
const result = spawnSync(process.execPath, [prismaCli, ...prismaArguments], {
  cwd: path.resolve(__dirname, '..'),
  env: process.env,
  stdio: 'inherit',
})

if (result.error) {
  console.error(`Could not start Prisma: ${result.error.message}`)
  process.exit(1)
}

process.exit(result.status ?? 1)
