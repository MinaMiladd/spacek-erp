import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'
import 'dotenv/config'

// إعداد الـ Connection Pool
const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 10 // أقصى عدد اتصالات متزامنة
})

const adapter = new PrismaPg(pool)

// تصدير نسخة موحدة من PrismaClient للمشروع كله
export const prisma = new PrismaClient({ adapter })

export default prisma