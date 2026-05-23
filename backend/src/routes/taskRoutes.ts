import { Router } from "express";
import {
  createTask,
  getTasks,
  updateTaskStatus,
  getTaskDashboard, // 🎯 استيراد الـ Dashboard Controller
  updateTask,       // 🛠️ استيراد دالة التعديل الكامل الجديد
  deleteTask,       // 🗑️ استيراد دالة الحذف الجديدة
} from "../controllers/taskController";
import { authenticateJWT, authorizeRoles } from "../middlewares/authMiddleware";

const router = Router();

// حماية كل مسارات التاسكات، لازم يكون مسجل دخول ومعه توكن سليم
router.use(authenticateJWT);

// 1. جلب تحليلات لوحة التحكم (Dashboard): مفتوح للكل والـ Controller بيفلتر الإدارة عن الموظف
// 💡 ملحوظة: مكتوب فوق عشان الـ Express ما يخلطش بينه وبين الـ IDs
router.get("/dashboard", getTaskDashboard);

// 2. إنشاء تاسك: مسموح فقط للـ owner والـ gm والـ team_leader
router.post("/", authorizeRoles("owner", "gm", "team_leader"), createTask);

// 3. جلب التاسكات: مفتوح لجميع الأدوار (والـ Controller هيفلتر النتيجة تلقائياً)
router.get("/", getTasks);

// 4. تحديث حالة التاسك فقط: مسموح للموظف صاحب التاسك أو الإدارة العليا
router.patch("/:id/status", updateTaskStatus);

// 5. تعديل كامل لبيانات التاسك: مسموح فقط للـ owner والـ gm والـ team_leader
router.put("/:id", authorizeRoles("owner", "gm", "team_leader"), updateTask);

// 6. حذف التاسك نهائياً: مسموح فقط للـ owner والـ gm والـ team_leader
router.delete("/:id", authorizeRoles("owner", "gm", "team_leader"), deleteTask);

export default router;