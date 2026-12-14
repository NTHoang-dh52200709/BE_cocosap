// API tài khoản: đăng ký, đăng nhập, thông tin người dùng, đăng xuất.
import bcrypt from 'bcryptjs'
import { createHash, randomBytes } from 'node:crypto'
import { Router } from 'express'
import {
  sessionCookieName,
  sessionCookieOptions,
  sessionMaxAgeMs,
  temporarySessionMaxAgeMs,
} from '../config.js'
import { pool } from '../db.js'
import { authenticate, getSessionToken } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (request, response, next) => {
  const { fullName, email, password } = request.body ?? {}
  const normalizedName = typeof fullName === 'string' ? fullName.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (
    normalizedName.length < 2 ||
    normalizedName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    response.status(400).json({
      message: 'Vui lòng nhập họ tên, email hợp lệ và mật khẩu từ 8 ký tự, tối đa 72 byte UTF-8.',
    })
    return
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const [result] = await pool.execute(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [normalizedName, normalizedEmail, passwordHash],
    )

    response.status(201).json({
      message: 'Đăng ký thành công.',
      user: { id: result.insertId, fullName: normalizedName, email: normalizedEmail },
    })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      response.status(409).json({ message: 'Email này đã được đăng ký.' })
      return
    }

    next(error)
  }
})

router.post('/login', async (request, response, next) => {
  const { email, password } = request.body ?? {}
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (typeof password === 'string' && Buffer.byteLength(password, 'utf8') > 72) {
    response.status(400).json({
      message: 'Mật khẩu không được vượt quá 72 byte UTF-8.',
    })
    return
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    typeof password !== 'string' ||
    password.length === 0
  ) {
    response.status(400).json({
      message: 'Vui lòng nhập email và mật khẩu.',
    })
    return
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, full_name, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail],
    )

    if (rows.length === 0) {
      response.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' })
      return
    }

    const user = rows[0]
    const passwordMatches = await bcrypt.compare(password, user.password_hash)

    if (!passwordMatches) {
      response.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' })
      return
    }

    const remember = request.body?.remember === true
    const maxAge = remember ? sessionMaxAgeMs : temporarySessionMaxAgeMs
    const sessionToken = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(sessionToken).digest('hex')
    const expiresAt = new Date(Date.now() + maxAge)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ')

    await pool.execute(
      'DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP()',
    )
    await pool.execute(
      'INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
      [tokenHash, user.id, expiresAt],
    )

    response.cookie(sessionCookieName, sessionToken, {
      ...sessionCookieOptions,
      ...(remember ? { maxAge: sessionMaxAgeMs } : {}),
    })
    response.json({
      message: 'Đăng nhập thành công.',
      user: { id: user.id, fullName: user.full_name, email: user.email },
    })
  } catch (error) {
    next(error)
  }
})

router.get('/me', authenticate, (_request, response) => {
  response.json({ user: response.locals.user })
})

router.post('/logout', async (request, response, next) => {
  const sessionToken = getSessionToken(request)
  try {
    if (sessionToken) {
      const tokenHash = createHash('sha256').update(sessionToken).digest('hex')
      await pool.execute('DELETE FROM user_sessions WHERE token_hash = ?', [tokenHash])
    }
    response.clearCookie(sessionCookieName, sessionCookieOptions)
    response.status(204).end()
  } catch (error) {
    next(error)
  }
})

export default router
