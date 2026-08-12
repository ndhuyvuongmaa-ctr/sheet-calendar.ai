import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Save, 
  Terminal, 
  Copy, 
  Check, 
  RefreshCw, 
  AlertCircle, 
  Settings as SettingsIcon,
  Code2,
  FileSpreadsheet,
  Clock,
  ExternalLink,
  FlameKindling
} from 'lucide-react';
import { Settings, SyncLog, getAppsScriptCode } from '../lib/workspace';

interface SettingsViewProps {
  settings: Settings;
  onSaveSettings: (settings: Settings) => Promise<void>;
  syncLogs: SyncLog[];
  onClearLogs?: () => void;
  spreadsheetId: string;
  isSavingSettings: boolean;
  onForceSync: () => Promise<void>;
  isForceSyncing: boolean;
}

export default function SettingsView({
  settings,
  onSaveSettings,
  syncLogs,
  onClearLogs,
  spreadsheetId,
  isSavingSettings,
  onForceSync,
  isForceSyncing
}: SettingsViewProps) {
  const [formSettings, setFormSettings] = useState<Settings>({ ...settings });
  const [isCopied, setIsCopied] = useState(false);
  const [copiedSetting, setCopiedSetting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(formSettings);
    setCopiedSetting(true);
    setTimeout(() => setCopiedSetting(false), 2000);
  };

  const handleCopyScript = () => {
    const code = getAppsScriptCode(spreadsheetId);
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  return (
    <div className="space-y-6" id="settings-view-container">
      {/* 1. Page Header */}
      <div className="border-b border-stone-900 pb-4">
        <h2 className="text-2xl font-serif font-bold text-[#f5f5f5] flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-amber-500" />
          Cài Đặt & Tự Động Hóa OS
        </h2>
        <p className="text-stone-400 text-xs mt-1">
          Cấu hình quy tắc nhắc nhở, theo dõi nhật ký đồng bộ và cài đặt động cơ tự động hóa Google Apps Script.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Setup & Config Forms */}
        <div className="lg:col-span-5 space-y-6">
          {/* Form Settings */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 shadow-xs">
            <h3 className="font-semibold text-stone-200 text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Quy tắc & Giờ làm việc
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 text-xs">
                {/* Timezone */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-stone-400">Múi giờ hệ thống</label>
                  <select 
                    value={formSettings.Timezone}
                    onChange={(e) => setFormSettings({ ...formSettings, Timezone: e.target.value })}
                    className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                  >
                    <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
                    <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                    <option value="America/New_York">America/New_York (GMT-5)</option>
                    <option value="Europe/London">Europe/London (GMT+0)</option>
                  </select>
                </div>

                {/* Reminder 1 */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-stone-400">Nhắc nhở đợt 1 (Đầu tiên)</label>
                  <input 
                    type="text" 
                    value={formSettings.Reminder_1}
                    onChange={(e) => setFormSettings({ ...formSettings, Reminder_1: e.target.value })}
                    className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                    placeholder="e.g. 3 days"
                  />
                </div>

                {/* Reminder 2 */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-stone-400">Nhắc nhở đợt 2 (Cận deadline)</label>
                  <input 
                    type="text" 
                    value={formSettings.Reminder_2}
                    onChange={(e) => setFormSettings({ ...formSettings, Reminder_2: e.target.value })}
                    className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                    placeholder="e.g. 24 hours"
                  />
                </div>

                {/* Reminder 3 */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-stone-400">Nhắc nhở đợt 3 (Khẩn cấp)</label>
                  <input 
                    type="text" 
                    value={formSettings.Reminder_3}
                    onChange={(e) => setFormSettings({ ...formSettings, Reminder_3: e.target.value })}
                    className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                    placeholder="e.g. 2 hours"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Work Start */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-stone-400">Bắt đầu ngày làm việc</label>
                    <input 
                      type="time" 
                      value={formSettings.Work_Start}
                      onChange={(e) => setFormSettings({ ...formSettings, Work_Start: e.target.value })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>

                  {/* Work End */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-stone-400">Kết thúc ngày làm việc</label>
                    <input 
                      type="time" 
                      value={formSettings.Work_End}
                      onChange={(e) => setFormSettings({ ...formSettings, Work_End: e.target.value })}
                      className="bg-stone-950 border border-stone-850 rounded-lg px-3 py-2 text-stone-200 focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              <button 
                type="submit"
                disabled={isSavingSettings}
                className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-black py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
              >
                {copiedSetting ? <Check className="w-4 h-4 text-emerald-950" /> : <Save className="w-4 h-4 stroke-[2.5]" />}
                {copiedSetting ? 'Đã lưu cấu hình!' : 'Lưu cài đặt cấu hình'}
              </button>
            </form>
          </div>

          {/* Sync control block */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 shadow-xs">
            <h3 className="font-semibold text-stone-200 text-sm uppercase tracking-wider mb-2 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              Đồng bộ thủ công
            </h3>
            <p className="text-stone-400 text-xs mb-4 leading-relaxed">
              Kích hoạt quét toàn bộ bảng tính để kiểm tra trạng thái quá hạn, đồng bộ Calendar, và gửi Gmail nhắc nhở ngay tức thì.
            </p>

            <button 
              onClick={onForceSync}
              disabled={isForceSyncing}
              className="w-full bg-[#161616] hover:bg-[#1f1f1f] text-stone-200 border border-stone-800 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-amber-500 ${isForceSyncing ? 'animate-spin' : ''}`} />
              {isForceSyncing ? 'Đang quét & Đồng bộ...' : 'Kích hoạt đồng bộ hóa ngay'}
            </button>
          </div>
        </div>

        {/* Right column: Apps Script & Live Logs */}
        <div className="lg:col-span-7 space-y-6">
          {/* Apps Script core setup instruction */}
          <div className="bg-[#0d0d0d] text-stone-100 border border-stone-850 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-amber-400" />
                <h3 className="font-semibold text-stone-100 text-sm uppercase tracking-wider">Động cơ tự động Apps Script</h3>
              </div>
              <button 
                onClick={handleCopyScript}
                className="px-2.5 py-1 text-xs font-medium bg-stone-900 hover:bg-stone-850 text-stone-200 rounded-md border border-stone-800 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                {isCopied ? 'Đã sao chép!' : 'Sao chép mã'}
              </button>
            </div>

            <p className="text-xs text-stone-400 leading-relaxed">
              Để hệ thống tự động gửi email và đồng bộ Calendar 24/7 ngay cả khi bạn <strong>đã đóng ứng dụng này</strong>, hãy thiết lập script tự động chạy trên máy chủ Google:
            </p>

            <ol className="text-xs text-stone-300 space-y-2.5 list-decimal list-inside bg-stone-950 p-3.5 rounded-lg border border-stone-850 font-sans">
              <li>Mở bảng tính <a href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`} target="_blank" rel="noreferrer" className="text-amber-400 underline inline-flex items-center gap-0.5 font-semibold">Personal Productivity OS <ExternalLink className="w-3 h-3" /></a></li>
              <li>Chọn <strong>Tiện ích mở rộng (Extensions)</strong> &rarr; <strong>Apps Script</strong>.</li>
              <li>Xóa hết mã mặc định và dán đoạn mã nguồn đã sao chép ở trên vào.</li>
              <li>Nhấn <strong>Lưu (Save)</strong>, sau đó chọn chạy hàm <code>setupTriggers</code> một lần để cấp quyền chạy định kỳ 15 phút một lần.</li>
            </ol>
          </div>

          {/* Sync logs history */}
          <div className="bg-[#0d0d0d] border border-stone-850 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-stone-850 mb-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-amber-500" />
                <h3 className="font-semibold text-stone-200 text-sm uppercase tracking-wider">Nhật ký Đồng bộ hóa & Sync Logs</h3>
              </div>
              {onClearLogs && (
                <button 
                  onClick={onClearLogs}
                  className="text-stone-500 hover:text-stone-300 text-xs transition-colors cursor-pointer"
                >
                  Xóa lịch sử
                </button>
              )}
            </div>

            <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 font-mono text-[11px] leading-relaxed">
              {syncLogs.length === 0 ? (
                <div className="text-center py-12 text-stone-500 font-sans">
                  Chưa có lịch sử đồng bộ nào được thực hiện.
                </div>
              ) : (
                syncLogs.map((log, index) => (
                  <div 
                    key={index} 
                    className={`p-2.5 rounded-lg border flex flex-col gap-1 ${
                      log.result === 'Success' 
                        ? 'bg-emerald-500/5 border-emerald-900/20 text-emerald-400' 
                        : 'bg-rose-500/5 border-rose-900/20 text-rose-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">[{log.source.toUpperCase()}] &rarr; {log.action.toUpperCase()}</span>
                      <span className="text-[10px] text-stone-500">{log.timestamp}</span>
                    </div>
                    <div className="flex items-center justify-between text-stone-400">
                      <span>Mã: <strong>{log.task_id}</strong></span>
                      <span>Trạng thái: <strong className={log.result === 'Success' ? 'text-emerald-400' : 'text-rose-400'}>{log.result}</strong></span>
                    </div>
                    {log.error && (
                      <div className="mt-1 border-t border-rose-950/40 pt-1 text-[10px] text-rose-300 font-sans leading-normal">
                        Lỗi: {log.error}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
