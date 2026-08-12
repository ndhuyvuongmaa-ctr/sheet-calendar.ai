import { getAccessToken } from './firebase';

export interface Task {
  task_id: string;
  title: string;
  description: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Todo' | 'Doing' | 'Done' | 'Overdue';
  progress: number; // 0 - 100
  start_at: string; // YYYY-MM-DD HH:mm
  deadline: string; // YYYY-MM-DD HH:mm
  estimated_minutes: number;
  actual_minutes: number;
  recurrence: 'None' | 'Daily' | 'Weekly' | 'Monthly';
  calendar_event_id: string;
  last_sync: string;
  created_at: string;
  updated_at: string;
  completed_at: string;
  rowIndex?: number; // Row index in sheets (2-indexed, row 1 is header)
}

export interface Note {
  note_id: string;
  title: string;
  content: string;
  type: 'Daily Note' | 'Task Note' | 'Meeting' | 'Decision' | 'Idea' | 'Research' | 'Reference' | 'Reflection';
  date: string; // YYYY-MM-DD
  project_id: string; // matches Category: "Work", "Study", "Personal", "Health" etc.
  task_id: string; // linked task ID or empty
  tags: string; // e.g. "#work, #urgent"
  created_at: string;
  updated_at: string;
  rowIndex?: number;
}

export interface Settings {
  Reminder_1: string; // e.g. "3 days"
  Reminder_2: string; // e.g. "24 hours"
  Reminder_3: string; // e.g. "2 hours"
  Work_Start: string; // e.g. "08:00"
  Work_End: string; // e.g. "17:30"
  Timezone: string; // e.g. "Asia/Ho_Chi_Minh"
}

export interface SyncLog {
  timestamp: string;
  task_id: string;
  source: string; // App / AppsScript
  action: string; // Create / Update / Sync / Email
  result: string; // Success / Error
  error: string;
}

// Global constant for sheet name
export const SHEET_NAME = 'Personal Productivity OS';

// Standard headers for TASKS sheet
const TASKS_HEADERS = [
  'task_id',
  'title',
  'description',
  'category',
  'priority',
  'status',
  'progress',
  'start_at',
  'deadline',
  'estimated_minutes',
  'actual_minutes',
  'recurrence',
  'calendar_event_id',
  'last_sync',
  'created_at',
  'updated_at',
  'completed_at'
];

// Helper to check if API response is unauthorized
const checkResponse = async (res: Response) => {
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error (${res.status}): ${errText}`);
  }
  return res.json();
};

/**
 * 1. Find the "Personal Productivity OS" Spreadsheet
 */
export const findSpreadsheet = async (token: string): Promise<string | null> => {
  const query = encodeURIComponent(`name = '${SHEET_NAME}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await checkResponse(res);
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }
  return null;
};

/**
 * 2. Create and Initialize "Personal Productivity OS" Spreadsheet
 */
export const createSpreadsheet = async (token: string): Promise<string> => {
  // Create spreadsheet with 3 tabs: TASKS, SETTINGS, LOGS
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: { title: SHEET_NAME },
      sheets: [
        { properties: { title: 'TASKS' } },
        { properties: { title: 'SETTINGS' } },
        { properties: { title: 'LOGS' } }
      ]
    })
  });
  const sheetData = await checkResponse(res);
  const spreadsheetId = sheetData.spreadsheetId;

  // Initialize TASKS headers
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TASKS!A1:Q1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'TASKS!A1:Q1',
      majorDimension: 'ROWS',
      values: [TASKS_HEADERS]
    })
  });

  // Initialize SETTINGS headers and rows
  const defaultSettings = [
    ['key', 'value'],
    ['Reminder_1', '3 days'],
    ['Reminder_2', '24 hours'],
    ['Reminder_3', '2 hours'],
    ['Work_Start', '08:00'],
    ['Work_End', '17:30'],
    ['Timezone', 'Asia/Ho_Chi_Minh']
  ];
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/SETTINGS!A1:B7?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'SETTINGS!A1:B7',
      majorDimension: 'ROWS',
      values: defaultSettings
    })
  });

  // Initialize LOGS headers
  const logsHeaders = ['timestamp', 'task_id', 'source', 'action', 'result', 'error'];
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/LOGS!A1:F1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'LOGS!A1:F1',
      majorDimension: 'ROWS',
      values: [logsHeaders]
    })
  });

  // Seed sample tasks
  const sampleTasks = [
    [
      'T001',
      'Nộp bài tập lớn môn Web',
      'Hoàn thành bài tập lớn xây dựng ứng dụng React và tích hợp Google API',
      'Study',
      'High',
      'Doing',
      70,
      '2026-08-11 08:00',
      '2026-08-15 23:59',
      300,
      180,
      'None',
      '',
      '',
      new Date().toISOString(),
      new Date().toISOString(),
      ''
    ],
    [
      'T002',
      'Báo cáo hiệu suất tháng 8',
      'Tổng hợp số liệu tiến độ công việc và gửi báo cáo cho trưởng phòng',
      'Work',
      'High',
      'Todo',
      0,
      '2026-08-12 09:00',
      '2026-08-20 17:00',
      120,
      0,
      'None',
      '',
      '',
      new Date().toISOString(),
      new Date().toISOString(),
      ''
    ],
    [
      'T003',
      'Đọc tài liệu React Router v7',
      'Nghiên cứu các tính năng mới của React Router v7 và cách áp dụng vào dự án',
      'Personal',
      'Medium',
      'Done',
      100,
      '2026-08-09 14:00',
      '2026-08-12 22:00',
      90,
      120,
      'None',
      '',
      '',
      new Date().toISOString(),
      new Date().toISOString(),
      new Date().toISOString()
    ]
  ];
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TASKS!A2:Q4?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'TASKS!A2:Q4',
      majorDimension: 'ROWS',
      values: sampleTasks
    })
  });

  // Write initial sync log
  await appendSyncLog(token, spreadsheetId, {
    timestamp: new Date().toLocaleString(),
    task_id: 'SYSTEM',
    source: 'App',
    action: 'Create',
    result: 'Success',
    error: ''
  });

  return spreadsheetId;
};

/**
 * 3. Fetch Tasks from Spreadsheet
 */
export const fetchTasks = async (token: string, spreadsheetId: string): Promise<Task[]> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TASKS!A2:Q500`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await checkResponse(res);
  if (!data.values) return [];

  return data.values.map((row: any[], index: number) => {
    // Fill values or defaults
    return {
      task_id: row[0] || `T${String(index + 1).padStart(3, '0')}`,
      title: row[1] || '',
      description: row[2] || '',
      category: row[3] || 'Work',
      priority: (row[4] || 'Medium') as Task['priority'],
      status: (row[5] || 'Todo') as Task['status'],
      progress: Number(row[6]) || 0,
      start_at: row[7] || '',
      deadline: row[8] || '',
      estimated_minutes: Number(row[9]) || 0,
      actual_minutes: Number(row[10]) || 0,
      recurrence: (row[11] || 'None') as Task['recurrence'],
      calendar_event_id: row[12] || '',
      last_sync: row[13] || '',
      created_at: row[14] || '',
      updated_at: row[15] || '',
      completed_at: row[16] || '',
      rowIndex: index + 2 // A2 corresponds to index 0, so row index is index + 2
    };
  });
};

/**
 * 4. Fetch Settings from Spreadsheet
 */
export const fetchSettings = async (token: string, spreadsheetId: string): Promise<Settings> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/SETTINGS!A2:B10`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await checkResponse(res);
  const settings: any = {
    Reminder_1: '3 days',
    Reminder_2: '24 hours',
    Reminder_3: '2 hours',
    Work_Start: '08:00',
    Work_End: '17:30',
    Timezone: 'Asia/Ho_Chi_Minh'
  };
  if (data.values) {
    data.values.forEach((row: any[]) => {
      if (row[0]) {
        settings[row[0]] = row[1] || '';
      }
    });
  }
  return settings;
};

/**
 * 5. Update or Save Settings
 */
export const saveSettings = async (token: string, spreadsheetId: string, settings: Settings): Promise<void> => {
  const rows = [
    ['Reminder_1', settings.Reminder_1],
    ['Reminder_2', settings.Reminder_2],
    ['Reminder_3', settings.Reminder_3],
    ['Work_Start', settings.Work_Start],
    ['Work_End', settings.Work_End],
    ['Timezone', settings.Timezone]
  ];
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/SETTINGS!A2:B7?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'SETTINGS!A2:B7',
      majorDimension: 'ROWS',
      values: rows
    })
  });
};

/**
 * 6. Save or Update Task in Google Sheets
 */
export const saveTask = async (token: string, spreadsheetId: string, task: Task): Promise<void> => {
  const rowData = [
    task.task_id,
    task.title,
    task.description,
    task.category,
    task.priority,
    task.status,
    task.progress,
    task.start_at,
    task.deadline,
    task.estimated_minutes,
    task.actual_minutes,
    task.recurrence,
    task.calendar_event_id,
    task.last_sync,
    task.created_at || new Date().toISOString(),
    new Date().toISOString(),
    task.status === 'Done' ? (task.completed_at || new Date().toISOString()) : ''
  ];

  if (task.rowIndex) {
    // Update existing row
    const range = `TASKS!A${task.rowIndex}:Q${task.rowIndex}`;
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [rowData]
      })
    });
  } else {
    // Append new row
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TASKS!A:Q:append?valueInputOption=USER_ENTERED`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: 'TASKS!A:Q',
        majorDimension: 'ROWS',
        values: [rowData]
      })
    });
  }
};

/**
 * 7. Append a Sync Log Row
 */
export const appendSyncLog = async (token: string, spreadsheetId: string, log: SyncLog): Promise<void> => {
  const rowData = [
    log.timestamp,
    log.task_id,
    log.source,
    log.action,
    log.result,
    log.error
  ];
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/LOGS!A:F:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'LOGS!A:F',
      majorDimension: 'ROWS',
      values: [rowData]
    })
  });
};

/**
 * 8. Fetch Sync Logs from Spreadsheet
 */
export const fetchSyncLogs = async (token: string, spreadsheetId: string): Promise<SyncLog[]> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/LOGS!A2:F100`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await checkResponse(res);
  if (!data.values) return [];

  return data.values.map((row: any[]) => ({
    timestamp: row[0] || '',
    task_id: row[1] || '',
    source: row[2] || '',
    action: row[3] || '',
    result: row[4] || '',
    error: row[5] || ''
  })).reverse(); // Show latest logs first
};

/**
 * 9. Google Calendar Event Management
 */
export const createOrUpdateCalendarEvent = async (
  token: string,
  task: Task,
  timezone: string
): Promise<string> => {
  const summary = `[${task.priority.toUpperCase()}] ${task.title}`;
  const description = [
    `Task ID: ${task.task_id}`,
    `Category: ${task.category}`,
    `Priority: ${task.priority}`,
    `Progress: ${task.progress}%`,
    `Status: ${task.status}`,
    `Description: ${task.description || 'Không có mô tả'}`
  ].join('\n');

  // Parse task deadline. Example: "2026-08-15 23:59" -> We can pass "2026-08-15T23:59:00" and timezone
  const deadlineClean = task.deadline.replace(' ', 'T');
  let startTimeIso = `${deadlineClean}:00`;
  if (!startTimeIso.includes('T')) {
    startTimeIso = `${task.deadline}T12:00:00`;
  }

  // Set end time 30 mins after start
  const startDate = new Date(startTimeIso);
  const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
  const endTimeIso = endDate.toISOString().split('.')[0]; // Use simple local time ISO string

  const body = {
    summary,
    description,
    start: {
      dateTime: startTimeIso,
      timeZone: timezone
    },
    end: {
      dateTime: endTimeIso,
      timeZone: timezone
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 }, // 1 day
        { method: 'popup', minutes: 2 * 60 }   // 2 hours
      ]
    }
  };

  if (task.calendar_event_id) {
    // Update existing event
    try {
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${task.calendar_event_id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await checkResponse(res);
      return data.id;
    } catch (err) {
      console.warn('Could not update calendar event, creating a new one instead:', err);
      // If event was deleted from Calendar UI, recreate it
      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await checkResponse(res);
      return data.id;
    }
  } else {
    // Create new event
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    const data = await checkResponse(res);
    return data.id;
  }
};

export const deleteCalendarEvent = async (token: string, eventId: string): Promise<void> => {
  if (!eventId) return;
  try {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status !== 204 && res.status !== 410) {
      await checkResponse(res);
    }
  } catch (err) {
    console.error('Failed to delete calendar event:', err);
  }
};

/**
 * 10. Send Gmail Email Reminder on behalf of the user
 */
export const sendGmailReminder = async (
  token: string,
  userEmail: string,
  task: Task,
  triggerType: string // e.g. "Deadline - 3 days", "Overdue"
): Promise<void> => {
  const subject = `[Personal Productivity OS] Nhắc nhở: ${task.title} - ${triggerType}`;
  
  const formattedDeadline = new Date(task.deadline).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour12: false
  });

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e1dfdc; border-radius: 8px; background-color: #fbfbf9; color: #2e2c2a;">
      <h2 style="color: #ea4335; margin-top: 0; font-weight: 600; font-size: 20px;">🚨 NHẮC NHỞ DEADLINE: ${triggerType.toUpperCase()}</h2>
      <hr style="border: 0; border-top: 1px solid #e1dfdc; margin: 16px 0;" />
      
      <p style="font-size: 16px; font-weight: bold; margin-bottom: 8px; color: #1a1918;">${task.title}</p>
      <p style="font-size: 14px; margin: 0 0 16px 0; color: #5a5754;">${task.description || 'Không có mô tả chi tiết'}</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px;">
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; color: #7a7571; width: 120px;">Hạn chót:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; font-weight: bold; color: #d93025;">${formattedDeadline}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; color: #7a7571;">Độ ưu tiên:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb;"><span style="background-color: ${task.priority === 'High' ? '#fce8e6' : task.priority === 'Medium' ? '#fef7e0' : '#e6f4ea'}; color: ${task.priority === 'High' ? '#c5221f' : task.priority === 'Medium' ? '#b06000' : '#137333'}; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${task.priority}</span></td>
        </tr>
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; color: #7a7571;">Lĩnh vực:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; font-weight: 500;">${task.category}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; color: #7a7571;">Tiến độ:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f0eeeb; font-weight: bold; color: #1a73e8;">${task.progress}% (${task.status})</td>
        </tr>
      </table>
      
      <div style="text-align: center; margin-top: 24px;">
        <a href="https://mail.google.com" style="background-color: #1a73e8; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 4px; font-size: 14px; font-weight: bold; display: inline-block;">Mở Hộp Thư Gmail</a>
      </div>
      
      <hr style="border: 0; border-top: 1px solid #e1dfdc; margin: 24px 0 16px 0;" />
      <p style="font-size: 11px; color: #9a9590; text-align: center; margin: 0;">Email này được gửi tự động bởi Hệ điều hành Năng suất Cá nhân (Personal Productivity OS) của bạn.</p>
    </div>
  `;

  // Base64url encode helper
  const makeEmail = (to: string, sub: string, html: string) => {
    const email = [
      `To: ${to}`,
      `Subject: =?utf-8?B?${btoa(unescape(encodeURIComponent(sub)))}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=utf-8',
      'Content-Transfer-Encoding: 7bit',
      '',
      html
    ].join('\r\n');
    
    return btoa(unescape(encodeURIComponent(email)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  };

  const rawEmail = makeEmail(userEmail, subject, htmlBody);

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: rawEmail })
  });
  await checkResponse(res);
};

/**
 * 11. Apps Script code generator
 * Generates the Google Apps Script code for copy-pasting
 */
export const getAppsScriptCode = (spreadsheetId: string): string => {
  return `/**
 * Google Apps Script Core Automation Engine
 * Personal Productivity OS - Background Sync & Reminder Engine
 * 
 * SETUP INSTRUCTIONS:
 * 1. In your Google Spreadsheet, click Extension -> Apps Script.
 * 2. Delete any existing code and paste this script.
 * 3. Save the project as "Personal Productivity OS Automation".
 * 4. Run the 'setupTriggers' function once to authorize and schedule automatic triggers.
 *    - This will set up a time-driven trigger that runs 'runBackgroundSync' every 15 minutes.
 */

const SPREADSHEET_ID = "${spreadsheetId}";

function setupTriggers() {
  // Delete existing triggers first
  const triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }
  
  // Create cron trigger to run every 15 minutes
  ScriptApp.newTrigger('runBackgroundSync')
    .timeBased()
    .everyMinutes(15)
    .create();
    
  Logger.log("Triggers setup successfully! Background sync will run every 15 minutes.");
}

function runBackgroundSync() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const tasksSheet = ss.getSheetByName("TASKS");
  const settingsSheet = ss.getSheetByName("SETTINGS");
  const logsSheet = ss.getSheetByName("LOGS");
  
  if (!tasksSheet || !settingsSheet || !logsSheet) {
    Logger.log("Required sheets not found.");
    return;
  }
  
  // Read Settings
  const settingsRange = settingsSheet.getDataRange();
  const settingsValues = settingsRange.getValues();
  const settings = {};
  for (var i = 1; i < settingsValues.length; i++) {
    settings[settingsValues[i][0]] = settingsValues[i][1];
  }
  
  const timezone = settings["Timezone"] || "Asia/Ho_Chi_Minh";
  const emailRecipient = Session.getActiveUser().getEmail();
  
  // Read Tasks
  const tasksRange = tasksSheet.getDataRange();
  const tasksValues = tasksRange.getValues();
  const headers = tasksValues[0];
  
  const colTaskId = headers.indexOf("task_id");
  const colTitle = headers.indexOf("title");
  const colDescription = headers.indexOf("description");
  const colCategory = headers.indexOf("category");
  const colPriority = headers.indexOf("priority");
  const colStatus = headers.indexOf("status");
  const colProgress = headers.indexOf("progress");
  const colDeadline = headers.indexOf("deadline");
  const colCalendarId = headers.indexOf("calendar_event_id");
  const colLastSync = headers.indexOf("last_sync");
  
  if (colTaskId === -1 || colDeadline === -1) return;
  
  const now = new Date();
  
  // Loop through tasks (skip headers)
  for (var r = 1; r < tasksValues.length; r++) {
    const row = tasksValues[r];
    const taskId = row[colTaskId];
    const title = row[colTitle];
    const description = row[colDescription];
    const category = row[colCategory];
    const priority = row[colPriority];
    const status = row[colStatus];
    const progress = row[colProgress];
    const deadlineVal = row[colDeadline];
    const calendarEventId = row[colCalendarId];
    
    if (!taskId || !deadlineVal || status === "Done") continue;
    
    const deadline = new Date(deadlineVal);
    if (isNaN(deadline.getTime())) continue;
    
    const diffMs = deadline.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    // 1. Check Overdue Status
    if (diffMs < 0 && status !== "Done" && status !== "Overdue") {
      tasksSheet.getRange(r + 1, colStatus + 1).setValue("Overdue");
      tasksSheet.getRange(r + 1, colLastSync + 1).setValue(new Date().toISOString());
      
      sendEmailNotification(emailRecipient, taskId, title, "Quá Hạn Chót (Overdue)", deadline, priority, category, progress, status);
      logEvent(logsSheet, taskId, "Overdue Auto-Detect", "Success", "Task marked overdue & notification sent");
      continue;
    }
    
    // 2. Google Calendar Synchronization (Auto creation/update if missing)
    if (!calendarEventId) {
      try {
        const eventId = syncToCalendar(taskId, title, description, category, priority, progress, status, deadline, timezone);
        tasksSheet.getRange(r + 1, colCalendarId + 1).setValue(eventId);
        tasksSheet.getRange(r + 1, colLastSync + 1).setValue(new Date().toISOString());
        logEvent(logsSheet, taskId, "Calendar Auto-Sync", "Success", "Event created automatically: " + eventId);
      } catch (e) {
        logEvent(logsSheet, taskId, "Calendar Auto-Sync", "Error", e.toString());
      }
    }
    
    // 3. Gmail Notification Rules Engine (Scan upcoming deadlines)
    // Reminder 3: 2 hours (0.1 to 2.1 hours)
    if (diffHours > 0 && diffHours <= 2) {
      if (!isAlreadyLogged(logsSheet, taskId, "Email", "2 hours")) {
        sendEmailNotification(emailRecipient, taskId, title, "Hạn chót còn 2 giờ", deadline, priority, category, progress, status);
        logEvent(logsSheet, taskId, "Email", "Success", "Sent reminder: 2 hours remaining");
      }
    }
    // Reminder 2: 24 hours (2 to 24.1 hours)
    else if (diffHours > 2 && diffHours <= 24) {
      if (!isAlreadyLogged(logsSheet, taskId, "Email", "24 hours")) {
        sendEmailNotification(emailRecipient, taskId, title, "Hạn chót còn 24 giờ", deadline, priority, category, progress, status);
        logEvent(logsSheet, taskId, "Email", "Success", "Sent reminder: 24 hours remaining");
      }
    }
    // Reminder 1: 3 days (24 to 72.1 hours)
    else if (diffHours > 24 && diffHours <= 72) {
      if (!isAlreadyLogged(logsSheet, taskId, "Email", "3 days")) {
        sendEmailNotification(emailRecipient, taskId, title, "Hạn chót còn 3 ngày", deadline, priority, category, progress, status);
        logEvent(logsSheet, taskId, "Email", "Success", "Sent reminder: 3 days remaining");
      }
    }
  }
}

function syncToCalendar(taskId, title, description, category, priority, progress, status, deadline, timezone) {
  const calendar = CalendarApp.getDefaultCalendar();
  const summary = "[" + priority.toUpperCase() + "] " + title;
  const body = "Task ID: " + taskId + "\\nCategory: " + category + "\\nPriority: " + priority + "\\nProgress: " + progress + "%\\nStatus: " + status + "\\nDescription: " + (description || "");
  
  const startTime = deadline;
  const endTime = new Date(deadline.getTime() + 30 * 60 * 1000); // 30 mins
  
  const event = calendar.createEvent(summary, startTime, endTime, {
    description: body,
    timezone: timezone
  });
  
  return event.getId();
}

function sendEmailNotification(recipient, taskId, title, type, deadline, priority, category, progress, status) {
  const formattedDeadline = Utilities.formatDate(deadline, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
  const subject = "[Personal Productivity OS] Nhắc nhở: " + title + " - " + type;
  
  const htmlBody = \`
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1dfdc; border-radius: 8px; background-color: #fbfbf9;">
      <h2 style="color: #ea4335; margin-top: 0;">🚨 NHẮC NHỞ DEADLINE: \${type.toUpperCase()}</h2>
      <p style="font-size: 16px; font-weight: bold;">\${title}</p>
      <table style="width: 100%; font-size: 14px;">
        <tr><td>Hạn chót:</td><td style="font-weight: bold; color: #d93025;">\${formattedDeadline}</td></tr>
        <tr><td>Lĩnh vực:</td><td>\${category}</td></tr>
        <tr><td>Mức độ ưu tiên:</td><td>\${priority}</td></tr>
        <tr><td>Tiến độ:</td><td>\${progress}% (\${status})</td></tr>
      </table>
    </div>
  \`;
  
  MailApp.sendEmail({
    to: recipient,
    subject: subject,
    htmlBody: htmlBody
  });
}

function logEvent(logsSheet, taskId, action, result, error) {
  logsSheet.appendRow([
    new Date().toLocaleString(),
    taskId,
    "AppsScript",
    action,
    result,
    error
  ]);
}

function isAlreadyLogged(logsSheet, taskId, action, phrase) {
  const values = logsSheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (values[i][1] === taskId && values[i][3] === action && values[i][5].indexOf(phrase) !== -1) {
      return true;
    }
  }
  return false;
}
`;
};

/**
 * 12. Self-healing check: Ensure NOTES sheet tab exists
 */
export const ensureNotesTabExists = async (token: string, spreadsheetId: string): Promise<boolean> => {
  try {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await checkResponse(res);
    const sheets = data.sheets || [];
    const notesSheetExists = sheets.some((s: any) => s.properties.title === 'NOTES');
    
    if (!notesSheetExists) {
      // Create the sheet
      const createRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: {
                  title: 'NOTES'
                }
              }
            }
          ]
        })
      });
      await checkResponse(createRes);
      
      // Initialize headers
      const headers = ['note_id', 'title', 'content', 'type', 'date', 'project_id', 'task_id', 'tags', 'created_at', 'updated_at'];
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/NOTES!A1:J1?valueInputOption=USER_ENTERED`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: 'NOTES!A1:J1',
          majorDimension: 'ROWS',
          values: [headers]
        })
      });
      return true;
    }
    return false;
  } catch (err) {
    console.error('Failed to ensure NOTES tab exists:', err);
    return false;
  }
};

/**
 * 13. Fetch Notes from Spreadsheet
 */
export const fetchNotes = async (token: string, spreadsheetId: string): Promise<Note[]> => {
  try {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/NOTES!A2:J1000`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await checkResponse(res);
    if (!data.values) return [];

    return data.values.map((row: any[], index: number) => ({
      note_id: row[0] || `N${String(index + 1).padStart(3, '0')}`,
      title: row[1] || '',
      content: row[2] || '',
      type: (row[3] || 'Daily Note') as Note['type'],
      date: row[4] || '',
      project_id: row[5] || '',
      task_id: row[6] || '',
      tags: row[7] || '',
      created_at: row[8] || '',
      updated_at: row[9] || '',
      rowIndex: index + 2
    }));
  } catch (err) {
    console.error('Error fetching notes:', err);
    return [];
  }
};

/**
 * 14. Save or Update Note in Google Sheets
 */
export const saveNote = async (token: string, spreadsheetId: string, note: Note): Promise<void> => {
  const rowData = [
    note.note_id,
    note.title,
    note.content,
    note.type,
    note.date,
    note.project_id,
    note.task_id,
    note.tags,
    note.created_at || new Date().toISOString(),
    new Date().toISOString()
  ];

  if (note.rowIndex) {
    const range = `NOTES!A${note.rowIndex}:J${note.rowIndex}`;
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: [rowData]
      })
    });
  } else {
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/NOTES!A:J:append?valueInputOption=USER_ENTERED`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: 'NOTES!A:J',
        majorDimension: 'ROWS',
        values: [rowData]
      })
    });
  }
};

/**
 * 15. Delete Note by clearing its row content
 */
export const deleteNote = async (token: string, spreadsheetId: string, note: Note): Promise<void> => {
  if (!note.rowIndex) return;
  const clearedRow = ['', '', '', '', '', '', '', '', '', ''];
  const range = `NOTES!A${note.rowIndex}:J${note.rowIndex}`;
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range,
      majorDimension: 'ROWS',
      values: [clearedRow]
    })
  });
};

/**
 * 16. Save multiple tasks in Google Sheets in bulk (one single append API call)
 */
export const saveTasksBulk = async (token: string, spreadsheetId: string, tasksToSave: Task[]): Promise<void> => {
  if (tasksToSave.length === 0) return;
  const values = tasksToSave.map(task => [
    task.task_id,
    task.title,
    task.description,
    task.category,
    task.priority,
    task.status,
    task.progress,
    task.start_at,
    task.deadline,
    task.estimated_minutes,
    task.actual_minutes,
    task.recurrence,
    task.calendar_event_id,
    task.last_sync,
    task.created_at || new Date().toISOString(),
    new Date().toISOString(),
    task.status === 'Done' ? (task.completed_at || new Date().toISOString()) : ''
  ]);

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TASKS!A:Q:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: 'TASKS!A:Q',
      majorDimension: 'ROWS',
      values: values
    })
  });
};
