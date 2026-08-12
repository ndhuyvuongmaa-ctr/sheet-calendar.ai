import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import * as XLSX from 'xlsx';
import { 
  Search, 
  Plus, 
  Filter, 
  Trash2, 
  Edit3, 
  Calendar, 
  Mail, 
  CheckCircle2, 
  Briefcase, 
  BookOpen, 
  User, 
  Heart,
  ChevronRight,
  AlertCircle,
  FileDown,
  FileUp,
  Tag
} from 'lucide-react';
import { Task } from '../lib/workspace';

interface TaskListViewProps {
  tasks: Task[];
  onAddTask: () => void;
  onQuickAdd: (task: Task) => Promise<void>;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onSyncCalendar: (task: Task) => void;
  onSendEmail: (task: Task) => void;
  isSyncingMap: Record<string, boolean>;
  isEmailingMap: Record<string, boolean>;
  onImportTasks?: (tasks: Task[]) => Promise<void>;
}

export default function TaskListView({
  tasks,
  onAddTask,
  onQuickAdd,
  onEditTask,
  onDeleteTask,
  onUpdateTask,
  onSyncCalendar,
  onSendEmail,
  isSyncingMap,
  isEmailingMap,
  onImportTasks
}: TaskListViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [quickTitle, setQuickTitle] = useState('');
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    setIsQuickAdding(true);
    try {
      const newTask: Task = {
        task_id: `T${Date.now().toString().substring(7)}`,
        title: quickTitle.trim(),
        description: '',
        category: 'Work',
        priority: 'Medium',
        status: 'Todo',
        progress: 0,
        start_at: '',
        deadline: '',
        estimated_minutes: 0,
        actual_minutes: 0,
        recurrence: 'None',
        calendar_event_id: '',
        last_sync: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: ''
      };

      await onQuickAdd(newTask);
      setQuickTitle('');
    } catch (err) {
      console.error('Quick add error:', err);
    } finally {
      setIsQuickAdding(false);
    }
  };

  // Color helpers
  const getStatusStyle = (status: Task['status']) => {
    switch (status) {
      case 'Todo': return 'bg-stone-900 text-stone-500 border-stone-800';
      case 'Doing': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Done': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Overdue': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-stone-900 text-stone-400';
    }
  };

  const getPriorityStyle = (priority: Task['priority']) => {
    switch (priority) {
      case 'High': return 'border-rose-500/30 text-rose-500';
      case 'Medium': return 'border-amber-500/30 text-amber-500';
      case 'Low': return 'border-stone-700 text-stone-600';
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          task.task_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || task.category === categoryFilter;
    const matchesPriority = priorityFilter === 'All' || task.priority === priorityFilter;
    const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
    
    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

  const handleDownloadTemplate = () => {
    const headers = ['task_id', 'title', 'description', 'category', 'priority', 'status', 'progress', 'deadline'];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Tasks');
    XLSX.writeFile(wb, 'tasks_template.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const data = event.target?.result;
      if (!data) return;
      try {
        const workbook = XLSX.read(data, { type: 'array' });
        const rawRows = XLSX.utils.sheet_to_json<any>(workbook.Sheets[workbook.SheetNames[0]]);
        const tasksToImport: Task[] = rawRows.map((row, index) => ({
          task_id: String(row.task_id || '').trim() || `T${Date.now().toString().substring(7)}${index}`,
          title: String(row.title || '').trim() || 'Untitled',
          description: String(row.description || '').trim() || '',
          category: String(row.category || '').trim() || 'Work',
          priority: (String(row.priority || '').trim() || 'Medium') as Task['priority'],
          status: (String(row.status || '').trim() || 'Todo') as Task['status'],
          progress: Number(row.progress) || 0,
          start_at: '',
          deadline: String(row.deadline || '').trim(),
          estimated_minutes: 0,
          actual_minutes: 0,
          recurrence: 'None',
          calendar_event_id: '',
          last_sync: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          completed_at: ''
        }));
        if (onImportTasks) await onImportTasks(tasksToImport);
      } catch (err) { console.error(err); }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6" id="task-list-view-container">
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls" className="hidden" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#f5f5f5]">Công Việc</h1>
          <p className="text-xs text-stone-500 mt-1 uppercase tracking-widest font-mono">Capture first • Metadata auto</p>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={handleDownloadTemplate} className="p-2 text-stone-500 hover:text-stone-300 transition-colors" title="Mẫu Excel"><FileDown className="w-5 h-5" /></button>
           <button onClick={() => fileInputRef.current?.click()} className="p-2 text-stone-500 hover:text-stone-300 transition-colors" title="Nhập Excel"><FileUp className="w-5 h-5" /></button>
           <button 
             onClick={onAddTask}
             className="bg-amber-500 hover:bg-amber-600 text-black px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-amber-500/10 cursor-pointer ml-2"
           >
             <Plus className="w-4 h-4 stroke-[2.5]" />
             Thêm Việc
           </button>
        </div>
      </div>

      {/* QUICK ADD - Capture Point */}
      <div className="bg-[#0d0d0d] border border-stone-850 rounded-2xl p-1 shadow-xl shadow-black/40">
        <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Plus className="w-4 h-4 absolute left-4 top-3.5 text-stone-600" />
            <input 
              type="text" 
              placeholder="Bạn cần làm gì tiếp theo? (Nhấn Enter để lưu nhanh)"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="w-full bg-transparent border-none pl-11 pr-4 py-3.5 text-stone-100 text-sm focus:outline-hidden placeholder-stone-700 font-serif"
            />
          </div>
          <button 
            type="submit"
            disabled={!quickTitle.trim() || isQuickAdding}
            className="px-5 py-2 bg-stone-900 hover:bg-stone-850 disabled:opacity-30 text-stone-400 hover:text-amber-500 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all mr-1.5"
          >
            {isQuickAdding ? 'Đang lưu...' : 'Lưu nhanh'}
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3 text-stone-600" />
          <input 
            type="text" 
            placeholder="Tìm theo tên hoặc ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-stone-950 border border-stone-900 rounded-xl pl-10 pr-4 py-2.5 text-xs text-stone-200 placeholder-stone-700 focus:outline-hidden focus:border-amber-500/30"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-stone-950 border border-stone-900 rounded-xl px-3 py-2 text-[10px] text-stone-400 font-bold uppercase tracking-wider focus:outline-hidden min-w-[120px]"
          >
            <option value="All">Trạng thái</option>
            <option value="Todo">Chờ thực hiện</option>
            <option value="Doing">Đang làm</option>
            <option value="Done">Đã xong</option>
            <option value="Overdue">Quá hạn</option>
          </select>

          <select 
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-stone-950 border border-stone-900 rounded-xl px-3 py-2 text-[10px] text-stone-400 font-bold uppercase tracking-wider focus:outline-hidden min-w-[120px]"
          >
            <option value="All">Dự án</option>
            <option value="Work">Công việc</option>
            <option value="Study">Học tập</option>
            <option value="Personal">Cá nhân</option>
            <option value="Health">Sức khỏe</option>
          </select>

          <select 
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-stone-950 border border-stone-900 rounded-xl px-3 py-2 text-[10px] text-stone-400 font-bold uppercase tracking-wider focus:outline-hidden min-w-[120px]"
          >
            <option value="All">Độ ưu tiên</option>
            <option value="High">Cao</option>
            <option value="Medium">Trung bình</option>
            <option value="Low">Thấp</option>
          </select>
        </div>
      </div>

      {/* Task List - Action Cards */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-stone-900 rounded-2xl bg-stone-950/20">
            <ClipboardList className="w-10 h-10 text-stone-800 mx-auto mb-3" />
            <p className="text-stone-600 text-sm font-serif italic">Không có công việc nào</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <motion.div
              layout
              key={task.task_id}
              onClick={() => onEditTask(task)}
              className="group bg-[#0d0d0d] border border-stone-850 hover:border-stone-700 rounded-xl p-4 transition-all cursor-pointer shadow-xs hover:shadow-lg hover:shadow-black/40 relative overflow-hidden flex items-center gap-4"
            >
              {/* Status Indicator Circle */}
              <div 
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  task.status === 'Done' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' :
                  task.status === 'Doing' ? 'bg-blue-500 animate-pulse' :
                  task.status === 'Overdue' ? 'bg-rose-500' : 'bg-stone-700'
                }`} 
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className={`text-sm font-serif font-bold truncate ${task.status === 'Done' ? 'text-stone-600 line-through' : 'text-stone-200'}`}>
                    {task.title}
                  </h3>
                  <span className={`px-1.5 py-0.5 rounded border text-[8px] font-bold uppercase tracking-widest ${getPriorityStyle(task.priority)}`}>
                    {task.priority}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 text-[10px] text-stone-500">
                   <span className="flex items-center gap-1">
                      <Tag className="w-3 h-3 text-stone-700" />
                      {task.category}
                   </span>
                   {task.deadline && (
                     <span className={`flex items-center gap-1 font-mono ${task.status === 'Overdue' ? 'text-rose-500' : ''}`}>
                        <Calendar className="w-3 h-3 text-stone-700" />
                        {task.deadline}
                     </span>
                   )}
                   <span className="text-stone-800 font-mono">#{task.task_id}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 {task.calendar_event_id && (
                   <div title="Đã đồng bộ Calendar" className="p-1.5 bg-blue-500/10 text-blue-500 rounded-lg">
                      <Calendar className="w-3.5 h-3.5" />
                   </div>
                 )}
                 <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTask(task);
                    }}
                    className="p-1.5 text-stone-600 hover:text-rose-400 hover:bg-rose-400/10 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

const ClipboardList = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>
);

