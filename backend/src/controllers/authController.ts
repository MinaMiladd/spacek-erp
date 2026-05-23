import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/db'

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body

    // 1. التأكد من إدخال البيانات
    if (!email || !password) {
       res.status(400).json({ message: 'برجاء إدخال البريد الإلكتروني وكلمة المرور' })
       return
    }

    // 2. البحث عن المستخدم في قاعدة البيانات
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        department: { select: { name: true, slug: true } }
      }
    })

    // 3. التحقق من وجود المستخدم وأنه نشط
    if (!user || !user.isActive) {
       res.status(401).json({ message: 'بيانات الدخول غير صحيحة أو الحساب معطل' })
       return
    }

    // 4. مقارنة كلمة المرور المشفرة
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
    if (!isPasswordValid) {
       res.status(401).json({ message: 'بيانات الدخول غير صحيحة' })
       return
    }

    // 5. صناعة الـ JWT Token
    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret'
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      jwtSecret,
      { expiresIn: '24h' } // التوكن صالح لمدة يوم كامل
    )

    // 6. إرجاع البيانات بنجاح (بدون الباسورد طبعاً للأمان)
    res.status(200).json({
      message: 'تم تسجيل الدخول بنجاح 🚀',
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department ? user.department.name : 'No Department'
      }
    })

  } catch (error) {
    console.error('Login Error:', error)
    res.status(500).json({ message: 'حدث خطأ في السيرفر أثناء تسجيل الدخول' })
  }
}