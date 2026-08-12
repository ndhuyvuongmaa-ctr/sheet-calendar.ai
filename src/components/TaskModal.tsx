import React, { useState, useEffect } from 'react';
import { X, Calendar, Mail, FileText, Check, ChevronDown, ChevronUp, Plus, Clock, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, Note } from '../lib/workspace';

interface TaskModalProps {
  task: Task | null; // null if creating, task object if editing
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Task, syncCalendar: boolean, sendEmail: boolean) => Promise<void>;
  nextTaskId: string;
  notes?: Note[]; // Added to show related notes
  onAddNote?: (note: Partial<Note>) => void; // Added to allow adding notes from task
}

export default function TaskModal({
  task,
  isOpen,
  onClose,
  onSave,
  nextTaskId,
  notes = [],
  onAddNote
}: TaskModalProps) {
  const [formData, setFormData] = useState<Partial<Task>>({});
  const [syncCalendar, setSyncCalendar] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Helper to convert sheet format (YYYY-MM-DD HH:mm) to input format (YYYY-MM-DDTHH:mm)
  const toInputDatetime = (sheetDt: string) => {
    if (!sheetDt) return '';
    return sheetDt.replace(' ', 'T');
  };

  // Helper to convert input format (YYYY-MM-DDTHH:mm) to sheet format (YYYY-MM-DD HH:mm)
  const toSheetDatetime = (inputDt: string) => {
    if (!inputDt) return '';
    return inputDt.replace('T', ' ');
  };

  useEffect(() => {
    if (task) {
      setFormData({ ...task });
      setSyncCalendar(true);
      setSendEmail(false);
      // If it has complex data, maybe show advanced by default
      if (task.description || task.start_at || task.recurrence !== 'None') {
        setShowAdvanced(true);
      } else {
        setShowAdvanced(false);
      }
    } else {
      // Create mode - Simplified defaults
      setFormData({
        task_id: nextTaskId,
        title: '',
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
      });
      setSyncCalendar(true);
      setSendEmail(false); 
      setShowAdvanced(false);
    }
  }, [task, nextTaskId, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;
    
    setIsSaving(true);
    try {
      const taskToSave: Task = {
        task_id: formData.task_id || nextTaskId,
        title: formData.title || '',
        description: formData.description || '',
        category: formData.category || 'Work',
        priority: (formData.priority || 'Medium') as Task['priority'],
        status: (formData.status || 'Todo') as Task['status'],
        progress: Number(formData.progress) || 0,
        start_at: toSheetDatetime(formData.start_at || ''),
        deadline: toSheetDatetime(formData.deadline || ''),
        estimated_minutes: Number(formData.estimated_minutes) || 0,
        actual_minutes: Number(formData.actual_minutes) || 0,
        recurrence: (formData.recurrence || 'None') as Task['recurrence'],
        calendar_event_id: formData.calendar_event_id || '',
        last_sync: formData.last_sync || '',
        created_at: formData.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: formData.status === 'Done' ? (formData.completed_at || new Date().toISOString()) : '',
        rowIndex: formData.rowIndex
      };

      await onSave(taskToSave, syncCalendar, sendEmail);
      onClose();
    } catch (err) {
      console.error('Save task error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const relatedNotes = notes.filter(n => n.task_id === task?.task_id && task?.task_id);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="task-modal-container">
      <div className="bg-[#0d0d0d] border border-stone-850 rounded-2xl w-full max-w-lg overflow-hidden shadow-xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-900 bg-stone-950/40">
          <div className="flex flex-col">
            <h3 className="font-serif font-bold text-[#f5f5f5] text-base">
              {task ? 'Chi tiết công việc' : 'Thêm Công Việc Mới'}
            </h3>
            {task && <span className="text-[10px] font-mono text-stone-500 uppercase tracking-widest">{task.task_id}</span>}
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-stone-500 hover:text-stone-300 hover:bg-stone-900 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-5 custom-scrollbar">
          
          {/* 1. PRIMARY FIELDS (Title, Deadline, Priority) */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Bạn cần làm gì? <span className="text-amber-500">*</span></label>
            <input 
              type="text" 
              placeholder="Ví dụ: Hoàn thiện báo cáo tháng 8..."
              value={formData.title || ''}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              autoFocus
              className="w-full bg-stone-950 border border-stone-850 rounded-xl px-4 py-3 text-stone-100 text-lg font-serif placeholder-stone-700 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 transition-all"
            />
          </div>

          {/* 2. CORE METADATA (Deadline & Priority ONLY) */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-stone-500" /> Hạn chót
              </label>
              <input 
                type="datetime-local" 
                value={toInputDatetime(formData.deadline || '')}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-xs focus:outline-hidden focus:border-amber-500"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1 flex items-center gap-1">
                <Tag className="w-3 h-3 text-stone-500" /> Độ ưu tiên
              </label>
              <select 
                value={formData.priority || 'Medium'}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as Task['priority'] })}
                className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-xs focus:outline-hidden focus:border-amber-500"
              >
                <option value="High">Cao (High)</option>
                <option value="Medium">Trung bình (Medium)</option>
                <option value="Low">Thấp (Low)</option>
              </select>
            </div>
          </div>

          {/* 3. MORE OPTIONS TOGGLE */}
          <div className="pt-2">
            <button 
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-[10px] font-bold text-stone-500 hover:text-stone-300 transition-colors uppercase tracking-widest cursor-pointer"
            >
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showAdvanced ? 'Thu gọn tùy chọn' : 'More options (Mô tả, Dự án, Trạng thái, Lặp lại...)'}
            </button>

            {showAdvanced && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-4 pt-4 overflow-hidden"
              >
                {/* Status & Category */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Trạng thái</label>
                    <select 
                      value={formData.status || 'Todo'}
                      onChange={(e) => {
                        const val = e.target.value as Task['status'];
                        let progress = formData.progress || 0;
                        if (val === 'Done') progress = 100;
                        else if (val === 'Todo') progress = 0;
                        setFormData({ ...formData, status: val, progress });
                      }}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-xs focus:outline-hidden focus:border-amber-500"
                    >
                      <option value="Todo">Chờ thực hiện</option>
                      <option value="Doing">Đang thực hiện</option>
                      <option value="Done">Đã xong</option>
                      <option value="Overdue">Quá hạn</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Dự án / Lĩnh vực</label>
                    <select 
                      value={formData.category || 'Work'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-xs focus:outline-hidden focus:border-amber-500"
                    >
                      <option value="Work">Công việc</option>
                      <option value="Study">Học tập</option>
                      <option value="Personal">Cá nhân</option>
                      <option value="Health">Sức khỏe</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Mô tả thêm</label>
                  <textarea 
                    placeholder="Ghi chú chi tiết hoặc hướng dẫn..."
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-100 text-xs focus:outline-hidden focus:border-amber-500 font-sans resize-none"
                  />
                </div>

                {/* Dates & Recurrence */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Ngày bắt đầu</label>
                    <input 
                      type="datetime-local" 
                      value={toInputDatetime(formData.start_at || '')}
                      onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-[11px] focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Lặp lại</label>
                    <select 
                      value={formData.recurrence || 'None'}
                      onChange={(e) => setFormData({ ...formData, recurrence: e.target.value as Task['recurrence'] })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-[11px] focus:outline-hidden focus:border-amber-500"
                    >
                      <option value="None">Không lặp lại</option>
                      <option value="Daily">Hàng ngày</option>
                      <option value="Weekly">Hàng tuần</option>
                      <option value="Monthly">Hàng tháng</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Dự tính (phút)
                    </label>
                    <input 
                      type="number" 
                      value={formData.estimated_minutes || 0}
                      onChange={(e) => setFormData({ ...formData, estimated_minutes: Number(e.target.value) })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-[11px] focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider px-1">Thực tế (phút)</label>
                    <input 
                      type="number" 
                      value={formData.actual_minutes || 0}
                      onChange={(e) => setFormData({ ...formData, actual_minutes: Number(e.target.value) })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 text-[11px] focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Related Notes if editing */}
                {task && (
                  <div className="space-y-2 pt-2 border-t border-stone-900">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                        <FileText className="w-3 h-3 text-amber-500" /> Ghi chú liên quan
                      </label>
                      <button 
                        type="button"
                        onClick={() => onAddNote?.({ task_id: task.task_id, project_id: task.category, title: `Ghi chú cho: ${task.title}` })}
                        className="text-[10px] text-amber-500 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> Thêm ghi chú
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      {relatedNotes.length > 0 ? (
                        relatedNotes.map(note => (
                          <div key={note.note_id} className="p-2.5 bg-stone-950/40 border border-stone-900 rounded-lg text-[11px] text-stone-400 font-mono line-clamp-1">
                            • {note.title}
                          </div>
                        ))
                      ) : (
                        <div className="p-3 bg-stone-950/20 border border-dashed border-stone-900 rounded-lg text-[10px] text-stone-600 italic text-center">
                          Chưa có ghi chú nào cho công việc này.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Sync checkboxes */}
                <div className="pt-2 space-y-2 border-t border-stone-900">
                   <h4 className="text-[10px] font-bold text-stone-600 uppercase tracking-widest">Đồng bộ tự động</h4>
                   <div className="grid grid-cols-1 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={syncCalendar}
                          onChange={(e) => setSyncCalendar(e.target.checked)}
                          className="rounded border-stone-800 bg-stone-950 text-amber-500 focus:ring-amber-500/30"
                        />
                        <span className="text-[11px] text-stone-400 group-hover:text-stone-300 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-500/70" /> Lên Google Calendar
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={sendEmail}
                          onChange={(e) => setSendEmail(e.target.checked)}
                          className="rounded border-stone-800 bg-stone-950 text-amber-500 focus:ring-amber-500/30"
                        />
                        <span className="text-[11px] text-stone-400 group-hover:text-stone-300 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-rose-500/70" /> Gửi xác nhận Gmail
                        </span>
                      </label>
                   </div>
                </div>
              </motion.div>
            )}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-900 bg-stone-950/20 flex items-center justify-between">
           <button 
              type="button"
              onClick={onClose}
              className="text-[11px] font-bold text-stone-500 hover:text-stone-300 transition-colors uppercase tracking-widest cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button 
              onClick={handleSubmit}
              disabled={isSaving || !formData.title}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs shadow-lg shadow-amber-500/10"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[2.5]" />}
              {task ? 'Cập nhật' : 'Tạo Công Việc'}
            </button>
        </div>
      </div>
    </div>
  );
}

const RefreshCw = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
);

