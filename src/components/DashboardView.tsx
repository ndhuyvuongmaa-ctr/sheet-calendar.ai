import React from 'react';
import { motion } from 'motion/react';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Briefcase, 
  Calendar, 
  ArrowUpRight, 
  TrendingUp, 
  Award,
  BookOpen,
  User,
  Heart
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie 
} from 'recharts';
import { Task, Note } from '../lib/workspace';

interface DashboardViewProps {
  tasks: Task[];
  notes?: Note[];
  onSelectTask: (task: Task) => void;
}

export default function DashboardView({ tasks, notes, onSelectTask }: DashboardViewProps) {
  // 1. Calculate Metrics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const overdueTasks = tasks.filter(t => t.status === 'Overdue').length;
  const doingTasks = tasks.filter(t => t.status === 'Doing').length;
  
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // High priority task count that is not done
  const highPriorityPending = tasks.filter(t => t.priority === 'High' && t.status !== 'Done').length;

  // 2. Format Charts Data
  // Weekly completion trend (illustrative trend + dynamically includes completed tasks)
  const weeklyData = [
    { name: 'W1', completed: 8 },
    { name: 'W2', completed: 11 },
    { name: 'W3', completed: 9 },
    { name: 'W4', completed: 14 },
    { name: 'W5', completed: 16 },
    { name: 'W6', completed: 18 + Math.min(completedTasks, 5) } // Add current completed tasks to the latest week
  ];

  // Category breakdown
  const categoryCounts = tasks.reduce((acc, task) => {
    acc[task.category] = (acc[task.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({
    name: name === 'Work' ? 'Công việc' : name === 'Study' ? 'Học tập' : name === 'Personal' ? 'Cá nhân' : name === 'Health' ? 'Sức khỏe' : name,
    value
  }));

  // Status distribution
  const statusData = [
    { name: 'Chờ thực hiện', value: tasks.filter(t => t.status === 'Todo').length, color: '#9a9590' },
    { name: 'Đang làm', value: doingTasks, color: '#3b82f6' },
    { name: 'Đã xong', value: completedTasks, color: '#10b981' },
    { name: 'Quá hạn', value: overdueTasks, color: '#ef4444' }
  ].filter(s => s.value > 0);

  // Today focus tasks (high priority or due today)
  const todayFocus = tasks
    .filter(t => t.status !== 'Done')
    .sort((a, b) => {
      // Sort High priority first
      if (a.priority === 'High' && b.priority !== 'High') return -1;
      if (a.priority !== 'High' && b.priority === 'High') return 1;
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    })
    .slice(0, 3);

  // Category Icons helper
  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Work': return <Briefcase className="w-4 h-4 text-emerald-400" />;
      case 'Study': return <BookOpen className="w-4 h-4 text-blue-400" />;
      case 'Personal': return <User className="w-4 h-4 text-amber-400" />;
      case 'Health': return <Heart className="w-4 h-4 text-rose-400" />;
      default: return <Briefcase className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6" id="dashboard-view-container">
      {/* 1. Greeting & Hero Message */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-2">
        <div>
          <h1 className="text-3xl font-serif font-bold tracking-tight text-[#f5f5f5]">
            Hệ Điều Hành Năng Suất Cá Nhân
          </h1>
          <p className="text-stone-400 text-sm mt-1 font-sans">
            Theo dõi tiến độ, đồng bộ hóa Calendar và gửi email nhắc nhở tự động.
          </p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2 bg-[#090909] rounded-lg text-xs text-stone-300 flex items-center gap-2 border border-stone-850">
          <Calendar className="w-4 h-4 text-amber-500" />
          <span>Hôm nay: {new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* 2. Key metrics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#0d0d0d] border border-stone-850 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Tổng công việc</p>
            <h3 className="text-3xl font-serif font-bold text-[#f5f5f5]">{totalTasks}</h3>
            <p className="text-xs text-stone-500 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Thống kê thời gian thực
            </p>
          </div>
          <div className="p-3 bg-[#121212] border border-stone-800 rounded-lg text-stone-400">
            <Briefcase className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0d0d0d] border border-stone-850 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Đã hoàn thành</p>
            <h3 className="text-3xl font-serif font-bold text-[#f5f5f5]">{completedTasks}</h3>
            <p className="text-xs text-emerald-400 font-medium flex items-center gap-1">
              Tỉ lệ hoàn thành: {completionRate}%
            </p>
          </div>
          <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 rounded-lg text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0d0d0d] border border-stone-850 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Quá hạn chót</p>
            <h3 className="text-3xl font-serif font-bold text-[#f5f5f5]">{overdueTasks}</h3>
            <p className="text-xs text-red-400 font-medium flex items-center gap-1">
              {overdueTasks > 0 ? '⚠️ Cần xử lý gấp' : '✅ Kiểm soát tốt'}
            </p>
          </div>
          <div className="p-3 bg-rose-950/20 border border-rose-900/30 rounded-lg text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0d0d0d] border border-stone-850 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Việc ưu tiên cao</p>
            <h3 className="text-3xl font-serif font-bold text-[#f5f5f5]">{highPriorityPending}</h3>
            <p className="text-xs text-stone-500">Đang chờ giải quyết</p>
          </div>
          <div className="p-3 bg-blue-950/20 border border-blue-900/30 rounded-lg text-blue-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Focus & Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Today's Focus */}
        <div className="lg:col-span-5 bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-stone-900">
              <h3 className="font-serif font-semibold text-[#f5f5f5] text-base">Mục Tiêu Trọng Tâm</h3>
              <span className="text-xs px-2.5 py-1 bg-amber-500/10 text-amber-400 font-semibold rounded-full border border-amber-500/20">Khẩn cấp</span>
            </div>

            <div className="space-y-3 mt-4">
              {todayFocus.length === 0 ? (
                <div className="py-12 text-center text-stone-500 text-sm">
                  <Award className="w-10 h-10 mx-auto text-stone-600 mb-2 stroke-[1.5]" />
                  Tuyệt vời! Không có deadline khẩn cấp nào.
                </div>
              ) : (
                todayFocus.map((task, index) => (
                  <motion.div 
                    key={task.task_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => onSelectTask(task)}
                    className="p-3.5 border border-stone-800 rounded-xl hover:border-stone-700 cursor-pointer transition-all bg-[#121212] hover:bg-[#161616] relative overflow-hidden group"
                  >
                    {/* Priority Indicator */}
                    <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${task.priority === 'High' ? 'bg-red-500' : task.priority === 'Medium' ? 'bg-amber-500' : 'bg-green-500'}`} />
                    
                    <div className="pl-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 flex items-center gap-1">
                          {getCategoryIcon(task.category)}
                          {task.category}
                        </span>
                        <span className="text-xs text-red-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {task.deadline ? new Date(task.deadline).toLocaleDateString('vi-VN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Không có'}
                        </span>
                      </div>
                      <h4 className="font-medium text-stone-200 group-hover:text-white transition-colors line-clamp-1">{task.title}</h4>
                      
                      {/* Progress Bar */}
                      <div className="pt-2">
                        <div className="flex justify-between text-[11px] text-stone-400 mb-1">
                          <span>Tiến độ</span>
                          <span className="font-semibold text-stone-200">{task.progress}%</span>
                        </div>
                        <div className="w-full bg-stone-900 h-1.5 rounded-full overflow-hidden border border-stone-800/50">
                          <div 
                            className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${task.progress}%` }} 
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-stone-900 mt-4 text-xs text-stone-500 flex items-center gap-1 justify-center">
            Mẹo: Nhấp vào thẻ công việc để chỉnh sửa hoặc cập nhật nhanh tiến độ.
          </div>
        </div>

        {/* Right: Performance Chart */}
        <div className="lg:col-span-7 bg-[#0d0d0d] border border-stone-850 rounded-xl p-5">
          <div className="flex items-center justify-between pb-4 border-b border-stone-900">
            <div>
              <h3 className="font-serif font-semibold text-[#f5f5f5] text-base">Hiệu Suất Hoàn Thành Công Việc</h3>
              <p className="text-stone-400 text-xs mt-0.5">Biểu đồ thể hiện xu hướng số lượng công việc hoàn thành hàng tuần</p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-400 font-semibold rounded-full border border-emerald-500/20 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +15% tuần này
            </span>
          </div>

          <div className="h-[240px] mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="lineColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f1f1f" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#8c8c8c', fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8c8c8c', fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#121212', borderColor: '#262626', borderRadius: '8px', fontSize: '11px', color: '#f5f5f5' }}
                  labelStyle={{ fontWeight: 'bold', color: '#f5f5f5' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="completed" 
                  name="Đã hoàn thành" 
                  stroke="#f59e0b" 
                  strokeWidth={2.5} 
                  dot={{ r: 4, strokeWidth: 2, fill: '#050505', stroke: '#f59e0b' }}
                  activeDot={{ r: 6, fill: '#f59e0b', stroke: '#050505' }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Categorical Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Category Breakdown */}
        <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5">
          <h3 className="font-serif font-semibold text-[#f5f5f5] text-base pb-4 border-b border-stone-900 mb-6">Số Lượng Theo Lĩnh Vực</h3>
          <div className="h-[200px]">
            {categoryData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-stone-500 text-sm">Chưa có dữ liệu lĩnh vực</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f1f1f" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#8c8c8c', fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8c8c8c', fontSize: 11 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#121212', borderColor: '#262626', borderRadius: '8px', fontSize: '11px', color: '#f5f5f5' }}
                  />
                  <Bar dataKey="value" name="Công việc" fill="#f59e0b" radius={[4, 4, 0, 0]}>
                    {categoryData.map((entry, index) => {
                      const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899'];
                      return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right: Status Distribution */}
        <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5">
          <h3 className="font-serif font-semibold text-[#f5f5f5] text-base pb-4 border-b border-stone-900 mb-6">Trạng Thái Công Việc</h3>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {statusData.length === 0 ? (
              <div className="sm:col-span-12 h-[200px] flex items-center justify-center text-stone-500 text-sm">Chưa có công việc nào</div>
            ) : (
              <>
                <div className="sm:col-span-6 h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#121212', borderColor: '#262626', borderRadius: '8px', fontSize: '11px', color: '#f5f5f5' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-6 space-y-3">
                  {statusData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-stone-300 font-medium">{item.name}</span>
                      </div>
                      <span className="font-bold text-stone-100">{item.value} ({Math.round((item.value / totalTasks) * 100)}%)</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 5. Ghi Chép & Quyết Định Gần Đây */}
      {notes && notes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Recent Notes */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 space-y-4">
            <h3 className="font-serif font-semibold text-[#f5f5f5] text-base pb-3 border-b border-stone-900">
              📝 Nhật Ký & Ghi Chép Gần Đây
            </h3>
            <div className="space-y-3">
              {notes.filter(n => n.title).slice(0, 3).map((note, idx) => (
                <div key={idx} className="p-3 bg-[#121212] border border-stone-850 rounded-lg space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-400 uppercase tracking-wider text-[9px]">{note.type}</span>
                    <span className="text-stone-500 font-mono text-[9px]">{note.date}</span>
                  </div>
                  <h4 className="font-bold text-stone-200">{note.title}</h4>
                  {note.content && <p className="text-stone-400 line-clamp-2 font-mono text-[10px] bg-stone-950 p-2 rounded-md">{note.content}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Decisions & Ideas */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 space-y-4">
            <h3 className="font-serif font-semibold text-[#f5f5f5] text-base pb-3 border-b border-stone-900">
              💡 Quyết Định & Ý Tưởng Mới
            </h3>
            <div className="space-y-3">
              {notes.filter(n => (n.type === 'Decision' || n.type === 'Idea') && n.title).length === 0 ? (
                <div className="py-12 text-center text-stone-500 text-xs">Chưa ghi nhận quyết định hay ý tưởng nào</div>
              ) : (
                notes.filter(n => (n.type === 'Decision' || n.type === 'Idea') && n.title).slice(0, 3).map((note, idx) => (
                  <div key={idx} className="p-3 bg-[#121212] border border-stone-850 rounded-lg space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className={`font-bold uppercase tracking-wider text-[9px] px-1.5 py-0.5 rounded-xs ${
                        note.type === 'Decision' ? 'bg-purple-950/40 text-purple-400 border border-purple-900/30' : 'bg-blue-950/40 text-blue-400 border border-blue-900/30'
                      }`}>{note.type}</span>
                      <span className="text-stone-500 font-mono text-[9px]">{note.date}</span>
                    </div>
                    <h4 className="font-bold text-stone-200">{note.title}</h4>
                    {note.content && <p className="text-stone-400 line-clamp-2 font-mono text-[10px] bg-stone-950 p-2 rounded-md">{note.content}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
