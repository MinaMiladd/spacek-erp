import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { AttendanceStatus } from "@prisma/client";

// دالة مساعدة للحصول على تاريخ اليوم بتوقيت مصر كـ UTC Midnight ثابت للـ Prisma
const getEgyptToday = (): Date => {
  const now = new Date();
  // تحويل التاريخ لصيغة YYYY-MM-DD بناءً على توقيت القاهرة
  const egyptDateStr = now.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); 
  // إنشاء Date Object نظيف تماماً عند الساعة 00:00 بتوقيت UTC لتجنب أي زحف في الأيام
  return new Date(`${egyptDateStr}T00:00:00.000Z`);
};

// 1. تسجيل الحضور (Check-In)
export const checkIn = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const today = getEgyptToday();

    // 1. التأكد إن الموظف لم يسجل حضور اليوم بالفعل
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        userId_date: { userId, date: today },
      },
    });

    if (existingAttendance) {
      res.status(400).json({ message: "لقد قمت بتسجيل الحضور بالفعل اليوم! ☀️" });
      return;
    }

    // 2. حساب وقت التأخير بدقة بتوقيت القاهرة (بعد الساعة 9:30 صباحاً) 🎯
    const egyptTimeStr = now.toLocaleTimeString("en-US", { timeZone: "Africa/Cairo", hour12: false });
    const [hours, minutes] = egyptTimeStr.split(":").map(Number);

    let finalStatus: AttendanceStatus = AttendanceStatus.PRESENT;

    if (hours > 9 || (hours === 9 && minutes >= 30)) {
      finalStatus = AttendanceStatus.LATE;
    }

    // 3. إنشاء سجل الحضور
    const record = await prisma.attendance.create({
      data: {
        userId,
        date: today,
        checkIn: now,
        status: finalStatus,
      },
    });

    const statusMessage =
      finalStatus === AttendanceStatus.LATE
        ? "تم تسجيل الحضور، لكن انتبه.. أنت متأخر اليوم! ⏰"
        : "تم تسجيل الحضور بنجاح، يومك سعيد! 👋";

    res.status(201).json({ message: statusMessage, record });
  } catch (error) {
    console.error("Check-in Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء تسجيل الحضور" });
  }
};

// 2. تسجيل الانصراف (Check-Out)
export const checkOut = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const today = getEgyptToday();

    const attendanceRecord = await prisma.attendance.findUnique({
      where: {
        userId_date: { userId, date: today },
      },
    });

    if (!attendanceRecord) {
      res.status(400).json({ message: "لم تقم بتسجيل الحضور اليوم أولاً!" });
      return;
    }

    if (attendanceRecord.checkOut) {
      res.status(400).json({ message: "لقد قمت بتسجيل الانصراف بالفعل اليوم! 🌙" });
      return;
    }

    const updatedRecord = await prisma.attendance.update({
      where: { id: attendanceRecord.id },
      data: { checkOut: new Date() },
    });

    res.status(200).json({
      message: "تم تسجيل الانصراف بنجاح، بالتوفيق! 🚗",
      updatedRecord,
    });
  } catch (error) {
    console.error("Check-out Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء تسجيل الانصراف" });
  }
};

// 3. جلب سجلات الحضور (Logs)
export const getAttendanceLogs = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { userId, role } = req.user!;
    let logs;

    if (role === "owner" || role === "gm") {
      logs = await prisma.attendance.findMany({
        include: {
          user: { select: { fullName: true, email: true, role: true } },
        },
        orderBy: { date: "desc" },
      });
    } else {
      logs = await prisma.attendance.findMany({
        where: { userId },
        orderBy: { date: "desc" },
      });
    }

    res.status(200).json(logs);
  } catch (error) {
    console.error("Get Attendance Logs Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب سجلات الحضور" });
  }
};

// 4. لوحة تحليلات الحضور والغياب الذكية
export const getAttendanceDashboard = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { userId, role } = req.user!;
    const isManagement = role === "owner" || role === "gm" || role === "team_leader";

    // حساب إجمالي الأيام الفعّالة التي تم فيها تشغيل السيستم (التواريخ الفريدة المسجلة في قاعدة البيانات)
    const uniqueDates = await prisma.attendance.groupBy({
      by: ["date"],
    });
    const totalWorkingDays = uniqueDates.length || 1; // لتفادي القسمة على صفر لو السيستم جديد

    if (isManagement) {
      const allUsersWithAttendance = await prisma.user.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          attendance: { select: { status: true } },
        },
      });

      const employeesAnalytics = allUsersWithAttendance.map((emp) => {
        const loggedDays = emp.attendance.length;
        const presentDays = emp.attendance.filter((a) => a.status === "PRESENT").length;
        const lateDays = emp.attendance.filter((a) => a.status === "LATE").length;
        
        // حساب الغياب ديناميكياً ومحمي بالمنطق السليم 🧠
        const absentDays = Math.max(0, totalWorkingDays - loggedDays);

        const attendanceRate = Math.round(((presentDays + lateDays) / totalWorkingDays) * 100);

        return {
          employeeId: emp.id,
          fullName: emp.fullName,
          email: emp.email,
          role: emp.role,
          stats: {
            totalLoggedDays: loggedDays,
            presentDays,
            lateDays,
            absentDays,
            attendanceRate: `${attendanceRate}%`,
          },
          evaluation: lateDays > 3 ? "بحاجة لتنبيه (متكرر التأخير) ⚠️" : "ملتزم ومستقرّ ✅",
        };
      });

      res.status(200).json({
        view: "Management Dashboard",
        requestedBy: { userId, role },
        summary: {
          totalEmployees: employeesAnalytics.length,
          totalLateSignals: employeesAnalytics.filter((e) => e.stats.lateDays > 3).length,
        },
        data: employeesAnalytics,
      });
    } else {
      // لوحة الموظف العادي
      const myAttendance = await prisma.attendance.findMany({
        where: { userId },
        select: { status: true },
      });

      const loggedDays = myAttendance.length;
      const presentDays = myAttendance.filter((a) => a.status === "PRESENT").length;
      const lateDays = myAttendance.filter((a) => a.status === "LATE").length;
      const absentDays = Math.max(0, totalWorkingDays - loggedDays);

      const myAttendanceRate = Math.round(((presentDays + lateDays) / totalWorkingDays) * 100);

      let performanceFeedback = "أداء ممتاز والتزام رائع بالوقت، استمر! ✨🚀";
      if (lateDays > 2 && lateDays <= 4) {
        performanceFeedback = "بدأت تتأخر مؤخراً يا بطل، انتبه وتواجد قبل 9:30. ☕";
      } else if (lateDays > 4) {
        performanceFeedback = "نسبة تأخيرك عالية وضمن دائرة الخطر، يرجى مراجعة الإدارة. ⚠️";
      }

      res.status(200).json({
        view: "Employee Dashboard",
        employeeId: userId,
        role: role,
        myStats: {
          totalDaysTracked: totalWorkingDays,
          presentDays,
          lateDays,
          absentDays,
          myAttendanceRate: `${myAttendanceRate}%`,
        },
        feedback: performanceFeedback,
      });
    }
  } catch (error) {
    console.error("Dashboard Analytics Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب تحليلات اللوحة" });
  }
};