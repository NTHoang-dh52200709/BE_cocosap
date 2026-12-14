// Cấu hình chung: đọc .env, kiểm tra biến môi trường, tùy chọn cookie và database.
import 'dotenv/config'

const requiredDatabaseSettings = ['DB_HOST', 'DB_USER', 'DB_NAME']
const missingSettings = requiredDatabaseSettings.filter((setting) => !process.env[setting])
const placeholderSettings = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].filter((setting) => {
  const value = process.env[setting]?.trim()
  return value?.startsWith('<') && value.endsWith('>')
})

if (missingSettings.length > 0) {
  throw new Error(`Missing database configuration: ${missingSettings.join(', ')}`)
}

if (placeholderSettings.length > 0) {
  throw new Error(
    `Database configuration still contains placeholder values: ${placeholderSettings.join(', ')}. ` +
      'Replace them with the real TiDB connection values in backend/.env.',
  )
}

export const port = Number(process.env.PORT) || 3000
export const sessionCookieName = 'dua_sap_session'
export const sessionMaxAgeMs = 30 * 24 * 60 * 60 * 1000
export const temporarySessionMaxAgeMs = 12 * 60 * 60 * 1000
const cookieSameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase()

if (!['lax', 'strict', 'none'].includes(cookieSameSite)) {
  throw new Error('COOKIE_SAME_SITE must be lax, strict, or none.')
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || cookieSameSite === 'none',
  sameSite: cookieSameSite,
  path: '/',
}

export const databaseOptions = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
}

if (process.env.DB_SSL === 'true') {
  databaseOptions.ssl = { minVersion: 'TLSv1.2' }
}

export const frontendOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['http://localhost:5173', 'http://127.0.0.1:5173']
