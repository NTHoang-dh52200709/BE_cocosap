// Đọc cookie phiên và xác thực người dùng đang đăng nhập.
import { createHash } from 'node:crypto'
import { sessionCookieName } from '../config.js'
import { pool } from '../db.js'

export const getSessionToken = (request) => {
  const prefix = `${sessionCookieName}=`
  const cookie = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
  return cookie ? cookie.slice(prefix.length) : ''
}

export const authenticate = async (request, response, next) => {
  const sessionToken = getSessionToken(request)
  if (!sessionToken) {
    response.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' })
    return
  }

  const tokenHash = createHash('sha256').update(sessionToken).digest('hex')

  try {
    const [rows] = await pool.execute(
      `SELECT users.id, users.full_name, users.email
       FROM user_sessions
       INNER JOIN users ON users.id = user_sessions.user_id
       WHERE user_sessions.token_hash = ?
       AND user_sessions.expires_at > UTC_TIMESTAMP()
       LIMIT 1`,
      [tokenHash],
    )

    if (rows.length === 0) {
      response.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' })
      return
    }

    response.locals.user = {
      id: rows[0].id,
      fullName: rows[0].full_name,
      email: rows[0].email,
    }
    next()
  } catch (error) {
    next(error)
  }
}
