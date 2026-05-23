import { Response } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

// 1. إضافة موظف جديد
export const createUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { fullName, email, password, role, departmentId } = req.body;
    if (!fullName || !email || !password || !role) {
      res.status(400).json({ message: "برجاء إدخال جميع البيانات المطلوبة" });
      return;
    }
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ message: "هذا البريد الإلكتروني مسجل بالفعل" });
      return;
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
      data: {
        fullName, email, passwordHash: hashedPassword, role,
        departmentId: departmentId ? parseInt(departmentId) : null,
        isActive: true,
      },
    });
    res.status(201).json({ message: "تم إضافة الموظف بنجاح 🎉", user: newUser });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ في السيرفر" });
  }
};

// 2. جلب قائمة جميع الموظفين
export const getAllUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, fullName: true, email: true, role: true, isActive: true, createdAt: true,
        department: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء جلب الموظفين" });
  }
};

// 3. تعديل بيانات موظف (الاسم، الدور، أو الحالة) - شاملة
export const updateUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { fullName, role, isActive } = req.body;
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { 
        ...(fullName && { fullName }),
        ...(role && { role }),
        ...(isActive !== undefined && { isActive })
      },
    });
    res.status(200).json({ message: "تم تحديث بيانات الموظف بنجاح", user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء التعديل" });
  }
};

// 4. حذف موظف
export const deleteUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  try {
    await prisma.user.delete({ where: { id: userId } });
    res.status(200).json({ message: "تم حذف الموظف بنجاح" });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء الحذف" });
  }
};

// 5. تعديل دور الموظف فقط (إضافية لضمان التوافق مع الـ Routes القديمة)
export const updateUserRole = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { role } = req.body;
  try {
    await prisma.user.update({ where: { id: userId }, data: { role } });
    res.status(200).json({ message: "تم تحديث الصلاحية بنجاح" });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء التحديث" });
  }
};

// 6. تعيين موظف لقسم
export const assignUserToDepartment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { departmentId } = req.body;
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { departmentId: departmentId ? parseInt(departmentId) : null },
    });
    res.status(200).json({ message: "تم نقل الموظف للقسم بنجاح" });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء النقل" });
  }
};

// 7. تفعيل/إيقاف الحالة
export const toggleUserStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { userId } = req.params;
  const { isActive } = req.body;
  try {
    await prisma.user.update({ where: { id: userId }, data: { isActive } });
    res.status(200).json({ message: "تم تحديث الحالة" });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء التحديث" });
  }
};