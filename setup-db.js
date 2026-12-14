import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'

const database = process.env.DB_NAME || 'dua_sap'
if (!/^[a-zA-Z0-9_]+$/.test(database)) {
  throw new Error('DB_NAME chỉ được chứa chữ cái, chữ số và dấu gạch dưới.')
}

let connection
try {
  connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
    connectTimeout: 10000,
    multipleStatements: true,
  })
  const sql = await readFile(new URL('./database.sql', import.meta.url), 'utf8')
  await connection.query(sql.replaceAll('dua_sap', database))
  console.log(`Đã tạo database ${database} và các bảng users, user_sessions.`)
} catch (error) {
  console.error(`Không thể tạo database (${error.code || 'UNKNOWN'}). Kiểm tra MySQL và file .env.`)
  process.exitCode = 1
} finally {
  if (connection) await connection.end()
}
