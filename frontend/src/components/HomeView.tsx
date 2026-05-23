import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axiosInstance";
import { 
  Users, 
  ClipboardList, 
  CheckCircle2, 
  Clock, 
  ArrowLeftRight,
  LogIn,
  LogOut,
  Calendar,
  AlertCircle
} from "lucide-react";

interface Task {
  id: string;
  title: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  updatedAt: string;
  assignedTo?: {
    fullName: string;
  };
}

interface DashboardData {
  view: "management" | "employee";
  stats: {
    employeesPresentToday?: number;
    pendingTasksCount?: number;
    inProgressTasksCount?: number;
    completedTasksToday?: number;
    myPendingTasks?: number;
    myInProgTasks?: number;
    myCompletedToday?: number;
  };
  attendanceToday?: {
    hasCheckedIn: boolean;
    hasCheckedOut: boolean;
    status: string;
    checkInTime: string;
  };
  recentTasks: Task[];
}

export default function HomeView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null); // 💡 1. أضفنا الـ State لتتبع الأخطاء

  const fetchHomeSummary = async () => {
    try {
      setLoading(true);
      setError(null); // تصفير الأخطاء السابقة عند المحاولة الجديدة
      const response = await axiosInstance.get("/dashboard/home-summary");
      setData(response.data);
    } catch (err: any) {
      console.error("Error fetching home summary:", err);
      // 💡 2. التقاط نص الخطأ الصريح القادم من الباكيند أو شبكة الاتصال
      setError(err.response?.data?.message || "فشل في الاتصال بالسيرفر وجلب البيانات (Check 500/404) 🔌");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeSummary();
  }, []);

  // دالة تسجيل الحضور السريع من الشاشة الرئيسية المخصصة للموظف
  const handleQuickCheck = async (type: "check-in" | "check-out") => {
    try {
      setActionLoading(true);
      await axiosInstance.post(`/attendance/${type}`);
      alert(`تم تسجيل ${type === "check-in" ? "الحضور" : "الانصراف"} بنجاح! 🎉`);
      await fetchHomeSummary(); // إعادة تحميل البيانات لتحديث الكارت فوراً
    } catch (error: any) {
      alert(error.response?.data?.message || "حدث خطأ أثناء تنفيذ الإجراء");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96 text-gray-500 font-medium">
        جاري تحميل نبض اللوحة الرئيسية... ⏳
      </div>
    );
  }

  // 💡 3. لو حصل خطأ، اعرض الكابينة دي بدل الشاشة البيضاء العميقة
  if (error) {
    return (
      <div className="p-6 bg-red-50 text-red-700 rounded-2xl border border-red-100 text-center max-w-xl mx-auto mt-10" style={{ direction: "rtl" }}>
        <p className="font-bold text-lg">عذراً، حدث خطأ أثناء تحميل اللوحة الرئيسية ⚠️</p>
        <p className="text-sm mt-2 bg-white p-3 rounded-lg border font-mono text-center text-red-500 font-semibold">{error}</p>
        <button 
          onClick={fetchHomeSummary} 
          className="block mx-auto mt-4 px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold transition-colors"
        >
          إعادة المحاولة الدورية
        </button>
      </div>
    );
  }

  if (!data) return null;

  const isManagement = data.view === "management";
  const { stats, recentTasks, attendanceToday } = data;

  return (
    <div className="space-y-6 text-right" style={{ direction: "rtl" }}>
      
      {/* 1. قسم الكروت الإحصائية الذكية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {isManagement ? (
          <>
            {/* كروت الإدارة */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">الحضور اليوم</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.employeesPresentToday} <span className="text-xs font-normal text-gray-400">موظفين</span></h3>
              </div>
              <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl"><Users className="w-6 h-6" /></div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">مهام قيد الانتظار</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.pendingTasksCount} <span className="text-xs font-normal text-gray-400">مهمة</span></h3>
              </div>
              <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl"><Clock className="w-6 h-6" /></div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">مهام شغالين عليها</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.inProgressTasksCount} <span className="text-xs font-normal text-gray-400">مهمة</span></h3>
              </div>
              <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl"><ArrowLeftRight className="w-6 h-6" /></div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">قُفلت اليوم</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.completedTasksToday} <span className="text-xs font-normal text-gray-400">مهمة</span></h3>
              </div>
              <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl"><CheckCircle2 className="w-6 h-6" /></div>
            </div>
          </>
        ) : (
          <>
            {/* كروت الموظف العادي */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">مهامي المنتظرة</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.myPendingTasks}</h3>
              </div>
              <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl"><ClipboardList className="w-6 h-6" /></div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">مهام أعمل عليها حالياً</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.myInProgTasks}</h3>
              </div>
              <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl"><ArrowLeftRight className="w-6 h-6" /></div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 font-medium">إنجازاتي اليوم</p>
                <h3 className="text-2xl font-black text-slate-800 mt-1">{stats.myCompletedToday}</h3>
              </div>
              <div className="p-3.5 bg-green-50 text-green-600 rounded-xl"><CheckCircle2 className="w-6 h-6" /></div>
            </div>

            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-4 rounded-2xl text-white flex flex-col justify-center">
              <span className="text-xs text-indigo-200">معدل إنتاجيتك</span>
              <p className="text-sm font-bold mt-1">يوم مميز يا بطل! 🚀</p>
            </div>
          </>
        )}
      </div>

      {/* 2. القسم الأوسط: الحضور السريع وجدول المهام */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* كارت تفاعلي: حضور سريع للموظف أو حالة الشركة للإدارة */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-indigo-600" /> الإجراء السريع لليوم
            </h3>
            <p className="text-xs text-gray-400">تابع أو سجل عمليتك اليومية فوراً</p>
          </div>

          <div className="my-6 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center">
            {isManagement ? (
              <div className="space-y-1">
                <span className="text-xs text-slate-400 font-medium">حالة تشغيل شركة Space K</span>
                <p className="text-sm font-bold text-slate-700">جميع الصلاحيات والتحليلات مفعلة لايف تماماً ومؤمنة 🔓</p>
              </div>
            ) : attendanceToday?.hasCheckedIn ? (
              <div className="space-y-2">
                <span className="text-xs text-slate-400 block">سجلت حضورك اليوم الساعة</span>
                <span className="text-lg font-mono font-bold text-slate-800">
                  {new Date(attendanceToday.checkInTime).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className={`block mx-auto w-max px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  attendanceToday.status === "LATE" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"
                }`}>
                  {attendanceToday.status === "LATE" ? "تأخير ⏰" : "في الموعد ✅"}
                </span>
              </div>
            ) : (
              <div className="space-y-1 py-2">
                <AlertCircle className="w-5 h-5 text-amber-500 mx-auto" />
                <p className="text-xs text-slate-500">لم تقم بتسجيل حضورك لليوم بعد.</p>
              </div>
            )}
          </div>

          {/* أزرار الحضور السريع للموظف */}
          {!isManagement && (
            <div>
              {!attendanceToday?.hasCheckedIn ? (
                <button
                  onClick={() => handleQuickCheck("check-in")}
                  disabled={actionLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2.5 px-4 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" /> تسجيل حضور سريع
                </button>
              ) : !attendanceToday.hasCheckedOut ? (
                <button
                  onClick={() => handleQuickCheck("check-out")}
                  disabled={actionLoading}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold py-2.5 px-4 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4" /> تسجيل انصراف سريع
                </button>
              ) : (
                <div className="text-xs font-semibold text-center text-blue-700 bg-blue-50 border border-blue-100 p-2.5 rounded-xl">
                  تم إغلاق الوردية اليوم بنجاح 👋
                </div>
              )}
            </div>
          )}

          {isManagement && (
            <div className="text-xs text-center text-slate-400 italic">
              استخدم القائمة الجانبية للتنقل الإداري الشامل.
            </div>
          )}
        </div>

        {/* التغذية الإخبارية لآخر المهام المحدثة بالسيستم */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between">
          <div className="p-5 border-b border-gray-50 bg-gray-50/50">
            <h4 className="font-bold text-slate-800 text-sm">
              {isManagement ? "آخر تحركات وتحديثات المهام بالتيم" : "آخر المهام المسندة إليك ومستجداتها"}
            </h4>
          </div>

          <div className="divide-y divide-gray-100 flex-1">
            {recentTasks.map((task) => (
              <div key={task.id} className="p-4 flex justify-between items-center hover:bg-slate-50/50 transition-colors">
                <div className="space-y-1">
                  <h5 className="font-bold text-slate-800 text-sm">{task.title}</h5>
                  <p className="text-xs text-gray-400">
                    {isManagement ? `المسؤول: ${task.assignedTo?.fullName || "غير محدد"}` : "مهمة خاصة بك"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2.5 py-0.5 rounded-md font-medium ${
                    task.status === "COMPLETED" ? "bg-green-50 text-green-700" :
                    task.status === "IN_PROGRESS" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    {task.status === "COMPLETED" ? "مكتملة" : task.status === "IN_PROGRESS" ? "قيد التنفيذ" : "انتظار"}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${
                    task.priority === "HIGH" ? "bg-rose-500" : task.priority === "MEDIUM" ? "bg-amber-500" : "bg-slate-400"
                  }`} title={`أولوية: ${task.priority}`} />
                </div>
              </div>
            ))}

            {recentTasks.length === 0 && (
              <div className="p-8 text-center text-gray-400 text-xs italic">لا توجد مهام نشطة لعرضها حالياً.</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}