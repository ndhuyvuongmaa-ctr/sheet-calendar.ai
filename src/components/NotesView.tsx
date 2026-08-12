import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  Tag, 
  ChevronLeft, 
  Check, 
  FileText, 
  Sparkles, 
  ClipboardList, 
  Calendar, 
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { Task, Note } from '../lib/workspace';

interface NotesViewProps {
  tasks: Task[];
  notes: Note[];
  onSaveNote: (note: Note) => Promise<void>;
  onDeleteNote: (note: Note) => Promise<void>;
  onAddTask: (initialData?: Partial<Task>) => void;
  onUpdateTaskInline: (task: Task) => Promise<void>;
}

const NOTE_TYPES: Note['type'][] = [
  'Daily Note',
  'Task Note',
  'Meeting',
  'Decision',
  'Idea',
  'Research',
  'Reference',
  'Reflection'
];

const PROJECTS = ['Work', 'Study', 'Personal', 'Health'];

const getTypeBadgeStyle = (type: Note['type']) => {
  switch (type) {
    case 'Daily Note':
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
    case 'Meeting':
      return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    case 'Decision':
      return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
    case 'Idea':
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
    case 'Research':
      return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
    case 'Reference':
      return 'bg-stone-500/10 text-stone-400 border border-stone-500/20';
    case 'Reflection':
      return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
    default:
      return 'bg-stone-500/10 text-stone-400 border border-stone-500/20';
  }
};

const getProjectBadgeStyle = (project: string) => {
  switch (project) {
    case 'Work':
      return 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30';
    case 'Study':
      return 'bg-blue-950/40 text-blue-400 border border-blue-900/30';
    case 'Personal':
      return 'bg-amber-950/40 text-amber-400 border border-amber-900/30';
    case 'Health':
      return 'bg-rose-950/40 text-rose-400 border border-rose-900/30';
    default:
      return 'bg-stone-900 text-stone-400 border border-stone-850';
  }
};

export default function NotesView({
  tasks,
  notes,
  onSaveNote,
  onDeleteNote,
  onAddTask,
  onUpdateTaskInline
}: NotesViewProps) {
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  // Editor states
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (activeNote) {
      setEditTitle(activeNote.title || '');
      setEditContent(activeNote.content || '');
    } else {
      setEditTitle('');
      setEditContent('');
    }
  }, [activeNote]);

  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      if (!note.title && !note.content) return false;
      const q = searchQuery.toLowerCase();
      return note.title.toLowerCase().includes(q) || note.content.toLowerCase().includes(q);
    }).sort((a, b) => (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || ''));
  }, [notes, searchQuery]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setIsQuickAdding(true);
    const newNote: Note = {
      note_id: `N${Date.now().toString().substring(7)}`,
      title: quickTitle.trim(),
      content: '',
      type: 'Daily Note',
      date: new Date().toISOString().split('T')[0],
      project_id: 'Work',
      task_id: '',
      tags: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    try {
      await onSaveNote(newNote);
      setQuickTitle('');
      setActiveNote(newNote);
      setMobileShowEditor(true);
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleSave = async () => {
    if (!activeNote) return;
    setIsSaving(true);
    // Look up the latest rowIndex from the fetched notes list — activeNote may still be
    // the client-side object from quick-add, which has no rowIndex yet. Saving with a
    // missing rowIndex appends a duplicate row instead of updating the existing one.
    const existing = notes.find(n => n.note_id === activeNote.note_id);
    const updated = { ...activeNote, rowIndex: existing?.rowIndex ?? activeNote.rowIndex, title: editTitle, content: editContent, updated_at: new Date().toISOString() };
    try {
      await onSaveNote(updated);
      setActiveNote(updated);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6" id="notes-view-minimal">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#f5f5f5]">Ghi Chép</h1>
          <p className="text-xs text-stone-500 mt-1 uppercase tracking-widest font-mono">Capture ideas • Connected logic</p>
        </div>
        <button 
          onClick={() => { setActiveNote(null); setMobileShowEditor(true); }}
          className="bg-stone-900 hover:bg-stone-850 text-stone-300 px-4 py-2 rounded-xl text-xs font-bold border border-stone-800 transition-all cursor-pointer"
        >
          Trang Mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-220px)]">
        {/* Sidebar */}
        <div className={`lg:col-span-4 flex flex-col gap-4 ${mobileShowEditor ? 'hidden lg:flex' : 'flex'}`}>
          {/* Quick Add Note */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-2xl p-1">
            <form onSubmit={handleQuickAdd} className="flex items-center">
              <input 
                type="text" 
                placeholder="Ý tưởng mới là gì?"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className="flex-1 bg-transparent border-none px-4 py-3 text-stone-100 text-sm focus:outline-hidden placeholder-stone-700 font-serif"
              />
              <button disabled={!quickTitle.trim() || isQuickAdding} className="p-2 text-stone-600 hover:text-amber-500">
                <Plus className="w-5 h-5" />
              </button>
            </form>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-stone-600" />
            <input 
              type="text" 
              placeholder="Tìm ghi chú..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-stone-950 border border-stone-900 rounded-xl pl-10 pr-4 py-2.5 text-xs text-stone-300 placeholder-stone-700 focus:outline-hidden"
            />
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
            {filteredNotes.map(note => (
              <div 
                key={note.note_id}
                onClick={() => { setActiveNote(note); setMobileShowEditor(true); }}
                className={`p-4 rounded-xl cursor-pointer transition-all border ${
                  activeNote?.note_id === note.note_id 
                    ? 'bg-amber-500/5 border-amber-500/20' 
                    : 'bg-[#0d0d0d] border-stone-850 hover:border-stone-700'
                }`}
              >
                <h4 className={`text-sm font-bold truncate mb-1 ${activeNote?.note_id === note.note_id ? 'text-amber-500' : 'text-stone-200'}`}>
                  {note.title || 'Không tiêu đề'}
                </h4>
                <p className="text-stone-600 text-[11px] line-clamp-1 font-mono">{note.date}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Editor */}
        <div className={`lg:col-span-8 bg-[#0d0d0d] border border-stone-850 rounded-2xl overflow-hidden flex flex-col ${!mobileShowEditor ? 'hidden lg:flex' : 'flex'}`}>
          {activeNote || mobileShowEditor ? (
            <div className="flex flex-col h-full">
              <div className="px-6 py-4 border-b border-stone-900 flex items-center justify-between">
                <button onClick={() => setMobileShowEditor(false)} className="lg:hidden text-stone-500"><ChevronLeft className="w-5 h-5" /></button>
                <div className="flex items-center gap-4">
                  <button onClick={handleSave} disabled={isSaving} className="text-stone-400 hover:text-amber-500 transition-colors">
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-5 h-5" />}
                  </button>
                  <button onClick={async () => {
                    if (window.confirm('Xóa ghi chú này?')) {
                      const existing = notes.find(n => n.note_id === activeNote!.note_id) || activeNote!;
                      await onDeleteNote(existing);
                      setActiveNote(null);
                      setMobileShowEditor(false);
                    }
                  }} className="text-stone-700 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                <input 
                  type="text" 
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Tiêu đề..."
                  className="w-full bg-transparent border-none text-2xl font-serif font-bold text-white focus:outline-hidden placeholder-stone-800"
                />
                <textarea 
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder="Bắt đầu viết..."
                  className="w-full flex-1 bg-transparent border-none resize-none text-stone-300 text-sm leading-relaxed focus:outline-hidden placeholder-stone-800 font-mono min-h-[400px]"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-4">
              <BookOpen className="w-12 h-12 text-stone-800" />
              <p className="text-stone-600 font-serif italic text-sm">Chọn một ghi chú hoặc bắt đầu ý tưởng mới</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

