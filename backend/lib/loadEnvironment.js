const fs = require('node:fs')
const path = require('node:path')
const dotenv = require('dotenv')

const ENVIRONMENTS = {
  development: { file: '.env', port: '5432', database: 'nexus_itsm' },
  demo: { file: '.env.demo', port: '5433', database: 'nexus_itsm_demo' },
}

function loadEnvironment() {
  const environment = process.env.NEXUS_ENV || 'development'
  const target = ENVIRONMENTS[environment]

  if (!target) {
    throw new Error('NEXUS_ENV must be either "development" or "demo"')
  }

  const envPath = path.resolve(__dirname, '..', target.file)
  const explicitlySelected = Object.prototype.hasOwnProperty.call(process.env, 'NEXUS_ENV')

  if (environment === 'demo' && !fs.existsSync(envPath)) {
    throw new Error('Demo environment is not configured. Copy backend/.env.demo.example to backend/.env.demo and set its local credentials.')
  }

  if (fs.existsSync(envPath)) {
    const result = dotenv.config({ path: envPath, override: explicitlySelected })
    if (result.error) throw result.error
  }

  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error(`DATABASE_URL is required for the ${environment} environment`)
  }

  let parsedUrl
  try {
    parsedUrl = new URL(databaseUrl)
  } catch {
    throw new Error(`DATABASE_URL is invalid for the ${environment} environment`)
  }

  const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ''))
  if (parsedUrl.port !== target.port || databaseName !== target.database) {
    throw new Error(
      `The ${environment} environment must connect to PostgreSQL on port ${target.port}, database ${target.database}. Refusing to start with a different database.`,
    )
  }

  return environment
}

module.exports = loadEnvironment
