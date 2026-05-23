import { useState, useEffect } from "react";
import { BarChart3, Users, CheckCircle, Clock, AlertTriangle, TrendingUp, ShieldAlert } from "lucide-react";
import axiosInstance from "../api/axiosInstance";

interface EmployeeStat {
  employeeId: string;
  fullName: string;
  role: string;
  stats: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    completionRate: string;
  };
  evaluation: string;
}

export function TaskDashboard() {
  const [analyticsData, setAnalyticsData] = useState<EmployeeStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await axiosInstance.get("/tasks/dashboard");
        // الباكيند بيرجع كائن جواه View و Data، إحنا محتاجين الـ data
        if (response.data && response.data.data) {
          setAnalyticsData(response.data.data);
        } else {
          // لو الموظف عادي والباكيند رجع هيكل مختلف (myStats)
          setError("عذراً يا هندسة، هذه اللوحة مخصصة للإدارة العليا ومتابعة الموظفين فقط.");
        }
      } catch (err: any) {
        console.error("Dashboard error:", err);
        setError("فشل في جلب بيانات التحليلات من السيرفر.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <div className="text-center py-10 font-medium text-slate-500">جاري تحليل أداء الفريق... 📊</div>;
  }

  if (error) {
    return (
      <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800 max-w-xl mx-auto mt-10">
        <ShieldAlert className="text-amber-600 shrink-0" size={24} />
        <p className="text-sm font-medium">{error}</p>
      </div>
    );
  }

  // حساب إجماليات الشركة بالكامل من مصفوفة الموظفين لملاءة الكروت العلوية
  const totalCompanyTasks = analyticsData.reduce((acc, emp) => acc + emp.stats.totalTasks, 0);
  const totalCompanyCompleted = analyticsData.reduce((acc, emp) => acc + emp.stats.completedTasks, 0);
  const totalCompanyPending = analyticsData.reduce((acc, emp) => acc + emp.stats.pendingTasks, 0);
  const totalCompanyOverdue = analyticsData.reduce((acc, emp) => acc + emp.stats.overdueTasks, 0);

  return (
    <div className="space-y-6">
      {/* الهيدر */}
      <div>
        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <BarChart3 className="text-indigo-600" size={24} />
          لوحة تحليلات الأداء الرقابية
        </h3>
        <p className="text-sm text-slate-500">متابعة حية لإنتاجية الموظفين ونسب إنجاز التكليفات في Space K</p>
      </div>

      {/* كروت الإحصائيات العامة للشركة */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Users size={22} /></div>
          <div>
            <p className="text-xs text-slate-400 font-medium">إجمالي قوة الفريق</p>
            <p className="text-lg font-bold text-slate-700">{analyticsData.length} موظفين</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle size={22} /></div>
          <div>
            <p className="text-xs text-slate-400 font-medium">تاسكات تم تقفيلها</p>
            <p className="text-lg font-bold text-slate-700">{totalCompanyCompleted} من {totalCompanyTasks}</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Clock size={22} /></div>
          <div>
            <p className="text-xs text-slate-400 font-medium">تاسكات جارية ومتبقية</p>
            <p className="text-lg font-bold text-slate-700">{totalCompanyPending} مهمة</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl"><AlertTriangle size={22} /></div>
          <div>
            <p className="text-xs text-slate-400 font-medium">مهام متأخرة (Overdue)</p>
            <p className="text-lg font-bold text-rose-600">{totalCompanyOverdue} مهمة ⚠️</p>
          </div>
        </div>
      </div>

      {/* جدول أداء الموظفين بالتفصيل */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-50 bg-slate-50/50">
          <h4 className="font-bold text-sm text-slate-700">تقرير تقييم الموظفين أوتوماتيكياً</h4>
        </div>
        
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <th className="p-4">اسم الموظف</th>
              <th className="p-4">الدور الوظيفي</th>
              <th className="p-4 text-center">إجمالي المهام</th>
              <th className="p-4 text-center">المكتملة</th>
              <th className="p-4 text-center">المتأخرة</th>
              <th className="p-4 text-center">معدل الإنجاز</th>
              <th className="p-4">التقييم الرقمي والوضع الحالي</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-sm text-slate-700">
            {analyticsData.map((employee) => (
              <tr key={employee.employeeId} className="hover:bg-slate-50/50 transition-colors">
                <td className="p-4 font-semibold text-slate-800">{employee.fullName}</td>
                <td className="p-4 text-xs text-slate-500">
                  <span className="px-2 py-0.5 bg-slate-100 rounded-md">{employee.role}</span>
                </td>
                <td className="p-4 text-center font-medium">{employee.stats.totalTasks}</td>
                <td className="p-4 text-center text-emerald-600 font-medium">{employee.stats.completedTasks}</td>
                <td className="p-4 text-center text-rose-500 font-medium">{employee.stats.overdueTasks}</td>
                
                {/* نسبة الإنجاز مع Progress bar صغير سريّع */}
                <td className="p-4">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-bold text-indigo-600">{employee.stats.completionRate}</span>
                    <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-full transition-all" 
                        style={{ width: employee.stats.completionRate }}
                      ></div>
                    </div>
                  </div>
                </td>

                {/* التقييم الذكي القادم من الباكيند مباشرة */}
                <td className="p-4">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-xl ${
                    employee.evaluation.includes("⚠️") ? "bg-rose-50 text-rose-700 border border-rose-100" :
                    employee.evaluation.includes("🚀") ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                    "bg-slate-50 text-slate-600"
                  }`}>
                    {employee.evaluation}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}