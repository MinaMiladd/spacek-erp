import { Router } from "express";
import {
  checkIn,
  checkOut,
  getAttendanceLogs,
  getAttendanceDashboard,
} from "../controllers/attendanceController"; // ضيف الإستيراد هنا 🎯
import { authenticateJWT } from "../middlewares/authMiddleware";

const router = Router();

router.use(authenticateJWT);

router.post("/check-in", checkIn);
router.post("/check-out", checkOut);
router.get("/logs", getAttendanceLogs);

// 👇 روت الداشبورد والتحليلات الذكي
router.get("/dashboard", getAttendanceDashboard);

export default router;
