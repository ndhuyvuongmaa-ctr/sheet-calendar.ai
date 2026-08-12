/**
 * NHẮC VIỆC — Google Sheets + Email + Telegram
 * =============================================
 * Mỗi việc tự đặt số ngày nhắc trước cho lần 1 và lần 2.
 * Không cần server, không cần đăng nhập, chạy 24/7 trên hạ tầng Google.
 *
 * Cài đặt: xem README.md. Tóm tắt 4 bước:
 *   1. Tiện ích mở rộng → Apps Script, dán toàn bộ file này vào.
 *   2. Cài đặt dự án → Múi giờ: (GMT+07:00) Bangkok/Hanoi/Jakarta.
 *   3. Cài đặt dự án → Thuộc tính tập lệnh: thêm TELEGRAM_TOKEN (và EMAIL_NHAN nếu cần).
 *   4. Mở lại bảng tính → menu "⏰ Nhắc việc" → Khởi tạo bảng → Cài đặt tự động chạy.
 */

// ─────────────────────────────────────────────────────────────
// CẤU HÌNH — sửa thoải mái
// ─────────────────────────────────────────────────────────────
const CAU_HINH = {
  TEN_SHEET: 'VIỆC',          // tên tab chứa danh sách việc
  GIO_NHAC: 8,                // giờ gửi nhắc trong ngày (0–23)
  MUI_GIO: 'Asia/Ho_Chi_Minh',
  NHAC_KHI_QUA_HAN: true,     // gửi thêm 1 lần khi việc đã trễ hạn
  TEN_NGUOI_GUI: 'Nhắc việc',
};

// Vị trí cột (1 = A). Đổi thứ tự cột thì sửa ở đây.
const COT = {
  NOI_DUNG:   1,  // A
  HAN:        2,  // B
  TRUOC_1:    3,  // C  số ngày nhắc trước lần 1
  TRUOC_2:    4,  // D  số ngày nhắc trước lần 2
  EMAIL:      5,  // E  ô tick
  TELEGRAM:   6,  // F  ô tick
  XONG:       7,  // G  ô tick
  DA_NHAC_1:  8,  // H  script tự điền
  DA_NHAC_2:  9,  // I  script tự điền
  DA_NHAC_QH: 10, // J  script tự điền
};
const DONG_DAU = 2;  // dòng 1 là tiêu đề

const TIEU_DE = [
  'Nội dung', 'Hạn', 'Nhắc trước L1 (ngày)', 'Nhắc trước L2 (ngày)',
  'Email', 'Telegram', 'Xong', 'Đã nhắc L1', 'Đã nhắc L2', 'Đã nhắc quá hạn',
];

// ─────────────────────────────────────────────────────────────
// MENU
// ─────────────────────────────────────────────────────────────
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('⏰ Nhắc việc')
    .addItem('▶️  Kiểm tra & gửi ngay', 'chayKiemTra')
    .addSeparator()
    .addItem('🧱  Khởi tạo bảng', 'khoiTaoBang')
    .addItem('⚙️  Cài đặt tự động chạy', 'caiDatTrigger')
    .addSeparator()
    .addItem('🔗  Lấy Telegram chat ID', 'layChatIdTelegram')
    .addItem('🧪  Gửi thử', 'guiThu')
    .addItem('❤️  Kiểm tra tình trạng', 'kiemTraTinhTrang')
    .addToUi();
}

// ─────────────────────────────────────────────────────────────
// HÀM CHÍNH — trigger gọi hàm này mỗi giờ
// ─────────────────────────────────────────────────────────────
function chayKiemTra() {
  const khoa = LockService.getScriptLock();
  if (!khoa.tryLock(30000)) {
    Logger.log('Một lượt quét khác đang chạy, bỏ qua lượt này.');
    return;
  }
  try {
    const ketQua = _quetVaGui();
    Logger.log('Đã gửi %s nhắc nhở trên %s việc.', ketQua.daGui, ketQua.daXet);
    return ketQua;
  } finally {
    khoa.releaseLock();
  }
}

function _quetVaGui() {
  const sheet = _laySheet();
  const dongCuoi = sheet.getLastRow();
  const ketQua = { daXet: 0, daGui: 0, loi: [] };
  if (dongCuoi < DONG_DAU) return ketQua;

  const soCot = Math.max.apply(null, Object.keys(COT).map(function (k) { return COT[k]; }));
  const bang = sheet.getRange(DONG_DAU, 1, dongCuoi - DONG_DAU + 1, soCot).getValues();
  const bayGio = new Date();

  for (let i = 0; i < bang.length; i++) {
    const r = bang[i];
    const dong = DONG_DAU + i;

    const noiDung = String(r[COT.NOI_DUNG - 1] || '').trim();
    if (!noiDung) continue;                       // dòng trống
    if (r[COT.XONG - 1] === true) continue;       // đã xong

    const han = _docNgay(r[COT.HAN - 1]);
    if (!han) continue;                           // chưa đặt hạn

    const guiEmail = r[COT.EMAIL - 1] === true;
    const guiTele = r[COT.TELEGRAM - 1] === true;
    if (!guiEmail && !guiTele) continue;          // không chọn kênh nào

    ketQua.daXet++;

    // ── Hai lần nhắc trước hạn ──
    const cacLan = [
      { soNgayO: r[COT.TRUOC_1 - 1], cot: COT.DA_NHAC_1, ten: 'Lần 1' },
      { soNgayO: r[COT.TRUOC_2 - 1], cot: COT.DA_NHAC_2, ten: 'Lần 2' },
    ];

    for (let j = 0; j < cacLan.length; j++) {
      const lan = cacLan[j];
      if (r[lan.cot - 1]) continue;                       // đã gửi rồi

      const soNgay = _docSo(lan.soNgayO);
      if (soNgay === null) continue;                      // để trống = không nhắc lần này

      const moc = _thoiDiemNhac(han, soNgay);
      if (bayGio < moc) continue;                         // chưa tới giờ
      if (bayGio > han) continue;                         // đã trễ hạn → để phần quá hạn xử lý

      const nhan = _soanNoiDung(noiDung, han, lan.ten + ' · còn ' + soNgay + ' ngày', false);
      const loi = _guiTatCa(nhan, guiEmail, guiTele);
      _ghiDaNhac(sheet, dong, lan.cot, loi);
      if (!loi) ketQua.daGui++; else ketQua.loi.push(dong + ': ' + loi);
    }

    // ── Nhắc khi đã quá hạn (tuỳ chọn, tắt trong CAU_HINH nếu không thích) ──
    if (CAU_HINH.NHAC_KHI_QUA_HAN && !r[COT.DA_NHAC_QH - 1] && bayGio > han) {
      const soNgayTre = Math.floor((bayGio - han) / 86400000);
      const nhan = _soanNoiDung(noiDung, han, 'ĐÃ QUÁ HẠN' + (soNgayTre > 0 ? ' ' + soNgayTre + ' ngày' : ''), true);
      const loi = _guiTatCa(nhan, guiEmail, guiTele);
      _ghiDaNhac(sheet, dong, COT.DA_NHAC_QH, loi);
      if (!loi) ketQua.daGui++; else ketQua.loi.push(dong + ': ' + loi);
    }
  }

  return ketQua;
}

/** Thời điểm bắn: lùi N ngày từ ngày hạn, đặt vào giờ GIO_NHAC sáng hôm đó. */
function _thoiDiemNhac(han, soNgay) {
  const d = new Date(han.getTime());
  d.setDate(d.getDate() - soNgay);
  d.setHours(CAU_HINH.GIO_NHAC, 0, 0, 0);
  return d;
}

function _ghiDaNhac(sheet, dong, cot, loi) {
  const dau = loi ? '⚠️ ' : '';
  const noiDung = dau + Utilities.formatDate(new Date(), CAU_HINH.MUI_GIO, 'dd/MM HH:mm') + (loi ? ' — ' + loi : '');
  sheet.getRange(dong, cot).setValue(noiDung);
}

// ─────────────────────────────────────────────────────────────
// GỬI
// ─────────────────────────────────────────────────────────────

/** Trả về null nếu gửi xong xuôi, hoặc chuỗi mô tả lỗi. */
function _guiTatCa(nhan, guiEmail, guiTele) {
  const loi = [];
  if (guiEmail) {
    try { _guiEmail(nhan); } catch (e) { loi.push('email: ' + e.message); }
  }
  if (guiTele) {
    try { _guiTelegram(nhan); } catch (e) { loi.push('telegram: ' + e.message); }
  }
  return loi.length ? loi.join(' | ') : null;
}

function _soanNoiDung(noiDung, han, nhan, khanCap) {
  const hanChu = Utilities.formatDate(han, CAU_HINH.MUI_GIO, 'HH:mm — EEEE, dd/MM/yyyy');
  return {
    tieuDe: (khanCap ? '🔴 ' : '⏰ ') + noiDung + ' — ' + nhan,
    noiDung: noiDung,
    nhan: nhan,
    hanChu: hanChu,
    khanCap: khanCap,
  };
}

function _guiEmail(m) {
  const mau = m.khanCap ? '#B3261E' : '#8A6100';
  const nen = m.khanCap ? '#FCEEEC' : '#FDF6E5';
  const html =
    '<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;' +
    'border:1px solid #E3E3E0;border-radius:10px;overflow:hidden">' +
      '<div style="background:' + nen + ';padding:14px 20px;border-bottom:1px solid #E3E3E0">' +
        '<div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;' +
        'font-weight:700;color:' + mau + '">' + _thoat(m.nhan) + '</div>' +
      '</div>' +
      '<div style="padding:20px">' +
        '<div style="font-size:19px;font-weight:600;color:#1A1A18;line-height:1.35">' +
          _thoat(m.noiDung) +
        '</div>' +
        '<div style="margin-top:14px;font-size:14px;color:#5C5C57">' +
          'Hạn chót: <strong style="color:#1A1A18">' + _thoat(m.hanChu) + '</strong>' +
        '</div>' +
      '</div>' +
      '<div style="padding:11px 20px;background:#FAFAF8;border-top:1px solid #E3E3E0;' +
      'font-size:11px;color:#8A8A83">Gửi tự động từ bảng tính nhắc việc của bạn.</div>' +
    '</div>';

  MailApp.sendEmail({
    to: _emailNhan(),
    subject: m.tieuDe,
    htmlBody: html,
    body: m.noiDung + '\nHạn: ' + m.hanChu + '\n(' + m.nhan + ')',
    name: CAU_HINH.TEN_NGUOI_GUI,
  });
}

function _guiTelegram(m) {
  const token = _thuocTinh('TELEGRAM_TOKEN', true);
  const chatId = _thuocTinh('TELEGRAM_CHAT_ID', true);

  const text =
    (m.khanCap ? '🔴 <b>' : '⏰ <b>') + _thoat(m.nhan) + '</b>\n\n' +
    '<b>' + _thoat(m.noiDung) + '</b>\n' +
    '🗓 Hạn: ' + _thoat(m.hanChu);

  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() !== 200) {
    const ct = res.getContentText();
    let mota = ct;
    try { mota = JSON.parse(ct).description || ct; } catch (e) {}
    throw new Error(mota);
  }
}

// ─────────────────────────────────────────────────────────────
// THIẾT LẬP
// ─────────────────────────────────────────────────────────────

function caiDatTrigger() {
  const cu = ScriptApp.getProjectTriggers();
  for (let i = 0; i < cu.length; i++) {
    if (cu[i].getHandlerFunction() === 'chayKiemTra') ScriptApp.deleteTrigger(cu[i]);
  }
  ScriptApp.newTrigger('chayKiemTra').timeBased().everyHours(1).create();
  _bao('Đã bật tự động chạy',
    'Hệ thống sẽ kiểm tra mỗi giờ và gửi nhắc vào khoảng ' +
    CAU_HINH.GIO_NHAC + ':00 sáng của ngày cần nhắc.');
}

function khoiTaoBang() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CAU_HINH.TEN_SHEET);
  if (!sheet) sheet = ss.insertSheet(CAU_HINH.TEN_SHEET);

  // Tiêu đề
  sheet.getRange(1, 1, 1, TIEU_DE.length)
    .setValues([TIEU_DE])
    .setFontWeight('bold')
    .setBackground('#F1F3F4')
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);

  // Độ rộng cột
  sheet.setColumnWidth(COT.NOI_DUNG, 320);
  sheet.setColumnWidth(COT.HAN, 150);
  sheet.setColumnWidth(COT.TRUOC_1, 140);
  sheet.setColumnWidth(COT.TRUOC_2, 140);
  sheet.setColumnWidth(COT.EMAIL, 70);
  sheet.setColumnWidth(COT.TELEGRAM, 85);
  sheet.setColumnWidth(COT.XONG, 65);
  sheet.setColumnWidth(COT.DA_NHAC_1, 125);
  sheet.setColumnWidth(COT.DA_NHAC_2, 125);
  sheet.setColumnWidth(COT.DA_NHAC_QH, 145);

  const soDong = Math.max(sheet.getMaxRows() - 1, 200);

  // Định dạng ngày giờ cho cột Hạn → bấm đúp sẽ hiện lịch chọn ngày
  sheet.getRange(DONG_DAU, COT.HAN, soDong, 1)
    .setNumberFormat('dd/MM/yyyy HH:mm')
    .setHorizontalAlignment('center');

  // Ô tick
  [COT.EMAIL, COT.TELEGRAM, COT.XONG].forEach(function (c) {
    sheet.getRange(DONG_DAU, c, soDong, 1).insertCheckboxes();
  });

  // Số ngày: chỉ cho nhập số không âm
  const quyTacSo = SpreadsheetApp.newDataValidation()
    .requireNumberGreaterThanOrEqualTo(0)
    .setAllowInvalid(false)
    .setHelpText('Nhập số ngày muốn được nhắc trước hạn. Để trống nếu không cần nhắc lần này.')
    .build();
  [COT.TRUOC_1, COT.TRUOC_2].forEach(function (c) {
    sheet.getRange(DONG_DAU, c, soDong, 1)
      .setDataValidation(quyTacSo)
      .setHorizontalAlignment('center');
  });

  // Cột script tự điền → làm mờ để biết không nên gõ tay
  sheet.getRange(DONG_DAU, COT.DA_NHAC_1, soDong, 3)
    .setFontColor('#9AA0A6')
    .setFontSize(9)
    .setHorizontalAlignment('center');

  // Tô màu: đỏ khi quá hạn, vàng khi sắp tới hạn, xám mờ khi đã xong
  const vung = sheet.getRange(DONG_DAU, 1, soDong, TIEU_DE.length);
  const cXong = _chuCot(COT.XONG), cHan = _chuCot(COT.HAN);
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$' + cXong + DONG_DAU + '=TRUE')
      .setBackground('#F5F5F5').setFontColor('#B0B0B0').setRanges([vung]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=AND($' + cHan + DONG_DAU + '<>"",$' + cHan + DONG_DAU + '<NOW(),$' + cXong + DONG_DAU + '<>TRUE)')
      .setBackground('#FCEEEC').setRanges([vung]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=AND($' + cHan + DONG_DAU + '<>"",$' + cHan + DONG_DAU + '-NOW()<=3,$' + cXong + DONG_DAU + '<>TRUE)')
      .setBackground('#FDF6E5').setRanges([vung]).build(),
  ]);

  // Dòng mẫu nếu bảng còn trống
  if (sheet.getLastRow() < DONG_DAU) {
    const mau = new Date();
    mau.setDate(mau.getDate() + 7);
    mau.setHours(17, 0, 0, 0);
    sheet.getRange(DONG_DAU, 1, 1, 7).setValues([[
      'Ví dụ: nộp báo cáo tháng', mau, 3, 1, true, true, false,
    ]]);
  }

  _bao('Đã khởi tạo bảng',
    'Cột "Hạn": bấm đúp vào ô để hiện lịch chọn ngày giờ.\n' +
    'Cột "Nhắc trước L1/L2": nhập số ngày, để trống nếu không cần.\n\n' +
    'Bước tiếp theo: menu → Cài đặt tự động chạy.');
}

function layChatIdTelegram() {
  const token = _thuocTinh('TELEGRAM_TOKEN', true);
  const res = UrlFetchApp.fetch(
    'https://api.telegram.org/bot' + token + '/getUpdates',
    { muteHttpExceptions: true }
  );
  const data = JSON.parse(res.getContentText());

  if (!data.ok) {
    _bao('Không gọi được Telegram', data.description || res.getContentText());
    return;
  }
  if (!data.result || !data.result.length) {
    _bao('Chưa thấy tin nhắn nào',
      'Hãy mở Telegram, tìm bot của bạn, bấm START và gửi cho nó một tin bất kỳ. ' +
      'Sau đó chạy lại mục này.');
    return;
  }

  const cuoi = data.result[data.result.length - 1];
  const chat = (cuoi.message && cuoi.message.chat) || (cuoi.edited_message && cuoi.edited_message.chat);
  if (!chat) {
    _bao('Không đọc được chat ID', 'Hãy gửi cho bot một tin nhắn văn bản thường rồi thử lại.');
    return;
  }

  PropertiesService.getScriptProperties().setProperty('TELEGRAM_CHAT_ID', String(chat.id));
  _bao('Đã kết nối Telegram',
    'Chat ID ' + chat.id + (chat.first_name ? ' (' + chat.first_name + ')' : '') +
    ' đã được lưu tự động.\n\nThử tiếp: menu → Gửi thử.');
}

function guiThu() {
  const han = new Date();
  han.setDate(han.getDate() + 2);
  han.setHours(17, 0, 0, 0);

  const p = PropertiesService.getScriptProperties();
  const coTele = !!p.getProperty('TELEGRAM_TOKEN') && !!p.getProperty('TELEGRAM_CHAT_ID');

  const nhan = _soanNoiDung('Tin thử từ bảng nhắc việc', han, 'Gửi thử', false);
  const loi = _guiTatCa(nhan, true, coTele);

  _bao(loi ? 'Gửi thử có lỗi' : 'Gửi thử xong',
    loi ? loi : 'Đã gửi email' + (coTele ? ' và Telegram' : ' (Telegram chưa cấu hình nên bỏ qua)') + '.');
}

function kiemTraTinhTrang() {
  const p = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CAU_HINH.TEN_SHEET);
  const trigger = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getHandlerFunction() === 'chayKiemTra';
  });

  const dong = [
    'Tab "' + CAU_HINH.TEN_SHEET + '": ' + (sheet ? '✅ có' : '❌ chưa tạo'),
    'Múi giờ tập lệnh: ' + Session.getScriptTimeZone() +
      (Session.getScriptTimeZone() === CAU_HINH.MUI_GIO ? ' ✅' : ' ⚠️ nên đổi thành ' + CAU_HINH.MUI_GIO),
    'Tự động chạy: ' + (trigger.length ? '✅ mỗi giờ' : '❌ chưa bật'),
    'TELEGRAM_TOKEN: ' + (p.getProperty('TELEGRAM_TOKEN') ? '✅ đã đặt' : '❌ chưa đặt'),
    'TELEGRAM_CHAT_ID: ' + (p.getProperty('TELEGRAM_CHAT_ID') ? '✅ đã đặt' : '❌ chưa đặt'),
    'Email nhận: ' + (_emailNhan() || '❌ không xác định được'),
    'Giờ gửi nhắc: ' + CAU_HINH.GIO_NHAC + ':00',
    'Nhắc khi quá hạn: ' + (CAU_HINH.NHAC_KHI_QUA_HAN ? 'bật' : 'tắt'),
  ];
  _bao('Tình trạng hệ thống', dong.join('\n'));
}

// ─────────────────────────────────────────────────────────────
// TIỆN ÍCH
// ─────────────────────────────────────────────────────────────

function _laySheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CAU_HINH.TEN_SHEET);
  if (!sheet) throw new Error('Không tìm thấy tab "' + CAU_HINH.TEN_SHEET + '". Chạy "Khởi tạo bảng" trước.');
  return sheet;
}

function _thuocTinh(ten, batBuoc) {
  const v = PropertiesService.getScriptProperties().getProperty(ten);
  if (!v && batBuoc) {
    throw new Error('Chưa đặt "' + ten + '" trong Cài đặt dự án → Thuộc tính tập lệnh.');
  }
  return v;
}

function _emailNhan() {
  const dat = PropertiesService.getScriptProperties().getProperty('EMAIL_NHAN');
  if (dat) return dat;
  return Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
}

/**
 * Đọc ô hạn. Chấp nhận ô kiểu Ngày, hoặc chuỗi dd/MM/yyyy [HH:mm] và yyyy-MM-dd [HH:mm].
 * Nếu chỉ có ngày mà không có giờ thì hiểu là cuối ngày (23:59) — hợp lý cho hạn chót.
 */
function _docNgay(v) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    if (v.getHours() === 0 && v.getMinutes() === 0 && v.getSeconds() === 0) {
      const d = new Date(v.getTime());
      d.setHours(23, 59, 0, 0);
      return d;
    }
    return v;
  }

  const s = String(v == null ? '' : v).trim();
  if (!s) return null;

  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[\s,]+(\d{1,2})[:h](\d{2}))?$/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], m[4] ? +m[4] : 23, m[5] ? +m[5] : 59, 0, 0);

  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[\sT](\d{1,2}):(\d{2}))?$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 23, m[5] ? +m[5] : 59, 0, 0);

  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/** Trả về null nếu ô trống hoặc không phải số hợp lệ. */
function _docSo(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  if (isNaN(n) || n < 0) return null;
  return Math.floor(n);
}

function _chuCot(n) {
  let s = '';
  while (n > 0) {
    const d = (n - 1) % 26;
    s = String.fromCharCode(65 + d) + s;
    n = Math.floor((n - d) / 26);
  }
  return s;
}

function _thoat(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function _bao(tieuDe, noiDung) {
  try {
    SpreadsheetApp.getUi().alert(tieuDe, noiDung, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log('%s — %s', tieuDe, noiDung);   // khi chạy từ trigger thì không có giao diện
  }
}
