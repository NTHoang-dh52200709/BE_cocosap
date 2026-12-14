// Kết nối MySQL dùng chung cho toàn bộ API.
import mysql from 'mysql2/promise'
import { databaseOptions } from './config.js'

export const pool = mysql.createPool({
  ...databaseOptions,
})
