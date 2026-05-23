'use client';

import { useState, useEffect } from "react";
import { Plus, X, Trash2 } from "lucide-react";
import axiosInstance from "../api/axiosInstance";

interface Task {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "done";
  priority: "high" | "normal" | "low";
  dueDate: string;
  assignedToUser: {
    fullName: string;
  } | null;
}

interface UserType {
  id: string;
  fullName: string;
}

export function TasksView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<"high" | "normal" | "low">("normal");
  const [newDueDate, setNewDueDate] = useState("");
  const [newAssignedTo, setNewAssignedTo] = useState("");

  const fetchTasks = async () => {
    try {
      const response = await axiosInstance.get("/tasks");
      setTasks(response.data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axiosInstance.get("/users");
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, []);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await axiosInstance.patch(`/tasks/${taskId}/status`, { status: newStatus });
      await fetchTasks();
    } catch (error: any) {
      alert("عطل في تحديث الحالة");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذه المهمة؟")) return;
    try {
      await axiosInstance.delete(`/tasks/${taskId}`);
      await fetchTasks();
    } catch (error: any) {
      alert("عطل في الحذف");
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newDueDate) return alert("برجاء ملء الحقول");
    try {
      const newTaskData: any = { title: newTitle, priority: newPriority, dueDate: newDueDate };
      if (newAssignedTo.trim() !== "") newTaskData.assignedTo = newAssignedTo;
      
      await axiosInstance.post("/tasks", newTaskData);
      
      // Reset & Refresh
      setNewTitle("");
      setIsModalOpen(false);
      await fetchTasks();
    } catch (error) {
      alert("عطل في السيرفر");
    }
  };

  if (loading) return <div className="text-center py-10">جاري التحميل...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-800">قائمة المهام</h3>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)} 
          className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors"
        >
          <Plus size={18} /> إضافة مهمة
        </button>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-sm font-medium">
              <th className="p-4">المهمة</th>
              <th className="p-4">المسؤول</th>
              <th className="p-4">الحالة</th>
              <th className="p-4">الأولوية</th>
              <th className="p-4">التاريخ</th>
              <th className="p-4 text-center">حذف</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-sm text-slate-700">
            {tasks.map((task) => (
              <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4 font-medium text-slate-800">{task.title}</td>
                <td className="p-4">{task.assignedToUser?.fullName || "غير محدد"}</td>
                <td className="p-4">
                  <select 
                    value={task.status} 
                    onChange={(e) => handleStatusChange(task.id, e.target.value)} 
                    className="cursor-pointer bg-transparent border-none outline-none"
                  >
                    <option value="pending">قيد الانتظار</option>
                    <option value="in_progress">جاري العمل</option>
                    <option value="done">مكتملة</option>
                  </select>
                </td>
                <td className="p-4">{task.priority}</td>
                <td className="p-4">{task.dueDate?.split('T')[0]}</td>
                <td className="p-4 text-center">
                  <button onClick={() => handleDeleteTask(task.id)} className="text-red-400 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- ADD TASK MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">إضافة مهمة جديدة</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">عنوان المهمة</label>
                <input 
                  type="text" 
                  value={newTitle} 
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الأولوية</label>
                <select 
                  value={newPriority} 
                  onChange={(e) => setNewPriority(e.target.value as any)} 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="normal">عادية</option>
                  <option value="high">عالية</option>
                  <option value="low">منخفضة</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ الاستحقاق</label>
                <input 
                  type="date" 
                  value={newDueDate} 
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المسؤول</label>
                <select 
                  value={newAssignedTo} 
                  onChange={(e) => setNewAssignedTo(e.target.value)} 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">غير محدد</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.fullName}</option>
                  ))}
                </select>
              </div>

              <button 
                type="submit" 
                className="w-full bg-emerald-600 text-white py-2 rounded-lg font-bold hover:bg-emerald-700 transition-colors mt-4"
              >
                حفظ المهمة
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}