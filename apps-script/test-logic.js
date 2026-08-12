// Trích các hàm logic thuần từ Code.gs để kiểm thử bằng Node.
const CAU_HINH = { GIO_NHAC: 8, NHAC_KHI_QUA_HAN: true };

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

function _docSo(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  if (isNaN(n) || n < 0) return null;
  return Math.floor(n);
}

function _thoiDiemNhac(han, soNgay) {
  const d = new Date(han.getTime());
  d.setDate(d.getDate() - soNgay);
  d.setHours(CAU_HINH.GIO_NHAC, 0, 0, 0);
  return d;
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

// Mô phỏng quyết định gửi cho một lần nhắc
function nenGui(bayGio, han, soNgay, daNhac) {
  if (daNhac) return false;
  const n = _docSo(soNgay);
  if (n === null) return false;
  const moc = _thoiDiemNhac(han, n);
  if (bayGio < moc) return false;
  if (bayGio > han) return false;
  return true;
}

// ───────────── kiểm thử ─────────────
let pass = 0, fail = 0;
const f = (d) => d === null ? 'null' : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
function eq(ten, thucTe, mongDoi) {
  const ok = String(thucTe) === String(mongDoi);
  if (ok) { pass++; console.log(`  ✓ ${ten}`); }
  else { fail++; console.log(`  ✗ ${ten}\n      mong đợi: ${mongDoi}\n      thực tế : ${thucTe}`); }
}

console.log('\n_docNgay — đọc ô hạn');
eq('ô Date có giờ 17:00 → giữ nguyên', f(_docNgay(new Date(2026,7,15,17,0))), '15/08/2026 17:00');
eq('ô Date chỉ có ngày (00:00) → cuối ngày', f(_docNgay(new Date(2026,7,15,0,0))), '15/08/2026 23:59');
eq('chuỗi dd/MM/yyyy → cuối ngày', f(_docNgay('15/08/2026')), '15/08/2026 23:59');
eq('chuỗi dd/MM/yyyy HH:mm', f(_docNgay('15/08/2026 09:30')), '15/08/2026 09:30');
eq('chuỗi dùng 9h30', f(_docNgay('15/08/2026 9h30')), '15/08/2026 09:30');
eq('chuỗi yyyy-MM-dd', f(_docNgay('2026-08-15')), '15/08/2026 23:59');
eq('chuỗi yyyy-MM-dd HH:mm', f(_docNgay('2026-08-15 14:00')), '15/08/2026 14:00');
eq('ô trống → null', f(_docNgay('')), 'null');
eq('rác → null', f(_docNgay('chưa biết')), 'null');

console.log('\n_docSo — số ngày nhắc trước');
eq('"3" → 3', _docSo('3'), 3);
eq('3 → 3', _docSo(3), 3);
eq('0 → 0 (nhắc trong ngày)', _docSo(0), 0);
eq('trống → null (không nhắc)', _docSo(''), null);
eq('null → null', _docSo(null), null);
eq('âm → null', _docSo(-2), null);
eq('3.7 → 3', _docSo(3.7), 3);

console.log('\n_thoiDiemNhac — mốc bắn');
const han = new Date(2026, 7, 15, 23, 59);
eq('hạn 15/08 23:59, trước 3 ngày → 12/08 08:00', f(_thoiDiemNhac(han, 3)), '12/08/2026 08:00');
eq('trước 1 ngày → 14/08 08:00', f(_thoiDiemNhac(han, 1)), '14/08/2026 08:00');
eq('trước 0 ngày → 15/08 08:00', f(_thoiDiemNhac(han, 0)), '15/08/2026 08:00');
eq('lùi qua đầu tháng → 31/07 08:00', f(_thoiDiemNhac(han, 15)), '31/07/2026 08:00');

console.log('\nnenGui — quyết định gửi');
eq('trước mốc → không gửi', nenGui(new Date(2026,7,12,7,0), han, 3, ''), false);
eq('đúng mốc 08:00 → gửi', nenGui(new Date(2026,7,12,8,0), han, 3, ''), true);
eq('sau mốc, trong hạn → gửi', nenGui(new Date(2026,7,13,10,0), han, 3, ''), true);
eq('đã gửi rồi → không gửi lại', nenGui(new Date(2026,7,13,10,0), han, 3, '12/08 08:01'), false);
eq('quá hạn → không gửi (để phần quá hạn lo)', nenGui(new Date(2026,7,16,9,0), han, 3, ''), false);
eq('để trống số ngày → không gửi', nenGui(new Date(2026,7,13,10,0), han, '', ''), false);
eq('thêm việc muộn, mốc đã qua → gửi ngay 1 lần', nenGui(new Date(2026,7,14,10,0), han, 3, ''), true);

console.log('\n_chuCot — chỉ số cột');
eq('1 → A', _chuCot(1), 'A');
eq('2 → B', _chuCot(2), 'B');
eq('7 → G', _chuCot(7), 'G');
eq('10 → J', _chuCot(10), 'J');
eq('26 → Z', _chuCot(26), 'Z');
eq('27 → AA', _chuCot(27), 'AA');

console.log(`\n${'─'.repeat(40)}\nĐạt: ${pass}   Hỏng: ${fail}\n`);
process.exit(fail ? 1 : 0);
