import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Clock, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { Task } from '../lib/workspace';

interface TimelineViewProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

export default function TimelineView({ tasks, onSelectTask }: TimelineViewProps) {
  // We can filter tasks that have deadlines, and sort them chronologically
  const cronTasks = tasks
    .filter(t => t.deadline)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  // Split into Days
  const tasksByDay: Record<string, Task[]> = {};
  cronTasks.forEach(task => {
    try {
      const dateStr = new Date(task.deadline).toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: 'numeric',
        month: 'numeric'
      });
      if (!tasksByDay[dateStr]) {
        tasksByDay[dateStr] = [];
      }
      tasksByDay[dateStr].push(task);
    } catch (e) {
      // Ignored
    }
  });

  // Color helpers
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Work': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Study': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Personal': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Health': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-stone-900 text-stone-400 border-stone-800';
    }
  };

  return (
    <div className="space-y-6" id="timeline-view-container">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-900 pb-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-[#f5f5f5] flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            Thời Gian Biểu Công Việc & Deadline
          </h2>
          <p className="text-stone-400 text-xs mt-1">
            Xem lịch trình chi tiết và thứ tự ưu tiên của các công việc theo thời gian nộp bài.
          </p>
        </div>
      </div>

      {/* 2. Visual Schedule Layout */}
      {cronTasks.length === 0 ? (
        <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-16 text-center text-stone-500">
          <Calendar className="w-12 h-12 mx-auto text-stone-600 mb-2 stroke-[1.25]" />
          <p className="text-sm">Không có sự kiện hoặc công việc nào có hạn chót.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(tasksByDay).map(([day, dayTasks], dayIndex) => (
            <div key={day} className="relative">
              {/* Day Badge Sticky Side */}
              <div className="sticky top-0 z-10 py-1.5 mb-4 flex items-center justify-between">
                <span className="text-xs font-bold text-stone-300 bg-stone-900 border border-stone-800 px-3 py-1 rounded-full uppercase tracking-wider">
                  {day}
                </span>
                <span className="text-xs text-stone-500 font-medium">
                  {dayTasks.length} công việc sắp hết hạn
                </span>
              </div>

              {/* Vertical timeline items list */}
              <div className="relative border-l-2 border-stone-800 ml-4 pl-6 space-y-4">
                {dayTasks.map((task, taskIndex) => {
                  const deadlineDate = new Date(task.deadline);
                  const hourStr = deadlineDate.toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                  });

                  return (
                    <motion.div 
                      key={task.task_id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: taskIndex * 0.05 }}
                      onClick={() => onSelectTask(task)}
                      className="relative bg-[#0d0d0d] border border-stone-850 hover:border-stone-700 rounded-xl p-4 cursor-pointer transition-all hover:shadow-xs group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      {/* Timeline Dot Indicator */}
                      <div className={`absolute -left-[31px] top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full border-4 border-[#050505] ${
                        task.status === 'Done' ? 'bg-emerald-500' : task.status === 'Overdue' ? 'bg-red-500' : 'bg-amber-500'
                      }`} />

                      {/* Left Block: Time & Title */}
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs bg-amber-500/10 text-amber-400 border border-amber-500/25 px-2 py-0.5 rounded-sm">
                            {hourStr}
                          </span>
                          <span className={`text-[10px] uppercase font-bold border rounded px-1.5 py-0.2 ${getCategoryColor(task.category)}`}>
                            {task.category}
                          </span>
                        </div>
                        <h4 className="font-semibold text-stone-200 group-hover:text-white transition-colors">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-xs text-stone-400 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Right Block: Progress & Sync */}
                      <div className="flex items-center gap-4 sm:border-l sm:border-stone-850 sm:pl-4 shrink-0 justify-between">
                        <div className="space-y-1 text-left sm:text-right">
                          <span className="text-[10px] uppercase font-bold text-stone-500 tracking-wider">Tiến độ</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-stone-300">{task.progress}%</span>
                            <div className="w-16 bg-stone-900 border border-stone-800/50 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-amber-500 h-full rounded-full" 
                                style={{ width: `${task.progress}%` }} 
                              />
                            </div>
                          </div>
                        </div>

                        <ChevronRight className="w-5 h-5 text-stone-500 group-hover:text-stone-300 transition-colors shrink-0" />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
