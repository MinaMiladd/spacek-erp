import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

// دالة توقيت مصر الثابتة لتوحيد الفلاتر اليومية
const getEgyptTodayRange = () => {
  const now = new Date();
  const egyptDateStr = now.toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  
  const startOfDay = new Date(`${egyptDateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${egyptDateStr}T23:59:59.999Z`);
  
  return { startOfDay, endOfDay };
};

export const getHomeSummary = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { userId, role } = req.user!;
    const isManagement = role === "owner" || role === "gm" || role === "team_leader";
    const { startOfDay, endOfDay } = getEgyptTodayRange();

    if (isManagement) {
      // 👔 1. لوحة تحكم الإدارة (رؤية شاملة للشركة)
      
      // حساب حضور اليوم بناءً على حقل checkIn المتوفر في الـ Schema
      const activeAttendanceCount = await prisma.attendance.count({
        where: {
          checkIn: { gte: startOfDay, lte: endOfDay }
        }
      });

      // إحصائيات المهام الإجمالية
      const totalPendingTasks = await prisma.task.count({ where: { status: "pending" } });
      const totalInProgTasks = await prisma.task.count({ where: { status: "in_progress" } });
      const completedTasksToday = await prisma.task.count({
        where: {
          status: "done",
          updatedAt: { gte: startOfDay, lte: endOfDay }
        }
      });

      // جلب آخر 4 مهام تم تحديثها
      const recentTasks = await prisma.task.findMany({
        take: 4,
        orderBy: { updatedAt: "desc" },
        include: {
          assignedToUser: { 
            select: { fullName: true }
          }
        }
      });

      // تنسيق المهام وحالتها للإدارة في متغير واحد متفرد تماماً
      const formattedManagementTasks = recentTasks.map(task => ({
        ...task,
        status: task.status ? task.status.toUpperCase() : "PENDING",
        assignedTo: task.assignedToUser ? { fullName: task.assignedToUser.fullName } : null
      }));

      res.status(200).json({
        view: "management",
        stats: {
          employeesPresentToday: activeAttendanceCount,
          pendingTasksCount: totalPendingTasks,
          inProgressTasksCount: totalInProgTasks,
          completedTasksToday: completedTasksToday
        },
        recentTasks: formattedManagementTasks
      });

    } else {
      // 🧑‍💻 2. لوحة تحكم الموظف (ملخص يومي مخصص له)
      
      // تشيك على حالة حضوره اليوم بناءً على checkIn
      const myAttendanceToday = await prisma.attendance.findFirst({
        where: {
          userId,
          checkIn: { gte: startOfDay, lte: endOfDay }
        },
        select: { checkIn: true, checkOut: true, status: true }
      });

      // إحصائيات مهام الموظف
      const myPendingTasks = await prisma.task.count({ where: { assignedToId: userId, status: "pending" } });
      const myInProgTasks = await prisma.task.count({ where: { assignedToId: userId, status: "in_progress" } });
      const myCompletedToday = await prisma.task.count({
        where: {
          assignedToId: userId,
          status: "done",
          updatedAt: { gte: startOfDay, lte: endOfDay }
        }
      });

      // آخر 4 مهام خاصة بالموظف
      const myRecentTasks = await prisma.task.findMany({
        where: { assignedToId: userId },
        take: 4,
        orderBy: { updatedAt: "desc" }
      });

      // تحويل الـ status لكابيتال للموظف بمتغير منفصل تماماً عن الإدارة
      const formattedEmployeeTasks = myRecentTasks.map(task => ({
        ...task,
        status: task.status ? task.status.toUpperCase() : "PENDING"
      }));

      res.status(200).json({
        view: "employee",
        attendanceToday: myAttendanceToday ? {
          hasCheckedIn: true,
          hasCheckedOut: !!myAttendanceToday.checkOut,
          status: myAttendanceToday.status,
          checkInTime: myAttendanceToday.checkIn
        } : { hasCheckedIn: false },
        stats: {
          myPendingTasks,
          myInProgTasks,
          myCompletedToday
        },
        recentTasks: formattedEmployeeTasks
      });
    }

  } catch (error) {
    console.error("Home Summary Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب ملخص الصفحة الرئيسية" });
  }
};