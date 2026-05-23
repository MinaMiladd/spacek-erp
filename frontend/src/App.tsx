import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import axiosInstance from "./api/axiosInstance";
import { TasksView } from "./components/TasksView";
import { TaskDashboard } from "./components/TaskDashboard";
import AttendanceView from "./components/AttendanceView";
import HomeView from "./components/HomeView";
import SettingsView from "./components/SettingsView"; // تم الاستيراد هنا

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  // التحقق من وجود التوكن عند تحميل الصفحة لأول مرة
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) setIsAuthenticated(true);
  }, []);

  // دالة تسجيل الدخول
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axiosInstance.post("/auth/login", {
        email,
        password,
      });
      
      localStorage.setItem("token", response.data.token);
      setIsAuthenticated(true); 
      alert("تم الدخول بنجاح! 🎯");
    } catch (error) {
      alert("خطأ في البيانات، تأكد من الإيميل والباسورد");
      console.error(error);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50" dir="rtl">
        <form
          onSubmit={handleLogin}
          className="p-8 bg-white rounded-xl shadow-xl w-96 border border-gray-100"
        >
          <h2 className="mb-6 text-2xl font-bold text-center text-slate-800">دخول Space K</h2>
          <input
            type="email"
            placeholder="البريد الإلكتروني"
            className="w-full p-3 mb-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-right"
            onChange={(e) => setEmail(e.target.value)}
            value={email}
          />
          <input
            type="password"
            placeholder="كلمة المرور"
            className="w-full p-3 mb-6 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-right"
            onChange={(e) => setPassword(e.target.value)}
            value={password}
          />
          <button className="w-full p-3 text-white bg-[#10b981] rounded-lg hover:bg-[#059669] transition-colors font-medium">
            دخول
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900" dir="rtl">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8 border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">لوحة التحكم</span>
            <h2 className="text-2xl font-bold text-slate-800">
              {activeTab === "home" && "الرئيسية"}
              {activeTab === "tasks" && "إدارة المهام الداخلية"}
              {activeTab === "analytics" && "لوحة تحليلات الأداء الرقابية"}
              {activeTab === "attendance" && "سجل الحضور والانصراف"}
              {activeTab === "settings" && "الإعدادات العامة"}
            </h2>
          </div>
          
          <button 
            onClick={() => { 
              localStorage.removeItem("token"); 
              setIsAuthenticated(false); 
            }}
            className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl transition-colors"
          >
            تسجيل خروج
          </button>
        </header>
        
        {activeTab === "home" && <HomeView />}
        {activeTab === "tasks" && <TasksView />}
        {activeTab === "analytics" && <TaskDashboard />}
        {activeTab === "attendance" && <AttendanceView />}
        {activeTab === "settings" && <SettingsView />} {/* تم الربط هنا */}
      </main>
    </div>
  );
}

export default App;