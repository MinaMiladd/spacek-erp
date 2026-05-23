import { Router } from 'express'
import { login } from '../controllers/authController'
import { authenticateJWT, AuthenticatedRequest } from '../middlewares/authMiddleware'

const router = Router()

// مسار مفتوح لأي حد (عشان يعمل لوجن)
router.post('/login', login)

// مسار محمي (لازم يبعت التوكن عشان يشوف بياناته)
router.get('/me', authenticateJWT, (req: AuthenticatedRequest, res) => {
  // الـ Middleware السحري بتاعنا حط الداتا هنا خلاص
  res.status(200).json({
    message: 'أهلاً بك في لوحة تحكم Space K 🚀',
    user: req.user
  })
})

export default router