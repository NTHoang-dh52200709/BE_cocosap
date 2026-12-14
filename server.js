// Điểm khởi động API: middleware chung, health check, gắn router, xử lý lỗi.
import cors from 'cors'
import express from 'express'
import { frontendOrigins, port } from './config.js'
import { pool } from './db.js'
import authRouter from './routes/auth.js'

const app = express()

app.use(cors({ origin: frontendOrigins, credentials: true }))
app.use(express.json({ limit: '10kb' }))

app.get('/api/health', async (_request, response, next) => {
  try {
    await pool.query('SELECT 1')
    response.json({ status: 'ok' })
  } catch (error) {
    next(error)
  }
})

// /api/register, /api/login, /api/me, /api/logout
app.use('/api', authRouter)

app.use((error, _request, response, _next) => {
  console.error('API request failed:', error)
  const status = error.status === 400 ? 400 : 500
  response.status(status).json({
    message: status === 400 ? 'Dữ liệu JSON không hợp lệ.' : 'Lỗi máy chủ.',
  })
})

const server = app.listen(port, () => {
  console.log(`Dừa Sáp API đang chạy tại http://localhost:${port}`)
})

const shutdown = async () => {
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
