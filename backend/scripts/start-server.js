const loadEnvironment = require('../lib/loadEnvironment')

const environment = process.argv[2]
if (!['development', 'demo'].includes(environment)) {
  console.error('Usage: node scripts/start-server.js <development|demo>')
  process.exit(1)
}

process.env.NEXUS_ENV = environment
const selectedEnvironment = loadEnvironment()
console.log(`Starting Nexus ITSM API in ${selectedEnvironment} environment.`)
const app = require('../server')
const port = Number(process.env.PORT || 5000)

app.listen(port, () => {
  console.log(`Nexus ITSM server running on port ${port}.`)
})
