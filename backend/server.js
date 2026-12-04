require('./lib/loadEnvironment')()

const express = require('express')
const cors = require('cors')
const authRouter = require('./routes/auth')
const usersRouter = require('./routes/users')
const assetsRouter = require('./routes/assets')
const ticketsRouter = require('./routes/tickets')
const { getCookieOptions, getJwtSecret } = require('./lib/authConfig')

const app = express()
const PORT = Number(process.env.PORT || 5000)

// Fail early instead of starting an API that cannot verify login tokens.
getJwtSecret()
getCookieOptions()

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
app.use('/api/assets', assetsRouter)
app.use('/api/tickets', ticketsRouter)

// Test route
app.get('/', (req, res) => {
  res.send('Nexus ITSM API is running!')
})

// API health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Nexus ITSM backend is healthy',
  })
})

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Nexus ITSM server running on port ${PORT}`)
  })
}

module.exports = app
