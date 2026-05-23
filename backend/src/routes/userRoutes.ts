import { Router } from "express";
import { 
  createUser, 
  getAllUsers, 
  updateUserRole, 
  assignUserToDepartment, 
  toggleUserStatus,
  updateUser,
  deleteUser
} from "../controllers/userController";
import { authenticateJWT, authorizeRoles } from "../middlewares/authMiddleware";

const router = Router();

// تطبيق حارس التوكن على كل المسارات
router.use(authenticateJWT);

// 1. إضافة موظف جديد
router.post("/", authorizeRoles("owner", "gm"), createUser);

// 2. جلب كل الموظفين
router.get("/", getAllUsers);

// 3. تعديل دور الموظف
router.patch("/:userId/role", authorizeRoles("owner", "gm"), updateUserRole);

// 4. تعيين موظف لقسم
router.patch("/:userId/department", authorizeRoles("owner", "gm"), assignUserToDepartment);

// 5. تفعيل/إيقاف حساب موظف
router.patch("/:userId/status", authorizeRoles("owner", "gm"), toggleUserStatus);

// 6. تعديل بيانات موظف (الاسم، الدور، الحالة في طلب واحد)
router.patch("/:userId", authorizeRoles("owner", "gm"), updateUser);

// 7. حذف موظف (مسموح للـ Owner فقط)
router.delete("/:userId", authorizeRoles("owner"), deleteUser);

export default router;