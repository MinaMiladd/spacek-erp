import express from "express";
import cors from "cors";
import "dotenv/config";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import taskRoutes from "./routes/taskRoutes";
import attendanceRoutes from "./routes/attendanceRoutes"; 
import dashboardRoutes from "./routes/dashboardRoutes"; // 🎯 1. استيراد روتس لوحة التحكم الرئيسية هنا

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// 🚀 روابط الـ API المعتمدة للسيستم
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);
app.use("/api/attendance", attendanceRoutes); 
app.use("/api/dashboard", dashboardRoutes); // 🎯 2. تفعيل مسار ملخص الصفحة الرئيسية رسمياً

// الروت التجريبي الافتراضي
app.get("/", (req, res) => {
  res.json({ message: "Space K Internal CRM Operations API is running... 🚀" });
});

// تشغيل السيرفر
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});