import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axiosInstance";
import { 
  Clock, 
  LogIn, 
  LogOut, 
  CheckCircle, 
  AlertCircle, 
  XCircle, 
  TrendingUp, 
  Calendar,
  UserCheck
} from "lucide-react";

interface AttendanceStats {
  totalDaysTracked?: number;
  totalLoggedDays?: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  myAttendanceRate?: string;
  attendanceRate?: string;
}

interface LogRecord {
  id: string;
  date: string;
  checkIn: string;
  checkOut: string | null;
  status: "PRESENT" | "LATE" | "ABSENT";
  user?: {
    fullName: string;
    email: string;
  };
}

export default function AttendanceView() {
  const [role, setRole] = useState<string>("employee"); // سيتم جلبها ديناميكياً من الـ Auth state لاحقاً
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [todayRecord, setTodayRecord] = useState<LogRecord | null>(null);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [managementData, setManagementData] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<string>("");
  const [currentTime, setCurrentTime] = useState(new Date());

  // تحديث الساعة الحالية لايف كل ثانية ⏰
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      // 1. جلب بيانات اللوحة والتحليلات
      const dashboardRes = await axiosInstance.get("/attendance/dashboard");
      const resData = dashboardRes.data;
      setRole(resData.role || (resData.requestedBy && resData.requestedBy.role));

      if (resData.view === "Management Dashboard") {
        setManagementData(resData.data);
        setStats(resData.summary);
      } else {
        setStats(resData.myStats);
        setFeedback(resData.feedback);
      }

      // 2. جلب سجل الحضور واللوجات
      const logsRes = await axiosInstance.get("/attendance/logs");
      setLogs(logsRes.data);

      // 3. التحقق من حالة سجل اليوم الحالي
      const egyptTodayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
      const foundToday = logsRes.data.find((log: LogRecord) => log.date.startsWith(egyptTodayStr));
      if (foundToday) {
        setTodayRecord(foundToday);
      } else {
        setTodayRecord(null);
      }

    } catch (error) {
      console.error("Error fetching attendance data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
  }, []);

  const handleCheckIn = async () => {
    try {
      setActionLoading(true);
      await axiosInstance.post("/attendance/check-in");
      await fetchAttendanceData();
    } catch (error: any) {
      alert(error.response?.data?.message || "حدث خطأ أثناء تسجيل الحضور");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setActionLoading(true);
      await axiosInstance.post("/attendance/check-out");
      await fetchAttendanceData();
    } catch (error: any) {
      alert(error.response?.data?.message || "حدث خطأ أثناء تسجيل الانصراف");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96 text-gray-500 font-medium">
        جاري تحميل نظام الحضور والانصراف... ⏳
      </div>
    );
  }

  const isManagement = role === "owner" || role === "gm" || role === "team_leader";

  return (
    <div className="p-6 space-y-6 dir-rtl" style={{ direction: "rtl" }}>
      {/* هيدر الشاشة */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">نظام الحضور والانصراف الإلكتروني</h1>
          <p className="text-sm text-gray-500 mt-1">مراقبة وتسجيل الحضور اليومي لشركة Space K</p>
        </div>
        <div className="flex items-center gap-3 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl border border-indigo-100">
          <Clock className="w-5 h-5 animate-pulse" />
          <span className="font-mono text-lg font-bold">
            {currentTime.toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* كارت التحكم السريع (Check-In / Check-Out) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-2 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" /> وردية اليوم
            </h2>
            <p className="text-xs text-gray-400">يبدأ احتساب التأخير بعد الساعة 09:30 صباحاً</p>
          </div>

          <div className="py-6 flex flex-col items-center justify-center border-y border-dashed border-gray-100 space-y-2">
            {!todayRecord ? (
              <>
                <span className="text-sm text-gray-400">حالتك الحالية</span>
                <span className="px-3 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">لم تسجل حضورك</span>
              </>
            ) : (
              <>
                <span className="text-sm text-gray-400">تم تسجيل حضورك بنجاح عند</span>
                <span className="text-xl font-bold text-gray-700 font-mono">
                  {new Date(todayRecord.checkIn).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                  todayRecord.status === "LATE" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"
                }`}>
                  {todayRecord.status === "LATE" ? "متأخر ⏰" : "في الموعد ✅"}
                </span>
              </>
            )}
          </div>

          {/* أزرار التشغيل والتحكم الديناميكية */}
          <div>
            {!todayRecord ? (
              <button
                onClick={handleCheckIn}
                disabled={actionLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <LogIn className="w-5 h-5" />
                تسجيل الحضور (Check-In)
              </button>
            ) : !todayRecord.checkOut ? (
              <button
                onClick={handleCheckOut}
                disabled={actionLoading}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <LogOut className="w-5 h-5" />
                تسجيل الانصراف (Check-Out)
              </button>
            ) : (
              <div className="bg-blue-50 text-blue-800 p-4 rounded-xl border border-blue-100 text-center font-medium text-sm flex items-center justify-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                تم تقفيل الوردية بالكامل اليوم، يعطيك العافية! 🌙
              </div>
            )}
          </div>
        </div>

        {/* كروت الإحصائيات السريعة */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isManagement && stats ? (
            <>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-green-50 rounded-xl text-green-600"><CheckCircle className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm text-gray-400">أيام الحضور الملتزم</p>
                  <h3 className="text-2xl font-black text-gray-800">{stats.presentDays} <span className="text-xs font-normal text-gray-400">أيام</span></h3>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-amber-50 rounded-xl text-amber-600"><AlertCircle className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm text-gray-400">أيام التأخير</p>
                  <h3 className="text-2xl font-black text-gray-800">{stats.lateDays} <span className="text-xs font-normal text-gray-400">أيام</span></h3>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-rose-50 rounded-xl text-rose-600"><XCircle className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm text-gray-400">أيام الغياب</p>
                  <h3 className="text-2xl font-black text-gray-800">{stats.absentDays} <span className="text-xs font-normal text-gray-400">أيام</span></h3>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="p-4 bg-indigo-50 rounded-xl text-indigo-600"><TrendingUp className="w-6 h-6" /></div>
                <div>
                  <p className="text-sm text-gray-400">نسبة الالتزام بالوقت</p>
                  <h3 className="text-2xl font-black text-gray-800">{stats.myAttendanceRate}</h3>
                </div>
              </div>

              {/* التقييم السلوكي الذكي */}
              <div className="sm:col-span-2 bg-gradient-to-r from-slate-800 to-slate-900 text-white p-5 rounded-2xl shadow-sm flex flex-col justify-center space-y-1">
                <span className="text-xs text-slate-400 uppercase tracking-wider">تقييم السيستم وتوجيهات الأداء</span>
                <p className="text-md font-medium text-slate-100">{feedback}</p>
              </div>
            </>
          ) : (
            // إحصائيات الإدارة العامة لجميع الموظفين
            <div className="sm:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-2 gap-6 h-full items-center">
              <div className="text-center p-6 bg-slate-50 rounded-xl border border-slate-100">
                <UserCheck className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <h4 className="text-sm text-gray-400">إجمالي الموظفين بالشركة</h4>
                <h2 className="text-4xl font-black text-gray-800 mt-1">{(stats as any)?.totalEmployees || 0}</h2>
              </div>
              <div className="text-center p-6 bg-amber-50 rounded-xl border border-amber-100">
                <AlertCircle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <h4 className="text-sm text-amber-700">موظفين يحتاجون لتنبيه</h4>
                <h2 className="text-4xl font-black text-amber-800 mt-1">{(stats as any)?.totalLateSignals || 0}</h2>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* الجداول السفلية لعرض السجلات والبيانات */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-50 bg-gray-50/50">
          <h3 className="text-lg font-bold text-gray-800">
            {isManagement ? "تقرير الحضور والالتزام لجميع الموظفين أوتوماتيكياً" : "سجل حضورك وانصرافك الأخير"}
          </h3>
        </div>

        <div className="overflow-x-auto">
          {isManagement ? (
            /* جدول الإدارة والتيم ليدرز */
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/70 text-gray-600 text-sm font-semibold border-b border-gray-200">
                  <th className="p-4">اسم الموظف</th>
                  <th className="p-4">الدور الوظيفي</th>
                  <th className="p-4 text-center">أيام الحضور</th>
                  <th className="p-4 text-center">أيام التأخير</th>
                  <th className="p-4 text-center">أيام الغياب</th>
                  <th className="p-4 text-center">نسبة الالتزام بالوقت</th>
                  <th className="p-4 text-center">الحالة الإدارية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {managementData.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-gray-50/80 transition-colors">
                    <td className="p-4 font-bold text-gray-800">{emp.fullName}</td>
                    <td className="p-4 text-gray-500"><span className="bg-slate-100 px-2.5 py-1 rounded-md text-xs">{emp.role}</span></td>
                    <td className="p-4 text-center text-green-600 font-bold">{emp.stats.presentDays}</td>
                    <td className="p-4 text-center text-amber-600 font-bold">{emp.stats.lateDays}</td>
                    <td className="p-4 text-center text-rose-600 font-bold">{emp.stats.absentDays}</td>
                    <td className="p-4 text-center font-mono font-bold text-indigo-600">{emp.stats.attendanceRate}</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        emp.evaluation.includes("تنبيه") ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                      }`}>
                        {emp.evaluation}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            /* جدول لوجات الموظف العادي */
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/70 text-gray-600 text-sm font-semibold border-b border-gray-200">
                  <th className="p-4">التاريخ</th>
                  <th className="p-4">وقت الحضور (Check-In)</th>
                  <th className="p-4">وقت الانصراف (Check-Out)</th>
                  <th className="p-4 text-center">حالة اليوم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 font-medium text-gray-700">
                      {new Date(log.date).toLocaleDateString("ar-EG", { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4 font-mono text-gray-600">
                      {new Date(log.checkIn).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="p-4 font-mono text-gray-600">
                      {log.checkOut 
                        ? new Date(log.checkOut).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' }) 
                        : <span className="text-xs text-gray-400 italic">لم يسجل انصراف بعد</span>
                      }
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        log.status === "PRESENT" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {log.status === "PRESENT" ? "حضور في الموعد ✅" : "متأخر عن العمل ⏰"}
                      </span>
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-400">لا توجد سجلات حضور مسجلة لك حتى الآن.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}