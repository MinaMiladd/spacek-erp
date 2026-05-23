import { Router } from "express";
import { getHomeSummary } from "../controllers/dashboardController";
import { authenticateJWT } from "../middlewares/authMiddleware";

const router = Router();

router.use(authenticateJWT);

// روت الملخص الشامل للصفحة الرئيسية
router.get("/home-summary", getHomeSummary);

export default router;