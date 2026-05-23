import { LayoutDashboard, CheckSquare, Users, Settings, BarChart3 } from "lucide-react"; // 🎯 ضفنا BarChart3 هنا

// ضفنا الـ Props هنا عشان نربط الـ Sidebar بالـ App
interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  return (
    <div className="w-64 h-screen bg-[#0f172a] text-white p-6 flex flex-col shadow-xl">
      <h1 className="text-2xl font-bold mb-10 text-emerald-500 tracking-wider">SPACE K</h1>
      
      <nav className="flex flex-col gap-2">
        <NavItem 
          icon={<LayoutDashboard size={20}/>} 
          label="الرئيسية" 
          active={activeTab === "home"} 
          onClick={() => setActiveTab("home")} 
        />
        
        <NavItem 
          icon={<CheckSquare size={20}/>} 
          label="إدارة المهام" 
          active={activeTab === "tasks"} 
          onClick={() => setActiveTab("tasks")} 
        />

        {/* 🎯 التبويب الجديد الخاص بلوحة تحليلات الأداء */}
        <NavItem 
          icon={<BarChart3 size={20}/>} 
          label="تحليلات الأداء" 
          active={activeTab === "analytics"} 
          onClick={() => setActiveTab("analytics")} 
        />

        <NavItem 
          icon={<Users size={20}/>} 
          label="الحضور والانصراف" 
          active={activeTab === "attendance"} 
          onClick={() => setActiveTab("attendance")} 
        />
        
        <NavItem 
          icon={<Settings size={20}/>} 
          label="الإعدادات" 
          active={activeTab === "settings"} 
          onClick={() => setActiveTab("settings")} 
        />
      </nav>
    </div>
  );
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, label, active, onClick }: NavItemProps) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-250 text-right ${
        active 
          ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/20" 
          : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
      }`}
    >
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}