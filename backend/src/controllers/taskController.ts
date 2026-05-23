import { TaskStatus } from "@prisma/client";
import { Response } from "express";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

// =========================================================================
// 1. إنشاء تاسك جديدة (فقط للـ owner, gm, و team_leader)
// =========================================================================
export const createTask = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const {
      title,
      description,
      priority,
      status,
      assignedTo,
      departmentId,
      dueDate,
      notes,
    } = req.body;
    const assignedBy = req.user?.userId; // معرف الشخص اللي هيكتب التاسك بيطلع من التوكن

    if (!title) {
      res.status(400).json({ message: "برجاء إدخال عنوان المهمة (title)" });
      return;
    }

    // إنشاء التاسك بناءً على مسميات الموديل الحقيقية بحروف صغيرة تماماً
    const newTask = await prisma.task.create({
      data: {
        title,
        description,
        status: status
          ? (status.toLowerCase() as TaskStatus)
          : TaskStatus.pending,
        priority: priority ? priority.toLowerCase() : "normal",
        assignedBy: assignedBy!, // مربوط بـ assignedByUser
        assignedTo: assignedTo || null, // مربوط بـ assignedToUser (الموظف المستلم)
        departmentId: departmentId ? parseInt(departmentId) : null,
        dueDate: dueDate ? new Date(dueDate) : null,
        notes,
      },
    });

    res.status(201).json({
      message: "تم إسناد المهمة بنجاح 🎯",
      task: newTask,
    });
  } catch (error) {
    console.error("Create Task Error:", error);
    res.status(500).json({ message: "حدث خطأ في السيرفر أثناء إنشاء المهمة" });
  }
};

// =========================================================================
// 2. جلب التاسكات (الإدارة تشوف كله، والموظف يشوف تاسكاته الموجهة ليه)
// =========================================================================
export const getTasks = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { userId, role } = req.user!;
    let tasks;

    // لو الـ Role إدارة (owner أو gm) يشوف كل تاسكات السيستم
    if (role === "owner" || role === "gm") {
      tasks = await prisma.task.findMany({
        include: {
          assignedToUser: { select: { fullName: true, email: true } },
          assignedByUser: { select: { fullName: true } },
          department: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // لو موظف عادي (member) أو تيم ليدر يشوف التاسكات المسندة إليه فقط
      tasks = await prisma.task.findMany({
        where: { assignedTo: userId },
        include: {
          assignedByUser: { select: { fullName: true } },
          department: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    res.status(200).json(tasks);
  } catch (error) {
    console.error("Get Tasks Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب المهام" });
  }
};

// =========================================================================
// 3. تحديث حالة التاسك (مع تسجيل وقت الانتهاء تلقائياً لو بقت done)
// =========================================================================
export const updateTaskStatus = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // 1. التحقق من وجود التاسك في قاعدة البيانات
    const task = await prisma.task.findUnique({ where: { id: id as string } });
    if (!task) {
      res.status(404).json({ message: "المهمة غير موجودة" });
      return;
    }

    // 2. حماية الروت: الموظف العادي مغيرش حالة تاسك مش بتاعته
    if (
      req.user!.role !== "owner" &&
      req.user!.role !== "gm" &&
      task.assignedTo !== req.user!.userId
    ) {
      res.status(403).json({ message: "غير مسموح لك بتعديل هذه المهمة" });
      return;
    }

    // 3. تجهيز بيانات التحديث مع الالتزام بالحروف الصغيرة للـ Enum
    const formattedStatus = status
      ? (status.toLowerCase() as TaskStatus)
      : task.status;
    const updateData: any = { status: formattedStatus };

    // لو الحالة بقت مكتملة (done)، بنسجل تاريخ الحفظ في الـ completedAt تلقائياً
    if (formattedStatus === TaskStatus.done) {
      updateData.completedAt = new Date();
    } else {
      updateData.completedAt = null; // إعادة التصفير لو تراجعت الحالة
    }

    const updatedTask = await prisma.task.update({
      where: { id: String(id) },
      data: updateData,
      select: { id: true, title: true, status: true, completedAt: true },
    });

    res
      .status(200)
      .json({ message: "تم تحديث حالة المهمة بنجاح 🔄", task: updatedTask });
  } catch (error) {
    console.error("Update Task Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء تحديث حالة المهمة" });
  }
};

// =========================================================================
// 4. جلب تحليلات لوحة التحكم للتاسكات (Task Dashboard & Analytics)
// =========================================================================
export const getTaskDashboard = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { userId, role } = req.user!;
    const now = new Date().getTime(); // تحويل الوقت الحالي لرقم لسهولة المقارنة ⏱️

    const isManagement =
      role === "owner" || role === "gm" || role === "team_leader";

    if (isManagement) {
      // -------------------------------------------------------------
      // [لوحة الإدارة] -> تحليل أداء التاسكات لجميع الموظفين
      // -------------------------------------------------------------
      const allUsersWithTasks = await prisma.user.findMany({
        select: {
          id: true,
          fullName: true,
          role: true,
          tasksAssignedTo: {
            select: {
              status: true,
              dueDate: true,
            },
          },
        },
      });

      const tasksAnalytics = allUsersWithTasks.map((user) => {
        const userTasks = user.tasksAssignedTo || [];
        const totalTasks = userTasks.length;

        // الفلترة بناءً على الـ Enum الحقيقي والمصحح TaskStatus.done
        const completedTasks = userTasks.filter(
          (t) => t.status === TaskStatus.done,
        ).length;
        const pendingTasks = userTasks.filter(
          (t) => t.status !== TaskStatus.done,
        ).length;

        const overdueTasks = userTasks.filter(
          (t) =>
            t.status !== TaskStatus.done &&
            t.dueDate &&
            new Date(t.dueDate).getTime() < now,
        ).length;

        const completionRate =
          totalTasks > 0
            ? Math.round((completedTasks / totalTasks) * 100)
            : 100;

        let performanceEvaluation = "مستقر ⚙️";
        if (completionRate >= 80 && totalTasks > 0)
          performanceEvaluation = "إنتاجية عالية وأداء ممتاز 🔥🚀";
        if (overdueTasks > 2)
          performanceEvaluation =
            "تنبيه: متأخر في التسليم ومتراكم عليه تاسكات ⚠️";

        return {
          employeeId: user.id,
          fullName: user.fullName,
          role: user.role,
          stats: {
            totalTasks,
            completedTasks,
            pendingTasks,
            overdueTasks,
            completionRate: `${completionRate}%`,
          },
          evaluation: performanceEvaluation,
        };
      });

      res.status(200).json({
        view: "Management Task Dashboard",
        requestedBy: { userId, role },
        data: tasksAnalytics,
      });
      return;
    } else {
      // -------------------------------------------------------------
      // [لوحة الموظف العادي] -> تحليل إنتاجيتي وتاسكاتي أنا فقط
      // -------------------------------------------------------------
      const myTasks = await prisma.task.findMany({
        where: { assignedTo: userId },
      });

      const totalTasks = myTasks.length;

      // ضبط الحالات هنا أيضاً لتكون متوافقة مع الـ Enum الصغير TaskStatus.done
      const completedTasks = myTasks.filter(
        (t) => t.status === TaskStatus.done,
      ).length;
      const pendingTasks = myTasks.filter(
        (t) => t.status !== TaskStatus.done,
      ).length;

      const overdueTasks = myTasks.filter(
        (t) =>
          t.status !== TaskStatus.done &&
          t.dueDate &&
          new Date(t.dueDate).getTime() < now,
      ).length;

      const myCompletionRate =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

      let feedback = "عاش يا بطل، مقفل تاسكاتك أول بأول! ✨";
      if (overdueTasks > 0) {
        feedback = `خد بالك.. عندك ${overdueTasks} تاسكات متأخرة عن ميعاد تسليمها، رتب أولوياتك! ⏰`;
      } else if (pendingTasks > 3) {
        feedback =
          "عندك ضغط تاسكات حالياً، ركز على إنجازها واحد ورا التاني. 💪";
      }

      res.status(200).json({
        view: "Employee Task Dashboard",
        myStats: {
          totalTasks,
          completedTasks,
          pendingTasks,
          overdueTasks,
          completionRate: `${myCompletionRate}%`,
        },
        feedback,
      });
      return;
    }
  } catch (error) {
    console.error("Task Dashboard Error:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب تحليلات التاسكات" });
  }
};

// =========================================================================
// 5. تعديل كامل لبيانات المهمة (فقط للـ owner, gm, و team_leader)
// =========================================================================
export const updateTask = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      priority,
      status,
      assignedTo,
      departmentId,
      dueDate,
      notes,
    } = req.body;

    // 1. حماية الروت: التعديل الكامل متاح فقط للإدارة وتيم الليدر
    const { role } = req.user!;
    if (role !== "owner" && role !== "gm" && role !== "team_leader") {
      res.status(403).json({ message: "غير مسموح لك بتعديل بيانات المهمة، الصلاحية للمسؤولين فقط" });
      return;
    }

    // 2. التحقق من وجود المهمة
    const existingTask = await prisma.task.findUnique({ where: { id } });
    if (!existingTask) {
      res.status(404).json({ message: "المهمة غير موجودة يا هندسة!" });
      return;
    }

    // 3. لو تم إرسال حالة جديدة، نضبط الـ completedAt بناء عليها
    let completedAt = existingTask.completedAt;
    if (status) {
      const formattedStatus = status.toLowerCase() as TaskStatus;
      completedAt = formattedStatus === TaskStatus.done ? new Date() : null;
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        title: title || undefined,
        description: description !== undefined ? description : undefined,
        status: status ? (status.toLowerCase() as TaskStatus) : undefined,
        priority: priority ? priority.toLowerCase() : undefined,
        assignedTo: assignedTo !== undefined ? (assignedTo === "" ? null : assignedTo) : undefined,
        departmentId: departmentId ? parseInt(departmentId) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        notes: notes !== undefined ? notes : undefined,
        completedAt,
      },
    });

    res.status(200).json({
      message: "تم تحديث المهمة بنجاح 🎉",
      task: updatedTask,
    });
  } catch (error) {
    console.error("Update Full Task Error:", error);
    res.status(500).json({ message: "حدث خطأ في السيرفر أثناء تحديث المهمة" });
  }
};

// =========================================================================
// 6. حذف مهمة نهائياً من السيستم (فقط للـ owner, gm, و team_leader)
// =========================================================================
export const deleteTask = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    // 1. حماية الروت: الحذف للإدارة فقط
    const { role } = req.user!;
    if (role !== "owner" && role !== "gm" && role !== "team_leader") {
      res.status(403).json({ message: "غير مسموح لك بحذف المهام، الصلاحية للمسؤولين فقط" });
      return;
    }

    // 2. التحقق من وجود المهمة
    const existingTask = await prisma.task.findUnique({ where: { id } });
    if (!existingTask) {
      res.status(404).json({ message: "المهمة غير موجودة بالفعل" });
      return;
    }

    // 3. تنفيذ الحذف
    await prisma.task.delete({ where: { id } });

    res.status(200).json({ message: "تم حذف المهمة بنجاح 🗑️" });
  } catch (error) {
    console.error("Delete Task Error:", error);
    res.status(500).json({ message: "حدث خطأ في السيرفر أثناء حذف المهمة" });
  }
};