import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

// لتوسيع نوع الـ Request الافتراضي بتاع إكسبريس ونضيف عليه بيانات المستخدم المستخرجة من التوكن
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string
    email: string
    role: string
  }
}

// 1. حارس التحقق من وجود التوكن وصلاحيته (Authentication)
export const authenticateJWT = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  // بنستقبل التوكن من الـ Headers (غالباً بيكون في خانة Authorization)
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'غير مصرح بالدخول، التوكن مفقود أو غير صحيح' })
    return
  }

  // فصل كلمة Bearer عن التوكن الفعلي
  const token = authHeader.split(' ')[1]

  try {
    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret'
    
    // فك التشفير والتحقق من التوكن
    const decoded = jwt.verify(token, jwtSecret) as { userId: string; email: string; role: string }

    // بنخزن بيانات المستخدم جوه الـ req عشان الـ Controllers اللي بعد كده تقدر تستخدمها بسهولة
    req.user = decoded
    
    next() // التوكن سليم؟ عدي الموظف يكمل طريقه للـ Route الفعلي 🚥
  } catch (error) {
    res.status(403).json({ message: 'التوكن غير صالح أو انتهت صلاحيته، برجاء تسجيل الدخول مجدداً' })
    return
  }
}

// 2. حارس التحقق من الصلاحيات والـ Roles (Authorization)
// بنمرر له الـ Roles المسموح لها تدخل، وهو يتصرف
export const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'مستخدم غير معروف' })
      return
    }

    // لو الـ Role بتاعة المستخدم مش موجودة في قائمة الـ Roles المسموح لها
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ message: 'عذراً، ليس لديك الصلاحية الكافية لدخول هذا القسم ⛔' })
      return
    }

    next() // الـ Role تمام؟ عدي للمرحلة اللي بعدها
  }
}