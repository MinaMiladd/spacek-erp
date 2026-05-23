import { useState, useEffect } from "react";
import axiosInstance from "../api/axiosInstance";
import { Trash2, UserPlus, X } from "lucide-react";

export default function SettingsView() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "", role: "member" });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await axiosInstance.get("/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching users:", err);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/users", formData);
      setIsModalOpen(false);
      setFormData({ fullName: "", email: "", password: "", role: "member" });
      fetchUsers();
      alert("تم إضافة الموظف بنجاح");
    } catch (err) {
      alert("حدث خطأ أثناء إضافة الموظف");
    }
  };

  const handleDelete = async (userId: string) => {
    if (window.confirm("هل أنت متأكد من حذف هذا الموظف؟")) {
      try {
        await axiosInstance.delete(`/users/${userId}`);
        fetchUsers();
      } catch (err) {
        alert("خطأ في حذف الموظف");
      }
    }
  };

  const updateRole = async (userId: string, newRole: string) => {
    try {
      await axiosInstance.patch(`/users/${userId}/role`, { role: newRole });
      fetchUsers();
    } catch (err) {
      alert("خطأ في تحديث الصلاحية");
    }
  };

  if (loading) return <div className="p-8 text-center">جاري تحميل البيانات...</div>;

  return (
    <div className="p-6 bg-white rounded-xl shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">إدارة الموظفين والصلاحيات</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
        >
          <UserPlus size={18} /> إضافة موظف
        </button>
      </div>

      <table className="w-full text-right border-collapse">
        <thead>
          <tr className="border-b">
            <th className="pb-3">الموظف</th><th className="pb-3">الدور</th><th className="pb-3">تعديل</th><th className="pb-3">حذف</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b hover:bg-slate-50">
              <td className="py-4">{user.fullName}</td>
              <td className="py-4">
                <select 
                  onChange={(e) => updateRole(user.id, e.target.value)}
                  className="border rounded p-1 cursor-pointer"
                  defaultValue={user.role}
                >
                  <option value="owner">المالك</option><option value="gm">مدير عام</option>
                  <option value="team_leader">قائد فريق</option><option value="member">عضو</option>
                </select>
              </td>
              <td className="py-4">تعديل</td>
              <td className="py-4">
                <button onClick={() => handleDelete(user.id)} className="text-red-500 hover:text-red-700">
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* مودال إضافة موظف */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <form onSubmit={handleAddUser} className="bg-white p-6 rounded-xl w-96 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">إضافة موظف جديد</h3>
              <X className="cursor-pointer" onClick={() => setIsModalOpen(false)} />
            </div>
            <input required placeholder="الاسم الكامل" className="w-full border p-2 rounded" onChange={e => setFormData({...formData, fullName: e.target.value})} />
            <input required type="email" placeholder="البريد الإلكتروني" className="w-full border p-2 rounded" onChange={e => setFormData({...formData, email: e.target.value})} />
            <input required type="password" placeholder="كلمة المرور" className="w-full border p-2 rounded" onChange={e => setFormData({...formData, password: e.target.value})} />
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded">حفظ الموظف</button>
          </form>
        </div>
      )}
    </div>
  );
}