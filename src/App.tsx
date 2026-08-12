import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken 
} from './lib/firebase';
import { 
  Task, 
  Settings, 
  SyncLog, 
  Note,
  findSpreadsheet, 
  createSpreadsheet, 
  fetchTasks, 
  fetchSettings, 
  saveSettings, 
  saveTask, 
  appendSyncLog, 
  fetchSyncLogs, 
  createOrUpdateCalendarEvent, 
  deleteCalendarEvent, 
  sendGmailReminder,
  ensureNotesTabExists,
  fetchNotes,
  saveNote,
  deleteNote,
  saveTasksBulk
} from './lib/workspace';
import DashboardView from './components/DashboardView';
import TaskListView from './components/TaskListView';
import TimelineView from './components/TimelineView';
import SettingsView from './components/SettingsView';
import NotesView from './components/NotesView';
import TaskModal from './components/TaskModal';
import { 
  User, 
  LogOut, 
  Activity, 
  CheckCircle2, 
  Calendar, 
  Mail, 
  FileSpreadsheet, 
  LayoutDashboard, 
  ListTodo, 
  Clock, 
  Settings as SettingsIcon,
  Sparkles,
  RefreshCw,
  AlertCircle,
  BookOpen
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  
  // Spreadsheet integration states
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(() => {
    return localStorage.getItem('personal_productivity_os_sheet_id');
  });
  const [isSearchingSheet, setIsSearchingSheet] = useState(false);
  const [isCreatingSheet, setIsCreatingSheet] = useState(false);
  const [sheetInputId, setSheetInputId] = useState('');
  
  // App data states
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<Settings>({
    Reminder_1: '3 days',
    Reminder_2: '24 hours',
    Reminder_3: '2 hours',
    Work_Start: '08:00',
    Work_End: '17:30',
    Timezone: 'Asia/Ho_Chi_Minh'
  });
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  
  // Navigation
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tasks' | 'timeline' | 'notes' | 'settings'>('dashboard');
  
  // Task Modals & Actions
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isSyncingMap, setIsSyncingMap] = useState<Record<string, boolean>>({});
  const [isEmailingMap, setIsEmailingMap] = useState<Record<string, boolean>>({});
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isForceSyncing, setIsForceSyncing] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Initialize Firebase Auth
  useEffect(() => {
    const unsubscribe = initAuth(
      async (authUser, accessToken) => {
        setUser(authUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsLoadingAuth(false);
        
        // Load data if spreadsheetId is known
        if (spreadsheetId) {
          loadAllData(accessToken, spreadsheetId);
        } else {
          // Attempt to find it in drive
          findOrCreateSpreadsheet(accessToken);
        }
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsLoadingAuth(false);
      }
    );

    return () => unsubscribe();
  }, [spreadsheetId]);

  // Load all sheet data
  const loadAllData = async (accessToken: string, sheetId: string) => {
    setIsLoadingData(true);
    setGlobalError(null);
    try {
      // 1. Ensure notes sheet tab is there (self-healing migration)
      await ensureNotesTabExists(accessToken, sheetId);

      const fetchedTasks = await fetchTasks(accessToken, sheetId);
      const fetchedSettings = await fetchSettings(accessToken, sheetId);
      const fetchedLogs = await fetchSyncLogs(accessToken, sheetId);
      const fetchedNotes = await fetchNotes(accessToken, sheetId);

      setTasks(fetchedTasks);
      setSettings(fetchedSettings);
      setSyncLogs(fetchedLogs);
      setNotes(fetchedNotes);
    } catch (err: any) {
      console.error('Error loading data:', err);
      if (err.message === 'UNAUTHORIZED') {
        handleLogout();
      } else {
        setGlobalError('Không thể kết nối với Google Sheet. Vui lòng kiểm tra lại quyền truy cập hoặc ID bảng tính.');
      }
    } finally {
      setIsLoadingData(false);
    }
  };

  // Find or Create the central Sheet
  const findOrCreateSpreadsheet = async (accessToken: string) => {
    setIsSearchingSheet(true);
    try {
      const foundId = await findSpreadsheet(accessToken);
      if (foundId) {
        setSpreadsheetId(foundId);
        localStorage.setItem('personal_productivity_os_sheet_id', foundId);
        loadAllData(accessToken, foundId);
      }
    } catch (err) {
      console.error('Error finding sheet:', err);
    } finally {
      setIsSearchingSheet(false);
    }
  };

  // Create new Spreadsheet button handler
  const handleCreateNewSheet = async () => {
    if (!token) return;
    setIsCreatingSheet(true);
    setGlobalError(null);
    try {
      const newId = await createSpreadsheet(token);
      setSpreadsheetId(newId);
      localStorage.setItem('personal_productivity_os_sheet_id', newId);
      await loadAllData(token, newId);
    } catch (err) {
      console.error('Failed to create sheet:', err);
      setGlobalError('Khởi tạo Google Sheets thất bại. Vui lòng thử lại.');
    } finally {
      setIsCreatingSheet(false);
    }
  };

  // Link manual Spreadsheet ID handler
  const handleLinkManualSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetInputId || !token) return;
    setGlobalError(null);
    setIsLoadingData(true);
    try {
      setSpreadsheetId(sheetInputId);
      localStorage.setItem('personal_productivity_os_sheet_id', sheetInputId);
      await loadAllData(token, sheetInputId);
    } catch (err) {
      console.error('Manual link failed:', err);
      setGlobalError('Bảng tính không tồn tại hoặc bạn không có quyền chỉnh sửa. Vui lòng kiểm tra ID.');
      setSpreadsheetId(null);
      localStorage.removeItem('personal_productivity_os_sheet_id');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Auth logins/logout
  const handleLogin = async () => {
    setIsLoadingAuth(true);
    setGlobalError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setGlobalError('Đăng nhập thất bại. Vui lòng thử lại và cấp đầy đủ quyền truy cập.');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setTasks([]);
    setSyncLogs([]);
    setSpreadsheetId(null);
    localStorage.removeItem('personal_productivity_os_sheet_id');
  };

  // Inline Task Status/Progress update
  const handleUpdateTaskInline = async (task: Task) => {
    if (!token || !spreadsheetId) return;
    try {
      // Optimistic UI update
      setTasks(prev => prev.map(t => t.task_id === task.task_id ? task : t));

      await saveTask(token, spreadsheetId, task);
      
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Update',
        result: 'Success',
        error: ''
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Failed inline update:', err);
      setGlobalError(`Cập nhật tiến độ ${task.task_id} thất bại.`);
      // Reload to fix state
      loadAllData(token, spreadsheetId);
    }
  };

  // Google Calendar trigger sync
  const handleSyncToCalendar = async (task: Task) => {
    if (!token || !spreadsheetId) return;
    setIsSyncingMap(prev => ({ ...prev, [task.task_id]: true }));
    try {
      const eventId = await createOrUpdateCalendarEvent(token, task, settings.Timezone);
      
      const updatedTask: Task = {
        ...task,
        calendar_event_id: eventId,
        last_sync: new Date().toISOString()
      };

      await saveTask(token, spreadsheetId, updatedTask);
      
      // Update local state
      setTasks(prev => prev.map(t => t.task_id === task.task_id ? updatedTask : t));

      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Sync Calendar',
        result: 'Success',
        error: `Created/Updated event: ${eventId}`
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Calendar sync error:', err);
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Sync Calendar',
        result: 'Error',
        error: err.message || err.toString()
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } finally {
      setIsSyncingMap(prev => ({ ...prev, [task.task_id]: false }));
    }
  };

  // Manual Email Trigger
  const handleSendGmailReminder = async (task: Task) => {
    if (!token || !spreadsheetId || !user?.email) return;
    setIsEmailingMap(prev => ({ ...prev, [task.task_id]: true }));
    try {
      await sendGmailReminder(token, user.email, task, 'Nhắc nhở tức thì');
      
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Gmail Notice',
        result: 'Success',
        error: `Email sent to ${user.email}`
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Gmail send error:', err);
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Gmail Notice',
        result: 'Error',
        error: err.message || err.toString()
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } finally {
      setIsEmailingMap(prev => ({ ...prev, [task.task_id]: false }));
    }
  };

  // Delete Task
  const handleDeleteTask = async (task: Task) => {
    const confirmed = window.confirm(`Bạn có chắc chắn muốn xóa công việc ${task.task_id} không? Thao tác này cũng sẽ xóa sự kiện liên kết trên Google Calendar.`);
    if (!confirmed || !token || !spreadsheetId) return;

    try {
      // 1. Delete calendar event
      if (task.calendar_event_id) {
        await deleteCalendarEvent(token, task.calendar_event_id);
      }

      // 2. Clear row or delete task in Sheets database
      // The simplest way is to overwrite the entire Sheet rows or overwrite this specific row to empty,
      // but to keep sheet structure clean, we can filter out this task from tasks state and write back or just mark status as "Archived"
      // Wait, let's update task status to "Archived" or physically delete the task from local list and update cells.
      // Since Google Sheets values update can overwrite, we can delete the row or update it. Let's physically clear the cells in that row.
      const clearedTask: Task = {
        ...task,
        title: '',
        description: 'DELETED',
        category: '',
        priority: 'Low',
        status: 'Todo',
        progress: 0,
        start_at: '',
        deadline: '',
        calendar_event_id: '',
        last_sync: '',
        rowIndex: task.rowIndex
      };
      await saveTask(token, spreadsheetId, clearedTask);

      setTasks(prev => prev.filter(t => t.task_id !== task.task_id));

      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: task.task_id,
        source: 'App',
        action: 'Delete',
        result: 'Success',
        error: `Cleared task row ${task.rowIndex}`
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Delete error:', err);
      setGlobalError('Xóa công việc thất bại.');
    }
  };

  // Full Task Save from Modal Form (Supports both Add & Edit)
  const handleSaveTaskFromModal = async (savedTask: Task, syncToCal: boolean, sendEmailAlert: boolean) => {
    if (!token || !spreadsheetId) return;
    try {
      // 1. If chosen, automatically create or update Calendar Event first
      if (syncToCal) {
        const eventId = await createOrUpdateCalendarEvent(token, savedTask, settings.Timezone);
        savedTask.calendar_event_id = eventId;
        savedTask.last_sync = new Date().toISOString();
      }

      // 2. Save to Spreadsheet
      await saveTask(token, spreadsheetId, savedTask);

      // 3. Send email reminder if chosen
      if (sendEmailAlert && user?.email) {
        await sendGmailReminder(token, user.email, savedTask, 'Thiết lập thành công');
      }

      // 4. Reload data to get updated rows indices and sync logs
      await loadAllData(token, spreadsheetId);

      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: savedTask.task_id,
        source: 'App',
        action: savedTask.rowIndex ? 'Update' : 'Create',
        result: 'Success',
        error: `Task synchronized. Calendar: ${syncToCal ? 'Yes' : 'No'}. Gmail: ${sendEmailAlert ? 'Yes' : 'No'}`
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Modal save error:', err);
      setGlobalError('Lưu công việc thất bại. Vui lòng kiểm tra quyền Google APIs.');
    }
  };

  // Save or Edit Note
  const handleSaveNote = async (noteToSave: Note) => {
    if (!token || !spreadsheetId) return;
    try {
      setIsLoadingData(true);
      await saveNote(token, spreadsheetId, noteToSave);
      const fetchedNotes = await fetchNotes(token, spreadsheetId);
      setNotes(fetchedNotes);
    } catch (err) {
      console.error('Error saving note:', err);
      setGlobalError('Lưu ghi chú thất bại.');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Delete Note by clearing row cells
  const handleDeleteNote = async (noteToDelete: Note) => {
    if (!token || !spreadsheetId) return;
    try {
      setIsLoadingData(true);
      await deleteNote(token, spreadsheetId, noteToDelete);
      setNotes(prev => prev.filter(n => n.note_id !== noteToDelete.note_id));
    } catch (err) {
      console.error('Error deleting note:', err);
      setGlobalError('Xóa ghi chú thất bại.');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Bulk Task import
  const handleImportTasks = async (importedTasks: Task[]) => {
    if (!token || !spreadsheetId) return;
    try {
      setIsLoadingData(true);
      await saveTasksBulk(token, spreadsheetId, importedTasks);
      
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: 'BULK_IMPORT',
        source: 'App',
        action: 'Import XLSX',
        result: 'Success',
        error: `Imported ${importedTasks.length} tasks`
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);

      await loadAllData(token, spreadsheetId);
    } catch (err) {
      console.error('Bulk import error:', err);
      setGlobalError('Nhập dữ liệu công việc từ file Excel thất bại.');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Save general settings
  const handleSaveSettings = async (newSettings: Settings) => {
    if (!token || !spreadsheetId) return;
    setIsSavingSettings(true);
    try {
      await saveSettings(token, spreadsheetId, newSettings);
      setSettings(newSettings);
      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: 'SETTINGS',
        source: 'App',
        action: 'Update Settings',
        result: 'Success',
        error: ''
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Save settings error:', err);
      setGlobalError('Lưu cấu hình thất bại.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Global Sync Scan (Trigger Rule Engine client-side)
  const handleForceSync = async () => {
    if (!token || !spreadsheetId) return;
    setIsForceSyncing(true);
    setGlobalError(null);
    try {
      // Reload tasks from sheets first to make sure we have latest copy
      const latestTasks = await fetchTasks(token, spreadsheetId);
      const now = new Date();

      for (const task of latestTasks) {
        if (task.status === 'Done' || !task.deadline) continue;

        const deadline = new Date(task.deadline);
        let updated = false;
        let taskCopy = { ...task };

        // 1. Detect Overdue
        if (deadline.getTime() < now.getTime() && task.status !== 'Overdue') {
          taskCopy.status = 'Overdue';
          updated = true;
          
          if (user?.email) {
            try {
              await sendGmailReminder(token, user.email, taskCopy, 'Quá Hạn Chót (Overdue)');
              await appendSyncLog(token, spreadsheetId, {
                timestamp: new Date().toLocaleString(),
                task_id: task.task_id,
                source: 'App',
                action: 'Gmail Notice',
                result: 'Success',
                error: 'Overdue email sent'
              });
            } catch (e) {
              console.error('Overdue email error:', e);
            }
          }
        }

        // 2. Auto Sync to Calendar if missing
        if (!task.calendar_event_id) {
          try {
            const evId = await createOrUpdateCalendarEvent(token, taskCopy, settings.Timezone);
            taskCopy.calendar_event_id = evId;
            taskCopy.last_sync = new Date().toISOString();
            updated = true;

            await appendSyncLog(token, spreadsheetId, {
              timestamp: new Date().toLocaleString(),
              task_id: task.task_id,
              source: 'App',
              action: 'Sync Calendar',
              result: 'Success',
              error: `Auto created event: ${evId}`
            });
          } catch (e) {
            console.error('Auto calendar creation error:', e);
          }
        }

        if (updated) {
          await saveTask(token, spreadsheetId, taskCopy);
        }
      }

      // Re-load all data
      await loadAllData(token, spreadsheetId);

      const logMsg: SyncLog = {
        timestamp: new Date().toLocaleString(),
        task_id: 'SYSTEM',
        source: 'App',
        action: 'Manual Scan',
        result: 'Success',
        error: 'Global scan & synchronization finished.'
      };
      await appendSyncLog(token, spreadsheetId, logMsg);
      setSyncLogs(prev => [logMsg, ...prev]);
    } catch (err: any) {
      console.error('Scan sync error:', err);
      setGlobalError('Đồng bộ hệ thống thất bại.');
    } finally {
      setIsForceSyncing(false);
    }
  };

  // Helper to calculate the next task ID like T004, T005...
  const getNextTaskId = () => {
    if (tasks.length === 0) return 'T001';
    const ids = tasks
      .map(t => parseInt(t.task_id.replace('T', ''), 10))
      .filter(id => !isNaN(id));
    if (ids.length === 0) return 'T001';
    const maxId = Math.max(...ids);
    return `T${String(maxId + 1).padStart(3, '0')}`;
  };

  // Welcome Screen (Authentication Required)
  if (needsAuth) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-stone-300 selection:bg-stone-850" id="welcome-screen">
        <div className="w-full max-w-md bg-[#0d0d0d] border border-stone-800/80 p-8 rounded-2xl text-center space-y-6">
          <div className="space-y-2">
            <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center text-amber-400 mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-serif font-semibold tracking-tight text-[#f5f5f5]">Personal Productivity OS</h2>
            <p className="text-xs text-stone-400 leading-relaxed max-w-xs mx-auto">
              Hệ điều hành năng suất cá nhân kết nối trực tiếp, đồng bộ hóa thời gian thực dữ liệu giữa Google Sheets, Google Calendar và Gmail.
            </p>
          </div>

          <div className="border-t border-stone-900 pt-6 space-y-4">
            <button 
              onClick={handleLogin}
              disabled={isLoadingAuth}
              className="w-full bg-[#121212] border border-stone-800 hover:border-stone-700 text-stone-200 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                <path fill="none" d="M0 0h48v48H0z"></path>
              </svg>
              <span>Kết nối tài khoản Google</span>
            </button>
            <p className="text-[10px] text-stone-500">Đăng nhập trực tiếp bằng Google để cấp quyền truy cập APIs</p>
          </div>
          
          {globalError && (
            <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-xs text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{globalError}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Sheets setup wizard (Authenticated but spreadsheet not initialized or linked yet)
  if (!spreadsheetId) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-stone-300" id="sheets-setup-wizard">
        <div className="w-full max-w-lg bg-[#0d0d0d] border border-stone-800/80 p-8 rounded-2xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-stone-900">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-stone-900 rounded-lg border border-stone-800">🤖</span>
              <span className="font-semibold text-stone-100 text-sm">Chào mừng {user?.displayName || 'bạn'}!</span>
            </div>
            <button 
              onClick={handleLogout}
              className="text-stone-500 hover:text-stone-300 text-xs flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-serif font-bold text-stone-100 tracking-tight">Thiết lập Bảng Tính Cơ Sở Dữ Liệu</h3>
            <p className="text-stone-400 text-xs leading-relaxed">
              Personal Productivity OS sử dụng một file Google Sheets riêng tư trong Google Drive của bạn làm Cơ sở dữ liệu duy nhất (Single Source of Truth) để lưu trữ công việc và thiết lập.
            </p>
          </div>

          <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl space-y-3">
            <h4 className="font-bold text-emerald-400 text-xs uppercase tracking-wider">Tùy chọn 1: Tạo mới tự động (Khuyên dùng)</h4>
            <p className="text-emerald-500/90 text-xs leading-relaxed">
              Hệ thống sẽ tạo file bảng tính <strong className="text-emerald-400">"Personal Productivity OS"</strong> trong Google Drive của bạn, đồng thời thiết lập sẵn cấu trúc các sheet <code>TASKS</code>, <code>SETTINGS</code>, và <code>LOGS</code> kèm mẫu dữ liệu.
            </p>
            <button 
              onClick={handleCreateNewSheet}
              disabled={isCreatingSheet || isSearchingSheet}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
            >
              {isCreatingSheet ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
              {isCreatingSheet ? 'Đang khởi tạo...' : 'Khởi tạo Google Sheets mới'}
            </button>
          </div>

          <div className="p-4 bg-[#121212] border border-stone-800/80 rounded-xl space-y-3">
            <h4 className="font-bold text-stone-300 text-xs uppercase tracking-wider">Tùy chọn 2: Liên kết bảng tính hiện có</h4>
            <p className="text-stone-400 text-xs leading-relaxed">
              Nếu bạn đã có ID bảng tính cũ hoặc muốn tùy chỉnh, hãy dán ID bảng tính Google Sheet của bạn vào đây:
            </p>
            <form onSubmit={handleLinkManualSheet} className="flex gap-2">
              <input 
                type="text" 
                placeholder="Dán ID Google Sheet của bạn..."
                value={sheetInputId}
                onChange={(e) => setSheetInputId(e.target.value)}
                className="flex-1 bg-stone-950 border border-stone-800 rounded-lg px-3 py-1.5 text-xs text-stone-200 placeholder-stone-600 focus:outline-hidden focus:border-stone-700 focus:ring-1 focus:ring-stone-800"
              />
              <button 
                type="submit"
                className="bg-stone-800 hover:bg-stone-700 text-white px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
              >
                Liên kết
              </button>
            </form>
          </div>

          {globalError && (
            <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-xs text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span>{globalError}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Productivity OS Application Layout
  return (
    <div className="min-h-screen bg-[#050505] text-[#e5e5e5] flex flex-col md:flex-row" id="main-os-layout">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#090909] border-b md:border-b-0 md:border-r border-stone-850 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          {/* Logo & ID */}
          <div className="flex items-center gap-2.5 pb-4 border-b border-stone-900">
            <div className="w-8 h-8 bg-amber-500/10 border border-amber-500/25 rounded-lg flex items-center justify-center text-amber-400 font-bold text-sm font-serif">
              P
            </div>
            <div>
              <span className="font-serif font-bold text-[#f5f5f5] text-sm block leading-tight">Productivity OS</span>
              <span className="text-[10px] text-stone-500 font-mono block tracking-wider uppercase">Personal Version</span>
            </div>
          </div>

          {/* User Badge */}
          <div className="flex items-center gap-2.5 p-2 bg-[#121212] border border-stone-850 rounded-xl text-stone-300">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-stone-800" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 bg-stone-800 rounded-full flex items-center justify-center text-stone-400 font-bold text-xs uppercase border border-stone-700">
                {user?.displayName?.charAt(0) || 'U'}
              </div>
            )}
            <div className="min-w-0 flex-1 text-xs">
              <span className="font-semibold block text-stone-200 truncate">{user?.displayName || 'User'}</span>
              <span className="text-stone-500 truncate block text-[10px]">{user?.email}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'dashboard' 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/40'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Bảng điều khiển
            </button>

            <button 
              onClick={() => setActiveTab('tasks')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'tasks' 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/40'
              }`}
            >
              <ListTodo className="w-4 h-4" />
              Danh sách công việc
            </button>

            <button 
              onClick={() => setActiveTab('timeline')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'timeline' 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/40'
              }`}
            >
              <Clock className="w-4 h-4" />
              Thời gian biểu
            </button>

            <button 
              onClick={() => setActiveTab('notes')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'notes' 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/40'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Ghi chú & Nhật ký
            </button>

            <button 
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'settings' 
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900/40'
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              Cài đặt & Tự động hóa
            </button>
          </nav>
        </div>

        {/* Footer info & Logout */}
        <div className="pt-6 border-t border-stone-900 space-y-4">
          <div className="space-y-1.5 text-[10px] text-stone-500">
            <div className="flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-stone-400">Google APIs Connected</span>
            </div>
            <a 
              href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`} 
              target="_blank" 
              rel="noreferrer" 
              className="text-stone-500 hover:text-stone-300 underline block truncate"
            >
              ID: {spreadsheetId?.substring(0, 15)}...
            </a>
          </div>

          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 border border-stone-850 rounded-lg text-xs text-stone-400 hover:text-[#f5f5f5] hover:bg-stone-900 transition-all cursor-pointer font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất tài khoản
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* Global Loading & Error banners */}
        {isLoadingData && (
          <div className="bg-amber-500/10 text-amber-400 border-b border-amber-500/15 px-6 py-2 text-xs flex items-center gap-2 justify-center font-sans tracking-wide">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            Đang đồng bộ hóa dữ liệu thời gian thực từ Google Sheets...
          </div>
        )}

        {globalError && (
          <div className="bg-red-950/30 text-red-300 border-b border-red-900/50 px-6 py-2 text-xs flex items-center justify-between gap-4 font-sans">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span>{globalError}</span>
            </div>
            <button onClick={() => setGlobalError(null)} className="text-red-400 hover:text-red-200 font-bold">&times;</button>
          </div>
        )}

        {/* View content container */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView 
              tasks={tasks} 
              notes={notes}
              onSelectTask={(task) => {
                setSelectedTask(task);
                setIsTaskModalOpen(true);
              }}
            />
          )}

          {activeTab === 'tasks' && (
            <TaskListView 
              tasks={tasks}
              onAddTask={() => {
                setSelectedTask(null);
                setIsTaskModalOpen(true);
              }}
              onQuickAdd={async (newTask) => {
                if (!token || !spreadsheetId) return;
                try {
                  await saveTask(token, spreadsheetId, newTask);
                  // Refetch so the new task carries its sheet rowIndex —
                  // without it, the next edit/delete/sync would append a duplicate row.
                  const fetchedTasks = await fetchTasks(token, spreadsheetId);
                  setTasks(fetchedTasks);

                  const logMsg: SyncLog = {
                    timestamp: new Date().toLocaleString(),
                    task_id: newTask.task_id,
                    source: 'App',
                    action: 'Quick Create',
                    result: 'Success',
                    error: ''
                  };
                  await appendSyncLog(token, spreadsheetId, logMsg);
                  setSyncLogs(prev => [logMsg, ...prev]);
                } catch (err) {
                  console.error('Quick add save error:', err);
                  setGlobalError('Lưu nhanh thất bại.');
                }
              }}
              onEditTask={(task) => {
                setSelectedTask(task);
                setIsTaskModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onUpdateTask={handleUpdateTaskInline}
              onSyncCalendar={handleSyncToCalendar}
              onSendEmail={handleSendGmailReminder}
              isSyncingMap={isSyncingMap}
              isEmailingMap={isEmailingMap}
              onImportTasks={handleImportTasks}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineView 
              tasks={tasks} 
              onSelectTask={(task) => {
                setSelectedTask(task);
                setIsTaskModalOpen(true);
              }}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView 
              tasks={tasks}
              notes={notes}
              onSaveNote={handleSaveNote}
              onDeleteNote={handleDeleteNote}
              onAddTask={(initialData) => {
                if (initialData) {
                  setSelectedTask({
                    task_id: getNextTaskId(),
                    title: initialData.title || '',
                    description: initialData.description || '',
                    category: initialData.category || 'Work',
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
                } else {
                  setSelectedTask(null);
                }
                setIsTaskModalOpen(true);
              }}
              onUpdateTaskInline={handleUpdateTaskInline}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView 
              settings={settings}
              onSaveSettings={handleSaveSettings}
              syncLogs={syncLogs}
              onClearLogs={() => setSyncLogs([])}
              spreadsheetId={spreadsheetId || ''}
              isSavingSettings={isSavingSettings}
              onForceSync={handleForceSync}
              isForceSyncing={isForceSyncing}
            />
          )}
        </div>
      </main>

      {/* Task Creation & Editing Modal */}
      <TaskModal 
        task={selectedTask}
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTaskFromModal}
        nextTaskId={getNextTaskId()}
        notes={notes}
        onAddNote={(partialNote) => {
          setIsTaskModalOpen(false);
          setActiveTab('notes');
          // Wait a bit for the tab to switch before doing anything else if needed
          // Actually NotesView will handle the "Add" state if we can pass it
        }}
      />
    </div>
  );
}
