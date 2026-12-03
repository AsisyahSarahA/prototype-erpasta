/* ==========================================================================
   ASTA HR — Prototype logic (mengikuti HR_PRD.md)
   Modul: Absensi & Workload, Rekrutmen, PKL, Payroll, Karyawan, Pengaturan
   ========================================================================== */
(() => {
'use strict';

/* ---------------- Helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DEBUG = new URLSearchParams(location.search).has('debug');
window.addEventListener('error', e => {
  console.error(e.error || e.message);
  if (!DEBUG) return; // jangan tampilkan stack trace ke user biasa
  const div = document.createElement('div');
  div.style = 'position:fixed; top:0; left:0; z-index:9999; background:#7F1D1D; color:#fff; padding:10px; font-size:13px; white-space:pre-wrap;';
  div.innerText = (e.error && e.error.stack) || e.message || 'Unknown error';
  document.body.appendChild(div);
});
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const downloadCsv = (filename, rows) => {
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
const sl = s => String(s).replace(/\W+/g, '_');
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const DEMO_TODAY = new Date(2026, 11, 3); // 3 Desember 2026 — ubah di satu tempat
const TODAY = new Date(DEMO_TODAY); TODAY.setHours(0, 0, 0, 0);
const demoNow = () => { const n = new Date(); n.setFullYear(DEMO_TODAY.getFullYear(), DEMO_TODAY.getMonth(), DEMO_TODAY.getDate()); return n; };
const dOff = n => iso(addDays(TODAY, n));
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const fmtD = s => { const d = parse(s); return `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const fmtM = s => { const d = parse(s); return `${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const initials = n => n.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
const COLORS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `var(--av-${i})`); // token di hr.css :root
const colorOf = n => COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const av = (n, sm) => `<span class="av ${sm ? 'sm' : ''}" style="background:${colorOf(n)}">${initials(n)}</span>`;
const person = (n, sub) => `<div class="person">${av(n)}<div><div class="fw-500">${esc(n)}</div>${sub ? `<div class="caption">${esc(sub)}</div>` : ''}</div></div>`;
const LZ = {
  Hadir: 'success', 'Hadir Onsite': 'success', 'Hadir WFH': 'info', Approved: 'success', Available: 'success', Aktif: 'success', Paid: 'success', Hired: 'success', Published: 'success', Selesai: 'primary', Diterima: 'success',
  Pending: 'warning', Menunggu: 'warning', Review: 'warning', Draft: 'neutral', 'Belum Submit Progres': 'warning', Terbatas: 'warning', Tinjau: 'warning',
  Rejected: 'danger', Ditolak: 'danger', Full: 'danger', 'Kuota Penuh': 'danger', 'Tanpa Keterangan': 'danger', Closed: 'neutral', Anomali: 'danger',
  Disetujui: 'success', Diajukan: 'warning', Revisi: 'info', 'Belum Diajukan': 'neutral'
};
const lz = (t, c) => `<span class="lz lz-${c || LZ[t] || 'neutral'}">${esc(t)}</span>`;
const nowTime = () => { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; };

/* ---------------- State & seed data ---------------- */
const S = {
  role: 'hr',
  settings: {
    nightThreshold: '22:00', wfhRadius: 200, quotaMax: 5, evalThreshold: 80, logbookMin: 70, autoReject: true, claimMode: 'approval', compensation: 'carryover',
    incentiveRate: 75000, incentiveMax: 8, officeIp: '203.0.113.42', bssid: 'A4:5E:60:C1:9B:2F', ssid: 'Asta', pkgRule: 'global',
    officeLat: -6.2001, officeLng: 106.8167, signer: 'Rina Anggraini, HR Manager', letterNo: 23, certNo: 14,
    bpjsKes: 1, bpjsTk: 2, pph21: 5, pphFreelance: 2.5
  },
  attendance: null, // record hari ini untuk currentUser (mirror dari ATTENDANCE)
  consent: false
};
// Presensi disimpan per user_id, bukan satu variabel global.
const ATTENDANCE = {};
const STORE_KEY = 'asta.hr.demo.v1';
function persistDemo() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 1, role: S.role, attendance: ATTENDANCE, logs: LOGS.slice(0, 60), night: NIGHT.map(n => ({ id: n.id, status: n.status })),
      settings: S.settings, consent: S.consent, payrun: PAYRUN.map(r => ({ id: r.id, status: r.status, history: r.history, lines: r.lines })), leaves: LEAVES,
      apps: APP, hires: EMP.filter(e => e.from_app), logbook: LOGBOOK, notifRead: S.notifRead || {}
    }));
    syncLeaveFeed(); syncEmployeeFeed();
  } catch (e) { console.warn('persistDemo', e); }
}
function restoreDemo() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!d) return;
    if (d.role && DEMO_USERS[d.role]) S.role = d.role;
    Object.assign(ATTENDANCE, d.attendance || {});
    if (Array.isArray(d.logs) && d.logs.length) LOGS.splice(0, LOGS.length, ...d.logs);
    (d.night || []).forEach(n => { const t = NIGHT.find(x => x.id === n.id); if (t) t.status = n.status; });
    if (d.settings) Object.assign(S.settings, d.settings);
    if (typeof d.consent === 'boolean') S.consent = d.consent;
    (d.payrun || []).forEach(r => { const t = PAYRUN.find(x => x.id === r.id); if (!t || t.frozen) return; t.status = r.status; if (Array.isArray(r.history)) t.history = r.history; if (Array.isArray(r.lines)) t.lines = r.lines; });
    if (Array.isArray(d.leaves) && d.leaves.length) LEAVES.splice(0, LEAVES.length, ...d.leaves);
    if (Array.isArray(d.apps) && d.apps.length) APP.splice(0, APP.length, ...d.apps);
    if (d.notifRead) S.notifRead = d.notifRead;
    if (Array.isArray(d.logbook) && d.logbook.length) LOGBOOK.splice(0, LOGBOOK.length, ...d.logbook);
    (d.hires || []).forEach(e => { if (!EMP.some(x => x.employee_id === e.employee_id)) EMP.push(employeeIdentity(e)); });
  } catch (e) { console.warn('restoreDemo', e); }
}
const syncAttendance = () => { S.attendance = ATTENDANCE[currentUser().user_id] || null; };
const applyAttendanceToTeam = () => {
  Object.entries(ATTENDANCE).forEach(([uid, a]) => {
    const u = Object.values(DEMO_USERS).find(x => x.user_id === uid);
    const row = u && TEAM_TODAY.find(t => t.nama === u.nama);
    if (row && a) { row.status = a.mode; row.load = Math.max(row.load, 1); }
  });
};

const EMP = [
  { id: 1, nama: 'Rina Anggraini', email: 'rina@astacode.id', tipe: 'Tetap', tim: 'People Ops', jabatan: 'HR Manager', atasan: 'CEO', gaji: 14000000, tunj: 2500000, rate: 0, status: 'Aktif', masuk: '2021-02-01' },
  { id: 2, nama: 'Bagas Prakoso', email: 'bagas@astacode.id', tipe: 'Tetap', tim: 'Engineering', jabatan: 'Tech Lead', atasan: 'CTO', gaji: 18000000, tunj: 3000000, rate: 0, status: 'Aktif', masuk: '2020-06-15' },
  { id: 3, nama: 'Dewi Lestari', email: 'dewi@astacode.id', tipe: 'Tetap', tim: 'Engineering', jabatan: 'Frontend Developer', atasan: 'Bagas Prakoso', gaji: 11000000, tunj: 1500000, rate: 0, status: 'Aktif', masuk: '2022-03-07' },
  { id: 4, nama: 'Fajar Nugroho', email: 'fajar@astacode.id', tipe: 'Tetap', tim: 'Engineering', jabatan: 'Backend Developer', atasan: 'Bagas Prakoso', gaji: 12000000, tunj: 1500000, rate: 0, status: 'Aktif', masuk: '2022-08-22' },
  { id: 5, nama: 'Citra Maharani', email: 'citra@astacode.id', tipe: 'Tetap', tim: 'Design', jabatan: 'UI/UX Designer', atasan: 'Bagas Prakoso', gaji: 10500000, tunj: 1200000, rate: 0, status: 'Aktif', masuk: '2023-01-09' },
  { id: 6, nama: 'Galih Pratama', email: 'galih@astacode.id', tipe: 'Tetap', tim: 'QA', jabatan: 'QA Engineer', atasan: 'Bagas Prakoso', gaji: 9500000, tunj: 1000000, rate: 0, status: 'Aktif', masuk: '2023-05-02' },
  { id: 7, nama: 'Hana Putri', email: 'hana@gmail.com', tipe: 'Freelance', tim: 'Engineering', jabatan: 'Mobile Developer', atasan: 'Bagas Prakoso', gaji: 0, tunj: 0, rate: 95000, status: 'Aktif', masuk: '2024-02-01' },
  { id: 8, nama: 'Indra Wijaya', email: 'indra@gmail.com', tipe: 'Freelance', tim: 'Design', jabatan: 'Illustrator', atasan: 'Citra Maharani', gaji: 0, tunj: 0, rate: 80000, status: 'Aktif', masuk: '2024-07-15' },
  { id: 9, nama: 'Nadin', email: 'nadin@smkn1.sch.id', tipe: 'PKL', tim: 'Engineering', jabatan: 'Peserta PKL', atasan: 'Fajar Nugroho', gaji: 0, tunj: 0, rate: 0, status: 'Aktif', masuk: dOff(-85) },
  { id: 10, nama: 'Laila Zahra', email: 'laila@ui.ac.id', tipe: 'PKL', tim: 'Design', jabatan: 'Peserta PKL', atasan: 'Citra Maharani', gaji: 0, tunj: 0, rate: 0, status: 'Aktif', masuk: dOff(-45) }
];
const employeeIdentity = e => {
  e.employee_id ||= `EMP-${String(e.id).padStart(3, '0')}`;
  e.user_id ||= `USR-${String(e.id).padStart(3, '0')}`;
  e.person_id ||= `PER-${String(e.id).padStart(3, '0')}`;
  e.availability ||= e.status === 'Aktif' ? 'AVAILABLE' : 'INACTIVE';
  e.capacity_weekly_hours ||= e.tipe === 'PKL' ? 0 : 40;
  e.skills ||= [];
  return e;
};
EMP.forEach(employeeIdentity);
const personId = (prefix, id) => `PER-${prefix}-${String(id).padStart(3, '0')}`;
const PM_EMPLOYEE_FEED = () => EMP.filter(e => e.status === 'Aktif' && e.tipe !== 'PKL').map(e => ({ employee_id: e.employee_id, user_id: e.user_id, nama: e.nama, role: e.jabatan, skills: e.skills, availability: e.availability, capacity_weekly_hours: e.capacity_weekly_hours }));
const PM_PROJECT_MEMBERS = [
  { project_id: 'PRJ-MOB-01', employee_id: 'EMP-007', user_id: 'USR-007', role: 'Mobile Developer', access_level: 'member' },
  { project_id: 'PRJ-DSG-01', employee_id: 'EMP-008', user_id: 'USR-008', role: 'Illustrator', access_level: 'member' },
  { project_id: 'PRJ-ERP-01', employee_id: 'EMP-002', user_id: 'USR-002', role: 'Tech Lead', access_level: 'lead' },
  { project_id: 'PRJ-WEB-01', employee_id: 'EMP-002', user_id: 'USR-002', role: 'Reviewer', access_level: 'member' },
  { project_id: 'PRJ-WEB-01', employee_id: 'EMP-003', user_id: 'USR-003', role: 'Frontend Developer', access_level: 'member' },
  { project_id: 'PRJ-ERP-01', employee_id: 'EMP-004', user_id: 'USR-004', role: 'Backend Developer', access_level: 'member' },
  { project_id: 'PRJ-WEB-01', employee_id: 'EMP-005', user_id: 'USR-005', role: 'UI/UX Designer', access_level: 'member' },
  { project_id: 'PRJ-ERP-01', employee_id: 'EMP-006', user_id: 'USR-006', role: 'QA Engineer', access_level: 'member' }
];
const PM_PROJECT_NAMES = { 'PRJ-ERP-01': 'Astacode ERP', 'PRJ-WEB-01': 'Website Klien Retail', 'PRJ-MOB-01': 'Aplikasi Mobile Kasir', 'PRJ-DSG-01': 'Aset Desain Kampanye' };

// Employee 360 (HR-100 3.2): kontrak, skills, aset. Seed prototype; backend = employee_contracts/assets.
const EMP_360 = {
  1: { skills: ['HR Operations', 'Payroll', 'Rekrutmen'], kontrak: { jenis: 'PKWTT', mulai: '2021-02-01', selesai: null, probation_end: '2021-05-01' }, aset: ['Laptop LAP-001', 'Kartu akses ACC-001'] },
  2: { skills: ['Laravel 11', 'Arsitektur sistem', 'Code review'], kontrak: { jenis: 'PKWTT', mulai: '2020-06-15', selesai: null, probation_end: '2020-09-15' }, aset: ['Laptop LAP-002', 'Monitor MON-004', 'Kartu akses ACC-002'] },
  3: { skills: ['React', 'Tailwind CSS', 'Chart.js'], kontrak: { jenis: 'PKWT', mulai: '2025-03-07', selesai: '2026-12-31', probation_end: null }, aset: ['Laptop LAP-007', 'Kartu akses ACC-003'] },
  4: { skills: ['Laravel 11', 'PostgreSQL', 'REST API'], kontrak: { jenis: 'PKWT', mulai: '2025-08-22', selesai: '2027-01-25', probation_end: null }, aset: ['Laptop LAP-009', 'Kartu akses ACC-004'] },
  5: { skills: ['Figma', 'Design system', 'User research'], kontrak: { jenis: 'PKWTT', mulai: '2023-01-09', selesai: null, probation_end: '2023-04-09' }, aset: ['MacBook MAC-002', 'Tablet TAB-001'] },
  6: { skills: ['Playwright', 'K6', 'Test plan'], kontrak: { jenis: 'PKWT', mulai: '2026-05-02', selesai: '2027-05-01', probation_end: null }, aset: ['Laptop LAP-011'] },
  7: { skills: ['Flutter', 'Kotlin'], kontrak: { jenis: 'Freelance', mulai: '2024-02-01', selesai: '2027-01-31', probation_end: null }, aset: [] },
  8: { skills: ['Ilustrasi', 'Motion'], kontrak: { jenis: 'Freelance', mulai: '2024-07-15', selesai: '2027-06-30', probation_end: null }, aset: [] }
};
EMP.forEach(e => { const x = EMP_360[e.id]; if (x && !e.skills.length) e.skills = [...x.skills]; });

// Klaim Workload Malam (ABS-07 s/d ABS-09). Data ini dipakai bersama oleh
// halaman Workload Malam dan kalkulasi insentif payroll.
const NIGHT = [
  { id: 1, nama: 'Dewi Lestari', tgl: dOff(-1), waktu: '22:45', alasan: 'Hotfix bug login SSO klien', jam: 2, tipe: 'Insentif', status: 'Approved' },
  { id: 2, nama: 'Fajar Nugroho', tgl: dOff(-2), waktu: '23:15', alasan: 'Penyelesaian sinkronisasi data SDM', jam: 1.5, tipe: 'Carryover', status: 'Approved' },
  { id: 3, nama: 'Bagas Prakoso', tgl: dOff(0), waktu: '22:10', alasan: 'Review arsitektur SSO sebelum rilis', jam: 1, tipe: 'Carryover', status: 'Pending' }
];

// Kontrak PM → HR (HR-100 5.5): PM = master time log. HR membaca feed `asta.pm.timelog.feed`
// (diterbitkan MP/vanilla/src/state/store.js); bila PM belum pernah dibuka, dipakai seed cadangan
// yang IDENTIK dengan INITIAL_TIME_LOGS di MP/vanilla/src/data/mockData.js. Hanya log Approved yang dihitung.
const PM_TIMELOG_FEED_KEY = 'asta.pm.timelog.feed';
const PM_TIME_LOGS_SEED = [
  { time_log_id: 'TL-2026-10-001', employee_id: 'EMP-004', user_id: 'user-dev-3', project_id: 'proj-perpustakaan', task_id: 'task-lib-102', duration_hours: 6.5, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-002', employee_id: 'EMP-003', user_id: 'user-dev-2', project_id: 'proj-perpustakaan', task_id: 'task-lib-103', duration_hours: 4, approval_status: 'Draft' },
  { time_log_id: 'TL-2026-10-003', employee_id: 'EMP-003', user_id: 'user-dev-2', project_id: 'PRJ-WEB-01', task_id: 'ASTA-212', duration_hours: 7.5, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-004', employee_id: 'EMP-004', user_id: 'user-dev-3', project_id: 'PRJ-ERP-01', task_id: 'ASTA-219', duration_hours: 8, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-005', employee_id: 'EMP-005', user_id: 'user-qa', project_id: 'PRJ-CRM-01', task_id: 'ASTA-205', duration_hours: 6, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-006', employee_id: 'EMP-006', user_id: null, project_id: 'PRJ-ERP-01', task_id: 'ASTA-221', duration_hours: 8, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-007', employee_id: 'EMP-007', user_id: null, project_id: 'PRJ-MOB-01', task_id: 'TASK-MOB-API', duration_hours: 96, approval_status: 'Approved' },
  { time_log_id: 'TL-2026-10-008', employee_id: 'EMP-008', user_id: null, project_id: 'PRJ-DSG-01', task_id: 'TASK-DSG-ASSET', duration_hours: 64, approval_status: 'Approved' }
];
const readPmTimeLogs = () => { try { const f = JSON.parse(localStorage.getItem(PM_TIMELOG_FEED_KEY) || 'null'); return f && Array.isArray(f.time_logs) ? f : null; } catch (_) { return null; } };
let PM_TIME_SOURCE = 'seed';
const PM_TIME_LOGS = [];
function loadPmTimeLogs() { const f = readPmTimeLogs(); PM_TIME_LOGS.splice(0, PM_TIME_LOGS.length, ...(f ? f.time_logs : PM_TIME_LOGS_SEED)); PM_TIME_SOURCE = f ? 'feed' : 'seed'; }
loadPmTimeLogs();
const approvedPmHours = employeeId => PM_TIME_LOGS.filter(l => l.employee_id === employeeId && l.approval_status === 'Approved').reduce((sum, l) => sum + l.duration_hours, 0);
const absenceDays = { 3: 0, 4: 1, 5: 0, 6: 2 };

const LOGS = [
  { id: 1, tgl: dOff(-1), nama: 'Dewi Lestari', mode: 'Hadir WFH', ringkasan: 'Slicing halaman dashboard + integrasi chart', task: 'ASTA-212', task_id: 'ASTA-212', project_id: 'PRJ-WEB-01', commit: 'github.com/asta/web/pull/88', pull_request_id: 'PR-88', time_log_id: 'TL-2026-10-003', source: 'PM/Git', jam: 7.5 },
  { id: 2, tgl: dOff(-1), nama: 'Fajar Nugroho', mode: 'Hadir Onsite', ringkasan: 'Optimasi query laporan payroll', task: 'ASTA-219', task_id: 'ASTA-219', project_id: 'PRJ-ERP-01', commit: 'github.com/asta/api/commit/a91f3', pull_request_id: null, time_log_id: 'TL-2026-10-004', source: 'PM/Git', jam: 8 },
  { id: 3, tgl: dOff(-2), nama: 'Citra Maharani', mode: 'Hadir Onsite', ringkasan: 'Revisi desain onboarding klien', task: 'ASTA-205', task_id: 'ASTA-205', project_id: 'PRJ-CRM-01', commit: '', pull_request_id: null, time_log_id: 'TL-2026-10-005', source: 'PM', jam: 6 },
  { id: 4, tgl: dOff(-1), nama: 'Galih Pratama', mode: 'Hadir WFH', ringkasan: 'Regression test rilis 2.4', task: 'ASTA-221', task_id: 'ASTA-221', project_id: 'PRJ-ERP-01', commit: '', pull_request_id: null, time_log_id: 'TL-2026-10-006', source: 'PM', jam: 8 }
];

let TEAM_TODAY = EMP.filter(e => e.tipe !== 'PKL').map((e, i) => ({
  nama: e.nama, tim: e.tim, tipe: e.tipe,
  status: ['Hadir Onsite', 'Hadir WFH', 'Hadir Onsite', 'Hadir WFH', 'Belum Submit Progres', 'Hadir WFH', 'Tanpa Keterangan', 'Hadir Onsite'][i % 8],
  load: [6, 8, 5, 9, 4, 7, 0, 6][i % 8], cap: 8,
  task: ['ASTA-230 Sprint planning', 'ASTA-212 Dashboard UI', 'ASTA-219 Query optimasi', 'ASTA-225 Auth SSO', 'ASTA-205 Revisi desain', 'ASTA-221 Regression', '—', 'ASTA-231 Mobile build'][i % 8]
}));

const JOBS = [
  {
    id: 1, judul: 'Senior Backend Engineer', tim: 'Engineering', level: 'Senior', lokasi: 'Hybrid — Jakarta',
    skills: [
      { name: 'Node.js', level: 'Senior' },
      { name: 'PostgreSQL', level: 'Senior' },
      { name: 'AWS Cloud', level: 'Mid' },
      { name: 'Docker / K8s', level: 'Mid' }
    ],
    skill: 'Node.js (Senior), PostgreSQL (Senior), AWS Cloud (Mid), Docker / K8s (Mid)',
    status: 'Published', deskripsi: 'Merancang dan memelihara API untuk produk klien enterprise dengan skalabilitas tinggi.'
  },
  {
    id: 2, judul: 'UI/UX Designer', tim: 'Design', level: 'Mid', lokasi: 'WFH',
    skills: [
      { name: 'Figma', level: 'Senior' },
      { name: 'Design System', level: 'Mid' },
      { name: 'User Research', level: 'Mid' },
      { name: 'Prototyping', level: 'Junior' }
    ],
    skill: 'Figma (Senior), Design System (Mid), User Research (Mid), Prototyping (Junior)',
    status: 'Published', deskripsi: 'Membangun antarmuka dan pengalaman produk yang konsisten, modern, dan intuitif.'
  },
  {
    id: 3, judul: 'QA Automation Engineer', tim: 'QA', level: 'Mid', lokasi: 'Hybrid — Jakarta',
    skills: [
      { name: 'Cypress', level: 'Mid' },
      { name: 'Playwright', level: 'Mid' },
      { name: 'API Testing (Postman)', level: 'Senior' }
    ],
    skill: 'Cypress (Mid), Playwright (Mid), API Testing (Senior)',
    status: 'Draft', deskripsi: 'Mengotomasi pengujian regresi end-to-end dan integrasi API lintas platform.'
  },
  {
    id: 4, judul: 'Project Manager', tim: 'PMO', level: 'Senior', lokasi: 'Onsite',
    skills: [
      { name: 'Agile & Scrum', level: 'Senior' },
      { name: 'Jira Software', level: 'Senior' },
      { name: 'Stakeholder Management', level: 'Senior' }
    ],
    skill: 'Agile & Scrum (Senior), Jira Software (Senior), Stakeholder Management (Senior)',
    status: 'Closed', deskripsi: 'Memimpin delivery sprint software dan mengkoordinasikan komunikasi klien enterprise.'
  }
];
const STAGES = ['Applied', 'Screening', 'Interview', 'Technical Test', 'Offering', 'Hired', 'Rejected'];
const APP = [
  { id: 1, nama: 'Ahmad Fauzi', job: 1, stage: 'Applied', skor: 0, email: 'ahmad.f@mail.com', hp: '0812-1111-2201', edu: 'S1 Informatika — ITB', exp: '5 th Backend', skill: 'Node.js, Go, PostgreSQL' },
  { id: 2, nama: 'Bella Kusuma', job: 2, stage: 'Screening', skor: 3.5, email: 'bella.k@mail.com', hp: '0813-2222-3302', edu: 'S1 DKV — Binus', exp: '3 th UI/UX', skill: 'Figma, Prototyping' },
  { id: 3, nama: 'Chandra Wibowo', job: 1, stage: 'Interview', skor: 4.2, email: 'chandra.w@mail.com', hp: '0857-3333-4403', edu: 'S1 Ilkom — UGM', exp: '6 th Backend', skill: 'Java, Node.js, AWS' },
  { id: 4, nama: 'Dian Permata', job: 2, stage: 'Technical Test', skor: 4.5, email: 'dian.p@mail.com', hp: '0821-4444-5504', edu: 'S1 DKV — ITS', exp: '4 th UI/UX', skill: 'Figma, Design System' },
  { id: 5, nama: 'Eko Saputra', job: 1, stage: 'Offering', skor: 4.8, email: 'eko.s@mail.com', hp: '0878-5555-6605', edu: 'S1 TI — UI', exp: '7 th Backend', skill: 'Node.js, K8s, PostgreSQL' },
  { id: 6, nama: 'Farah Nabila', job: 2, stage: 'Applied', skor: 0, email: 'farah.n@mail.com', hp: '0812-6666-7706', edu: 'D4 Multimedia — PENS', exp: '2 th Designer', skill: 'Figma, Illustration' },
  { id: 7, nama: 'Gilang Ramadhan', job: 1, stage: 'Rejected', skor: 2.1, email: 'gilang.r@mail.com', hp: '0819-7777-8807', edu: 'S1 SI — Telkom', exp: '1 th Backend', skill: 'PHP, MySQL' }
];

const PKL = [
  { id: 1, person_id: 'PER-009', employee_id: 'EMP-009', user_id: 'USR-009', nama: 'Nadin', instansi: 'SMKN 1 Jakarta', jurusan: 'RPL', mulai: dOff(-85), selesai: dOff(5), status: 'Aktif', divisi: 'Engineering', pembimbing: 'Fajar Nugroho', nomor: '001/ASTA-HR/PKL/2026', kontak: 'nadin@smkn1.sch.id', mulaiLog: 24, score: 86 },
  { id: 2, nama: 'Laila Zahra', instansi: 'Universitas Indonesia', jurusan: 'Desain Komunikasi Visual', mulai: dOff(-85), selesai: dOff(5), status: 'Aktif', divisi: 'Design', pembimbing: 'Citra Maharani', nomor: '002/ASTA-HR/PKL/2026', kontak: 'laila@ui.ac.id', mulaiLog: 31 },
  { id: 3, nama: 'Mario Gunawan', instansi: 'SMK Telkom Bandung', jurusan: 'TKJ', mulai: dOff(-80), selesai: dOff(10), status: 'Aktif', divisi: 'Engineering', pembimbing: 'Bagas Prakoso', nomor: '003/ASTA-HR/PKL/2026', kontak: 'mario@smktelkom.sch.id', mulaiLog: 8 },
  { id: 4, nama: 'Nadia Rahma', instansi: 'Politeknik Negeri Jakarta', jurusan: 'Teknik Informatika', mulai: dOff(-5), selesai: dOff(85), status: 'Aktif', divisi: 'Engineering', pembimbing: 'Dewi Lestari', nomor: '004/ASTA-HR/PKL/2026', kontak: 'nadia@pnj.ac.id', mulaiLog: 4 },
  { id: 5, nama: 'Omar Hakim', instansi: 'SMKN 4 Bandung', jurusan: 'RPL', mulai: dOff(-3), selesai: dOff(87), status: 'Aktif', divisi: 'Engineering', pembimbing: 'Fajar Nugroho', nomor: '005/ASTA-HR/PKL/2026', kontak: 'omar@smkn4.sch.id', mulaiLog: 2 },
  { id: 6, nama: 'Putra Mahendra', instansi: 'Universitas Gunadarma', jurusan: 'Sistem Informasi', mulai: dOff(20), selesai: dOff(110), status: 'Menunggu', divisi: '', pembimbing: '', nomor: '', kontak: 'putra@gunadarma.ac.id' },
  { id: 7, nama: 'Qonita Aulia', instansi: 'SMK Negeri 2 Depok', jurusan: 'Multimedia', mulai: dOff(10), selesai: dOff(70), status: 'Menunggu', divisi: '', pembimbing: '', nomor: '', kontak: 'qonita@smkn2.sch.id' },
  { id: 8, nama: 'Raka Aditya', instansi: 'Universitas Brawijaya', jurusan: 'Teknik Informatika', mulai: dOff(-200), selesai: dOff(-110), status: 'Selesai', divisi: 'Engineering', pembimbing: 'Bagas Prakoso', nomor: '098/ASTA-HR/PKL/2026', kontak: 'raka@ub.ac.id', score: 86 },
  { id: 9, nama: 'Fikri Pratama', instansi: 'SMKN 1 Jakarta', jurusan: 'RPL', mulai: dOff(-80), selesai: dOff(-1), status: 'Selesai', divisi: 'Engineering', pembimbing: 'Fajar Nugroho', nomor: '006/ASTA-HR/PKL/2026', kontak: 'fikri@smkn1.sch.id', mulaiLog: 15 },
  { id: 10, nama: 'Rizky Ramadhan', instansi: 'SMK Telkom Bandung', jurusan: 'TKJ', mulai: dOff(-75), selesai: dOff(-1), status: 'Selesai', divisi: 'Engineering', pembimbing: 'Bagas Prakoso', nomor: '007/ASTA-HR/PKL/2026', kontak: 'rizky@smktelkom.sch.id', mulaiLog: 12 }
];
APP.forEach(a => { a.person_id ||= personId('APP', a.id); });
// Rekrutmen (HR-100 3.4): sumber, CV, riwayat stage, interview, scorecard, catatan, offer.
const APP_SOURCES = ['Career page', 'LinkedIn', 'Referral', 'Job fair', 'Lainnya'];
const INTERVIEW_MODES = ['Online', 'Onsite', 'Telepon'];
const appTs = (days, h = 10) => { const d = addDays(TODAY, days); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const SEED_INTERVIEWS = {
  3: [{ id: 1, tgl: dOff(2), jam: '10:00', interviewer: 'Bagas Prakoso', mode: 'Online', link: 'https://meet.example.com/asta-chandra', status: 'Terjadwal' }],
  4: [{ id: 1, tgl: dOff(-7), jam: '14:00', interviewer: 'Citra Maharani', mode: 'Onsite', link: '', status: 'Selesai' }],
  5: [{ id: 1, tgl: dOff(-12), jam: '09:30', interviewer: 'Bagas Prakoso', mode: 'Online', link: 'https://meet.example.com/asta-eko', status: 'Selesai' },
      { id: 2, tgl: dOff(-6), jam: '13:00', interviewer: 'Fajar Nugroho', mode: 'Onsite', link: '', status: 'Selesai' }]
};
APP.forEach((a, i) => {
  a.sumber ||= APP_SOURCES[i % 4];
  a.cv ||= `CV_${sl(a.nama)}.pdf`;
  a.applied_at ||= dOff(-21 + i);
  a.history ||= (a.stage === 'Rejected' ? ['Applied', 'Screening', 'Rejected'] : STAGES.slice(0, STAGES.indexOf(a.stage) + 1))
    .map((to, k, p) => ({ from: k ? p[k - 1] : null, to, by: k ? 'Rina Anggraini' : a.sumber, at: appTs(-21 + i + k * 3) }));
  a.interviews ||= SEED_INTERVIEWS[a.id] || [];
  a.scores ||= a.skor ? { teknis: a.skor, komunikasi: a.skor, kultur: a.skor, rekomendasi: a.skor >= 4 ? 'Lanjut' : a.skor >= 3 ? 'Tahan' : 'Tolak', by: 'Bagas Prakoso', at: appTs(-5) } : null;
  a.notes ||= a.id === 5 ? [{ by: 'Bagas Prakoso', at: appTs(-6, 15), text: 'Kuat di arsitektur microservice; ekspektasi gaji sesuai band Senior.' }] : [];
  a.offer ||= null;
});
PKL.forEach(p => { p.person_id ||= personId('PKL', p.id); });

/* ---------------- Identitas demo (satu sumber) ----------------
   Topbar, profil, audit, presensi, daily log, dan event memakai objek ini.
   Selector peran di topbar hanya simulasi; otorisasi nyata ada di backend. */
const DEMO_USERS = {
  hr: { employee_id: 'EMP-001', user_id: 'USR-001', nama: 'Rina Anggraini', jabatan: 'HR Manager', roleLabel: 'HR Admin', email: 'rina@astacode.id', avatar: 'RA', tim: 'People Ops' },
  manager: { employee_id: 'EMP-002', user_id: 'USR-002', nama: 'Bagas Prakoso', jabatan: 'Tech Lead', roleLabel: 'Manajer / Team Lead', email: 'bagas@astacode.id', avatar: 'BP', tim: 'Engineering' },
  pembimbing: { employee_id: 'EMP-002', user_id: 'USR-002', nama: 'Bagas Prakoso', jabatan: 'Tech Lead', roleLabel: 'Pembimbing PKL', email: 'bagas@astacode.id', avatar: 'BP', tim: 'Engineering' },
  employee: { employee_id: 'EMP-003', user_id: 'USR-003', nama: 'Dewi Lestari', jabatan: 'Frontend Developer', roleLabel: 'Karyawan Tetap', email: 'dewi@astacode.id', avatar: 'DL', tim: 'Engineering' },
  pkl: { employee_id: 'EMP-009', user_id: 'USR-009', nama: 'Nadin', jabatan: 'Peserta PKL', roleLabel: 'Peserta PKL', email: 'nadin@smkn1.sch.id', avatar: 'ND', tim: 'Engineering', pklId: 1 },
  finance: { employee_id: 'EMP-FIN', user_id: 'USR-FIN', nama: 'Sari Wulandari', jabatan: 'Finance Officer', roleLabel: 'Finance', email: 'finance@astacode.id', avatar: 'SW', tim: 'Finance' }
};
const currentUser = () => DEMO_USERS[S.role] || DEMO_USERS.hr;
const ME_PKL_ID = 1, ME_PEMB = 'Bagas Prakoso';
const ACTOR = Object.fromEntries(Object.entries(DEMO_USERS).map(([k, u]) => [k, u.nama]));
const USER_LABEL = Object.fromEntries(Object.entries(DEMO_USERS).map(([k, u]) => [k, [u.nama, u.roleLabel]]));

const CRITERIA = [
  { k: 'Code Quality', w: 25 }, { k: 'Teamwork', w: 20 }, { k: 'Punctuality', w: 15 },
  { k: 'Communication', w: 20 }, { k: 'Problem Solving', w: 20 }
];
const EVALS = {
  1: { 'Code Quality': 88, Teamwork: 85, Punctuality: 90, Communication: 80, 'Problem Solving': 85, _note: 'Sangat proaktif dan cepat beradaptasi dengan stack Vue/Node.js.' },
  8: { 'Code Quality': 85, Teamwork: 90, Punctuality: 82, Communication: 85, 'Problem Solving': 88, _note: 'Menyelesaikan seluruh modul tepat waktu dengan standar kode yang sangat rapi.' }
};
const CERTS = [{ no: 'CERT/ASTA/2026/013', placement: 8, nama: 'Raka Aditya', tampil: true, tgl: dOff(-100), token: 'a1b2c3' }];

/* ===== Cuti & Izin (v1 minimal) ===== */
const LEAVE_TYPES = { tahunan: 'Cuti Tahunan', sakit: 'Sakit', izin: 'Izin' };
const LEAVE_QUOTA = 12; // hari cuti tahunan per karyawan per tahun
let LEAVES = [
  { id: 'LV-2026-001', employee_id: 'EMP-002', nama: 'Bagas Prakoso', type: 'tahunan', start: '2026-12-03', end: '2026-12-03', reason: 'Keperluan keluarga', status: 'Disetujui', approver: 'Rina Anggraini', created: '2026-11-25' },
  { id: 'LV-2026-002', employee_id: 'EMP-003', nama: 'Dewi Lestari', type: 'tahunan', start: '2026-12-10', end: '2026-12-11', reason: 'Acara keluarga di luar kota', status: 'Disetujui', approver: 'Rina Anggraini', created: '2026-11-28' },
  { id: 'LV-2026-003', employee_id: 'EMP-004', nama: 'Fajar Nugroho', type: 'sakit', start: '2026-12-08', end: '2026-12-08', reason: 'Demam, surat dokter menyusul', status: 'Menunggu', approver: '', created: '2026-12-02' },
  { id: 'LV-2026-004', employee_id: 'EMP-005', nama: 'Citra Maharani', type: 'izin', start: '2026-12-15', end: '2026-12-15', reason: 'Mengurus dokumen kependudukan', status: 'Menunggu', approver: '', created: '2026-12-03' },
  { id: 'LV-2026-005', employee_id: 'EMP-006', nama: 'Putra Mahendra', type: 'tahunan', start: '2026-11-17', end: '2026-11-18', reason: 'Liburan tahunan', status: 'Disetujui', approver: 'Rina Anggraini', created: '2026-11-10' }
];
const leaveDays = l => Math.max(1, Math.round((new Date(l.end) - new Date(l.start)) / 86400000) + 1);
const leaveEmp = () => EMP.find(e => e.nama === currentUser().nama || e.email === currentUser().email);
const leaveUsed = (empId, year) => LEAVES.filter(l => l.employee_id === empId && l.type === 'tahunan' && l.status === 'Disetujui' && new Date(l.start).getFullYear() === year).reduce((a, l) => a + leaveDays(l), 0);
const leaveBalance = (empId, year = TODAY.getFullYear()) => Math.max(0, LEAVE_QUOTA - leaveUsed(empId, year));
const leaveOn = dateStr => LEAVES.filter(l => l.status === 'Disetujui' && l.start <= dateStr && l.end >= dateStr);
function syncLeaveFeed() {
  try {
    localStorage.setItem('asta.hr.leave.feed', JSON.stringify(LEAVES.filter(l => l.status === 'Disetujui').map(l => ({
      employee_id: l.employee_id, nama: l.nama, start_date: l.start, end_date: l.end, availability: 'Cuti'
    }))));
    INTEG_META.pm_leave = { at: new Date().toISOString() };
  } catch (e) { console.warn('syncLeaveFeed', e); }
}

// Evaluasi PKL berbasis pengajuan peserta (PKL-17 s/d PKL-22)
// status: Belum Diajukan (tidak ada entri) → Diajukan → Disetujui | Revisi
const sj = (a, b, c, d, e) => ({ 'Code Quality': a, Teamwork: b, Punctuality: c, Communication: d, 'Problem Solving': e });
const EVALREQ = {
  1: { status: 'Disetujui', diajukan: dOff(-9), disetujui: dOff(-7), oleh: 'Fajar Nugroho', revisi: 0, self: sj(90, 88, 90, 85, 88), refleksi: 'Saya belajar alur kerja Vue/Node.js dan mulai terbiasa dengan code review harian.', catatan: 'Sangat proaktif dan cepat beradaptasi dengan stack Vue/Node.js.' },
  8: { status: 'Disetujui', diajukan: dOff(-112), disetujui: dOff(-110), oleh: 'Bagas Prakoso', revisi: 0, self: sj(88, 90, 85, 85, 90), refleksi: 'Seluruh modul selesai tepat waktu; saya ingin memperdalam pengujian otomatis.', catatan: 'Menyelesaikan seluruh modul tepat waktu dengan standar kode yang sangat rapi.' },
  2: { status: 'Diajukan', diajukan: dOff(-1), revisi: 0, self: sj(82, 90, 85, 88, 80), refleksi: 'Saya merancang komponen design system dan terlibat langsung dalam riset pengguna bersama tim.' },
  3: { status: 'Diajukan', diajukan: dOff(0), revisi: 0, self: sj(80, 85, 90, 82, 78), refleksi: 'Saya mengerjakan setup jaringan dan monitoring server serta belajar menulis dokumentasi teknis.' },
  10: { status: 'Revisi', diajukan: dOff(-3), revisi: 1, self: sj(95, 95, 95, 95, 95), refleksi: 'Semua tugas saya selesai dengan baik.', catatan: 'Nilai diri terlalu seragam dan refleksi terlalu singkat. Mohon tulis contoh pekerjaan konkret lalu sesuaikan nilainya.' }
};
const evStatusOf = id => EVALREQ[id]?.status || 'Belum Diajukan';
// Logbook PKL (HR-100 3.5): progres peserta = hari logbook yang DISETUJUI pembimbing / hari kerja periode.
const workDays = (a, b) => { const out = []; for (let d = parse(a); iso(d) <= b; d = addDays(d, 1)) if (d.getDay() % 6) out.push(iso(d)); return out; };
const weekStart = s => { const d = parse(s); return iso(addDays(d, -((d.getDay() + 6) % 7))); };
const LOG_ACTS = {
  Engineering: ['Membuat endpoint REST untuk modul presensi dan menulis unit test-nya', 'Memperbaiki bug validasi form login lalu membuat pull request', 'Mempelajari struktur database proyek dan membuat ERD sederhana', 'Code review bersama pembimbing untuk fitur upload dokumen', 'Menulis dokumentasi API di README dan Postman collection', 'Refactor komponen tabel agar mendukung sorting dan paging'],
  Design: ['Membuat wireframe halaman onboarding di Figma', 'Riset pengguna: wawancara 3 karyawan tentang alur cuti', 'Menyusun komponen tombol dan input untuk design system', 'Revisi mockup dashboard sesuai masukan pembimbing', 'Membuat ilustrasi kosong (empty state) untuk modul HR', 'Prototype interaktif alur pengajuan PKL']
};
const LOGBOOK = [];
PKL.filter(p => ['Aktif', 'Selesai'].includes(p.status) && p.mulai < iso(TODAY) && p.id !== 5).forEach(p => {
  const days = workDays(p.mulai, p.selesai < iso(TODAY) ? p.selesai : dOff(-1)), acts = LOG_ACTS[p.divisi] || LOG_ACTS.Engineering;
  days.forEach((d, i) => {
    if ((i * 7 + p.id * 3) % 11 === 0) return; // hari tanpa logbook
    const left = days.length - i, active = p.status === 'Aktif';
    const status = active && left <= 2 ? 'Menunggu' : active && left === 4 ? 'Revisi' : 'Disetujui';
    LOGBOOK.push({
      id: `LB-${String(LOGBOOK.length + 1).padStart(4, '0')}`, pkl_id: p.id, tgl: d, aktivitas: acts[i % acts.length], jam: 6 + (i % 3), bukti: i % 4 === 0 ? `bukti-${d}.png` : '',
      status, komentar: status === 'Revisi' ? 'Tambahkan detail hasil kerja (link PR/file) dan kendala yang ditemui.' : '',
      reviewer: status === 'Menunggu' ? '' : p.pembimbing, reviewed_at: status === 'Menunggu' ? '' : d, created_at: d
    });
  });
});
const logsOf = id => LOGBOOK.filter(l => l.pkl_id === id);
const logStats = p => {
  const L = logsOf(p.id), total = workDays(p.mulai, p.selesai).length, approved = L.filter(l => l.status === 'Disetujui').length;
  return { total, approved, pending: L.filter(l => l.status === 'Menunggu').length, revisi: L.filter(l => l.status === 'Revisi').length,
    hours: L.filter(l => l.status === 'Disetujui').reduce((a, l) => a + l.jam, 0), thisWeek: L.filter(l => l.tgl >= weekStart(iso(TODAY))).length,
    pct: total ? Math.min(100, Math.round(approved / total * 100)) : 0 };
};
const canReviewLog = p => S.role === 'hr' || (S.role === 'pembimbing' && p.pembimbing === ME_PEMB);
const logScope = () => S.role === 'pkl' ? PKL.filter(p => p.id === ME_PKL_ID) : PKL.filter(p => ['Aktif', 'Selesai'].includes(p.status) && (S.role !== 'pembimbing' || p.pembimbing === ME_PEMB));
const logPending = () => LOGBOOK.filter(l => l.status === 'Menunggu' && canReviewLog(PKL.find(p => p.id === l.pkl_id) || {})).length;
const noLogThisWeek = () => logScope().filter(p => p.status === 'Aktif' && p.mulai <= iso(TODAY) && !logStats(p).thisWeek);
const periodPct = p => { const t = parse(p.selesai) - parse(p.mulai); return t > 0 ? Math.min(100, Math.max(0, Math.round((TODAY - parse(p.mulai)) / t * 100))) : 100; };
const progressOf = p => logStats(p).pct;
const weighted = sc => Math.round(CRITERIA.reduce((a, c) => a + (sc[c.k] ?? 75) * c.w / 100, 0));
const predOf = n => n >= 85 ? 'Sangat Baik (A)' : n >= 75 ? 'Baik (B)' : n >= 60 ? 'Cukup (C)' : 'Kurang (D)';
const predCls = n => n >= 75 ? 'success' : n >= 60 ? 'warning' : 'danger';
const evCanSubmit = p => !!p && p.status === 'Aktif' && progressOf(p) >= S.settings.evalThreshold && ['Belum Diajukan', 'Revisi'].includes(evStatusOf(p.id));
const canDecideEval = p => S.role === 'hr' || (S.role === 'pembimbing' && p.pembimbing === ME_PEMB);
const evPending = () => PKL.filter(p => EVALREQ[p.id]?.status === 'Diajukan' && canDecideEval(p)).length;

// Payroll run (HR-100 3.3). Status alur: Draft → Review (HR) → Approved → Paid (Finance).
// Bridge HR ⇄ Finance: localStorage `asta.hr.payroll.sync` (lihat HR_PRD §Payroll bridge).
const PAY_FLOW = ['Draft', 'Review', 'Approved', 'Paid'];
const PAY_BRIDGE_KEY = 'asta.hr.payroll.sync';
const PAY_DED_DEFAULT = { bpjsKes: 1, bpjsTk: 2, pph21: 5, pphFreelance: 2.5 };
const PAYRUN = [
  { id: 'PR-2026-11', periode: 'November 2026', status: 'Paid', frozen: true, lines: null, history: [
    { status: 'Review', actor: 'Rina Anggraini', module: 'HR', at: '2026-11-24T10:00:00+07:00' },
    { status: 'Approved', actor: 'Finance', module: 'Finance', at: '2026-11-26T14:00:00+07:00' },
    { status: 'Paid', actor: 'Finance', module: 'Finance', at: '2026-11-28T09:30:00+07:00' }] },
  { id: 'PR-2026-12', periode: 'Desember 2026', status: 'Draft', lines: null, history: [] }
];
const readPayBridge = () => { try { return JSON.parse(localStorage.getItem(PAY_BRIDGE_KEY) || '{}'); } catch (_) { return {}; } };
const payStatusOf = v => ({ DRAFT: 'Draft', REVIEW: 'Review', APPROVED: 'Approved', PAID: 'Paid' }[String(v || '').toUpperCase()] || null);
// Status dari Finance (bridge) menang atas penyimpanan demo HR.
function applyPayBridge() {
  const b = readPayBridge(), r = PAYRUN.find(x => x.id === b.payroll_run_id && !x.frozen);
  if (!r || !payStatusOf(b.status)) return false;
  const changed = r.status !== payStatusOf(b.status);
  r.status = payStatusOf(b.status);
  if (Array.isArray(b.history)) r.history = b.history;
  if (Array.isArray(b.lines) && r.status !== 'Draft') r.lines = b.lines;
  r.last_synced_at = b.last_synced_at; r.sync_status = b.sync_status;
  return changed;
}
const AUDIT = [
  { t: dOff(-1) + ' 16:20', actor: 'Rina Anggraini', aksi: 'Approve', entitas: 'Klaim malam #2', detail: 'Carryover 1.5 jam — Dewi Lestari' },
  { t: dOff(-2) + ' 10:05', actor: 'Rina Anggraini', aksi: 'Terbitkan', entitas: 'Sertifikat PKL', detail: 'CERT/ASTA/2026/013 — Raka Aditya' },
  { t: dOff(-3) + ' 09:12', actor: 'Super Admin', aksi: 'Ubah', entitas: 'Pengaturan', detail: 'Radius WFH default 200 m' },
  { t: dOff(-5) + ' 14:41', actor: 'Finance', aksi: 'Finalisasi', entitas: 'PR-2026-11', detail: 'Payroll November dibayar' }
];
const EVENT_LOG = [];
const SYNC_STATUS = {
  'Jira / Trello / ClickUp': { status: 'success', last_synced_at: '2026-11-11T09:00:00+07:00', last_error: null },
  'GitHub / GitLab': { status: 'success', last_synced_at: '2026-11-11T09:05:00+07:00', last_error: null },
  'Email (SMTP/API)': { status: 'success', last_synced_at: '2026-11-11T08:55:00+07:00', last_error: null },
  'Slack / WhatsApp': { status: 'not_configured', last_synced_at: null, last_error: 'Provider belum dikonfigurasi' },
  'Google/Microsoft SSO': { status: 'not_configured', last_synced_at: null, last_error: 'Provider belum dikonfigurasi' },
  'Google Calendar': { status: 'not_configured', last_synced_at: null, last_error: 'Provider belum dikonfigurasi' },
  LinkedIn: { status: 'not_configured', last_synced_at: null, last_error: 'Akses partner resmi diperlukan' }
};
function emitEvent(type, payload) {
  EVENT_LOG.unshift({ event_id: `EV-${Date.now()}-${EVENT_LOG.length}`, type, occurred_at: demoNow().toISOString(), payload });
}
const TEMPLATES = {
  accept: { nama: 'Surat Balasan Penerimaan PKL', body: 'Nomor: {{nomor_surat}}\n\nKepada Yth.\nPimpinan {{sekolah}}\n\nDengan hormat,\nMenindaklanjuti surat permohonan PKL, kami dengan senang hati menerima:\n\nNama      : {{nama_siswa}}\nInstansi  : {{sekolah}}\nPeriode   : {{tanggal_mulai}} s.d. {{tanggal_selesai}}\n\nDemikian surat ini kami sampaikan. Atas perhatiannya kami ucapkan terima kasih.' },
  reject: { nama: 'Surat Penolakan PKL (Kuota Penuh)', body: 'Nomor: {{nomor_surat}}\n\nKepada Yth.\nPimpinan {{sekolah}}\n\nDengan hormat,\nMohon maaf, permohonan PKL atas nama {{nama_siswa}} untuk periode {{tanggal_mulai}} s.d. {{tanggal_selesai}} belum dapat kami terima karena kuota peserta pada periode tersebut telah penuh.\n\nKami mempersilakan mengajukan kembali pada periode lain.' },
  payslip: { nama: 'Slip Gaji', body: 'SLIP GAJI — {{periode}}\nNama: {{nama}}\nTipe: {{tipe}}' },
  cert: { nama: 'Sertifikat PKL', body: 'Diberikan kepada {{nama_siswa}} atas keberhasilan menyelesaikan PKL.' }
};

/* ---------------- Core domain logic ---------------- */
// Kuota PKL (PKL-03/04): hitung peserta aktif per hari
function occupancy(day, excludeId) {
  return PKL.filter(p => ['Aktif', 'Diterima'].includes(p.status) && p.id !== excludeId && p.mulai <= day && p.selesai >= day).length;
}
function checkQuota(start, end, excludeId) {
  const days = []; let max = 0, fullDay = null;
  for (let d = parse(start); iso(d) <= end; d = addDays(d, 1)) {
    const o = occupancy(iso(d), excludeId); max = Math.max(max, o);
    if (o >= S.settings.quotaMax && !fullDay) fullDay = iso(d);
    days.push(o);
  }
  return { available: max < S.settings.quotaMax, max, fullDay, days: days.length };
}
function haversine(a, b, c, d) {
  const R = 6371000, t = x => x * Math.PI / 180;
  const dLa = t(c - a), dLo = t(d - b);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// o.ded = persentase potongan (default: Pengaturan › Komponen Payroll); o.hours = jam freelance tetap (snapshot);
// o.night/o.absence = false untuk mengabaikan insentif/absen (snapshot periode lalu).
function computePayslip(e, o = {}) {
  const pct = o.ded || S.settings, pc = (v, p) => Math.round(v * (+p || 0) / 100);
  const fin = (items, deds) => { const gross = items.reduce((a, i) => a + i.v, 0), ded = deds.reduce((a, d) => a + d.v, 0); return { e, items, deds, gross, ded, net: gross - ded }; };
  if (e.tipe === 'Freelance') {
    let jam;
    if (o.hours) jam = o.hours[e.id] || 0;
    else {
      const logs = PM_TIME_LOGS.filter(l => l.employee_id === e.employee_id && l.approval_status === 'Approved');
      jam = logs.reduce((sum, l) => sum + l.duration_hours, 0);
      e.pm_allocations = logs.map(l => ({ project_id: l.project_id, task_id: l.task_id, time_log_id: l.time_log_id, hours: l.duration_hours }));
    }
    const gross = jam * (e.rate || 0), deds = [];
    if (pc(gross, pct.pphFreelance)) deds.push({ k: 'pph', n: `PPh 21 non-pegawai ${pct.pphFreelance}% (placeholder)`, v: pc(gross, pct.pphFreelance) });
    return fin([{ k: 'jam', n: `Jam terlog (${jam} jam × ${rp(e.rate)})`, v: gross }], deds);
  }
  if (e.tipe === 'Tetap') {
    const night = o.night === false ? 0 : NIGHT.filter(n => n.nama === e.nama && n.status === 'Approved' && n.tipe === 'Insentif').reduce((a, n) => a + n.jam, 0);
    const insentif = Math.min(night, S.settings.incentiveMax) * S.settings.incentiveRate;
    const absen = o.absence === false ? 0 : (absenceDays[e.id] || 0);
    const items = [{ k: 'gaji', n: 'Gaji pokok', v: e.gaji }, { k: 'tunj', n: 'Tunjangan', v: e.tunj }];
    if (insentif) items.push({ k: 'insentif', n: `Insentif Workload Malam (${night} jam)`, v: insentif });
    const gross = items.reduce((a, i) => a + i.v, 0), deds = [];
    if (absen) deds.push({ k: 'absen', n: `Absen ${absen} hari tanpa keterangan`, v: absen * Math.round(e.gaji / 22) });
    if (pc(e.gaji, pct.bpjsKes)) deds.push({ k: 'bpjs', n: `BPJS Kesehatan ${pct.bpjsKes}%`, v: pc(e.gaji, pct.bpjsKes) });
    if (pc(e.gaji, pct.bpjsTk)) deds.push({ k: 'bpjs', n: `BPJS Ketenagakerjaan (JHT) ${pct.bpjsTk}%`, v: pc(e.gaji, pct.bpjsTk) });
    if (pc(gross, pct.pph21)) deds.push({ k: 'pph', n: `PPh 21 ${pct.pph21}% (placeholder)`, v: pc(gross, pct.pph21) });
    return fin(items, deds);
  }
  return null;
}
// Baris payroll yang dibekukan (snapshot) — dipakai run non-Draft dan dikirim ke Finance.
const slipLine = s => ({ emp_id: s.e.id, employee_id: s.e.employee_id, nama: s.e.nama, tipe: s.e.tipe, jabatan: s.e.jabatan, email: s.e.email, items: s.items, deds: s.deds, gross: s.gross, ded: s.ded, net: s.net });
const lineSlip = l => ({ ...l, e: EMP.find(x => x.id === l.emp_id) || { id: l.emp_id, employee_id: l.employee_id, nama: l.nama, tipe: l.tipe, jabatan: l.jabatan, email: l.email } });
const NOV_FREELANCE_HOURS = { 7: 88, 8: 60 };
function runSlips(run) {
  if (!run) return slips();
  if (run.frozen && !run.lines) run.lines = EMP.filter(e => e.tipe !== 'PKL' && e.masuk <= '2026-11-30').map(e => slipLine(computePayslip(e, { ded: PAY_DED_DEFAULT, hours: NOV_FREELANCE_HOURS, night: false, absence: false })));
  return run.lines && run.status !== 'Draft' ? run.lines.map(lineSlip) : slips();
}
const runTotals = run => { const sl = runSlips(run); return { count: sl.length, gross: sl.reduce((a, s) => a + s.gross, 0), ded: sl.reduce((a, s) => a + s.ded, 0), net: sl.reduce((a, s) => a + s.net, 0) }; };
function publishPayroll(run = PAYRUN.find(r => !r.frozen)) {
  const sl = runSlips(run), t = runTotals(run), now = new Date().toISOString();
  const payload = {
    payroll_run_id: run.id, periode: run.periode, source_module: 'HR', status: run.status.toUpperCase(), currency: 'IDR',
    journal_entry_id: 'JE-' + run.id, allocations: { fixed_salary: 'OPEX', freelancer: 'HPP_PROJECT' },
    employee_count: t.count, total_gross: t.gross, total_deduction: t.ded, total_net: t.net,
    lines: sl.map(slipLine), history: run.history, last_synced_at: now, sync_status: 'success'
  };
  try { localStorage.setItem(PAY_BRIDGE_KEY, JSON.stringify(payload)); run.last_synced_at = now; run.sync_status = 'success'; }
  catch (err) { run.sync_status = 'error'; console.warn('publishPayroll', err); }
}
const DRAFT_END = iso(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0));
const slips = () => EMP.filter(e => e.tipe !== 'PKL' && e.masuk <= DRAFT_END).map(computePayslip);

/* ===== Status integrasi HR–PM–Finance (HR-100 3.7) =====
   Status dihitung dari data nyata di browser (localStorage bridge + seed PM), bukan label statis. */
const EMP_FEED_KEY = 'asta.hr.employee.feed';
const INTEG_META = { pm_time: { at: '2026-12-03T07:00:00+07:00' } };
function syncEmployeeFeed() {
  try { localStorage.setItem(EMP_FEED_KEY, JSON.stringify({ updated_at: new Date().toISOString(), employees: PM_EMPLOYEE_FEED() })); }
  catch (e) { INTEG_META.pm_emp = { error: 'Gagal menulis feed: ' + e.message }; }
}
const readJson = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const INTEGRATIONS = {
  pm_emp: { nama: 'Data karyawan', arah: 'HR → PM', retry: syncEmployeeFeed, check: () => {
    const f = readJson(EMP_FEED_KEY), n = PM_EMPLOYEE_FEED().length;
    if (INTEG_META.pm_emp?.error) return { status: 'error', error: INTEG_META.pm_emp.error };
    if (!f) return { status: 'error', error: 'Feed karyawan belum pernah dikirim ke PM' };
    if ((f.employees || []).length !== n) return { status: 'error', at: f.updated_at, error: `Feed usang: PM menerima ${(f.employees || []).length} karyawan, HR punya ${n}` };
    return { status: 'success', at: f.updated_at, detail: `${n} karyawan aktif non-PKL` };
  } },
  pm_leave: { nama: 'Feed cuti (kapasitas)', arah: 'HR → PM', retry: syncLeaveFeed, check: () => {
    const f = readJson('asta.hr.leave.feed'), n = LEAVES.filter(l => l.status === 'Disetujui').length;
    if (!Array.isArray(f)) return { status: 'error', error: 'Feed cuti belum pernah dikirim ke PM' };
    if (f.length !== n) return { status: 'error', at: INTEG_META.pm_leave?.at, error: `Feed usang: PM menerima ${f.length} cuti, HR punya ${n} cuti disetujui` };
    return { status: 'success', at: INTEG_META.pm_leave?.at, detail: `${n} cuti disetujui` };
  } },
  pm_time: { nama: 'Time log approved', arah: 'PM → HR', retry: () => { loadPmTimeLogs(); INTEG_META.pm_time = { at: new Date().toISOString() }; }, check: () => {
    const missing = LOGS.filter(l => l.time_log_id && !PM_TIME_LOGS.some(t => t.time_log_id === l.time_log_id));
    return missing.length ? { status: 'error', at: INTEG_META.pm_time.at, error: `${missing.length} time log dari Daily Log belum diterima dari PM (${missing.slice(0, 3).map(l => l.time_log_id).join(', ')}${missing.length > 3 ? '…' : ''})` }
      : { status: 'success', at: INTEG_META.pm_time.at, detail: `${PM_TIME_LOGS.filter(t => t.approval_status === 'Approved').length} time log approved · sumber ${PM_TIME_SOURCE === 'feed' ? 'feed PM' : 'seed cadangan (PM belum dibuka)'}` };
  } },
  fin_pay: { nama: 'Payroll', arah: 'HR ⇄ Finance', retry: () => { applyPayBridge(); publishPayroll(); }, check: () => {
    const b = readPayBridge(), r = PAYRUN.find(x => !x.frozen);
    if (!b.payroll_run_id) return { status: 'error', error: 'Belum ada data payroll di bridge Finance' };
    if (b.payroll_run_id !== r.id) return { status: 'error', at: b.last_synced_at, error: `Finance memegang ${b.payroll_run_id}, HR ${r.id}` };
    if (b.sync_status === 'error') return { status: 'error', at: b.last_synced_at, error: 'Sinkron terakhir gagal' };
    if (payStatusOf(b.status) !== r.status) return { status: 'error', at: b.last_synced_at, error: `Status berbeda: HR ${r.status}, Finance ${payStatusOf(b.status) || b.status}` };
    return { status: 'success', at: b.last_synced_at, detail: `${r.periode} · ${r.status} · ${rp(b.total_net || 0)}` };
  } }
};
const INTEG_LABEL = { success: ['Tersinkron', 'success'], error: ['Gagal', 'danger'], not_configured: ['Belum dikonfigurasi', 'neutral'] };
const integErrors = () => Object.keys(INTEGRATIONS).filter(k => INTEGRATIONS[k].check().status === 'error');
const canRetry = k => S.role === 'hr' || (S.role === 'finance' && k === 'fin_pay');
function integPanel(keys = Object.keys(INTEGRATIONS), title = 'Status integrasi') {
  const rows = keys.map(k => { const i = INTEGRATIONS[k], s = i.check(), [l, c] = INTEG_LABEL[s.status];
    return `<div class="integ-row"><div class="integ-main"><b>${esc(i.nama)}</b> <span class="caption">${esc(i.arah)}</span>
      <div class="caption">Sinkron terakhir: ${s.at ? fmtTs(s.at) : '—'}${s.detail ? ' · ' + esc(s.detail) : ''}</div>
      ${s.error ? `<div class="integ-err"><i class=fi-rr-triangle-warning></i> ${esc(s.error)}</div>` : ''}</div>
      <div class="integ-act">${lz(l, c)}${canRetry(k) ? `<button class="btn btn-sm" data-iretry="${k}">Coba lagi <span class="sim-badge">Simulasi</span></button>` : ''}</div></div>`; }).join('');
  return `<div class="card integ-panel" data-keys="${keys.join(',')}" data-title="${esc(title)}"><div class="card-h"><h3>${esc(title)}</h3><span class="caption">HR · PM · Finance</span></div><div class="card-b">${rows}</div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-iretry]'); if (!b) return;
  const k = b.dataset.iretry, i = INTEGRATIONS[k]; if (!i || !canRetry(k)) return;
  delete INTEG_META[k]?.error;
  i.retry();
  const s = i.check();
  audit('Retry sinkron', 'Integrasi', `${i.nama} (${i.arah}) → ${s.status}`);
  emitEvent('integration.retry', { integration: k, status: s.status });
  toast(s.status === 'success' ? `${i.nama}: tersinkron` : `${i.nama}: masih gagal — ${esc(s.error)}`, s.status === 'success' ? 'success' : 'error');
  const panel = b.closest('.integ-panel');
  if (panel) panel.outerHTML = integPanel(panel.dataset.keys.split(','), panel.dataset.title);
  buildNav();
});

/* ===== ARIA tabs generik (HR-100 5.4) =====
   Semua `.tabs` dan `[role=tablist]` mendapat role tab, aria-selected (= kelas .on) dan roving tabindex.
   Panah kiri/kanan, Home, End memindahkan + mengaktifkan tab; tablist yang punya handler sendiri memanggil preventDefault. */
function ariaTabs(root = document) {
  root.querySelectorAll('.tabs, [role="tablist"]').forEach(tl => {
    tl.setAttribute('role', 'tablist');
    const tabs = [...tl.children].filter(x => x.matches('button, a'));
    if (!tabs.length) return;
    const on = tabs.find(x => x.classList.contains('on') || x.classList.contains('active')) || tabs.find(x => x.getAttribute('aria-selected') === 'true') || tabs[0];
    tabs.forEach(x => {
      const sel = x === on;
      x.setAttribute('role', 'tab');
      if (x.getAttribute('aria-selected') !== String(sel)) x.setAttribute('aria-selected', String(sel));
      x.tabIndex = sel ? 0 : -1;
    });
  });
}
let _ariaQueued = false;
new MutationObserver(() => { if (_ariaQueued) return; _ariaQueued = true; queueMicrotask(() => { _ariaQueued = false; ariaTabs(); }); })
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
document.addEventListener('keydown', e => {
  const tab = e.target.closest && e.target.closest('[role="tab"]');
  if (!tab || e.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const tl = tab.closest('[role="tablist"]'); if (!tl) return;
  const tabs = [...tl.querySelectorAll('[role="tab"]')], i = tabs.indexOf(tab);
  const k = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  e.preventDefault();
  const tlId = tl.id; tabs[k].click();
  requestAnimationFrame(() => { const t2 = tlId ? document.getElementById(tlId) : tl; const all = t2 ? [...t2.querySelectorAll('[role="tab"]')] : tabs; (all[k] || tabs[k]).focus(); });
});
// Tombol menu mobile: sinkronkan aria-expanded dengan sidebar (toggle milik sidebar.js, tidak diubah — B-01)
(() => {
  const btn = document.getElementById('mobileMenu'), sync = () => { const sb = document.getElementById('sidebar'); if (btn) btn.setAttribute('aria-expanded', String(!!(sb && sb.classList.contains('open')))); };
  if (!btn) return; btn.setAttribute('aria-controls', 'sidebar'); sync();
  new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();

/* ---------------- UI primitives ---------------- */
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="t-ic" aria-hidden="true">${{ success: '<i class=fi-rr-check-circle></i>', error: '<i class=fi-rr-cross-circle></i>', warn: '<i class=fi-rr-triangle-warning></i>', info: '<i class=fi-rr-info></i>' }[type] || '<i class=fi-rr-info></i>'}</span><span class="t-msg">${msg}</span><button class="t-x" type="button" aria-label="Tutup notifikasi"><i class=fi-rr-cross-small></i></button>`;
  $('#toasts').appendChild(el);
  const kill = () => { if (!el.isConnected) return; el.style.opacity = 0; el.style.transition = '.3s'; setTimeout(() => el.remove(), 300); };
  $('.t-x', el).onclick = kill; setTimeout(kill, 4200);
}
function simToast(msg, type = 'info') { toast('Simulasi: ' + msg, type); }
function audit(aksi, entitas, detail) {
  const u = currentUser().nama;
  const n = demoNow(); AUDIT.unshift({ t: `${iso(n)} ${nowTime()}`, actor: u, aksi, entitas, detail });
}
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
let drawerReturn = null, modalReturn = null;
const anyDialogOpen = () => ['#drawer', '#modalWrap', '#cmdWrap'].some(s => { const e = $(s); return e && e.classList.contains('open'); });
const syncScrollLock = () => { document.body.style.overflow = anyDialogOpen() ? 'hidden' : ''; };
function focusFirst(root) {
  const f = $$(FOCUSABLE, root).filter(x => x.offsetParent !== null)[0];
  (f || root).focus({ preventScroll: true });
}
function trapFocus(e, root) {
  if (e.key !== 'Tab') return;
  const f = $$(FOCUSABLE, root).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function openDrawer(title, body, foot = '') {
  drawerReturn = document.activeElement;
  $('#drawerTitle').textContent = title; $('#drawerBody').innerHTML = body; $('#drawerFoot').innerHTML = foot;
  $('#drawerScrim').classList.add('open');
  $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
  syncScrollLock();
  setTimeout(() => focusFirst($('#drawer')), 60);
}
const closeDrawer = () => {
  const d = $('#drawer'); if (!d) return;
  d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
  $('#drawerScrim').classList.remove('open');
  const sm = $('#subnavMore'); if (sm) sm.setAttribute('aria-expanded', 'false');
  syncScrollLock();
  if (drawerReturn && document.contains(drawerReturn)) { try { drawerReturn.focus({ preventScroll: true }); } catch { } }
  drawerReturn = null;
};
function openModal(title, body, foot = '', wide) {
  modalReturn = document.activeElement;
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = body; $('#modalFoot').innerHTML = foot;
  $('.modal').classList.toggle('wide', !!wide);
  $('#modalWrap').classList.add('open'); $('#modalWrap').setAttribute('aria-hidden', 'false');
  syncScrollLock();
  setTimeout(() => focusFirst($('.modal')), 60);
}
const closeModal = () => {
  const w = $('#modalWrap'); if (!w) return;
  w.classList.remove('open'); w.setAttribute('aria-hidden', 'true');
  syncScrollLock();
  if (modalReturn && document.contains(modalReturn)) { try { modalReturn.focus({ preventScroll: true }); } catch { } }
  modalReturn = null;
};

// Generic data table with sort, search, paging, row-click, bulk select
const TBL = {};
function table(id, cfg) {
  TBL[id] = Object.assign({ page: 1, size: 8, sort: null, dir: 1, q: '', sel: new Set() }, cfg, TBL[id] && { page: TBL[id].page, sort: TBL[id].sort, dir: TBL[id].dir, q: TBL[id].q });
  return `<div id="tbl-${id}"></div>`;
}
function paintTable(id) {
  const t = TBL[id], host = $('#tbl-' + id); if (!host) return;
  let rows = t.rows();
  if (t.q) rows = rows.filter(r => JSON.stringify(Object.values(r)).toLowerCase().includes(t.q.toLowerCase()));
  if (t.sort) rows = [...rows].sort((a, b) => (a[t.sort] > b[t.sort] ? 1 : a[t.sort] < b[t.sort] ? -1 : 0) * t.dir);
  const pages = Math.max(1, Math.ceil(rows.length / t.size)); t.page = Math.min(t.page, pages);
  const slice = rows.slice((t.page - 1) * t.size, t.page * t.size);
  const cellTxt = (c, r) => String(c.fmt ? c.fmt(r) : r[c.k] ?? '').replace(/<[^>]*>/g, '').trim();
  const numCol = c => slice.length && slice.every(r => /^(Rp\s?)?[-+−]?[\d.,]+\s?(%|jam|hari|SP)?$|^[—–-]$/.test(cellTxt(c, r))) && slice.some(r => /\d/.test(cellTxt(c, r)));
  t.cols.forEach(c => { if (!/\br\b/.test(c.cls || '') && numCol(c)) c.cls = ((c.cls || '') + ' r').trim(); });
  const filters = typeof t.toolbar === 'function' ? t.toolbar() : '';
  host.innerHTML = `
    <div class="toolbar">
      <input class="input" data-q="${id}" placeholder="Cari…" value="${esc(t.q)}" aria-label="Cari di tabel">
      ${filters}<span class="spacer"></span><span class="caption">${rows.length} data</span>
    </div>
    ${t.bulk ? `<div class="bulk ${t.sel.size ? 'show' : ''}"><b>${t.sel.size} dipilih</b>${t.bulk}</div>` : ''}
    <div class="tbl-wrap"><table class="tbl"><thead><tr>
      ${t.bulk ? '<th style="width:36px"><input type="checkbox" data-selall aria-label="Pilih semua"></th>' : ''}
      ${t.cols.map(c => `<th class="${c.sort !== false ? 'sortable' : ''} ${c.cls || ''}" data-sort="${c.k}"${c.sort !== false ? ` tabindex="0" aria-sort="${t.sort === c.k ? (t.dir > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${c.label}${t.sort === c.k ? (t.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}
    </tr></thead><tbody>
      ${slice.length ? slice.map(r => `<tr class="${t.onRow ? 'click' : ''}" data-id="${r.id}"${t.onRow ? ' tabindex="0"' : ''}>
        ${t.bulk ? `<td><input type="checkbox" data-sel="${r.id}" ${t.sel.has(r.id) ? 'checked' : ''} aria-label="Pilih baris"></td>` : ''}
        ${t.cols.map(c => `<td class="${c.cls || ''}">${c.fmt ? c.fmt(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${t.cols.length + 1}"><div class="empty-state"><div class="ei"><i class=fi-rr-folder-open></i></div><b>Tidak ada data</b><div>Coba ubah kata kunci atau filter.</div></div></td></tr>`}
    </tbody></table></div>
    <div class="pager"><span>Halaman ${t.page} / ${pages}</span><span class="row">
      <button class="btn btn-sm" data-pg="-1" ${t.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
      <button class="btn btn-sm" data-pg="1" ${t.page >= pages ? 'disabled' : ''}>Berikutnya ›</button></span></div>`;
  const q = $('[data-q]', host);
  q.oninput = e => { t.q = e.target.value; t.page = 1; const pos = e.target.selectionStart; paintTable(id); const n = $('[data-q]', $('#tbl-' + id)); n.focus(); n.setSelectionRange(pos, pos); };
  $$('[data-sort]', host).forEach(th => {
    if (!th.classList.contains('sortable')) return;
    const go = refocus => { if (th.dataset.sort === 'undefined') return; t.dir = t.sort === th.dataset.sort ? -t.dir : 1; t.sort = th.dataset.sort; paintTable(id); if (refocus) $(`#tbl-${id} th[data-sort="${th.dataset.sort}"]`)?.focus(); };
    th.onclick = () => go(false);
    th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(true); } };
  });
  $$('[data-pg]', host).forEach(b => b.onclick = () => { t.page += +b.dataset.pg; paintTable(id); });
  if (t.onRow) $$('tbody tr[data-id]', host).forEach(tr => {
    tr.onclick = e => { if (e.target.closest('input,button,a,select')) return; t.onRow(+tr.dataset.id); };
    tr.onkeydown = e => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('input,button,a,select')) { e.preventDefault(); t.onRow(+tr.dataset.id); }
    };
  });
  $$('[data-sel]', host).forEach(c => c.onchange = () => { c.checked ? t.sel.add(+c.dataset.sel) : t.sel.delete(+c.dataset.sel); paintTable(id); });
  const all = $('[data-selall]', host); if (all) all.onchange = () => { slice.forEach(r => all.checked ? t.sel.add(r.id) : t.sel.delete(r.id)); paintTable(id); };
  t.after && t.after(host);
}
const paintAll = () => Object.keys(TBL).forEach(paintTable);

/* ---------------- Navigation & roles ---------------- */
const ROLE_ACCESS = {
  hr: ['*'],
  manager: ['beranda', 'absensi', 'presensi', 'dailylog', 'cuti', 'workload', 'rekap', 'karyawan', 'rekrutmen', 'lowongan', 'pipeline', 'pkl', 'pengajuan', 'kalender', 'peserta', 'logbook', 'evaluasi', 'payslip', 'laporan', 'profil'],
  employee: ['beranda', 'absensi', 'presensi', 'dailylog', 'cuti', 'payslip', 'profil'],
  finance: ['beranda', 'payroll', 'payslip', 'laporan', 'dokumen', 'profil'],
  pembimbing: ['beranda', 'absensi', 'presensi', 'dailylog', 'pkl', 'peserta', 'logbook', 'evaluasi', 'payslip', 'profil'],
  pkl: ['beranda', 'absensi', 'presensi', 'dailylog', 'logbook', 'evaluasi_saya', 'profil']
};
// Halaman yang hanya untuk peran tertentu (tidak ikut wildcard '*')
const ROLE_ONLY = { evaluasi_saya: ['pkl'] };
const canManageHR = () => S.role === 'hr';
const NAV = [
  { id: 'beranda', ico: '<i class=fi-rr-home></i>', label: 'Dashboard' },
  { id: 'absensi', ico: '<i class=fi-rr-check-circle></i>', label: 'Absensi', kids: [['presensi', 'Presensi Saya'], ['dailylog', 'Daily Log'], ['cuti', 'Cuti & Izin'], ['workload', 'Workload Malam'], ['rekap', 'Rekap Tim']] },
  { id: 'karyawan', ico: '<i class=fi-rr-users></i>', label: 'Karyawan' },
  { id: 'rekrutmen', ico: '<i class=fi-rr-bullseye-arrow></i>', label: 'Rekrutmen', kids: [['lowongan', 'Lowongan'], ['pipeline', 'Pipeline Pelamar']] },
  { id: 'pkl', ico: '<i class=fi-rr-graduation-cap></i>', label: 'Manajemen PKL', kids: [['pengajuan', 'Pengajuan'], ['kalender', 'Kalender Kuota'], ['peserta', 'Peserta Aktif'], ['logbook', 'Logbook PKL'], ['evaluasi', 'Evaluasi'], ['sertifikat', 'Sertifikat']] },
  { id: 'evaluasi_saya', ico: '<i class=fi-rr-star></i>', label: 'Evaluasi Saya' },
  { id: 'payroll', ico: '<i class=fi-rr-coins></i>', label: 'Payroll' },
  { id: 'dokumen', ico: '<i class=fi-rr-document></i>', label: 'Dokumen & Template' },
  { id: 'laporan', ico: '<i class=fi-rr-chart-histogram></i>', label: 'Laporan' },
  { sep: 1 },
  { id: 'pengaturan', ico: '<i class=fi-rr-settings></i>', label: 'Pengaturan' },
  { id: 'profil', ico: '<i class=fi-rr-user></i>', label: 'Profil Pengguna' }
];
const allowed = id => { if (ROLE_ONLY[id] && !ROLE_ONLY[id].includes(S.role)) return false; const a = ROLE_ACCESS[S.role]; return a.includes('*') || a.includes(id); };
// Badge = jumlah item yang bisa DIPUTUSKAN peran aktif; kunci = id route (HR-100 5.3: sebelumnya kunci 'leave' ≠ route 'cuti').
const badges = () => {
  const hrm = ['hr', 'manager'].includes(S.role), lv = hrm ? LEAVES.filter(l => l.status === 'Menunggu').length : 0;
  return { pengajuan: S.role === 'hr' ? PKL.filter(p => p.status === 'Menunggu').length : 0, /* hanya HR yang memutuskan pengajuan PKL */ evaluasi: evPending(), workload: hrm ? NIGHT.filter(n => n.status === 'Pending').length : 0, cuti: lv, leave: lv,
    logbook: S.role === 'pkl' ? logsOf(ME_PKL_ID).filter(l => l.status === 'Revisi').length : logPending() };
};
// Badge lonceng = jumlah notifikasi belum dibaca (notifUnread, HR-100 3.9).
function buildNav() {
  const b = badges(), cur = currentRoute();
  syncSharedSidebar(cur);

  const nd = $('#notifDot'); 
  if (nd) {
    const nc = notifUnread().length;
    nd.textContent = nc;
    nd.style.display = nc ? '' : 'none';
  }
}

// Sidebar ERP dirender sidebar.js (shared); di halaman HR kita filter menu HR
// sesuai role dan samakan active state tanpa mengubah sidebar.js.
function syncSharedSidebar(cur) {
  const links = $$('#sidebar-container a.nav-sub-btn[data-module="hr"]');
  links.forEach(a => {
    const ok = allowed(a.dataset.sub);
    a.style.display = ok ? '' : 'none';
    a.classList.toggle('active', ok && a.dataset.sub === cur);
    if (ok && a.dataset.sub === cur) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  $$('#sidebar-container .nav-label').forEach(lb => {
    let n = lb.nextElementSibling, any = false;
    while (n && !n.classList.contains('nav-label')) {
      if (n.matches('a.nav-sub-btn') && n.style.display !== 'none') { any = true; break; }
      n = n.nextElementSibling;
    }
    lb.style.display = any ? '' : 'none';
  });
}

/* ---------- Subnav ringkas per peran (D-04: maks 7 + Lainnya) ---------- */
const SUB_META = {
  beranda: ['Beranda', 'fi-rr-home'],
  presensi: ['Presensi', 'fi-rr-calendar-clock'],
  dailylog: ['Daily Log', 'fi-rr-memo-pad'],
  cuti: ['Cuti & Izin', 'fi-rr-calendar-minus'],
  workload: ['Workload Malam', 'fi-rr-moon-stars'],
  rekap: ['Rekap Tim', 'fi-rr-users-alt'],
  karyawan: ['Karyawan', 'fi-rr-id-badge'],
  lowongan: ['Lowongan', 'fi-rr-briefcase'],
  pipeline: ['Pipeline', 'fi-rr-user-add'],
  pengajuan: ['Pengajuan PKL', 'fi-rr-graduation-cap'],
  kalender: ['Kalender Kuota', 'fi-rr-calendar'],
  peserta: ['Peserta Aktif', 'fi-rr-users'],
  logbook: ['Logbook PKL', 'fi-rr-book-alt'],
  evaluasi: ['Evaluasi PKL', 'fi-rr-star'],
  evaluasi_saya: ['Evaluasi Saya', 'fi-rr-star'],
  sertifikat: ['Sertifikat', 'fi-rr-diploma'],
  payroll: ['Payroll', 'fi-rr-coins'],
  payslip: ['Slip Gaji', 'fi-rr-receipt'],
  dokumen: ['Dokumen', 'fi-rr-document'],
  laporan: ['Laporan', 'fi-rr-chart-histogram'],
  pengaturan: ['Pengaturan', 'fi-rr-settings'],
  profil: ['Profil', 'fi-rr-user']
};
// Urutan prioritas tiap peran; sisanya masuk "Lainnya".
const SUBNAV_ORDER = {
  hr: ['beranda', 'presensi', 'dailylog', 'cuti', 'karyawan', 'lowongan', 'payroll', 'laporan', 'pipeline', 'pengajuan', 'kalender', 'peserta', 'logbook', 'evaluasi', 'sertifikat', 'dokumen', 'workload', 'rekap', 'pengaturan', 'profil'],
  manager: ['beranda', 'presensi', 'dailylog', 'cuti', 'rekap', 'karyawan', 'evaluasi', 'laporan', 'workload', 'lowongan', 'pipeline', 'pengajuan', 'kalender', 'peserta', 'logbook', 'payslip', 'profil'],
  pembimbing: ['beranda', 'presensi', 'dailylog', 'peserta', 'logbook', 'evaluasi', 'payslip', 'profil', 'pengajuan', 'kalender'],
  employee: ['beranda', 'presensi', 'dailylog', 'cuti', 'payslip', 'profil'],
  pkl: ['beranda', 'presensi', 'dailylog', 'logbook', 'evaluasi_saya', 'profil'],
  finance: ['beranda', 'payroll', 'payslip', 'laporan', 'dokumen', 'profil']
};
function subnavItem(id, cur, b) {
  const m = SUB_META[id]; if (!m) return '';
  const n = b[id] || 0;
  return `<a class="crm-subnav-item ${id === cur ? 'active' : ''}" href="#${id}"${id === cur ? ' aria-current="page"' : ''}><i class="${m[1]}"></i> ${m[0]}${n ? `<span class="subnav-badge">${n}</span>` : ''}</a>`;
}
function buildSubnav(cur) {
  const host = $('#hrSubnav'); if (!host) return;
  const bar = $('#hrSubnavBar');
  const b = badges();
  const all = (SUBNAV_ORDER[S.role] || []).filter(id => SUB_META[id] && allowed(id));
  const max = window.innerWidth <= 640 ? 4 : 7;
  let visible = all.slice(0, max);
  // Halaman aktif selalu terlihat, walau ada di urutan bawah.
  if (all.indexOf(cur) >= max) visible = visible.slice(0, max - 1).concat(cur);
  const paint = () => {
    const more = all.filter(id => !visible.includes(id));
    host.innerHTML = visible.map(id => subnavItem(id, cur, b)).join('') +
      (more.length ? `<button class="crm-subnav-item subnav-more" id="subnavMore" aria-haspopup="dialog" aria-expanded="false">Lainnya <span class="subnav-badge">${more.length}</span><i class="fi-rr-angle-small-down"></i></button>` : '');
    const btn = $('#subnavMore');
    if (btn) btn.onclick = () => {
      btn.setAttribute('aria-expanded', 'true');
      openDrawer('Menu lainnya', `<div class="subnav-list">${more.map(id => subnavItem(id, cur, b)).join('')}</div>`);
      $$('#drawerBody a').forEach(a => a.addEventListener('click', closeDrawer));
    };
  };
  paint();
  // Sesuaikan jumlah item dengan lebar layar nyata (hindari tab terpotong).
  let guard = 0;
  while (bar && visible.length > 3 && guard++ < 10 && bar.scrollWidth > bar.clientWidth + 1) {
    visible.pop(); paint();
  }
}
let subnavRz;
window.addEventListener('resize', () => { clearTimeout(subnavRz); subnavRz = setTimeout(() => buildSubnav(currentRoute()), 150); });

// Samakan topbar + footer sidebar dengan currentUser (sidebar.js tetap shared).
function syncChromeUser() {
  const u = currentUser();
  const rs = $('#roleSelect'); if (rs && rs.value !== S.role) rs.value = S.role;
  const ua = $('#userAvatar'), un = $('#userName'), ur = $('#userRole');
  if (ua) ua.textContent = u.avatar;
  if (un) un.textContent = u.nama;
  if (ur) ur.textContent = u.roleLabel;
  const sa = $('#sidebarUserAvatar'), sn = $('#sidebarUserName'), sr = $('#sidebarUserRole');
  if (sa) sa.textContent = u.avatar;
  if (sn) sn.textContent = u.nama;
  if (sr) sr.textContent = u.roleLabel;
}

/* ---------------- Views ---------------- */
const V = {};
const R = {}; // route registry
const reg = (id, title, crumb, render, actions) => R[id] = { title, crumb, render, actions };

/* ===== Beranda ===== */
reg('beranda', 'Beranda', ['Beranda'], () => {
  const b = badges();
  const hadir = TEAM_TODAY.filter(t => t.status.startsWith('Hadir')).length;
  return `
  <div class="grid g-main">
    <div class="stack">
      <div class="hero">
        <div class="caption c-primary-border">Presensi Hari Ini · ${TODAY.getDate()} ${BULAN[TODAY.getMonth()]} ${TODAY.getFullYear()}</div>
        <div class="clock" id="clock">--:--:--</div>
        <div id="homeStatus" style="margin:6px 0 16px">${S.attendance ? `<i class=fi-rr-check-circle></i> Tercatat <b>${esc(S.attendance.mode)}</b> pukul ${S.attendance.waktu}` : 'Belum presensi. Pilih mode kerja Anda hari ini.'}</div>
        <div class="row">
          <button class="btn btn-white btn-lg" data-go="presensi" data-mode="onsite"><i class=fi-rr-building></i> Hadir Onsite</button>
          <button class="btn btn-ghost btn-lg" data-go="presensi" data-mode="wfh"><i class=fi-rr-home></i> Hadir WFH</button>
        </div>
      </div>
      <div class="grid g4">
        <div class="card stat ok"><div class="k">Hadir hari ini</div><div class="v">${hadir}/${TEAM_TODAY.length}</div><div class="s up">▲ ${Math.round(hadir / TEAM_TODAY.length * 100)}% tim</div></div>
        <div class="card stat inf"><div class="k">Progres terkirim</div><div class="v">${new Set(LOGS.filter(l => l.tgl === iso(TODAY)).map(l => l.nama)).size}</div><div class="s muted">Daily log hari ini</div></div>
        <div class="card stat warn"><div class="k">Menunggu approval</div><div class="v">${b.workload + b.pengajuan + b.evaluasi}</div><div class="s muted">Klaim malam + PKL</div></div>
        <div class="card stat"><div class="k">Kuota PKL terisi</div><div class="v">${monthStats(TODAY.getFullYear(), TODAY.getMonth()).peak}/${S.settings.quotaMax}</div><div class="s muted">Puncak bulan ini</div></div>
      </div>
      <div class="card"><div class="card-h"><h3>Ringkasan Progres Tim</h3><a href="#rekap">Lihat rekap →</a></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Anggota</th><th>Status</th><th>Sedang dikerjakan</th><th class="r">Beban</th></tr></thead><tbody>
        ${TEAM_TODAY.slice(0, 5).map(t => `<tr><td>${person(t.nama, t.tim)}</td><td>${lz(t.status)}</td><td>${esc(t.task)}</td><td class="r num">${t.load}/${t.cap} SP</td></tr>`).join('')}
        </tbody></table></div></div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Tugas Menunggu Approval</h3></div><div class="card-b stack">
        
        ${PKL.filter(p => p.status === 'Menunggu').map(p => `<div class="row">${av(p.nama)}<div class="flex-1"><b>${esc(p.nama)}</b><div class="caption">Pengajuan PKL · ${esc(p.instansi)}</div></div><a class="btn btn-sm" href="#pengajuan">Tinjau</a></div>`).join('')}
        ${evTasks()}
        ${S.role === 'pembimbing' && b.logbook ? `<div class="row"><span class="fs-page"><i class=fi-rr-book-alt></i></span><div class="flex-1"><b>${b.logbook} logbook PKL</b><div class="caption">Menunggu review Anda</div></div><a class="btn btn-sm" href="#logbook">Tinjau</a></div>` : ''}
        ${S.role === 'pkl' && !logsOf(ME_PKL_ID).some(l => l.tgl === iso(TODAY)) ? '<div class="row"><div class="flex-1"><b>Logbook hari ini belum diisi</b><div class="caption">Progres & kelayakan sertifikat dihitung dari logbook yang disetujui</div></div><a class="btn btn-sm btn-primary" href="#logbook">Isi logbook</a></div>' : ''}
      </div></div>
      ${['hr', 'manager', 'pembimbing'].includes(S.role) ? `<div class="card"><div class="card-h"><h3>Logbook PKL minggu ini</h3><a href="#logbook">Buka →</a></div><div class="card-b stack">
        ${noLogThisWeek().length ? noLogThisWeek().map(p => `<div class="row">${av(p.nama)}<div class="flex-1"><b>${esc(p.nama)}</b><div class="caption">Belum ada logbook sejak ${fmtD(weekStart(iso(TODAY)))} · pembimbing ${esc(p.pembimbing)}</div></div>${lz('Belum', 'warning')}</div>`).join('') : '<div class="caption">Semua peserta aktif sudah mengisi logbook minggu ini.</div>'}
      </div></div>` : ''}
      <div class="card"><div class="card-h"><h3>Cuti hari ini</h3><a href="#cuti">Kelola →</a></div><div class="card-b stack">
        ${leaveOn(iso(TODAY)).length ? leaveOn(iso(TODAY)).map(l => `<div class="row">${av(l.nama)}<div class="flex-1"><b>${esc(l.nama)}</b><div class="caption">${LEAVE_TYPES[l.type]} · s.d. ${fmtD(l.end)}</div></div>${lz('Cuti', 'warning')}</div>`).join('') : '<div class="caption">Tidak ada anggota cuti hari ini.</div>'}
      </div></div>
      <div class="card"><div class="card-h"><h3>Pengumuman</h3></div><div class="card-b stack">
        <div class="banner info m-0"><i class=fi-rr-megaphone></i> <span>Payroll ${PAYRUN.find(r => r.status !== 'Paid')?.periode || 'Desember 2026'} ditutup tanggal 25. Pastikan Daily Log lengkap.</span></div>
        <div class="banner ok m-0"><i class=fi-rr-graduation-cap></i> <span>${PKL.filter(p => p.status === 'Aktif').length} peserta PKL aktif bulan ini.</span></div>
      </div></div>
    </div>
  </div>`;
}, () => { $$('[data-go]').forEach(b => b.onclick = () => { S.pendingMode = b.dataset.mode; location.hash = b.dataset.go; }); });

/* ===== Presensi Saya ===== */
reg('presensi', 'Presensi Saya', ['Absensi', 'Presensi Saya'], () => {
  const a = S.attendance, mode = S.pendingMode || 'onsite';
  return `
  <div class="checkin">
    <div class="stack">
      <div class="hero"><div class="caption c-primary-border">Waktu sekarang · ${fmtD(iso(TODAY))}</div><div class="clock" id="clock">--:--:--</div>
        <div class="mt-8">${a ? `<i class=fi-rr-check-circle></i> <b>${esc(a.mode)}</b> · ${a.waktu} · ${esc(a.metode)}` : 'Satu klik untuk hadir. Fokus ke progres, bukan jam.'}</div></div>
      <div class="card"><div class="card-h"><h3>1 · Pilih mode kerja</h3></div><div class="card-b stack">
        <div class="seg" role="tablist" id="modeSeg"><button data-m="onsite" class="${mode === 'onsite' ? 'on' : ''}"><i class=fi-rr-building></i> Onsite</button><button data-m="wfh" class="${mode === 'wfh' ? 'on' : ''}"><i class=fi-rr-home></i> WFH</button></div>
        <div id="modePanel"></div>
        <button class="btn btn-primary btn-lg" id="btnHadir" ${a ? 'disabled' : ''}>${a ? 'Sudah hadir hari ini' : 'Hadir'}</button>
        <div id="hadirResult"></div>
      </div></div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Status validasi</h3>${a ? lz(a.mode) : lz('Siap presensi', 'info')}</div><div class="card-b">
        <ul class="check-list" id="checks"></ul><div class="caption mt-8">Centang berarti syarat validasi terpenuhi, bukan status kehadiran.</div></div></div>
      <div class="card"><div class="card-h"><h3>Progres hari ini</h3></div><div class="card-b">
        ${a ? (a.logged ? `${lz('Kehadiran penuh', 'success')}<p class="mt-8">${esc(a.logged)}</p>` : `${lz('Belum Submit Progres')}<p class="muted" style="margin:8px 0">Isi Daily Log agar kehadiran penuh (ABS-05).</p><a class="btn btn-sm btn-primary" href="#dailylog">Isi Daily Log</a>`) : '<span class="muted">Presensi dulu, lalu isi progres.</span>'}
      </div></div>
      <div class="card"><div class="card-h"><h3>Riwayat 5 hari</h3></div><div class="card-b"><ul class="timeline">
        ${[1, 2, 3, 4, 5].map(i => `<li><b>${fmtD(dOff(-i))}</b> ${lz(i % 2 ? 'Hadir WFH' : 'Hadir Onsite')}<div class="caption">${i % 2 ? 'Geolocation terdeteksi di Jakarta' : 'Public IP kantor cocok'}</div></li>`).join('')}
      </ul></div></div>
    </div>
  </div>`;
}, () => {
  let mode = S.pendingMode || 'onsite';
  const panel = () => {
    const p = $('#modePanel');
    if (mode === 'onsite') p.innerHTML = `
      <div class="banner info m-0"><i class=fi-rr-info></i> <span>Browser tidak bisa membaca BSSID. Validasi memakai <b>Public IP statis</b> kantor (${esc(S.settings.officeIp)}).</span></div>
      <div class="field mt-12"><label class="lbl" for="simNet">Jaringan perangkat (simulasi)</label>
      <select class="input" id="simNet"><option value="ok">Wifi “${esc(S.settings.ssid)}” — ${esc(S.settings.officeIp)}</option><option value="bad">Jaringan lain — 118.99.12.7</option></select></div>`;
    else p.innerHTML = `
      <div class="map" aria-label="Peta lokasi"><div class="ring"></div><div class="pin"><i class=fi-rr-marker></i></div><div class="me" id="meDot" style="left:52%;top:55%"></div></div>
      <div class="field mt-12"><label class="lbl" for="simGeo">Lokasi tempat bekerja</label>
      <select class="input" id="simGeo"><option value="Jakarta">Jakarta</option><option value="Bandung">Bandung</option><option value="Surabaya">Surabaya</option><option value="Yogyakarta">Yogyakarta</option><option value="Bali">Bali</option></select></div>
      <label class="row"><input type="checkbox" id="pdpConsent" ${S.consent ? 'checked' : ''}> <span class="caption">Saya menyetujui pemrosesan koordinat lokasi sesuai UU PDP No. 27/2022.</span></label>`;
    $$('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    updateChecks();
    $('#simNet') && ($('#simNet').onchange = updateChecks);
    $('#simGeo') && ($('#simGeo').onchange = updateChecks);
    $('#pdpConsent') && ($('#pdpConsent').onchange = e => { S.consent = e.target.checked; updateChecks(); });
  };
  const evalCheck = () => {
    if (mode === 'onsite') { const ok = $('#simNet').value === 'ok'; return { ok, metode: 'Public IP', list: [[ok, 'Public IP cocok dengan terdaftar'], [ok, 'Jaringan Wifi “Asta” terdeteksi (via IP)']] }; }
    const loc = $('#simGeo').value, ok = S.consent;
    return { ok, metode: `Geolocation (${loc})`, loc, list: [[S.consent, 'Persetujuan data lokasi (PDP)'], [true, `Lokasi terdeteksi: ${loc}`], [true, 'Akurasi GPS ±12 m disimpan · tidak ada mock-location']] };
  };
  function updateChecks() {
    const r = evalCheck();
    $('#checks').innerHTML = r.list.map(([ok, t]) => `<li>${ok ? '<i class=fi-rr-check-circle></i>' : '<i class=fi-rr-cross-circle></i>'} <span>${t}</span></li>`).join('');
    const dot = $('#meDot'); if (dot) { dot.style.left = '52%'; dot.style.top = '55%'; }
  }
  $$('#modeSeg button').forEach(b => b.onclick = () => { mode = b.dataset.m; S.pendingMode = mode; panel(); });
  $('#btnHadir').onclick = () => {
    const r = evalCheck();
    if (!r.ok) {
      $('#hadirResult').innerHTML = `<div class="banner danger"><i class=fi-rr-cross-circle></i> <span>${mode === 'onsite' ? 'IP/jaringan tidak cocok dengan kantor. Silakan pilih <b>mode WFH</b>.' : 'Setujui pemrosesan data lokasi terlebih dahulu.'}</span></div>`;
      toast('Presensi ditolak — validasi gagal', 'error'); return;
    }
    const u = currentUser();
    S.attendance = { user_id: u.user_id, employee_id: u.employee_id, mode: mode === 'onsite' ? 'Hadir Onsite' : 'Hadir WFH', waktu: nowTime(), metode: r.metode };
    ATTENDANCE[u.user_id] = S.attendance;
    applyAttendanceToTeam();
    emitEvent('attendance.recorded', { user_id: u.user_id, employee_id: u.employee_id, mode: S.attendance.mode, recorded_at: S.attendance.waktu });
    emitEvent('employee.availability.changed', { user_id: u.user_id, employee_id: u.employee_id, availability: mode === 'onsite' ? 'ONSITE' : 'WFH' });
    audit('Presensi', 'Attendance', `${S.attendance.mode} via ${r.metode}`);
    toast(`${S.attendance.mode} tercatat ${S.attendance.waktu}`, 'success'); delete S.pendingMode; render();
  };
  panel();
});

/* ===== Daily Log ===== */
reg('dailylog', 'Daily Log', ['Absensi', 'Daily Log'], () => `
  <div class="grid g-main">
    <div class="card"><div class="card-h"><h3>Progres kerja hari ini</h3>${S.attendance ? lz(S.attendance.mode) : lz('Belum presensi', 'warning')}</div>
      <form class="card-b" id="logForm" novalidate>
        ${!S.attendance ? '<div class="banner warn"><i class=fi-rr-triangle-warning></i> <span>Anda belum presensi. Log tetap bisa disimpan, tetapi lakukan presensi di <a href="#presensi">Presensi Saya</a>.</span></div>' : ''}
        <div class="field"><label class="lbl" for="logSum">Ringkasan kerja <span class="req" aria-hidden="true">*</span></label><textarea class="input" id="logSum" placeholder="Apa yang Anda selesaikan hari ini?"></textarea><div class="err">Isi ringkasan, tautan task, atau commit.</div></div>
        <div class="form-grid">
          <div class="field"><label class="lbl" for="logTask">Tautan task </label><input class="input" id="logTask" placeholder="ASTA-231 atau URL"></div>
          <div class="field"><label class="lbl" for="logCommit">Tautan commit / PR</label><input class="input" id="logCommit" placeholder="github.com/org/repo/pull/12"></div>
          <div class="field"><label class="lbl" for="logHours">Jam kerja</label><input class="input" type="number" id="logHours" min="0" max="16" step="0.5" value="8"></div>
          <div class="field"><label class="lbl" for="logTime">Waktu submit (simulasi)</label><input class="input" type="time" id="logTime" value="${nowTime()}"></div>
        </div>
        <div class="row"><button class="btn btn-primary" type="submit">Simpan Daily Log</button><span class="caption">Dapat diedit sampai 23:59 hari ini · draft otomatis tersimpan</span></div>
      </form></div>
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Aturan kehadiran penuh</h3></div><div class="card-b caption stack">
        <div><i class=fi-rr-check></i> Isi Daily Log, <b>atau</b></div><div><i class=fi-rr-check></i> Tautkan task Jira/Trello/ClickUp, <b>atau</b></div><div><i class=fi-rr-check></i> Tautkan commit/PR Git.</div></div></div>
      <div class="card"><div class="card-h"><h3>Log terbaru</h3></div><div class="card-b"><ul class="timeline" id="logList"></ul></div></div>
    </div>
  </div>`, () => {
  const draft = JSON.parse(sessionStorage.getItem('hr_draft') || '{}');
  ['logSum', 'logTask', 'logCommit'].forEach(i => { if (draft[i]) $('#' + i).value = draft[i]; $('#' + i).addEventListener('input', () => { draft[i] = $('#' + i).value; sessionStorage.setItem('hr_draft', JSON.stringify(draft)); }); });
  const list = () => $('#logList').innerHTML = LOGS.slice(0, 5).map(l => `<li><b>${esc(l.nama)}</b> · ${fmtD(l.tgl)}<div>${esc(l.ringkasan)}</div><div class="caption">${l.task ? '<i class=fi-rr-link></i> ' + esc(l.task) : ''} ${l.commit ? '· <i class=fi-rr-shuffle></i> commit' : ''}</div></li>`).join('');
  list();
  $('#logForm').onsubmit = e => {
    e.preventDefault();
    const sum = $('#logSum').value.trim(), task = $('#logTask').value.trim(), commit = $('#logCommit').value.trim();
    const ok = sum || task || commit; $('#logSum').closest('.field').classList.toggle('has-err', !ok); if (!ok) return;
    const u = currentUser(), me = u.nama;
    LOGS.unshift({ id: Date.now(), tgl: iso(TODAY), nama: me, mode: S.attendance?.mode || '-', ringkasan: sum || task || commit, task, task_id: task || null, project_id: null, commit, pull_request_id: commit.includes('/pull/') ? commit.split('/pull/').pop() : null, time_log_id: null, source: commit ? 'PM/Git' : 'PM', jam: +$('#logHours').value });
    emitEvent('daily_log.submitted', { user_id: u.user_id, employee_id: u.employee_id, task_id: task || null, project_id: null, pull_request_id: commit.includes('/pull/') ? commit.split('/pull/').pop() : null });
    const row = TEAM_TODAY.find(t => t.nama === me);
    if (row) { row.load = Math.max(row.load, +$('#logHours').value || 1); row.task = task || sum || row.task; if (S.attendance) row.status = S.attendance.mode; }
    if (S.attendance) S.attendance.logged = sum || task || commit;
    let msg = 'Daily Log tersimpan — kehadiran penuh <i class=fi-rr-check-circle></i>';
    sessionStorage.removeItem('hr_draft'); toast(msg, 'success'); buildNav(); render();
  };
});

/* ===== Cuti & Izin ===== */
const leaveBadge = st => lz(st, { Disetujui: 'success', Menunggu: 'warning', Ditolak: 'danger' }[st] || 'neutral');
function leaveCal(y, m) {
  const startDow = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div class="lvday off"></div>');
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`, on = leaveOn(ds), today = ds === iso(TODAY);
    cells.push(`<div class="lvday${on.length ? ' has' : ''}${today ? ' today' : ''}" title="${esc(on.map(x => x.nama).join(', ')) || 'Tidak ada cuti'}"><span>${d}</span>${on.length ? `<i>${on.length}</i>` : ''}</div>`);
  }
  return `<div class="lvcal"><div class="lvdow">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<span>${x}</span>`).join('')}</div><div class="lvgrid">${cells.join('')}</div></div>`;
}
function submitLeave(me) {
  const type = $('#lvType').value, start = $('#lvStart').value, end = $('#lvEnd').value, reason = $('#lvReason').value.trim();
  const mark = (sel, on) => { const f = $(sel).closest('.field'); if (f) f.classList.toggle('has-err', on); };
  mark('#lvReason', !reason); mark('#lvEnd', false);
  if (!start || !end) return toast('Tanggal mulai dan selesai wajib diisi', 'warn');
  if (start > end) { mark('#lvEnd', true); return toast('Tanggal selesai tidak boleh sebelum tanggal mulai', 'warn'); }
  if (!reason) return toast('Alasan wajib diisi', 'warn');
  if (!me) return toast('Data karyawan untuk akun ini tidak ditemukan', 'error');
  const days = Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1);
  if (type === 'tahunan' && days > leaveBalance(me.employee_id)) return toast(`Saldo cuti tidak cukup (sisa ${leaveBalance(me.employee_id)} hari)`, 'warn');
  const overlap = LEAVES.some(l => l.employee_id === me.employee_id && l.status !== 'Ditolak' && !(end < l.start || start > l.end));
  if (overlap) return toast('Tanggal tumpang tindih dengan pengajuan lain', 'warn');
  const seq = Math.max(0, ...LEAVES.map(l => +String(l.id).split('-').pop() || 0)) + 1;
  const id = `LV-${TODAY.getFullYear()}-${String(seq).padStart(3, '0')}`;
  LEAVES.unshift({ id, employee_id: me.employee_id, nama: me.nama, type, start, end, reason, status: 'Menunggu', approver: '', created: iso(TODAY) });
  audit('Ajukan cuti', 'Cuti', `${me.nama} · ${LEAVE_TYPES[type]} ${start} s.d. ${end}`);
  persistDemo(); toast('Pengajuan cuti terkirim', 'success'); render();
}
function decideLeave(id, status) {
  const l = LEAVES.find(x => x.id === id); if (!l) return;
  l.status = status; l.approver = currentUser().nama;
  audit(status === 'Disetujui' ? 'Setujui cuti' : 'Tolak cuti', 'Cuti', `${l.nama} · ${l.start} s.d. ${l.end}`);
  persistDemo(); toast(`${l.nama}: ${status.toLowerCase()}`, status === 'Disetujui' ? 'success' : 'warn'); render();
}
reg('cuti', 'Cuti & Izin', ['Absensi', 'Cuti & Izin'], () => {
  const me = leaveEmp();
  const mine = me ? LEAVES.filter(l => l.employee_id === me.employee_id) : [];
  const pending = LEAVES.filter(l => l.status === 'Menunggu');
  const todayLv = leaveOn(iso(TODAY));
  const monthKey = iso(TODAY).slice(0, 7);
  const monthDays = LEAVES.filter(l => l.status === 'Disetujui' && l.start.slice(0, 7) === monthKey).reduce((a, l) => a + leaveDays(l), 0);
  const canApprove = ['hr', 'manager'].includes(S.role);
  return `
  <div class="grid g4 mb-12">
    ${me ? `<div class="card stat ok"><div class="k">Saldo cuti saya</div><div class="v">${leaveBalance(me.employee_id)} hari</div><div class="s muted">dari ${LEAVE_QUOTA} hari/tahun</div></div>` : ''}
    <div class="card stat inf"><div class="k">Cuti hari ini</div><div class="v">${todayLv.length}</div><div class="s muted">anggota</div></div>
    <div class="card stat warn"><div class="k">Menunggu approval</div><div class="v">${pending.length}</div><div class="s muted">pengajuan</div></div>
    <div class="card stat"><div class="k">Cuti bulan ini</div><div class="v">${monthDays} hari</div><div class="s muted">disetujui</div></div>
  </div>
  <div class="grid g-main">
    <div class="stack">
      <div class="card"><div class="card-h"><h3>Ajukan cuti / izin</h3></div>
        <form class="card-b" id="lvForm" novalidate>
          <div class="form-grid">
            <div class="field"><label class="lbl" for="lvType">Jenis <span class="req" aria-hidden="true">*</span></label><select class="input" id="lvType">${Object.entries(LEAVE_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
            <div class="field"><label class="lbl" for="lvStart">Mulai <span class="req" aria-hidden="true">*</span></label><input class="input" type="date" id="lvStart" value="${iso(TODAY)}"></div>
            <div class="field"><label class="lbl" for="lvEnd">Selesai <span class="req" aria-hidden="true">*</span></label><input class="input" type="date" id="lvEnd" value="${iso(TODAY)}"></div>
            <div class="field full"><label class="lbl" for="lvReason">Alasan <span class="req" aria-hidden="true">*</span></label><input class="input" id="lvReason" placeholder="Contoh: acara keluarga"><div class="err">Wajib diisi</div></div>
          </div>
          <div class="banner info" style="margin:12px 0 0"><i class=fi-rr-info></i> <span>Maksimal ${LEAVE_QUOTA} hari cuti tahunan per tahun. Pengajuan tidak boleh tumpang tindih.</span></div>
          <div class="row mt-10"><button class="btn btn-primary" type="submit">Kirim pengajuan</button><span class="caption">Approval oleh HR atau Manager.</span></div>
        </form></div>
      <div class="card"><div class="card-h"><h3>Pengajuan saya</h3>${lz(`${mine.length} entri`, 'neutral')}</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jenis</th><th>Tanggal</th><th>Hari</th><th>Status</th><th>Approver</th></tr></thead><tbody>
        ${mine.length ? mine.map(l => `<tr><td>${LEAVE_TYPES[l.type]}</td><td>${fmtD(l.start)}${l.end !== l.start ? ' – ' + fmtD(l.end) : ''}</td><td class="num">${leaveDays(l)}</td><td>${leaveBadge(l.status)}</td><td>${esc(l.approver || '—')}</td></tr>`).join('') : `<tr><td colspan="5"><div class="empty-state" style="padding:20px">Belum ada pengajuan.</div></td></tr>`}
      </tbody></table></div></div>
    </div>
    <div class="stack">
      ${canApprove ? `<div class="card"><div class="card-h"><h3>Menunggu persetujuan</h3>${pending.length ? lz(pending.length + ' baru', 'warning') : lz('Bersih', 'success')}</div><div class="card-b stack">
        ${pending.length ? pending.map(l => `<div class="lvreq"><div><b>${esc(l.nama)}</b><div class="caption">${LEAVE_TYPES[l.type]} · ${fmtD(l.start)}${l.end !== l.start ? ' – ' + fmtD(l.end) : ''} · ${leaveDays(l)} hari</div><div class="caption">${esc(l.reason)}</div></div><div class="row"><button class="btn btn-sm btn-primary" data-approve="${l.id}">Setujui</button><button class="btn btn-sm" data-reject="${l.id}">Tolak</button></div></div>`).join('') : '<div class="caption">Tidak ada pengajuan yang menunggu.</div>'}
      </div></div>` : ''}
      <div class="card"><div class="card-h"><h3>Kalender tim · ${BULAN[TODAY.getMonth()]} ${TODAY.getFullYear()}</h3></div><div class="card-b">
        ${leaveCal(TODAY.getFullYear(), TODAY.getMonth())}
        <div class="caption mt-8"><span class="lvdota"></span> ada anggota cuti · <span class="lvdott"></span> hari ini</div>
      </div></div>
    </div>
  </div>`;
}, () => {
  const me = leaveEmp();
  $('#lvForm').onsubmit = e => { e.preventDefault(); submitLeave(me); };
  $$('[data-approve]').forEach(b => b.onclick = () => decideLeave(b.dataset.approve, 'Disetujui'));
  $$('[data-reject]').forEach(b => b.onclick = () => decideLeave(b.dataset.reject, 'Ditolak'));
});

/* ===== Workload Malam ===== */
reg('workload', 'Workload Malam', ['Absensi', 'Workload Malam'], () => `
  <div class="banner info"><i class=fi-rr-moon></i> <span>Revisi/bugfix setelah <b>${esc(S.settings.nightThreshold)}</b> dapat diklaim. Mode kompensasi: <b>${S.settings.compensation === 'carryover' ? 'Carryover (masuk lebih siang H+1)' : 'Insentif lembur di payroll'}</b>. Approval: <b>${S.settings.claimMode === 'auto' ? 'otomatis bila terhubung commit/task' : 'manual Manajer'}</b>.</span></div>
  <div class="card">${table('workload', {
  rows: () => NIGHT.map(n => ({ ...n })), size: 6,
  cols: [
    { k: 'nama', label: 'Karyawan', fmt: r => person(r.nama) }, { k: 'tgl', label: 'Tanggal', fmt: r => fmtD(r.tgl) }, { k: 'waktu', label: 'Waktu submit', cls: 'tabular' },
    { k: 'alasan', label: 'Pekerjaan' }, { k: 'jam', label: 'Jam', cls: 'r num' },
    { k: 'tipe', label: 'Kompensasi', fmt: r => lz(r.tipe, r.tipe === 'Insentif' ? 'primary' : 'info') },
    { k: 'status', label: 'Status', fmt: r => lz(r.status) },
    { k: 'x', label: 'Aksi', sort: false, fmt: r => r.status === 'Pending' && ['hr', 'manager'].includes(S.role) ? `<button class="btn btn-sm btn-success" data-ap="${r.id}">Setujui</button> <button class="btn btn-sm btn-danger" data-rj="${r.id}">Tolak</button>` : '—' }
  ],
  after: h => {
    $$('[data-ap]', h).forEach(b => b.onclick = () => { const n = NIGHT.find(x => x.id == b.dataset.ap); n.status = 'Approved'; emitEvent('night_claim.approved', { claim_id: n.id, employee_id: EMP.find(e => e.nama === n.nama)?.employee_id, hours: n.jam }); audit('Approve', 'Klaim malam #' + n.id, `${n.tipe} ${n.jam} jam — ${n.nama}`); toast(`Klaim ${n.nama} disetujui` + (n.tipe === 'Carryover' ? ' · carryover H+1 dihitung otomatis' : ' · masuk payroll'), 'success'); persistDemo(); buildNav(); paintAll(); });
    $$('[data-rj]', h).forEach(b => b.onclick = () => { const n = NIGHT.find(x => x.id == b.dataset.rj); n.status = 'Rejected'; audit('Reject', 'Klaim malam #' + n.id, n.nama); toast('Klaim ditolak', 'warn'); persistDemo(); buildNav(); paintAll(); });
  }
})}</div>`, () => paintAll());

/* ===== Rekap Tim ===== */
let rekapFilterStatus = '';

function showTeamDetail(t) {
  if (!t) return;
  const emp = EMP.find(e => e.nama === t.nama) || {};
  const logs = LOGS.filter(l => l.nama === t.nama);
  const p = Math.round(t.load / t.cap * 100);
  const isOk = t.status.includes('Onsite');
  const isInf = t.status.includes('WFH');
  const isWarn = t.status.includes('Belum');
  const statusCls = isOk ? 'success' : isInf ? 'info' : isWarn ? 'warning' : 'danger';
  const iconStatus = isOk ? 'fi-rr-building' : isInf ? 'fi-rr-home' : isWarn ? 'fi-rr-clock' : 'fi-rr-cross-circle';

  const body = `
    <div class="stack gap-16">
      <!-- Header Profile Card -->
      <div class="row" style="gap:14px;align-items:center;padding:12px 14px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--r-md)">
        ${av(t.nama, 2)}
        <div class="flex-1">
          <div class="row gap-8 ai-c">
            <h3 class="m-0 fs-card fw-700">${esc(t.nama)}</h3>
            ${lz(t.tipe, t.tipe === 'Tetap' ? 'primary' : 'info')}
          </div>
          <div class="caption" style="margin-top:2px;color:var(--text-subtle)">
            <b>${esc(emp.jabatan || 'Staff')}</b> · Tim <b>${esc(t.tim)}</b>
          </div>
        </div>
      </div>

      <!-- Quick Metrics Grid -->
      <div class="grid g2 gap-10">
        <div class="card card-b p-12 bd">
          <div class="caption c-secondary">Status Absensi Hari Ini</div>
          <div class="row gap-6 mt-4 ai-c">
            <i class="${iconStatus}" style="font-size:var(--fs-card);color:var(--${statusCls})"></i>
            <b class="fs-table">${esc(t.status)}</b>
          </div>
          <div class="caption mt-4 c-muted">
            ${isOk ? 'Wifi Kantor "Asta" (IP: 182.253.11.45)' : isInf ? 'Lokasi WFH: Jakarta Selatan (GPS Terverifikasi)' : 'Belum tercatat absensi hari ini'}
          </div>
        </div>
        <div class="card card-b p-12 bd">
          <div class="caption c-secondary">Beban Kerja Harian</div>
          <div class="row jc-sb mt-4 ai-c">
            <b class="fs-body">${t.load} / ${t.cap} SP</b>
            <span class="caption num fw-600">${p}%</span>
          </div>
          <div class="bar ${p > 100 ? 'bad' : p > 85 ? 'warn' : 'ok'}" style="margin-top:6px"><i style="width:${Math.min(p, 100)}%"></i></div>
          <div class="caption" style="margin-top:4px;color:${p > 100 ? 'var(--danger)' : 'var(--text-muted)'}">
            ${p > 100 ? 'Overload — perlu pembagian tugas' : p >= 85 ? 'Kapasitas Penuh' : 'Kapasitas Normal'}
          </div>
        </div>
      </div>

      <!-- Task & Progres Hari Ini -->
      <div class="card card-b bd">
        <div class="row gap-6 ai-c mb-8">
          <i class="fi-rr-clipboard-list c-primary"></i>
          <b class="fs-table">Task & Aktivitas Aktif</b>
        </div>
        <div style="background:var(--surface-3);padding:10px 12px;border-radius:6px;margin-bottom:8px">
          <div class="fs-micro fw-700 c-primary">TASK HARI INI:</div>
          <div class="fs-table fw-600 c-strong mt-2">${esc(t.task)}</div>
        </div>
        ${logs.length ? `
          <div class="caption mb-4">Ringkasan Daily Log Terakhir:</div>
          <div style="margin:0;font-size:var(--fs-table);color:var(--text-body);background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:8px 10px;line-height:1.5">
            ${esc(logs[0].ringkasan)}
          </div>
          ${logs[0].commit ? `<div class="caption mt-6"><i class="fi-rr-code-commit"></i> Commit: <a class="c-primary underline" href="https://${esc(logs[0].commit)}" target="_blank">${esc(logs[0].commit)}</a></div>` : ''}
        ` : `<div class="caption muted" style="font-style:italic">Belum ada submission daily log untuk hari ini.</div>`}
      </div>

      <!-- Informasi Kontak & Karyawan -->
      <div class="card card-b bd">
        <div class="row gap-6 ai-c mb-8">
          <i class="fi-rr-user c-primary"></i>
          <b class="fs-table">Informasi Karyawan</b>
        </div>
        <dl class="kv" style="grid-template-columns:100px 1fr;gap:6px 10px;font-size:var(--fs-caption)">
          <dt>Email</dt><dd>${esc(emp.email || '-')}</dd>
          <dt>Tim</dt><dd>${esc(t.tim)}</dd>
          <dt>Atasan</dt><dd>${esc(emp.atasan || '-')}</dd>
          <dt>Tipe Pekerja</dt><dd>${esc(t.tipe)}</dd>
        </dl>
      </div>

      <!-- Riwayat Log Singkat -->
      ${logs.length > 1 ? `
        <div class="card card-b bd">
          <b style="font-size:var(--fs-caption);margin-bottom:8px;display:block">Riwayat Log Sebelumnya</b>
          <div class="stack gap-8">
            ${logs.slice(1).map(l => `
              <div style="font-size:var(--fs-caption);border-bottom:1px solid var(--border);padding-bottom:6px">
                <div class="row jc-sb">
                  <b>${fmtD(l.tgl)}</b>
                  <span class="caption">${l.jam} jam · ${l.mode}</span>
                </div>
                <div class="muted">${esc(l.ringkasan)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  const foot = `
    <button class="btn" onclick="closeDrawer()">Tutup</button>
    <button class="btn btn-primary" id="btnNudgeEmployee"><i class="fi-rr-paper-plane"></i> Kirim Pesan / Notif</button>
  `;

  openDrawer('Detail Anggota Tim — ' + t.nama, body, foot);
  if ($('#btnNudgeEmployee')) {
    $('#btnNudgeEmployee').onclick = () => {
      simToast(`Notifikasi terkirim ke ${t.nama}`, 'success');
      audit('Kirim Pesan', 'Rekap Tim', `Pesan ke ${t.nama}`);
      closeDrawer();
    };
  }
}

reg('rekap', 'Rekap Tim', ['Absensi', 'Rekap Tim'], () => `
  <div class="grid g4 mb-16" id="rekapStatCards">
    ${['Hadir Onsite', 'Hadir WFH', 'Belum Submit Progres', 'Tanpa Keterangan'].map(s => {
      const count = TEAM_TODAY.filter(t => t.status === s).length;
      const isOk = s.includes('Onsite'), isInf = s.includes('WFH'), isWarn = s.includes('Belum');
      const cls = isOk ? 'ok' : isInf ? 'inf' : isWarn ? 'warn' : 'bad';
      const isActive = rekapFilterStatus === s;
      return `
        <div class="card stat interactive ${cls} ${isActive ? 'active-stat' : ''}" data-stat="${s}" title="Klik untuk memfilter dan melihat detail anggota">
          <div class="k">${s}</div>
          <div class="v">${count}</div>
          <div class="stat-click-hint"><i class="fi-rr-eye"></i> Klik untuk filter & detail</div>
        </div>`;
    }).join('')}
  </div>
  <div class="tabs" id="rekTabs">
    <button class="on" data-t="tbl"><i class="fi-rr-table"></i> Tabel Anggota</button>
    <button data-t="load"><i class="fi-rr-chart-histogram"></i> Dashboard Workload</button>
  </div>
  <div id="rekBody"></div>`, () => {
  const show = t => {
    $$('#rekTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'tbl') {
      $('#rekBody').innerHTML = `<div class="card">${table('rekap', {
        rows: () => {
          let rows = TEAM_TODAY.map((item, i) => ({ id: i + 1, ...item }));
          if (rekapFilterStatus) {
            rows = rows.filter(r => r.status === rekapFilterStatus);
          }
          return rows;
        },
        toolbar: () => `
          <select class="input fw-500" id="fStatus">
            <option value="" ${rekapFilterStatus === '' ? 'selected' : ''}>— Semua Status (${TEAM_TODAY.length}) —</option>
            ${['Hadir Onsite', 'Hadir WFH', 'Belum Submit Progres', 'Tanpa Keterangan'].map(s => `
              <option value="${s}" ${rekapFilterStatus === s ? 'selected' : ''}>${s} (${TEAM_TODAY.filter(x => x.status === s).length})</option>
            `).join('')}
          </select>
          ${rekapFilterStatus ? `<button class="btn btn-sm btn-outline" id="btnResetRekapFilter"><i class="fi-rr-cross-small"></i> Reset Filter</button>` : ''}
        `,
        cols: [
          { k: 'nama', label: 'Karyawan', fmt: r => person(r.nama, r.tim) },
          { k: 'tipe', label: 'Tipe', fmt: r => lz(r.tipe, r.tipe === 'Tetap' ? 'primary' : 'info') },
          { k: 'status', label: 'Status Absensi', fmt: r => lz(r.status) },
          { k: 'task', label: 'Task Harian', fmt: r => `<div class="fw-500">${esc(r.task)}</div>` },
          { k: 'load', label: 'Beban (SP)', cls: 'r num', fmt: r => {
            const p = Math.round(r.load / r.cap * 100);
            return `<div style="display:inline-block;text-align:right"><div><b>${r.load}/${r.cap}</b></div><div class="caption ${p > 100 ? 'down' : ''}">${p}%</div></div>`;
          } },
          { k: 'aksi', label: 'Aksi', sort: false, cls: 'r', fmt: r => `<button class="btn btn-sm btn-outline" data-team-detail="${r.nama}" style="padding:4px 10px"><i class="fi-rr-eye"></i> Detail</button>` }
        ],
        onRow: id => {
          const item = TEAM_TODAY[id - 1];
          if (item) showTeamDetail(item);
        },
        after: h => {
          const fs = $('#fStatus', h);
          if (fs) {
            fs.onchange = () => {
              rekapFilterStatus = fs.value;
              updateStatCardsHighlight();
              paintTable('rekap');
            };
          }
          const rst = $('#btnResetRekapFilter', h);
          if (rst) {
            rst.onclick = () => {
              rekapFilterStatus = '';
              updateStatCardsHighlight();
              paintTable('rekap');
            };
          }
          $$('[data-team-detail]', h).forEach(btn => {
            btn.onclick = e => {
              e.stopPropagation();
              const item = TEAM_TODAY.find(x => x.nama === btn.dataset.teamDetail);
              if (item) showTeamDetail(item);
            };
          });
        }
      })}</div>`;
      paintTable('rekap');
    } else {
      $('#rekBody').innerHTML = `<div class="card"><div class="card-h" style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <h3 class="m-0">Kapasitas & Beban Kerja (Story Point Harian)</h3>
          <span class="caption">Klik kartu untuk melihat rincian progres & data karyawan</span>
        </div>
        <span class="badge" style="background:var(--primary-tint);color:var(--primary-fg)">Kapasitas standar: 8 SP</span>
      </div>
      <div class="card-b stack gap-10">
        ${TEAM_TODAY.map(t => {
          const p = Math.round(t.load / t.cap * 100);
          return `
            <div class="workload-card-item" data-team-workload="${t.nama}">
              <div class="row jc-sb ai-c">
                <div class="row gap-10 ai-c">
                  ${av(t.nama, 1)}
                  <div>
                    <div class="row gap-6 ai-c">
                      <b class="c-strong">${esc(t.nama)}</b>
                      <span class="caption muted">(${esc(t.tim)})</span>
                      ${lz(t.status)}
                    </div>
                    <div class="caption mt-2 c-muted">Task: ${esc(t.task)}</div>
                  </div>
                </div>
                <div class="ta-r">
                  <div class="num fw-700 fs-body">${t.load}/${t.cap} SP <span style="font-size:var(--fs-caption);font-weight:normal;color:var(--text-muted)">(${p}%)</span></div>
                  <button class="btn btn-sm btn-outline" style="padding:2px 8px;font-size:var(--fs-micro);margin-top:4px"><i class="fi-rr-eye"></i> Detail</button>
                </div>
              </div>
              <div class="bar ${p > 100 ? 'bad' : p > 85 ? 'warn' : 'ok'}" style="margin-top:8px"><i style="width:${Math.min(p, 100)}%"></i></div>
              ${p > 100 ? '<div class="caption down mt-4 fw-600"><i class="fi-rr-triangle-warning"></i> Overload kapasitas — pertimbangkan redistribusi task</div>' : ''}
            </div>`;
        }).join('')}</div></div>`;

      $$('[data-team-workload]').forEach(card => {
        card.onclick = () => {
          const item = TEAM_TODAY.find(x => x.nama === card.dataset.teamWorkload);
          if (item) showTeamDetail(item);
        };
      });
    }
  };

  const updateStatCardsHighlight = () => {
    $$('#rekapStatCards [data-stat]').forEach(card => {
      card.classList.toggle('active-stat', card.dataset.stat === rekapFilterStatus);
    });
  };

  // Wire up stat cards click
  $$('#rekapStatCards [data-stat]').forEach(card => {
    card.onclick = () => {
      const s = card.dataset.stat;
      if (rekapFilterStatus === s) {
        rekapFilterStatus = '';
        toast('Filter status dibatalkan', 'info');
      } else {
        rekapFilterStatus = s;
        const matching = TEAM_TODAY.filter(t => t.status === s);
        toast(`Memfilter status: ${s} (${matching.length} orang)`, 'info');
      }
      updateStatCardsHighlight();
      show('tbl');
    };
  });

  $$('#rekTabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  show('tbl');
});

/* ===== Karyawan ===== */
function empForm(e = {}) {
  return `<form id="empForm" class="form-grid" novalidate>
    <div class="field"><label class="lbl" for="eNama">Nama <span class="req" aria-hidden="true">*</span></label><input class="input" id="eNama" value="${esc(e.nama)}"><div class="err">Wajib diisi</div></div>
    <div class="field"><label class="lbl" for="eEmail">Email <span class="req" aria-hidden="true">*</span></label><input class="input" id="eEmail" type="email" value="${esc(e.email)}"><div class="err">Email tidak valid</div></div>
    <div class="field"><label class="lbl" for="eTipe">Tipe pekerja</label><select class="input" id="eTipe">${['Tetap', 'Freelance', 'PKL'].map(t => `<option ${e.tipe === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label class="lbl" for="eTim">Tim</label><input class="input" id="eTim" value="${esc(e.tim || 'Engineering')}"></div>
    <div class="field"><label class="lbl" for="eJab">Jabatan</label><input class="input" id="eJab" value="${esc(e.jabatan)}"></div>
    <div class="field"><label class="lbl" for="eAtasan">Atasan</label><input class="input" id="eAtasan" value="${esc(e.atasan)}"></div>
    <div class="field"><label class="lbl" for="eGaji">Gaji pokok (Tetap)</label><input class="input" id="eGaji" type="number" value="${e.gaji || 0}"></div>
    <div class="field"><label class="lbl" for="eRate">Hourly rate (Freelance)</label><input class="input" id="eRate" type="number" value="${e.rate || 0}"></div>
  </form>`;
}
function saveEmp(existing) {
  const nama = $('#eNama').value.trim(), email = $('#eEmail').value.trim();
  const okN = !!nama, okE = /^\S+@\S+\.\S+$/.test(email);
  $('#eNama').closest('.field').classList.toggle('has-err', !okN); $('#eEmail').closest('.field').classList.toggle('has-err', !okE);
  if (!okN || !okE) return false;
  const d = { nama, email, tipe: $('#eTipe').value, tim: $('#eTim').value, jabatan: $('#eJab').value, atasan: $('#eAtasan').value, gaji: +$('#eGaji').value, rate: +$('#eRate').value };
  if (existing) Object.assign(existing, d); else EMP.push(employeeIdentity({ id: Date.now(), tunj: 0, status: 'Aktif', masuk: iso(TODAY), ...d }));
  emitEvent(existing ? 'employee.updated' : 'employee.created', { employee_id: existing?.employee_id || EMP.at(-1)?.employee_id, user_id: existing?.user_id || EMP.at(-1)?.user_id, nama });
  audit(existing ? 'Ubah' : 'Tambah', 'Karyawan', nama); toast('Data karyawan disimpan', 'success'); return true;
}
reg('karyawan', 'Karyawan', ['Karyawan'], () => `
  ${S.role === 'hr' && contractAlerts().length ? `<div class="banner warn"><i class=fi-rr-triangle-warning></i> <span><b>${contractAlerts().length} kontrak berakhir ≤ 60 hari:</b> ${contractAlerts().map(({ e, c }) => `<a href="#" data-ctr="${e.id}">${esc(e.nama)} (${c.daysLeft} hari)</a>`).join(', ')}</span></div>` : ''}
  <div class="card">${table('emp', {
  rows: () => EMP, size: 8,
  bulk: '<button class="btn btn-sm" id="bulkExport">Ekspor CSV</button> <button class="btn btn-sm" id="bulkMsg">Kirim pengumuman <span class="sim-badge">Simulasi</span></button>',
  toolbar: () => `<div class="row" id="empChips">${['Semua', 'Tetap', 'Freelance', 'PKL'].map(c => `<button class="chip ${(TBL.emp.f || 'Semua') === c ? 'on' : ''}" data-f="${c}">${c}</button>`).join('')}</div>`,
  cols: [
    { k: 'nama', label: 'Nama', fmt: r => person(r.nama, r.email) },
    { k: 'tipe', label: 'Tipe', fmt: r => lz(r.tipe, { Tetap: 'primary', Freelance: 'info', PKL: 'warning' }[r.tipe]) },
    { k: 'tim', label: 'Tim' }, { k: 'jabatan', label: 'Jabatan' }, { k: 'atasan', label: 'Atasan' }, { k: 'status', label: 'Status', fmt: r => lz(r.status) }
  ],
  onRow: id => { const e = EMP.find(x => x.id === id); empDrawer(e); },
  after: h => {
    $$('[data-f]', h).forEach(b => b.onclick = () => { TBL.emp.f = b.dataset.f; TBL.emp.page = 1; paintTable('emp'); });
    const bx = $('#bulkExport', h); if (bx) bx.onclick = () => {
      const ids = TBL.emp.sel.size ? [...TBL.emp.sel] : EMP.map(e => e.id);
      const rows = [['employee_id', 'user_id', 'nama', 'email', 'tipe', 'tim', 'jabatan', 'atasan', 'status'], ...EMP.filter(e => ids.includes(e.id)).map(e => [e.employee_id, e.user_id, e.nama, e.email, e.tipe, e.tim, e.jabatan, e.atasan, e.status])];
      downloadCsv(`karyawan-${iso(TODAY)}.csv`, rows);
      toast(`${ids.length} karyawan diekspor ke CSV`, 'success');
    };
    const bm = $('#bulkMsg', h); if (bm) bm.onclick = () => simToast('Pengumuman terkirim', 'success');
  }
})}</div>`, () => {
  $$('[data-ctr]').forEach(a => a.onclick = ev => { ev.preventDefault(); empDrawer(EMP.find(x => x.id === +a.dataset.ctr), 'kontrak'); });
  const t = TBL.emp, base = t.rows; t.rows = () => base().filter(e => !t.f || t.f === 'Semua' || e.tipe === t.f); paintTable('emp');
}, () => `<button class="btn btn-primary" id="btnAddEmp">+ Tambah Karyawan</button>`);
/* ===== Employee 360 (HR-100 3.2) ===== */
function contractInfo(e) {
  const pkl = e.tipe === 'PKL' ? PKL.find(p => p.employee_id === e.employee_id || p.nama === e.nama) : null;
  const k = pkl ? { jenis: 'PKL', mulai: pkl.mulai, selesai: pkl.selesai, probation_end: null } : (EMP_360[e.id]?.kontrak || { jenis: e.tipe === 'Freelance' ? 'Freelance' : 'PKWTT', mulai: e.masuk, selesai: null, probation_end: null });
  const today = iso(TODAY), daysLeft = k.selesai ? Math.round((parse(k.selesai) - parse(today)) / 86400000) : null;
  const status = e.status !== 'Aktif' ? 'Nonaktif' : daysLeft !== null && daysLeft < 0 ? 'Berakhir' : k.probation_end && k.probation_end > today ? 'Probation' : 'Aktif';
  const alert = daysLeft === null || daysLeft < 0 || e.status !== 'Aktif' ? null : daysLeft <= 30 ? 'danger' : daysLeft <= 60 ? 'warn' : null;
  return { ...k, daysLeft, status, alert };
}
const contractAlerts = () => EMP.filter(e => e.status === 'Aktif' && e.tipe !== 'PKL').map(e => ({ e, c: contractInfo(e) })).filter(x => x.c.alert);
function empPayHistory(e) {
  if (e.tipe === 'PKL') return [];
  return PAYRUN.map(r => ({ r, s: runSlips(r).find(x => x.e.id === e.id) })).filter(x => x.s).map(({ r, s }) => ({ id: r.id, periode: r.periode, status: r.status, gross: s.gross, net: s.net }));
}
function empProjects(e) {
  return PM_PROJECT_MEMBERS.filter(m => m.employee_id === e.employee_id).map(m => ({
    ...m, nama: PM_PROJECT_NAMES[m.project_id] || m.project_id,
    approved: PM_TIME_LOGS.filter(l => l.employee_id === e.employee_id && l.project_id === m.project_id && l.approval_status === 'Approved').reduce((a, l) => a + l.duration_hours, 0),
    logged: LOGS.filter(l => l.nama === e.nama && l.project_id === m.project_id).reduce((a, l) => a + (+l.jam || 0), 0)
  }));
}
const EMP_TABS = [['pribadi', 'Data pribadi'], ['kontrak', 'Kontrak'], ['dokumen', 'Dokumen'], ['cuti', 'Cuti'], ['payroll', 'Payroll'], ['proyek', 'Proyek/PM'], ['aset', 'Aset & Onboarding']];
function empDrawer(e, tab = 'pribadi') {
  const canPay = ['hr', 'finance'].includes(S.role), c = contractInfo(e);
  const tabs = EMP_TABS.filter(([k]) => k !== 'payroll' || canPay);
  if (!tabs.some(([k]) => k === tab)) tab = 'pribadi';
  const kv = rows => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const P = {
    pribadi: () => kv([
      ['Email', esc(e.email)], ['Tipe', lz(e.tipe, { Tetap: 'primary', Freelance: 'info', PKL: 'warning' }[e.tipe])], ['Tim', esc(e.tim)], ['Jabatan', esc(e.jabatan)],
      ['Atasan', esc(e.atasan)], ['Bergabung', fmtD(e.masuk)], ['Status', lz(e.status, e.status === 'Aktif' ? 'success' : 'neutral')],
      ['Availability', lz(leaveOn(iso(TODAY)).some(l => l.employee_id === e.employee_id) ? 'Cuti hari ini' : ({ AVAILABLE: 'Tersedia', INACTIVE: 'Nonaktif' }[e.availability] || e.availability), 'neutral')],
      ['Kapasitas', e.capacity_weekly_hours ? `${e.capacity_weekly_hours} jam/minggu` : '—'],
      ['Skills', e.skills.length ? `<span class="skill-tags">${e.skills.map(x => `<span class="skill-tag">${esc(x)}</span>`).join('')}</span>` : '<span class="caption">Belum diisi</span>']
    ]),
    kontrak: () => `${kv([['Jenis', esc(c.jenis)], ['Mulai', fmtD(c.mulai)], ['Selesai', c.selesai ? fmtD(c.selesai) : 'Tidak terbatas'], ['Sisa', c.daysLeft === null ? '—' : c.daysLeft < 0 ? 'Sudah berakhir' : `${c.daysLeft} hari`],
        ['Probation', c.probation_end ? `s.d. ${fmtD(c.probation_end)}` : '—'], ['Status', lz(c.status, { Aktif: 'success', Probation: 'warning', Berakhir: 'danger' }[c.status] || 'neutral')]])}`,
    dokumen: () => [`Kontrak ${c.jenis}.pdf`, 'KTP.jpg', 'NPWP.pdf'].map(d => `<div class="row py-4"><i class=fi-rr-clip></i> ${esc(d)}<span class="spacer"></span>${S.role === 'hr' ? '<a href="#" data-dl>Unduh <span class="sim-badge">Simulasi</span></a>' : lz('Terbatas')}</div>`).join(''),
    cuti: () => `<div class="row py-4"><span>Saldo cuti tahunan</span><span class="spacer"></span><b>${e.tipe === 'PKL' ? '—' : leaveBalance(e.employee_id) + ' / ' + LEAVE_QUOTA + ' hari'}</b></div>
      ${LEAVES.filter(l => l.employee_id === e.employee_id).map(l => `<div class="row py-4"><span>${LEAVE_TYPES[l.type]} · ${fmtD(l.start)}${l.end !== l.start ? ' – ' + fmtD(l.end) : ''}</span><span class="spacer"></span>${leaveBadge(l.status)}</div>`).join('') || '<div class="caption">Belum ada riwayat cuti.</div>'}`,
    payroll: () => { const h = empPayHistory(e); return h.length ? `<div class="kv mb-10"><dt>${e.tipe === 'Freelance' ? 'Hourly rate' : 'Gaji pokok'}</dt><dd class="num">${e.tipe === 'Freelance' ? rp(e.rate) + '/jam' : rp(e.gaji)}</dd></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Periode</th><th class="num">Gross</th><th class="num">Net</th><th>Status</th></tr></thead><tbody>${h.map(r => `<tr><td>${r.periode}</td><td class="num">${rp(r.gross)}</td><td class="num">${rp(r.net)}</td><td>${lz(r.status, r.status === 'Paid' ? 'success' : 'warning')}</td></tr>`).join('')}</tbody></table></div>
      <div class="caption mt-6">Periode Draft = estimasi; finalisasi oleh Finance.</div>${`<div class="mt-12">${integPanel(['fin_pay'], 'Sinkron dengan Finance')}</div>`}` : `<div class="caption">${e.tipe === 'PKL' ? 'Peserta PKL tidak masuk payroll.' : `Belum ada periode payroll — mulai bekerja ${fmtD(e.masuk)}.`}</div>`; },
    proyek: () => { const pr = empProjects(e); return (pr.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Proyek</th><th>Peran</th><th class="num">Jam approved PM</th><th class="num">Jam daily log</th></tr></thead><tbody>${pr.map(m => `<tr><td><b>${esc(m.nama)}</b><div class="caption tabular">${m.project_id}</div></td><td>${esc(m.role)}</td><td class="num">${m.approved || '—'}</td><td class="num">${m.logged || '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="caption mt-6">Sumber: PM (project member & time log approved). HR hanya membaca.</div>` : '<div class="caption">Belum terdaftar di proyek PM.</div>') + `<div class="mt-12">${integPanel(['pm_emp', 'pm_leave', 'pm_time'], 'Sinkron dengan PM')}</div>`; },
    aset: () => { const a = EMP_360[e.id]?.aset || []; const baru = (parse(iso(TODAY)) - parse(e.masuk)) / 86400000 < 90;
      const fresh = e.masuk > iso(TODAY);
      const ob = [['Akun email & SSO', !fresh], ['Akses tools (PM, Git)', !fresh], ['Perangkat diserahkan', a.length > 0 || e.tipe !== 'Tetap'], ['Orientasi & NDA', !baru || e.tipe === 'PKL'], ['Review probation', !baru]];
      return `<h3 class="mb-8">Aset</h3>${a.length ? a.map(x => `<div class="row py-4"><i class=fi-rr-laptop></i> ${esc(x)}</div>`).join('') : '<div class="caption">Tidak ada aset perusahaan.</div>'}
      <div class="sep"></div><h3 class="mb-8">Onboarding</h3>${ob.map(([l, ok]) => `<div class="row py-4"><i class="${ok ? 'fi-rr-check-circle' : 'fi-rr-circle'}" aria-hidden="true"></i> ${l}<span class="spacer"></span>${lz(ok ? 'Selesai' : 'Belum', ok ? 'success' : 'warning')}</div>`).join('')}
      <div class="caption mt-6">Read-only di prototype.</div>`; }
  };
  openDrawer(e.nama, `
    <div class="person mb-12">${av(e.nama)}<div><h3>${esc(e.nama)}</h3><div class="caption">${esc(e.jabatan)} · ${esc(e.tim)}</div><div class="caption tabular">${e.employee_id} · ${e.user_id}</div></div></div>
    ${c.alert ? `<div class="banner ${c.alert} mb-10"><i class=fi-rr-triangle-warning></i> <span>${c.jenis === 'PKL' ? 'Periode PKL' : 'Kontrak'} berakhir dalam <b>${c.daysLeft} hari</b> (${fmtD(c.selesai)}). ${c.jenis === 'PKL' ? 'Pastikan evaluasi & sertifikat siap.' : 'Siapkan perpanjangan atau offboarding.'}</span></div>` : ''}
    <div class="tabs emp-tabs" id="empTabs" role="tablist" aria-label="Detail karyawan">${tabs.map(([k, l]) => `<button type="button" role="tab" id="et-${k}" data-t="${k}" aria-controls="empPanel">${l}</button>`).join('')}</div>
    <div id="empPanel" role="tabpanel"></div>`,
    S.role === 'hr' ? '<button class="btn" id="dEdit">Ubah</button><button class="btn btn-danger" id="dOff">Nonaktifkan</button>' : '');
  const draw = () => {
    $('#empPanel').innerHTML = P[tab]();
    $('#empPanel').setAttribute('aria-labelledby', 'et-' + tab);
    $$('#empTabs button').forEach(b => { const on = b.dataset.t === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('[data-dl]').forEach(a => a.onclick = ev => { ev.preventDefault(); simToast('Mengunduh dokumen (dicatat di audit log)', 'info'); audit('Unduh', 'Dokumen', e.nama); });
  };
  $$('#empTabs button').forEach(b => {
    b.onclick = () => { tab = b.dataset.t; draw(); };
    b.onkeydown = ev => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      const all = $$('#empTabs button'), i = all.indexOf(b);
      const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
      tab = all[j].dataset.t; draw(); all[j].focus();
    };
  });
  draw();
  if ($('#dEdit')) $('#dEdit').onclick = () => { closeDrawer(); openModal('Ubah Karyawan', empForm(e), '<button class="btn" id="mCancel">Batal</button><button class="btn btn-primary" id="mSave">Simpan</button>'); $('#mCancel').onclick = closeModal; $('#mSave').onclick = () => { if (saveEmp(e)) { closeModal(); paintAll(); } }; };
  if ($('#dOff')) $('#dOff').onclick = () => { e.status = e.status === 'Aktif' ? 'Nonaktif' : 'Aktif'; audit('Ubah status', 'Karyawan', `${e.nama} → ${e.status}`); toast('Status diperbarui', 'success'); closeDrawer(); paintAll(); };
}
/* ===== Lowongan ===== */
function jobForm(j = {}) {
  return `<form id="jobForm" class="stack gap-16" novalidate>
    <div class="form-grid">
      <div class="field full">
        <label class="lbl" for="jJudul">Posisi / Judul Lowongan <span class="req" aria-hidden="true">*</span></label>
        <input class="input" id="jJudul" value="${esc(j.judul || '')}" placeholder="Contoh: Senior Backend Engineer">
        <div class="err">Wajib diisi</div>
      </div>
      <div class="field">
        <label class="lbl" for="jTim">Tim / Divisi</label>
        <input class="input" id="jTim" value="${esc(j.tim || 'Engineering')}" placeholder="Engineering, Design, QA, PMO...">
      </div>
      <div class="field">
        <label class="lbl" for="jLevel">Level Jabatan</label>
        <select class="input" id="jLevel">
          ${['Junior', 'Mid', 'Senior', 'Lead'].map(l => `<option ${j.level === l ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label class="lbl" for="jLok">Lokasi Kerja</label>
        <input class="input" id="jLok" value="${esc(j.lokasi || 'Hybrid — Jakarta')}" placeholder="Hybrid, WFH, Onsite...">
      </div>
      <div class="field">
        <label class="lbl" for="jStatus">Status Publikasi</label>
        <select class="input" id="jStatus">
          ${['Draft', 'Published', 'Closed'].map(l => `<option ${j.status === l ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
    </div>

    <!-- Multi-Skill dengan Level Input -->
    <div class="field">
      <div class="row jc-sb ai-c mb-6">
        <label class="lbl" style="margin:0;font-weight:600;display:flex;align-items:center;gap:6px">
          <i class="fi-rr-star c-primary"></i> Keahlian / Skill yang Dibutuhkan (Multi-Skill & Level) *
        </label>
        <span class="caption c-muted" id="skillCountText">0 Skill terdaftar</span>
      </div>

      <div class="skill-box-container">
        <!-- Input Row -->
        <div class="row" style="gap:8px;align-items:flex-end;margin-bottom:10px">
          <div style="flex:2;min-width:200px">
            <label class="lbl fs-micro c-muted mb-4" for="newSkillName">Nama Keahlian / Teknologi</label>
            <input class="input" id="newSkillName" placeholder="Ketik nama skill (misal: React, Node.js, PostgreSQL...)" style="height:38px">
          </div>
          <div style="flex:1;min-width:140px">
            <label class="lbl fs-micro c-muted mb-4" for="newSkillLevel">Tingkat Kemahiran (Level)</label>
            <select class="input" id="newSkillLevel" style="height:38px">
              <option value="Junior">Pemula (Junior)</option>
              <option value="Mid" selected>Menengah (Mid)</option>
              <option value="Senior">Mahir (Senior)</option>
              <option value="Lead">Ahli (Lead / Expert)</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" id="btnAddSkillBtn" style="height:38px;padding:0 16px;white-space:nowrap">
            <i class="fi-rr-plus"></i> Tambah Skill
          </button>
        </div>

        <!-- Quick Recommendations -->
        <div class="row gap-6 ai-c mb-12 wrap">
          <span class="caption fs-micro c-muted">Rekomendasi Cepat:</span>
          ${['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Figma', 'Docker', 'Python', 'Go', 'Cypress', 'Git', 'AWS'].map(tag => `
            <button type="button" class="chip" data-quick-skill="${tag}" style="font-size:var(--fs-micro);height:24px;padding:0 8px">+ ${tag}</button>
          `).join('')}
        </div>

        <!-- Container Daftar Skill yang Sudah Ditambahkan -->
        <div style="border-top:1px dashed var(--border);padding-top:10px">
          <div class="fs-micro fw-600 c-muted mb-6">DAFTAR SKILL DIPERLUKAN:</div>
          <div id="skillsChipsContainer" class="skill-chips-wrap"></div>
        </div>
      </div>
      <div class="err" id="skillErr" style="color:var(--danger);font-size:var(--fs-caption);display:none;margin-top:4px">Tambahkan minimal 1 skill untuk posisi ini</div>
    </div>

    <div class="field">
      <label class="lbl" for="jDesk">Deskripsi & Tanggung Jawab Pekerjaan</label>
      <textarea class="input" id="jDesk" rows="3" placeholder="Tuliskan gambaran pekerjaan, kualifikasi umum, dan ekspektasi peran...">${esc(j.deskripsi || '')}</textarea>
    </div>
  </form>`;
}

function openJob(j) {
  let jobSkills = [];
  if (j && Array.isArray(j.skills) && j.skills.length) {
    jobSkills = j.skills.map(s => ({ ...s }));
  } else if (j && j.skill) {
    jobSkills = j.skill.split(',').map(s => {
      const m = s.match(/(.+?)\s*\((.+?)\)$/);
      if (m) return { name: m[1].trim(), level: m[2].trim() };
      return { name: s.trim(), level: j.level || 'Mid' };
    }).filter(s => s.name);
  } else {
    jobSkills = [
      { name: 'JavaScript / TypeScript', level: 'Mid' },
      { name: 'Git & Version Control', level: 'Mid' }
    ];
  }

  openModal(j ? 'Ubah Lowongan Pekerjaan' : 'Buat Lowongan Baru', jobForm(j), '<button class="btn" id="mCancel">Batal</button><button class="btn btn-primary" id="mSave"><i class="fi-rr-disk"></i> Simpan Lowongan</button>', true);

  const renderSkills = () => {
    const container = $('#skillsChipsContainer');
    const countEl = $('#skillCountText');
    const errEl = $('#skillErr');
    if (!container) return;

    if (countEl) countEl.textContent = `${jobSkills.length} Skill terdaftar`;
    if (errEl) errEl.style.display = jobSkills.length === 0 ? 'block' : 'none';

    if (jobSkills.length === 0) {
      container.innerHTML = '<span class="caption muted" style="font-style:italic;padding:4px 0">Belum ada skill yang ditambahkan. Gunakan form di atas atau klik rekomendasi cepat.</span>';
      return;
    }

    container.innerHTML = jobSkills.map((s, idx) => {
      const lvl = (s.level || 'Mid');
      const lvlCls = 'level-' + lvl.toLowerCase();
      return `
        <div class="skill-chip-item">
          <i class="fi-rr-check fs-micro c-primary"></i>
          <b>${esc(s.name)}</b>
          <span class="skill-level-badge ${lvlCls}">${esc(lvl)}</span>
          <button type="button" class="skill-remove-btn" data-rem-skill="${idx}" title="Hapus skill ${esc(s.name)}">
            <i class="fi-rr-cross-small"></i>
          </button>
        </div>`;
    }).join('');

    $$('[data-rem-skill]', container).forEach(b => {
      b.onclick = () => {
        const idx = +b.dataset.remSkill;
        jobSkills.splice(idx, 1);
        renderSkills();
      };
    });
  };

  const addSkill = (name, level) => {
    const n = name.trim();
    if (!n) return;
    const exists = jobSkills.find(s => s.name.toLowerCase() === n.toLowerCase());
    if (exists) {
      exists.level = level;
      toast(`Level skill ${n} diperbarui menjadi ${level}`, 'info');
    } else {
      jobSkills.push({ name: n, level });
    }
    const inp = $('#newSkillName');
    if (inp) { inp.value = ''; inp.focus(); }
    renderSkills();
  };

  $('#btnAddSkillBtn').onclick = () => {
    const n = $('#newSkillName').value;
    const l = $('#newSkillLevel').value;
    if (!n.trim()) {
      toast('Ketikkan nama skill terlebih dahulu', 'warning');
      $('#newSkillName').focus();
      return;
    }
    addSkill(n, l);
  };

  $('#newSkillName').onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('#btnAddSkillBtn').click();
    }
  };

  $$('[data-quick-skill]').forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.quickSkill;
      const level = $('#newSkillLevel').value || 'Mid';
      addSkill(name, level);
    };
  });

  renderSkills();

  $('#mCancel').onclick = closeModal;
  $('#mSave').onclick = () => {
    const ju = $('#jJudul').value.trim();
    $('#jJudul').closest('.field').classList.toggle('has-err', !ju);
    if (!ju) {
      $('#jJudul').focus();
      return;
    }
    if (jobSkills.length === 0) {
      toast('Tambahkan minimal 1 skill/keahlian untuk lowongan ini', 'warning');
      $('#skillErr').style.display = 'block';
      $('#newSkillName').focus();
      return;
    }

    const d = {
      judul: ju,
      tim: $('#jTim').value || 'Engineering',
      level: $('#jLevel').value,
      lokasi: $('#jLok').value || 'Hybrid — Jakarta',
      status: $('#jStatus').value,
      skills: jobSkills,
      skill: jobSkills.map(s => `${s.name} (${s.level})`).join(', '),
      deskripsi: $('#jDesk').value
    };

    if (j) Object.assign(j, d);
    else JOBS.unshift({ id: Date.now(), ...d });

    audit(j ? 'Ubah' : 'Buat', 'Lowongan', `${ju} — ${jobSkills.length} skills`);
    toast('Data lowongan berhasil disimpan', 'success');
    closeModal();
    paintAll();
  };
}

reg('lowongan', 'Lowongan', ['Rekrutmen', 'Lowongan'], () => `
  <div class="banner info"><i class="fi-rr-info"></i> <span>Kebutuhan skill pada setiap lowongan kini mendukung multi-skill terstruktur lengkap dengan level kemahiran (Junior, Mid, Senior, Lead).</span></div>
  <div class="card">${table('jobs', {
  rows: () => JOBS.map(j => ({ ...j, pelamar: APP.filter(a => a.job === j.id).length })),
  cols: [
    {
      k: 'judul',
      label: 'Posisi & Kebutuhan Keahlian (Multi-Skill)',
      fmt: r => {
        const skillList = Array.isArray(r.skills) && r.skills.length
          ? r.skills
          : (r.skill ? r.skill.split(',').map(s => {
              const m = s.match(/(.+?)\s*\((.+?)\)$/);
              return m ? { name: m[1].trim(), level: m[2].trim() } : { name: s.trim(), level: r.level || 'Mid' };
            }) : []);
        const skillsHtml = skillList.map(s => {
          const lvlCls = 'level-' + (s.level || 'mid').toLowerCase();
          return `<span class="skill-pill-badge">${esc(s.name)} <b class="${lvlCls}">${esc(s.level)}</b></span>`;
        }).join('');
        return `<div><b class="fs-body c-strong">${esc(r.judul)}</b></div><div class="mt-4">${skillsHtml || '<span class="muted">-</span>'}</div>`;
      }
    },
    { k: 'tim', label: 'Tim' },
    { k: 'level', label: 'Level' },
    { k: 'lokasi', label: 'Lokasi' },
    { k: 'pelamar', label: 'Pelamar', cls: 'r num' },
    { k: 'status', label: 'Status', fmt: r => lz(r.status) },
    { k: 'x', label: '', sort: false, fmt: r => canManageHR() ? `<button class="btn btn-sm" data-ej="${r.id}"><i class="fi-rr-edit"></i> Ubah</button>` : '<span class="muted">Lihat</span>' }
  ],
  after: h => $$('[data-ej]', h).forEach(b => b.onclick = () => openJob(JOBS.find(j => j.id == b.dataset.ej)))
})}</div>`, () => paintAll(),
  () => `<button class="btn" id="btnCareer"><i class="fi-rr-globe"></i> Pratinjau Career Page</button><button class="btn btn-primary" id="btnAddJob"><i class="fi-rr-plus"></i> Tambah Lowongan</button>`);

function careerPage() {
  openModal('Career Page Publik', `
    <div class="pub card-b" style="border-radius:var(--r-card);padding:20px">
      <h2>Bergabung dengan AstaCode</h2>
      <p class="muted mb-16">Software house dengan kultur fleksibel & kekeluargaan. Bangun karir terbaik Anda bersama tim engineering & desain kami.</p>
      ${JOBS.filter(j => j.status === 'Published').map(j => {
        const skillList = Array.isArray(j.skills) && j.skills.length
          ? j.skills
          : (j.skill ? j.skill.split(',').map(s => {
              const m = s.match(/(.+?)\s*\((.+?)\)$/);
              return m ? { name: m[1].trim(), level: m[2].trim() } : { name: s.trim(), level: j.level || 'Mid' };
            }) : []);
        return `
          <div class="card card-b mb-12 bd">
            <div class="row jc-sb ai-s wrap gap-10">
              <div style="flex:1;min-width:280px">
                <div class="row gap-8 ai-c">
                  <b class="fs-card c-strong">${esc(j.judul)}</b>
                  <span class="lz lz-primary">${esc(j.level)}</span>
                </div>
                <div class="caption" style="margin:4px 0 8px;color:var(--text-subtle)">
                  ${esc(j.tim)} · Lokasi: <b>${esc(j.lokasi)}</b>
                </div>
                <div class="mt-6">
                  <div class="fs-micro fw-600 c-muted mb-4">Kebutuhan Skill:</div>
                  ${skillList.map(s => `<span class="skill-pill-badge">${esc(s.name)} <b class="level-${(s.level||'mid').toLowerCase()}">${esc(s.level)}</b></span>`).join('')}
                </div>
                <p class="caption mt-8 c-body">${esc(j.deskripsi || '')}</p>
              </div>
              <button class="btn btn-primary" data-apply="${j.id}" style="padding:8px 18px">
                <i class="fi-rr-paper-plane"></i> Lamar Posisi Ini
              </button>
            </div>
          </div>`;
      }).join('')}
    </div>`, '', true);

  $$('[data-apply]').forEach(b => b.onclick = () => applicantForm({ jobId: +b.dataset.apply, pub: true }));
}


/* ===== Pipeline (Kanban) ===== */
reg('pipeline', 'Pipeline Pelamar', ['Rekrutmen', 'Pipeline Pelamar'], () => `
  <div class="toolbar card" style="border-radius:8px;margin-bottom:12px"><span class="muted">Posisi:</span><select class="input" id="pipeJob"><option value="0">Semua posisi</option>${JOBS.map(j => `<option value="${j.id}">${esc(j.judul)}</option>`).join('')}</select><span class="spacer"></span><span class="caption">Seret kartu antar kolom</span></div>
  <div class="board" id="board"></div>`, () => {
  const draw = () => {
    const jf = +$('#pipeJob').value;
    $('#board').innerHTML = STAGES.map(st => {
      const items = APP.filter(a => a.stage === st && (!jf || a.job === jf));
      return `<div class="col" data-stage="${st}"><div class="col-h"><span>${st}</span><span class="wip">${items.length}</span></div>
        ${items.map(a => `<div class="kcard" draggable="${canManageHR()}" data-id="${a.id}" tabindex="0" role="button" aria-label="${esc(a.nama)}, stage ${esc(st)}. Enter untuk detail, panah kiri/kanan untuk pindah stage."><div class="t">${esc(a.nama)}</div><div class="caption">${esc(JOBS.find(j => j.id === a.job)?.judul || '')}</div>
        <div class="mt-6">${(a.skill || '').split(',').filter(x => x.trim()).slice(0, 2).map(s => `<span class="tag">${esc(s.trim())}</span>`).join('')}</div>
        ${nextInterview(a) ? `<div class="caption kc-iv"><i class=fi-rr-calendar></i> ${fmtD(nextInterview(a).tgl)} ${esc(nextInterview(a).jam)}</div>` : ''}
        <div class="row mt-6">${av(a.nama, 1)}<span class="caption">${esc(a.sumber)}</span><span class="spacer"></span><span class="caption">${a.skor ? '<i class=fi-rr-star></i> ' + a.skor : 'Belum dinilai'}</span></div></div>`).join('')}</div>`;
    }).join('');
    $$('.kcard').forEach(c => {
      c.ondragstart = e => { if (!canManageHR()) { e.preventDefault(); return; } e.dataTransfer.setData('text', c.dataset.id); c.classList.add('drag'); };
      c.ondragend = () => c.classList.remove('drag');
      c.onclick = () => applicantDrawer(APP.find(a => a.id == c.dataset.id), draw);
      c.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); return; }
        if (!canManageHR() || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        e.preventDefault();
        const a = APP.find(x => x.id == c.dataset.id), i = STAGES.indexOf(a.stage);
        const j = Math.max(0, Math.min(STAGES.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        if (j === i || !moveStage(a, STAGES[j], 'Keyboard')) return;
        toast(`${esc(a.nama)} → ${a.stage}`, a.stage === 'Rejected' ? 'warn' : 'success');
        draw();
        setTimeout(() => { const el = $(`.kcard[data-id="${a.id}"]`); if (el) el.focus(); }, 30);
      };
    });
    $$('.col').forEach(col => {
      col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
      col.ondragleave = () => col.classList.remove('over');
      col.ondrop = e => { e.preventDefault(); if (!canManageHR()) return; const a = APP.find(x => x.id == e.dataTransfer.getData('text')); col.classList.remove('over'); if (a && moveStage(a, col.dataset.stage, 'Drag & drop')) toast(`${esc(a.nama)} → ${a.stage}`, a.stage === 'Rejected' ? 'warn' : 'success'); draw(); };
    });
  };
  $('#pipeJob').onchange = draw; draw();
});
/* ===== Rekrutmen: pelamar, stage, interview, offer → hire (HR-100 3.4) ===== */
const canInterview = () => ['hr', 'manager'].includes(S.role);
const nextInterview = a => a.interviews.filter(v => v.status === 'Terjadwal').sort((x, y) => (x.tgl + x.jam).localeCompare(y.tgl + y.jam))[0];
const appJob = a => JOBS.find(j => j.id === a.job);
function moveStage(a, to, note = '') {
  if (!a || a.stage === to) return false;
  if (a.stage === 'Hired') { toast(`${a.nama} sudah menjadi karyawan ${a.employee_id || ''}; stage tidak bisa diubah.`, 'warn'); return false; }
  if (to === 'Hired' && !a.employee_id) { toast('Hired hanya lewat "Jadikan Karyawan" setelah offer dibuat.', 'warn'); return false; }
  a.history.push({ from: a.stage, to, by: currentUser().nama, at: demoNow().toISOString(), note });
  audit('Pindah stage', 'Pelamar', `${a.nama}: ${a.stage} → ${to}`);
  emitEvent('applicant.stage_changed', { applicant_id: a.id, person_id: a.person_id, from: a.stage, to });
  a.stage = to;
  persistDemo();
  return true;
}
function applicantForm({ jobId, pub } = {}) {
  const jobs = JOBS.filter(j => j.status === 'Published');
  const f = (id, label, input, err = '', full = '') => `<div class="field ${full}"><label class="lbl" for="${id}">${label}</label>${input}${err ? `<div class="err">${err}</div>` : ''}</div>`;
  openModal(pub ? 'Lamar Posisi' : 'Tambah Pelamar', `
    ${pub ? '<div class="banner info mb-12"><i class=fi-rr-info></i> <span>Form lamaran publik. Lamaran masuk ke pipeline HR pada stage <b>Applied</b>.</span></div>' : ''}
    <form id="appForm" class="form-grid" novalidate>
      ${f('apNama', 'Nama lengkap *', '<input class="input" id="apNama" autocomplete="name">', 'Minimal 3 karakter')}
      ${f('apEmail', 'Email *', '<input class="input" id="apEmail" type="email" autocomplete="email">', 'Email tidak valid atau sudah melamar posisi ini')}
      ${f('apHp', 'Telepon / WhatsApp *', '<input class="input" id="apHp" inputmode="tel" placeholder="0812-xxxx-xxxx">', 'Minimal 9 digit angka')}
      ${f('apJob', 'Posisi *', `<select class="input" id="apJob">${jobs.map(j => `<option value="${j.id}" ${j.id === jobId ? 'selected' : ''}>${esc(j.judul)}</option>`).join('')}</select>`, 'Pilih posisi yang dibuka')}
      ${pub ? '' : f('apSrc', 'Sumber', `<select class="input" id="apSrc">${APP_SOURCES.map(s => `<option>${s}</option>`).join('')}</select>`)}
      ${f('apEdu', 'Pendidikan terakhir', '<input class="input" id="apEdu" placeholder="S1 Informatika — Universitas …">')}
      ${f('apExp', 'Pengalaman', '<input class="input" id="apExp" placeholder="3 th Backend">')}
      ${f('apSkill', 'Skill (pisahkan koma)', '<input class="input" id="apSkill" placeholder="Node.js, PostgreSQL">', '', pub ? '' : 'full')}
      ${f('apCv', 'CV (PDF/DOC, maks 2 MB) *', `<input class="input" id="apCv" type="file" accept=".pdf,.doc,.docx"><div class="row mt-6 gap-8 wrap"><button type="button" class="btn btn-sm" id="apParse"><i class="fi-rr-magic-wand"></i> Isi dari CV <span class="sim-badge">Simulasi</span></button><span class="caption" id="apCvInfo">Belum ada file</span></div>`, 'Unggah CV berformat PDF/DOC maksimal 2 MB', 'full')}
    </form>`,
    `<button class="btn" id="apCancel">Batal</button><button class="btn btn-primary" id="apSave"><i class="fi-rr-paper-plane"></i> ${pub ? 'Kirim Lamaran' : 'Simpan Pelamar'}</button>`);
  const cvFile = () => $('#apCv').files[0];
  const cvOk = () => { const c = cvFile(); return !!c && /\.(pdf|docx?)$/i.test(c.name) && c.size <= 2 * 1024 * 1024; };
  $('#apCv').onchange = () => { const c = cvFile(); $('#apCvInfo').textContent = c ? `${c.name} · ${Math.max(1, Math.round(c.size / 1024))} KB${cvOk() ? '' : ' — format/ukuran tidak valid'}` : 'Belum ada file'; };
  $('#apParse').onclick = () => {
    if (!cvOk()) { $('#apCv').closest('.field').classList.add('has-err'); return; }
    const j = JOBS.find(x => x.id === +$('#apJob').value);
    if (!$('#apNama').value.trim()) $('#apNama').value = cvFile().name.replace(/\.[^.]+$/, '').replace(/^cv[_\s-]*/i, '').replace(/[_-]+/g, ' ').trim();
    if (!$('#apSkill').value.trim() && j) $('#apSkill').value = (j.skills || []).slice(0, 3).map(s => s.name).join(', ');
    if (!$('#apExp').value.trim()) $('#apExp').value = `${j?.level === 'Senior' ? 5 : 2} th ${j?.tim || ''}`.trim();
    simToast('Data diisi dari nama file CV & kebutuhan lowongan — periksa kembali sebelum menyimpan', 'info');
  };
  $('#apCancel').onclick = closeModal;
  $('#apSave').onclick = () => {
    const nama = $('#apNama').value.trim(), email = $('#apEmail').value.trim().toLowerCase(), hp = $('#apHp').value.trim(), job = +$('#apJob').value;
    const dup = APP.some(x => x.email.toLowerCase() === email && x.job === job && x.stage !== 'Rejected');
    const chk = { apNama: nama.length >= 3, apEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !dup, apHp: hp.replace(/\D/g, '').length >= 9, apJob: !!job, apCv: cvOk() };
    Object.entries(chk).forEach(([id, ok]) => $('#' + id).closest('.field').classList.toggle('has-err', !ok));
    const bad = Object.keys(chk).find(k => !chk[k]);
    if (bad) { $('#' + bad).focus(); return; }
    const id = Math.max(0, ...APP.map(x => x.id)) + 1, at = demoNow().toISOString(), sumber = pub ? 'Career page' : $('#apSrc').value;
    const a = {
      id, person_id: personId('APP', id), nama, email, hp, job, stage: 'Applied', skor: 0, sumber, applied_at: iso(TODAY),
      edu: $('#apEdu').value.trim() || '—', exp: $('#apExp').value.trim() || '—', skill: $('#apSkill').value.trim(), cv: cvFile().name,
      history: [{ from: null, to: 'Applied', by: pub ? 'Career page' : currentUser().nama, at }], interviews: [], scores: null, notes: [], offer: null
    };
    APP.push(a);
    audit('Tambah', 'Pelamar', `${nama} — ${appJob(a)?.judul || ''} (${sumber})`);
    emitEvent('applicant.created', { applicant_id: id, person_id: a.person_id, job_id: job, source: sumber });
    persistDemo();
    closeModal();
    toast(pub ? `Lamaran ${esc(nama)} terkirim. Terima kasih!` : `${esc(nama)} ditambahkan ke stage Applied`, 'success');
    if (currentRoute() === 'pipeline' || currentRoute() === 'lowongan') render();
  };
}
function offerForm(a, done) {
  const j = appJob(a), o = a.offer || {};
  const start = (() => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return iso(d); })();
  const leads = EMP.filter(e => e.status === 'Aktif' && e.tipe === 'Tetap');
  openModal(`Offer — ${a.nama}`, `<form class="form-grid" novalidate>
    <div class="field"><label class="lbl" for="oTipe">Tipe</label><select class="input" id="oTipe">${['Tetap', 'Freelance'].map(t => `<option ${o.tipe === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label class="lbl" for="oNom" id="oNomL">Gaji pokok / bulan <span class="req" aria-hidden="true">*</span></label><input class="input" id="oNom" type="number" min="0" step="50000" value="${o.nominal || (j?.level === 'Senior' ? 14000000 : 9000000)}"><div class="err">Isi nominal lebih dari 0</div></div>
    <div class="field"><label class="lbl" for="oMulai">Tanggal mulai <span class="req" aria-hidden="true">*</span></label><input class="input" id="oMulai" type="date" min="${iso(TODAY)}" value="${o.mulai || start}"><div class="err">Tanggal mulai tidak boleh sebelum hari ini</div></div>
    <div class="field"><label class="lbl" for="oAtasan">Atasan</label><select class="input" id="oAtasan">${leads.map(e => `<option ${(o.atasan || 'Bagas Prakoso') === e.nama ? 'selected' : ''}>${esc(e.nama)}</option>`).join('')}</select></div>
    <div class="field full"><label class="lbl" for="oCat">Catatan offer</label><input class="input" id="oCat" value="${esc(o.catatan || '')}" placeholder="Benefit, masa probation, dll."></div>
  </form>`, '<button class="btn" id="oCancel">Batal</button><button class="btn btn-primary" id="oSave">Simpan Offer</button>');
  const lbl = () => { $('#oNomL').textContent = $('#oTipe').value === 'Freelance' ? 'Hourly rate *' : 'Gaji pokok / bulan *'; };
  $('#oTipe').onchange = lbl; lbl();
  $('#oCancel').onclick = closeModal;
  $('#oSave').onclick = () => {
    const nominal = +$('#oNom').value, mulai = $('#oMulai').value;
    const okN = nominal > 0, okM = !!mulai && mulai >= iso(TODAY);
    $('#oNom').closest('.field').classList.toggle('has-err', !okN); $('#oMulai').closest('.field').classList.toggle('has-err', !okM);
    if (!okN || !okM) return;
    a.offer = { tipe: $('#oTipe').value, nominal, mulai, atasan: $('#oAtasan').value, catatan: $('#oCat').value.trim(), by: currentUser().nama, at: demoNow().toISOString() };
    audit('Offer', 'Pelamar', `${a.nama} — ${a.offer.tipe} ${rp(nominal)}, mulai ${fmtD(mulai)}`);
    if (a.stage !== 'Offering') moveStage(a, 'Offering', 'Offer dibuat');
    persistDemo();
    closeModal(); toast(`Offer untuk ${esc(a.nama)} tersimpan`, 'success'); done();
  };
}
function hireApplicant(a) {
  if (!a.offer) { toast('Buat offer terlebih dahulu', 'warn'); return null; }
  const existing = EMP.find(e => e.email.toLowerCase() === a.email.toLowerCase());
  const job = appJob(a), o = a.offer;
  const emp = existing || employeeIdentity({
    id: Math.max(0, ...EMP.map(e => e.id)) + 1, person_id: a.person_id, nama: a.nama, email: a.email, tipe: o.tipe, tim: job?.tim || '-', jabatan: job?.judul || '-',
    atasan: o.atasan || '-', gaji: o.tipe === 'Tetap' ? o.nominal : 0, tunj: 0, rate: o.tipe === 'Freelance' ? o.nominal : 0, status: 'Aktif', masuk: o.mulai,
    skills: a.skill ? a.skill.split(',').map(s => s.trim()).filter(Boolean) : [], from_app: a.id
  });
  if (!existing) EMP.push(emp);
  a.employee_id = emp.employee_id; a.user_id = emp.user_id;
  moveStage(a, 'Hired', existing ? `Terhubung ke ${emp.employee_id}` : `Dibuat ${emp.employee_id}`);
  audit('Konversi', 'Pelamar → Karyawan', `${a.nama} (${emp.employee_id})`);
  emitEvent('employee.hired', { applicant_id: a.id, person_id: a.person_id, employee_id: emp.employee_id, user_id: emp.user_id, start_date: emp.masuk });
  persistDemo();
  return { emp, existing: !!existing };
}
const APP_TABS = [['profil', 'Profil'], ['riwayat', 'Riwayat stage'], ['interview', 'Interview'], ['scorecard', 'Scorecard'], ['catatan', 'Catatan']];
function applicantDrawer(a, redraw = render, tab = 'profil') {
  const job = appJob(a), hr = canManageHR(), iv = canInterview(), closed = ['Hired', 'Rejected'].includes(a.stage);
  const reopen = t => { redraw(); applicantDrawer(a, redraw, t); };
  const kv = rows => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const empLink = a.employee_id ? EMP.find(e => e.employee_id === a.employee_id) : null;
  const SC = [['teknis', 'Teknis'], ['komunikasi', 'Komunikasi'], ['kultur', 'Kultur fit']];
  const P = {
    profil: () => `${kv([['Email', esc(a.email)], ['Telepon', esc(a.hp)], ['Posisi', esc(job?.judul || '—')], ['Sumber', esc(a.sumber)], ['Melamar', fmtD(a.applied_at)],
      ['Pendidikan', esc(a.edu)], ['Pengalaman', esc(a.exp)], ['Skill', a.skill ? `<span class="skill-tags">${a.skill.split(',').map(s => `<span class="skill-tag">${esc(s.trim())}</span>`).join('')}</span>` : '—'],
      ['CV', `<i class=fi-rr-clip></i> ${esc(a.cv)} <a href="#" data-cv>Lihat <span class="sim-badge">Simulasi</span></a>`], ['ID', `<span class="tabular">${a.person_id}${a.employee_id ? ' · ' + a.employee_id : ''}</span>`]])}
      ${a.offer ? `<div class="sep"></div><h3 class="mb-8">Offer</h3>${kv([['Tipe', esc(a.offer.tipe)], [a.offer.tipe === 'Freelance' ? 'Hourly rate' : 'Gaji pokok', `<span class="num">${rp(a.offer.nominal)}${a.offer.tipe === 'Freelance' ? '/jam' : ''}</span>`], ['Mulai', fmtD(a.offer.mulai)], ['Atasan', esc(a.offer.atasan)], ['Dibuat', `${esc(a.offer.by)} · ${fmtTs(a.offer.at)}`]].concat(a.offer.catatan ? [['Catatan', esc(a.offer.catatan)]] : []))}` : ''}
      ${empLink ? `<div class="banner ok mt-10"><i class=fi-rr-check-circle></i> <span>Tercatat sebagai karyawan <b>${empLink.employee_id}</b> (${esc(empLink.tipe)}), mulai ${fmtD(empLink.masuk)}. <a href="#" data-emp>Buka profil karyawan</a></span></div>` : ''}`,
    riwayat: () => `<ul class="timeline">${a.history.slice().reverse().map(h => `<li><div><b>${h.from ? `${esc(h.from)} → ${esc(h.to)}` : `Masuk ${esc(h.to)}`}</b></div><div class="caption">${esc(h.by)} · ${fmtTs(h.at)}${h.note ? ' · ' + esc(h.note) : ''}</div></li>`).join('')}</ul>`,
    interview: () => `${a.interviews.length ? a.interviews.map(v => `<div class="iv-row"><div><b>${fmtD(v.tgl)} · ${esc(v.jam)}</b> ${lz(v.status, { Terjadwal: 'info', Selesai: 'success', Batal: 'neutral' }[v.status])}
        <div class="caption">${esc(v.interviewer)} · ${esc(v.mode)}${v.link ? ` · <a href="${esc(v.link)}" target="_blank" rel="noopener">${esc(v.link)}</a>` : ''}</div></div>
        ${v.status === 'Terjadwal' && iv ? `<div class="row gap-6"><button class="btn btn-sm" data-ivdone="${v.id}">Selesai</button><button class="btn btn-sm" data-ivcancel="${v.id}">Batal</button></div>` : ''}</div>`).join('') : '<div class="caption">Belum ada jadwal interview.</div>'}
      ${hr && !closed ? `<div class="sep"></div><h3 class="mb-8">Jadwalkan interview</h3><div class="form-grid">
        <div class="field"><label class="lbl" for="ivTgl">Tanggal <span class="req" aria-hidden="true">*</span></label><input class="input" type="date" id="ivTgl" min="${iso(TODAY)}" value="${dOff(1)}"><div class="err">Tanggal minimal hari ini</div></div>
        <div class="field"><label class="lbl" for="ivJam">Jam <span class="req" aria-hidden="true">*</span></label><input class="input" type="time" id="ivJam" value="10:00"><div class="err">Isi jam</div></div>
        <div class="field"><label class="lbl" for="ivBy">Interviewer</label><select class="input" id="ivBy">${EMP.filter(e => e.status === 'Aktif' && e.tipe === 'Tetap').map(e => `<option ${e.nama === 'Bagas Prakoso' ? 'selected' : ''}>${esc(e.nama)}</option>`).join('')}</select></div>
        <div class="field"><label class="lbl" for="ivMode">Mode</label><select class="input" id="ivMode">${INTERVIEW_MODES.map(m => `<option>${m}</option>`).join('')}</select></div>
        <div class="field full"><label class="lbl" for="ivLink">Link meeting (wajib untuk Online)</label><input class="input" id="ivLink" placeholder="https://meet…"><div class="err">Link https:// wajib untuk interview online</div></div>
      </div><button class="btn btn-primary btn-sm" id="ivSave"><i class="fi-rr-calendar"></i> Simpan jadwal</button>` : ''}`,
    scorecard: () => `${a.scores ? `<div class="caption mb-8">Terakhir diisi ${esc(a.scores.by)} · ${fmtTs(a.scores.at)} · rata-rata <b>${a.skor}</b>/5 · rekomendasi <b>${esc(a.scores.rekomendasi)}</b></div>` : '<div class="caption mb-8">Belum ada penilaian.</div>'}
      ${SC.map(([k, l]) => `<div class="field"><label class="lbl" for="sc-${k}">${l}: <b id="v-${k}">${a.scores?.[k] ?? 3}</b>/5</label><input class="w-100" type="range" min="1" max="5" step="0.5" value="${a.scores?.[k] ?? 3}" id="sc-${k}" ${iv && !closed ? '' : 'disabled'}></div>`).join('')}
      <div class="field"><label class="lbl" for="scRek">Rekomendasi</label><select class="input" id="scRek" ${iv && !closed ? '' : 'disabled'}>${['Lanjut', 'Tahan', 'Tolak'].map(r => `<option ${a.scores?.rekomendasi === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      ${iv && !closed ? '<button class="btn btn-primary btn-sm" id="scSave">Simpan scorecard</button>' : ''}`,
    catatan: () => `${a.notes.length ? a.notes.slice().reverse().map(n => `<div class="note-row"><div class="caption">${esc(n.by)} · ${fmtTs(n.at)}</div><div>${esc(n.text)}</div></div>`).join('') : '<div class="caption">Belum ada catatan.</div>'}
      ${iv ? `<div class="field mt-10"><label class="lbl" for="aNote">Tambah catatan</label><textarea class="input" id="aNote" placeholder="Tulis catatan untuk tim rekrutmen…"></textarea><div class="err">Catatan kosong</div></div><button class="btn btn-sm" id="aNoteSave">Simpan catatan</button>` : ''}`
  };
  openDrawer(a.nama, `
    <div class="person mb-12">${av(a.nama)}<div><h3>${esc(a.nama)}</h3><div class="caption">${esc(job?.judul || '—')} · ${esc(a.sumber)}</div></div><span class="spacer"></span>${lz(a.stage, a.stage === 'Hired' ? 'success' : a.stage === 'Rejected' ? 'danger' : 'primary')}</div>
    ${nextInterview(a) ? `<div class="banner info mb-10"><i class=fi-rr-calendar></i> <span>Interview berikutnya ${fmtD(nextInterview(a).tgl)} ${esc(nextInterview(a).jam)} dengan ${esc(nextInterview(a).interviewer)}</span></div>` : ''}
    <div class="tabs emp-tabs" id="appTabs" role="tablist" aria-label="Detail pelamar">${APP_TABS.map(([k, l]) => `<button type="button" role="tab" id="at-${k}" data-t="${k}" aria-controls="appPanel">${l}</button>`).join('')}</div>
    <div id="appPanel" role="tabpanel"></div>`,
    hr && !closed ? `<button class="btn btn-danger" id="aRej">Tolak</button>${['Interview', 'Technical Test', 'Offering'].includes(a.stage) ? `<button class="btn" id="aOffer">${a.offer ? 'Ubah offer' : 'Buat offer'}</button>` : ''}${a.stage === 'Offering' && a.offer ? '<button class="btn btn-success" id="aHire">Jadikan Karyawan</button>' : ''}` : '');
  const draw = () => {
    $('#appPanel').innerHTML = P[tab]();
    $('#appPanel').setAttribute('aria-labelledby', 'at-' + tab);
    $$('#appTabs button').forEach(b => { const on = b.dataset.t === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('#appPanel i[class^="fi-"]').forEach(i => i.setAttribute('aria-hidden', 'true'));
    const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
    on('[data-cv]', ev => { ev.preventDefault(); simToast(`Membuka ${a.cv} (dicatat di audit log)`, 'info'); audit('Lihat CV', 'Pelamar', a.nama); });
    on('[data-emp]', ev => { ev.preventDefault(); closeDrawer(); location.hash = 'karyawan'; setTimeout(() => empDrawer(empLink), 80); });
    SC.forEach(([k]) => { const r = $('#sc-' + k); if (r) r.oninput = () => { $('#v-' + k).textContent = r.value; }; });
    on('#scSave', () => {
      const s = Object.fromEntries(SC.map(([k]) => [k, +$('#sc-' + k).value]));
      a.scores = { ...s, rekomendasi: $('#scRek').value, by: currentUser().nama, at: demoNow().toISOString() };
      a.skor = +((s.teknis + s.komunikasi + s.kultur) / 3).toFixed(1);
      audit('Scorecard', 'Pelamar', `${a.nama}: ${a.skor} (${a.scores.rekomendasi})`); persistDemo();
      toast(`Scorecard tersimpan · rata-rata ${a.skor}`, 'success'); reopen('scorecard');
    });
    on('#aNoteSave', () => {
      const t = $('#aNote').value.trim(); $('#aNote').closest('.field').classList.toggle('has-err', !t); if (!t) return;
      a.notes.push({ by: currentUser().nama, at: demoNow().toISOString(), text: t }); persistDemo(); toast('Catatan tersimpan', 'success'); reopen('catatan');
    });
    on('#ivSave', () => {
      const v = { tgl: $('#ivTgl').value, jam: $('#ivJam').value, interviewer: $('#ivBy').value, mode: $('#ivMode').value, link: $('#ivLink').value.trim() };
      const chk = { ivTgl: !!v.tgl && v.tgl >= iso(TODAY), ivJam: !!v.jam, ivLink: v.mode !== 'Online' || /^https:\/\/\S+$/.test(v.link) };
      Object.entries(chk).forEach(([id, ok]) => $('#' + id).closest('.field').classList.toggle('has-err', !ok));
      if (Object.values(chk).includes(false)) return;
      a.interviews.push({ id: Math.max(0, ...a.interviews.map(x => x.id)) + 1, ...v, status: 'Terjadwal' });
      audit('Jadwal interview', 'Pelamar', `${a.nama} — ${fmtD(v.tgl)} ${v.jam}, ${v.interviewer} (${v.mode})`);
      emitEvent('interview.scheduled', { applicant_id: a.id, date: v.tgl, time: v.jam, interviewer: v.interviewer, mode: v.mode });
      if (['Applied', 'Screening'].includes(a.stage)) moveStage(a, 'Interview', 'Interview dijadwalkan');
      persistDemo(); toast(`Interview ${fmtD(v.tgl)} ${v.jam} dijadwalkan`, 'success'); reopen('interview');
    });
    $$('[data-ivdone],[data-ivcancel]').forEach(b => b.onclick = () => {
      const v = a.interviews.find(x => x.id == (b.dataset.ivdone || b.dataset.ivcancel)); v.status = b.dataset.ivdone ? 'Selesai' : 'Batal';
      audit('Interview ' + v.status.toLowerCase(), 'Pelamar', `${a.nama} — ${fmtD(v.tgl)}`); persistDemo();
      toast(`Interview ditandai ${v.status}${v.status === 'Selesai' ? ' — isi scorecard' : ''}`, 'info'); reopen(v.status === 'Selesai' ? 'scorecard' : 'interview');
    });
  };
  $$('#appTabs button').forEach(b => {
    b.onclick = () => { tab = b.dataset.t; draw(); };
    b.onkeydown = ev => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
      ev.preventDefault();
      const all = $$('#appTabs button'), i = all.indexOf(b);
      const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
      tab = all[j].dataset.t; draw(); all[j].focus();
    };
  });
  draw();
  if ($('#aRej')) $('#aRej').onclick = () => { if (moveStage(a, 'Rejected', 'Ditolak dari detail pelamar')) toast(`${esc(a.nama)} ditolak`, 'warn'); closeDrawer(); redraw(); };
  if ($('#aOffer')) $('#aOffer').onclick = () => offerForm(a, () => reopen('profil'));
  if ($('#aHire')) $('#aHire').onclick = () => {
    const r = hireApplicant(a); if (!r) return;
    toast(r.existing ? `${esc(a.nama)} sudah terhubung ke ${r.emp.employee_id}` : `${esc(a.nama)} kini karyawan ${r.emp.employee_id} (mulai ${fmtD(r.emp.masuk)}) — tanpa input ulang`, 'success');
    reopen('profil');
  };
}

/* ===== PKL: Pengajuan ===== */
function letterText(tplKey, p, nomor) {
  return TEMPLATES[tplKey].body.replace(/{{nama_siswa}}/g, p.nama).replace(/{{sekolah}}/g, p.instansi).replace(/{{tanggal_mulai}}/g, fmtD(p.mulai)).replace(/{{tanggal_selesai}}/g, fmtD(p.selesai)).replace(/{{nomor_surat}}/g, nomor || '—');
}
const nextNo = (k) => `${String(S.settings.letterNo++).padStart(3, '0')}/ASTA-HR/${k}/${TODAY.getFullYear()}`;
function letterPaper(txt, signed, type) {
  const t = type && activeDtpl(type);
  if (t) return designPaper(t, { isi: txt });
  return `<div class="paper letter"><div class="brandline">ASTACODE · SOFTWARE HOUSE</div><div class="caption mb-12">Jl. Teknologi No. 1, Jakarta · hr@astacode.id</div><hr><pre style="font:inherit;white-space:pre-wrap;margin-top:12px">${esc(txt)}</pre>
  <div class="letter-sign">${signed ? '<div class="sig">Rina A.</div>' : '<div style="height:36px"></div>'}<div style="border-top:1px solid var(--ink);padding-top:2px">${esc(S.settings.signer)}</div>${signed ? '<div class="row" style="justify-content:center;margin-top:4px"><div class="qr" style="width:36px;height:36px"></div><span class="caption">TTD digital</span></div>' : ''}</div></div>`;
}
function reviewPkl(id) {
  const p = PKL.find(x => x.id === id);
  if (!p) return;
  const q = checkQuota(p.mulai, p.selesai, p.id);
  const days = [];
  for (let d = parse(p.mulai), i = 0; iso(d) <= p.selesai && i < 120; d = addDays(d, 1), i++) days.push(occupancy(iso(d), p.id));
  const mx = S.settings.quotaMax;
  openDrawer(p.nama, `
    <div class="row mb-12 ai-c"><h3 class="flex-1 m-0">${esc(p.instansi)}</h3>${lz(p.status)}</div>
    <dl class="kv">
      <dt>Jurusan</dt><dd>${esc(p.jurusan || '-')}</dd>
      <dt>Email Kontak</dt><dd>${esc(p.kontak || '-')}</dd>
      ${p.hp ? `<dt>WhatsApp / HP</dt><dd>${esc(p.hp)}</dd>` : ''}
      <dt>Minat Divisi</dt><dd><b>${esc(p.minatDivisi || p.divisi || 'Engineering')}</b></dd>
      <dt>Periode</dt><dd>${fmtD(p.mulai)} – ${fmtD(p.selesai)}</dd>
      <dt>Surat</dt><dd><i class=fi-rr-document></i> ${esc(p.fileName || 'surat-permohonan.pdf')} <a href="#" data-dl style="color:var(--primary);margin-left:6px;text-decoration:underline">Lihat PDF</a></dd>
      ${p.porto ? `<dt>Portofolio</dt><dd><a class="c-primary underline" href="${esc(p.porto)}" target="_blank">${esc(p.porto)}</a></dd>` : ''}
      <dt>No. surat</dt><dd>${esc(p.nomor || '—')}</dd>
    </dl>
    <div class="sep"></div>
    <h3 class="mb-8">Hasil Analisis Kuota (Realtime Overlap)</h3>
    <div class="banner ${q.available ? 'ok' : 'danger'}">
      ${q.available ? '<i class=fi-rr-check-circle></i>' : '<i class=fi-rr-cross-circle></i>'}
      <span>${q.available ? `<b>Available</b> — okupansi tertinggi ${q.max}/${mx} dalam ${q.days} hari.` : `<b>Kuota Penuh</b> pada ${fmtM(q.fullDay)} (${q.max}/${mx}).`}</span>
    </div>
    <div class="caption mb-4">Okupansi harian dalam rentang periode magang</div>
    <div class="chart" style="height:80px;gap:1px">${days.map(d => `<div class="c" style="gap:0"><i style="height:${d / mx * 100}%;max-width:none;background:${d >= mx ? 'var(--danger)' : d >= mx - 1 ? 'var(--warning)' : 'var(--success)'}"></i></div>`).join('')}</div>
    ${p.status === 'Menunggu' ? `
      <div class="sep"></div>
      <div class="field">
        <label class="lbl" for="pDiv">Divisi Penempatan</label>
        <select class="input" id="pDiv">${['Engineering', 'Design', 'QA'].map(d => `<option ${(p.minatDivisi === d || p.divisi === d) ? 'selected' : ''}>${d}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label class="lbl" for="pPemb">Pembimbing Lapangan</label>
        <select class="input" id="pPemb">${EMP.filter(e => e.tipe === 'Tetap').map(e => `<option>${esc(e.nama)}</option>`).join('')}</select>
      </div>` : ''}`,
    ['hr'].includes(S.role) && p.status === 'Menunggu' ? `<button class="btn btn-danger" id="pRej">Tolak (surat otomatis)</button><button class="btn btn-success" id="pAcc" ${q.available ? '' : 'disabled'}>Terima & Terbitkan Surat</button>` : (p.nomor ? '<button class="btn" id="pLet">Lihat Surat</button>' : ''));
  $$('[data-dl]').forEach(a => a.onclick = e => { e.preventDefault(); simToast('Membuka PDF surat permohonan resmi', 'info'); });
  const finish = (accept) => {
    const re = checkQuota(p.mulai, p.selesai, p.id);
    if (accept && !re.available) { toast('Kuota berubah saat approval — pengecekan ulang gagal', 'error'); return; }
    p.nomor = nextNo(accept ? 'PKL' : 'PKL-TLK'); p.status = accept ? 'Aktif' : 'Ditolak';
    if (accept) { p.divisi = $('#pDiv').value; p.pembimbing = $('#pPemb').value; }
    audit(accept ? 'Terima' : 'Tolak', 'Pengajuan PKL', `${p.nama} · ${p.nomor}`);
    simToast(`Surat ${accept ? 'balasan' : 'penolakan'} dibuat & dikirim ke ${esc(p.kontak)}`, accept ? 'success' : 'warn');
    closeDrawer(); buildNav(); paintAll();
    openModal('Surat ' + (accept ? 'Penerimaan' : 'Penolakan') + ' PKL', `<div id="letArea">${letterPaper(letterText(accept ? 'accept' : 'reject', p, p.nomor), true, accept ? 'surat_penerimaan_pkl' : 'surat_penolakan_pkl')}</div>`, '<button class="btn" id="mPrint"><i class=fi-rr-print></i> Cetak/PDF</button><button class="btn btn-primary" id="mDone">Tutup</button>'); $('#mDone').onclick = closeModal; $('#mPrint').onclick = () => printPaper($('#letArea .paper'), 'portrait');
  };
  if ($('#pAcc')) $('#pAcc').onclick = () => finish(true);
  if ($('#pRej')) $('#pRej').onclick = () => finish(false);
  if ($('#pLet')) $('#pLet').onclick = () => { const rej = p.status === 'Ditolak'; openModal('Surat PKL', `<div id="letArea">${letterPaper(letterText(rej ? 'reject' : 'accept', p, p.nomor), true, rej ? 'surat_penolakan_pkl' : 'surat_penerimaan_pkl')}</div>`, '<button class="btn" id="mPrint"><i class=fi-rr-print></i> Cetak/PDF</button>'); $('#mPrint').onclick = () => printPaper($('#letArea .paper'), 'portrait'); };
}
reg('pengajuan', 'Pengajuan PKL', ['Manajemen PKL', 'Pengajuan'], () => `
  <!-- Ringkasan Statistik Pengajuan PKL -->
  <div class="grid g4 mb-16">
    <div class="card stat ok">
      <div class="k">Total Pengajuan</div>
      <div class="v">${PKL.length}</div>
      <div class="caption c-muted mt-2">Semua permohonan masuk</div>
    </div>
    <div class="card stat warn">
      <div class="k">Menunggu Review</div>
      <div class="v">${PKL.filter(p => p.status === 'Menunggu').length}</div>
      <div class="caption c-muted mt-2">Perlu keputusan HR</div>
    </div>
    <div class="card stat inf">
      <div class="k">Peserta Aktif</div>
      <div class="v">${PKL.filter(p => p.status === 'Aktif').length}</div>
      <div class="caption c-muted mt-2">Sedang menjalani magang</div>
    </div>
    <div class="card stat bad">
      <div class="k">Selesai / Ditolak</div>
      <div class="v">${PKL.filter(p => ['Selesai', 'Ditolak'].includes(p.status)).length}</div>
      <div class="caption c-muted mt-2">Arsip permohonan</div>
    </div>
  </div>

  <div class="banner info">
    <i class="fi-rr-shield-check"></i>
    <span>Mode kuota penuh: <b>${S.settings.autoReject ? 'Auto-reject dengan surat penolakan otomatis' : 'Tinjau manual oleh HR'}</b> (konfigurasi dapat diatur di menu Pengaturan).</span>
  </div>

  <div class="card">${table('pkl', {
  rows: () => PKL.map(p => ({
    ...p,
    q: p.status === 'Menunggu' ? (checkQuota(p.mulai, p.selesai, p.id).available ? 'Available' : 'Kuota Penuh') : '—'
  })),
  toolbar: () => `
    <select class="input fw-500" id="fPkl">
      <option value="">— Semua Status (${PKL.length}) —</option>
      ${['Menunggu', 'Aktif', 'Ditolak', 'Selesai'].map(s => `
        <option value="${s}" ${TBL.pkl.f === s ? 'selected' : ''}>${s} (${PKL.filter(p => p.status === s).length})</option>
      `).join('')}
    </select>
  `,
  cols: [
    { k: 'nama', label: 'Nama Pemohon & Jurusan', fmt: r => person(r.nama, `${r.jurusan || '-'} · ${r.kontak || ''}`) },
    { k: 'instansi', label: 'Asal Sekolah / Kampus', fmt: r => `<span class="badge" style="background:var(--primary-tint);color:var(--primary-fg)"><i class="fi-rr-school" style="margin-right:4px"></i>${esc(r.instansi)}</span>` },
    { k: 'divisi', label: 'Divisi', fmt: r => r.divisi ? `<b>${esc(r.divisi)}</b>` : `<span class="muted">${esc(r.minatDivisi || 'Belum diatur')}</span>` },
    { k: 'mulai', label: 'Periode Magang', fmt: r => `${fmtD(r.mulai)} – ${fmtD(r.selesai)}` },
    { k: 'q', label: 'Validasi Kuota', fmt: r => r.q === '—' ? '—' : lz(r.q, r.q === 'Available' ? 'success' : 'danger') },
    { k: 'status', label: 'Status', fmt: r => lz(r.status) },
    { k: 'aksi', label: 'Aksi', sort: false, cls: 'r', fmt: r => `<button class="btn btn-sm btn-outline" data-rev="${r.id}" style="padding:4px 10px"><i class="fi-rr-search-alt"></i> Tinjau</button>` }
  ],
  onRow: reviewPkl,
  after: h => {
    const f = $('#fPkl', h);
    if (f) {
      f.onchange = () => {
        TBL.pkl.f = f.value;
        TBL.pkl.page = 1;
        paintTable('pkl');
      };
    }
    $$('[data-rev]', h).forEach(b => {
      b.onclick = e => {
        e.stopPropagation();
        reviewPkl(+b.dataset.rev);
      };
    });
  }
})}</div>`, () => {
  const t = TBL.pkl, b = t.rows;
  t.rows = () => b().filter(p => !t.f || p.status === t.f);
  paintTable('pkl');
},
  () => `
    <button class="btn btn-primary" id="btnNewPkl"><i class="fi-rr-plus"></i> Form Pengajuan PKL</button>
    <button class="btn btn-outline" id="btnPublicForm"><i class="fi-rr-globe"></i> Portal Publik</button>
  `);

function publicPklForm() {
  const defaultStart = dOff(14);
  const defaultEnd = dOff(104);

  const formHTML = `
  <div class="stack gap-16">
    <div class="banner info" style="margin-bottom:0">
      <i class="fi-rr-graduation-cap fs-card"></i>
      <span><b>Portal Publik Pendaftaran PKL / Magang Industri — AstaCode Software House.</b> Sistem melakukan validasi kuota aktif otomatis untuk mencegah bentrok jadwal.</span>
    </div>

    <form id="pubForm" novalidate style="display:flex;flex-direction:column;gap:14px">
      <!-- 1. Identitas Pemohon & Instansi -->
      <div class="form-section-card">
        <div class="form-section-header">
          <h4><i class="fi-rr-user-graduate c-primary"></i> 1. Identitas Pemohon & Instansi Pendidikan</h4>
          <span class="caption c-muted">* Wajib diisi</span>
        </div>
        <div class="form-section-body">
          <div class="form-grid">
            <div class="field">
              <label class="lbl" for="fNama">Nama Lengkap Siswa / Mahasiswa <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fNama" placeholder="Contoh: Muhammad Kevin Alamsyah">
              <div class="err">Nama pemohon wajib diisi</div>
            </div>
            <div class="field">
              <label class="lbl" for="fInst">Asal Sekolah / Kampus / Politeknik <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fInst" list="instList" placeholder="Contoh: SMKN 1 Jakarta">
              <datalist id="instList">
                <option value="SMKN 1 Jakarta">
                <option value="SMK Telkom Bandung">
                <option value="SMKN 4 Bandung">
                <option value="Universitas Indonesia">
                <option value="Politeknik Negeri Jakarta">
                <option value="Universitas Gunadarma">
                <option value="SMK Negeri 2 Depok">
                <option value="Universitas Brawijaya">
              </datalist>
              <div class="err">Nama instansi wajib diisi</div>
            </div>
            <div class="field">
              <label class="lbl" for="fJur">Jurusan / Program Studi <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fJur" placeholder="Contoh: Rekayasa Perangkat Lunak (RPL)">
              <div class="err">Jurusan wajib diisi</div>
            </div>
            <div class="field">
              <label class="lbl" for="fDivMinat">Pilihan Divisi Peminatan Magang</label>
              <select class="input" id="fDivMinat">
                <option value="Engineering" selected>Engineering (Software / Web / Backend / Frontend)</option>
                <option value="Design">UI/UX Design & Product Research</option>
                <option value="QA">Quality Assurance & Software Testing</option>
              </select>
            </div>
            <div class="field">
              <label class="lbl" for="fKon">Email Kontak Aktif (Instansi / Siswa) <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fKon" type="email" placeholder="Contoh: nadin@smkn1.sch.id">
              <div class="err">Format email tidak valid</div>
            </div>
            <div class="field">
              <label class="lbl" for="fHp">Nomor WhatsApp / Handphone <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fHp" type="tel" placeholder="Contoh: 0812-3456-7890" value="0812-">
              <div class="err">Nomor kontak wajib diisi</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Rencana Periode Magang & Live Quota Check -->
      <div class="form-section-card">
        <div class="form-section-header">
          <h4><i class="fi-rr-calendar c-primary"></i> 2. Rencana Periode PKL & Cek Kuota Otomatis</h4>
          <span class="badge" id="pklDurationBadge" style="background:var(--primary-tint);color:var(--primary-fg);font-weight:600">Durasi: 90 Hari (~3 Bulan)</span>
        </div>
        <div class="form-section-body">
          <div class="form-grid">
            <div class="field">
              <label class="lbl" for="fMulai">Tanggal Mulai PKL <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fMulai" type="date" value="${defaultStart}">
              <div class="caption" style="margin-top:3px;color:var(--text-muted)">Jadwal hari pertama magang</div>
            </div>
            <div class="field">
              <label class="lbl" for="fSelesai">Tanggal Selesai PKL <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="fSelesai" type="date" value="${defaultEnd}">
              <div class="err">Tanggal selesai harus setelah tanggal mulai</div>
            </div>
          </div>

          <!-- Live Quota Widget -->
          <div class="mt-12" id="quotaLive"></div>
        </div>
      </div>

      <!-- 3. Berkas Permohonan & Verifikasi -->
      <div class="form-section-card">
        <div class="form-section-header">
          <h4><i class="fi-rr-document c-primary"></i> 3. Berkas Dokumen Persyaratan & Verifikasi</h4>
          <span class="caption c-muted">Format PDF Resmi (Maks 5 MB)</span>
        </div>
        <div class="form-section-body">
          <!-- Drop Area -->
          <div class="field">
            <label class="lbl">Surat Permohonan Resmi dari Sekolah / Kampus <span class="req" aria-hidden="true">*</span></label>
            <div class="drop-zone-enhanced" id="dropZone">
              <input type="file" id="fFile" accept="application/pdf" hidden>
              <div id="dropContent">
                <i class="fi-rr-cloud-upload fs-display c-primary"></i>
                <div class="fw-600 mt-8 fs-body c-strong">Unggah File Surat Permohonan PKL (PDF)</div>
                <div class="caption" style="color:var(--text-muted);margin-top:3px">
                  Tarik & letakkan file di sini, atau <span class="c-primary underline fw-600">klik untuk menelusuri file</span>
                </div>
                <div class="caption" style="font-size:var(--fs-micro);color:var(--text-faint);margin-top:5px">
                  Wajib bertandatangan kepala sekolah/pimpinan & stempel resmi. Ukuran maks. 5 MB.
                </div>
              </div>
            </div>
            <div class="err" id="fileErr" style="color:var(--danger);font-size:var(--fs-caption);display:none;margin-top:6px">Surat permohonan resmi dalam format PDF wajib diunggah</div>
          </div>

          <!-- Portofolio / CV Link -->
          <div class="field mt-12">
            <label class="lbl" for="fPorto"><i class="fi-rr-link c-primary"></i> Link Portofolio / GitHub / Resume (Opsional)</label>
            <input class="input" id="fPorto" placeholder="https://github.com/username atau link Google Drive portofolio karya">
            <div class="caption mt-2 c-muted">Memberikan nilai tambah saat seleksi divisi peminatan</div>
          </div>

          <!-- Anti-Spam Captcha & Consent Box -->
          <div style="margin-top:14px;padding:12px 16px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--r-md)">
            <label class="row" style="cursor:pointer;gap:12px;align-items:flex-start;user-select:none">
              <input type="checkbox" id="fCap" style="width:18px;height:18px;margin-top:2px;accent-color:var(--primary)">
              <div class="flex-1">
                <div style="font-weight:600;font-size:var(--fs-table);color:var(--text-strong);display:flex;align-items:center;gap:6px">
                  <i class="fi-rr-shield-check c-primary"></i> Konfirmasi Kebenaran Data & Bebas Spam
                </div>
                <div class="caption" style="color:var(--text-muted);margin-top:3px;line-height:1.4">
                  Saya menyatakan dengan sesungguhnya bahwa seluruh data yang diisikan adalah benar, dan surat permohonan PKL resmi yang dilampirkan adalah sah dikeluarkan oleh instansi pendidikan yang bersangkutan.
                </div>
              </div>
            </label>
            <div class="err" id="capErr" style="color:var(--danger);font-size:var(--fs-caption);display:none;margin-top:6px">Silakan centang persetujuan konfirmasi di atas</div>
          </div>
        </div>
      </div>
    </form>
  </div>`;

  const footHTML = `
    <button class="btn" id="mCancel">Batal</button>
    <button class="btn btn-primary" id="mSave" style="padding:10px 22px;font-weight:600">
      <i class="fi-rr-paper-plane"></i> Kirim Formulir Pengajuan
    </button>
  `;

  openModal('Formulir Pengajuan PKL / Magang Industri', formHTML, footHTML, true);

  let uploadedFile = null;

  const live = () => {
    const s = $('#fMulai').value;
    const e = $('#fSelesai').value;
    const durBadge = $('#pklDurationBadge');

    if (!s || !e || e <= s) {
      $('#quotaLive').innerHTML = '<div class="banner warn"><i class="fi-rr-triangle-warning"></i> <span>Tanggal selesai harus setelah tanggal mulai.</span></div>';
      if (durBadge) durBadge.textContent = 'Durasi tidak valid';
      return;
    }

    const diffDays = Math.round((parse(e) - parse(s)) / (1000 * 60 * 60 * 24));
    const diffMonths = (diffDays / 30).toFixed(1);
    if (durBadge) durBadge.textContent = `Durasi: ${diffDays} Hari (~${diffMonths} Bulan)`;

    const q = checkQuota(s, e);
    const mx = S.settings.quotaMax;
    const pct = Math.min(100, Math.round(q.max / mx * 100));

    if (q.available) {
      $('#quotaLive').innerHTML = `
        <div class="quota-box-widget ok">
          <div class="row jc-sb ai-c">
            <div class="row gap-8 ai-c">
              <span class="lz lz-success"><i class="fi-rr-check-circle"></i> Kuota Tersedia</span>
              <b style="font-size:var(--fs-table);color:var(--success-fg)">Kapasitas Mencukupi (${q.max}/${mx} Terisi)</b>
            </div>
            <span class="caption" style="color:var(--success-fg);font-weight:700">${pct}% Terpakai</span>
          </div>
          <div class="bar ok my-8-6"><i style="width:${pct}%"></i></div>
          <div class="caption" style="color:var(--success-fg)">
            Tersedia kuota magang yang mencukupi untuk seluruh <b>${q.days} hari</b> pada rentang tanggal yang dipilih. Pengajuan dapat langsung diproses oleh HR.
          </div>
        </div>`;
    } else {
      $('#quotaLive').innerHTML = `
        <div class="quota-box-widget full">
          <div class="row jc-sb ai-c">
            <div class="row gap-8 ai-c">
              <span class="lz lz-danger"><i class="fi-rr-cross-circle"></i> Kuota Penuh</span>
              <b style="font-size:var(--fs-table);color:var(--danger-fg)">Maksimal Kuota Terlampaui (${q.max}/${mx})</b>
            </div>
            <span class="caption" style="color:var(--danger-fg);font-weight:700">100% Penuh</span>
          </div>
          <div class="bar bad my-8-6"><i class="w-100"></i></div>
          <div class="caption" style="color:var(--danger-fg)">
            Kuota magang telah terisi penuh (${mx} peserta) pada bulan <b>${fmtM(q.fullDay)}</b>. Mohon sesuaikan tanggal mulai atau selesai untuk memilih jadwal dengan kuota yang masih tersedia.
          </div>
        </div>`;
    }
  };

  $('#fMulai').onchange = live;
  $('#fSelesai').onchange = live;
  live();

  const handleFile = (f) => {
    const er = $('#fileErr');
    const dropZone = $('#dropZone');
    const dropContent = $('#dropContent');
    er.style.display = 'none';
    uploadedFile = null;

    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      er.textContent = 'Berkas surat harus dalam format PDF resmi (.pdf)';
      er.style.display = 'block';
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      er.textContent = 'Ukuran file melebihi batas maksimal (5 MB)';
      er.style.display = 'block';
      return;
    }

    uploadedFile = f;
    dropZone.classList.add('has-file');
    const sizeKB = Math.round(f.size / 1024);
    dropContent.innerHTML = `
      <div class="row" style="justify-content:center;gap:12px;align-items:center">
        <i class="fi-rr-document-signed fs-display c-success"></i>
        <div class="ta-l">
          <b class="c-strong fs-body">${esc(f.name)}</b>
          <div class="caption c-success fw-600"><i class="fi-rr-check-circle"></i> Berkas PDF Valid (${sizeKB} KB)</div>
        </div>
        <button type="button" class="btn btn-sm btn-outline" id="btnReplaceFile" style="margin-left:14px;padding:4px 10px">
          Ganti File
        </button>
      </div>`;

    $('#btnReplaceFile').onclick = (ev) => {
      ev.stopPropagation();
      $('#fFile').click();
    };
  };

  const dropZone = $('#dropZone');
  const fileInput = $('#fFile');
  dropZone.onclick = () => fileInput.click();
  dropZone.ondragover = e => { e.preventDefault(); dropZone.style.borderColor = 'var(--primary)'; dropZone.style.background = 'var(--primary-tint)'; };
  dropZone.ondragleave = () => { dropZone.style.borderColor = ''; dropZone.style.background = ''; };
  dropZone.ondrop = e => {
    e.preventDefault();
    dropZone.style.borderColor = ''; dropZone.style.background = '';
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };
  fileInput.onchange = e => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  $('#mCancel').onclick = closeModal;

  $('#mSave').onclick = () => {
    const chk = (id, ok) => {
      const el = $('#' + id);
      if (!el) return ok;
      const field = el.closest('.field');
      if (field) field.classList.toggle('has-err', !ok);
      return ok;
    };

    const namaOk = !!$('#fNama').value.trim();
    const instOk = !!$('#fInst').value.trim();
    const jurOk = !!$('#fJur').value.trim();
    const konOk = /^\S+@\S+\.\S+$/.test($('#fKon').value.trim());
    const hpOk = $('#fHp').value.trim().length >= 8;
    const dateOk = $('#fSelesai').value > $('#fMulai').value;
    const capOk = $('#fCap').checked;

    chk('fNama', namaOk);
    chk('fInst', instOk);
    chk('fJur', jurOk);
    chk('fKon', konOk);
    chk('fHp', hpOk);
    chk('fSelesai', dateOk);

    $('#capErr').style.display = capOk ? 'none' : 'block';

    if (!uploadedFile) {
      $('#fileErr').textContent = 'Surat permohonan resmi dalam format PDF wajib diunggah';
      $('#fileErr').style.display = 'block';
    } else {
      $('#fileErr').style.display = 'none';
    }

    if (!namaOk || !instOk || !jurOk || !konOk || !hpOk || !dateOk || !capOk || !uploadedFile) {
      toast('Lengkapi seluruh field wajib bertanda bintang (*)', 'warning');
      return;
    }

    const p = {
      id: Date.now(),
      nama: $('#fNama').value.trim(),
      instansi: $('#fInst').value.trim(),
      jurusan: $('#fJur').value.trim(),
      kontak: $('#fKon').value.trim(),
      hp: $('#fHp').value.trim(),
      minatDivisi: $('#fDivMinat').value,
      mulai: $('#fMulai').value,
      selesai: $('#fSelesai').value,
      porto: $('#fPorto').value.trim(),
      fileName: uploadedFile.name,
      fileSize: uploadedFile.size,
      status: 'Menunggu',
      divisi: '',
      pembimbing: '',
      nomor: ''
    };

    PKL.unshift(p);

    const q = checkQuota(p.mulai, p.selesai, p.id);
    if (!q.available && S.settings.autoReject) {
      p.status = 'Ditolak';
      p.nomor = nextNo('PKL-TLK');
      simToast('Kuota penuh - surat penolakan otomatis dikirimkan ke email pemohon', 'warn');
    } else {
      simToast(`Pengajuan PKL berhasil dikirim! Tanda terima dan tautan status dikirim ke ${p.kontak}.`, 'success');
    }

    audit('Ajukan', 'PKL (portal publik)', `${p.nama} (${p.instansi})`);
    closeModal();
    buildNav();
    if (currentRoute() === 'pengajuan') render();
    else paintAll();
  };
}

/* ===== Kalender Kuota — per bulan (PKL-05) ===== */
// Tampilan per bulan; perhitungan kuota pengajuan (checkQuota) tetap per hari.
const calState = { y: TODAY.getFullYear(), m: TODAY.getMonth() };
function monthStats(y, m) {
  const dim = new Date(y, m + 1, 0).getDate(), first = `${y}-${pad(m + 1)}-01`, last = `${y}-${pad(m + 1)}-${pad(dim)}`;
  let peak = 0;
  for (let d = 1; d <= dim; d++) peak = Math.max(peak, occupancy(`${y}-${pad(m + 1)}-${pad(d)}`));
  const list = PKL.filter(p => ['Aktif', 'Diterima'].includes(p.status) && p.mulai <= last && p.selesai >= first);
  return { peak, list, first, last, dim };
}
reg('kalender', 'Kalender Kuota', ['Manajemen PKL', 'Kalender Kuota'], () => {
  const mx = S.settings.quotaMax, y = calState.y;
  const cls = pk => pk >= mx ? 'r' : pk >= mx - 1 ? 'y' : 'g';
  const cells = BULAN.map((nm, m) => {
    const st = monthStats(y, m), cl = cls(st.peak), cur = y === TODAY.getFullYear() && m === TODAY.getMonth();
    return `<button type="button" class="mcell ${cl} ${calState.m === m ? 'sel' : ''}" data-m="${m}" title="Puncak ${st.peak}/${mx} terisi" aria-label="${nm} ${y}: puncak ${st.peak} dari ${mx} terisi, ${st.list.length} peserta aktif">
      <span class="mname">${nm}${cur ? '<em>Bulan ini</em>' : ''}</span>
      <span class="mval">${st.peak}<small>/${mx}</small></span>
      <span class="mcap">Puncak okupansi</span>
      <div class="bar ${cl === 'r' ? 'bad' : cl === 'y' ? 'warn' : 'ok'}"><i style="width:${Math.min(100, st.peak / mx * 100)}%"></i></div>
      <span class="mpeople">${st.list.length} peserta aktif</span></button>`;
  }).join('');
  let detail = '<span class="muted">Klik salah satu bulan untuk melihat peserta aktif.</span>';
  if (calState.m != null) {
    const st = monthStats(y, calState.m), cl = cls(st.peak);
    const idx = d => Math.round((parse(d) - parse(st.first)) / 86400000);
    detail = `<div class="num fs-page fw-600">${st.peak}/${mx} <span class="caption">puncak okupansi</span></div>
      <div class="bar ${cl === 'r' ? 'bad' : cl === 'y' ? 'warn' : 'ok'} my-8-6"><i style="width:${Math.min(100, st.peak / mx * 100)}%"></i></div>
      <p class="caption mb-10">Angka bulanan = hari tersibuk dalam bulan ini. Keputusan kuota pada pengajuan tetap dicek per hari.</p>
      ${st.list.length ? st.list.map(p => {
        const a = Math.max(0, idx(p.mulai)), z = Math.min(st.dim - 1, idx(p.selesai));
        return `<div class="mrow">${av(p.nama, 1)}<div class="mmain"><b>${esc(p.nama)}</b><div class="caption">${esc(p.instansi)} · ${esc(p.divisi || '-')}</div>
          <div class="mtrack" aria-hidden="true"><i style="left:${a / st.dim * 100}%;width:${(z - a + 1) / st.dim * 100}%"></i></div>
          <div class="caption">${fmtD(p.mulai)} – ${fmtD(p.selesai)}</div></div></div>`;
      }).join('') : '<span class="muted">Tidak ada peserta aktif pada bulan ini.</span>'}`;
  }
  return `<div class="grid g-main">
    <div class="card">
      <div class="card-h">
        <div class="row">
          <button class="btn btn-sm" id="cPrevY" aria-label="Tahun sebelumnya"><i class=fi-rr-angle-left></i></button>
          <h3 style="min-width:70px;text-align:center">${y}</h3>
          <button class="btn btn-sm" id="cNextY" aria-label="Tahun berikutnya"><i class=fi-rr-angle-right></i></button>
        </div>
        <select class="input" id="cYear" style="width:90px" aria-label="Tahun">${[-1, 0, 1, 2].map(o => `<option ${TODAY.getFullYear() + o === y ? 'selected' : ''}>${TODAY.getFullYear() + o}</option>`).join('')}</select>
      </div>
      <div class="card-b">
        <div class="mgrid">${cells}</div>
        <div class="legend mt-14"><span><i style="background:var(--success)"></i>Tersedia</span><span><i style="background:var(--warning)"></i>Hampir penuh</span><span><i style="background:var(--danger)"></i>Penuh</span></div>
      </div>
    </div>
    <div class="card">
      <div class="card-h"><h3>${calState.m != null ? BULAN[calState.m] + ' ' + y : 'Pilih bulan'}</h3></div>
      <div class="card-b">${detail}</div>
    </div>
  </div>`;
}, () => {
  const yr = n => { calState.y += n; render(); };
  $('#cPrevY').onclick = () => yr(-1); $('#cNextY').onclick = () => yr(1);
  $('#cYear').onchange = e => { calState.y = +e.target.value; render(); };
  $$('[data-m]').forEach(b => b.onclick = () => { calState.m = +b.dataset.m; render(); });
});

/* ===== Peserta Aktif ===== */
reg('peserta', 'Peserta Aktif', ['Manajemen PKL', 'Peserta Aktif'], () => `<div class="card">${table('act', {
  rows: () => PKL.filter(p => p.status === 'Aktif'),
  cols: [{ k: 'nama', label: 'Peserta', fmt: r => person(r.nama, r.instansi) }, { k: 'divisi', label: 'Divisi' }, { k: 'pembimbing', label: 'Pembimbing' }, { k: 'selesai', label: 'Periode', fmt: r => `${fmtD(r.mulai)} – ${fmtD(r.selesai)}` },
    { k: 'prog', label: 'Progres logbook', sort: false, fmt: r => lbBar(r) + `<div class="caption">Periode ${periodPct(r)}% · <a href="#logbook" data-lbgo="${r.id}">Logbook</a></div>` },
    { k: 'ev', label: 'Evaluasi', sort: false, fmt: r => lz(evStatusOf(r.id)) },
    { k: 'x', label: '', sort: false, fmt: r => `<button class="btn btn-sm" data-as="${r.id}">Atur pembimbing</button>` }],
  after: h => { $$('[data-lbgo]', h).forEach(a => a.onclick = () => { lbState = { pkl: +a.dataset.lbgo, status: 'Semua' }; }); $$('[data-as]', h).forEach(b => b.onclick = () => {
    const p = PKL.find(x => x.id == b.dataset.as);
    openModal('Atur Pembimbing — ' + p.nama, `<div class="field"><label class="lbl" for="aDiv">Divisi</label><select class="input" id="aDiv">${['Engineering', 'Design', 'QA'].map(d => `<option ${p.divisi === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div><div class="field"><label class="lbl" for="aPb">Pembimbing</label><select class="input" id="aPb">${EMP.filter(e => e.tipe === 'Tetap').map(e => `<option ${p.pembimbing === e.nama ? 'selected' : ''}>${esc(e.nama)}</option>`).join('')}</select></div>`, '<button class="btn btn-primary" id="mSave">Simpan</button>');
    $('#mSave').onclick = () => { p.divisi = $('#aDiv').value; p.pembimbing = $('#aPb').value; audit('Ubah', 'Pembimbing PKL', p.nama); toast('Pembimbing diperbarui', 'success'); closeModal(); paintAll(); };
  }); }
})}</div>`, () => paintAll());

/* ===== Logbook PKL (HR-100 3.5) =====
   Peserta mengisi logbook harian → pembimbing (atau HR) menyetujui / meminta revisi.
   Progres & kelayakan evaluasi/sertifikat dihitung dari logbook yang disetujui. */
let lbState = { pkl: 0, status: 'Menunggu' };
const lbBadge = s => lz(s, { Disetujui: 'success', Menunggu: 'warning', Revisi: 'info' }[s]);
const lbBar = (p, st = logStats(p)) => `<div style="min-width:120px"><div class="bar ${st.pct >= S.settings.logbookMin ? 'ok' : ''}"><i style="width:${st.pct}%"></i></div><div class="caption">${st.pct}% · ${st.approved}/${st.total} hari</div></div>`;
function lbRow(l, actions) {
  const p = PKL.find(x => x.id === l.pkl_id);
  return `<div class="lb-row" data-lb="${l.id}"><div class="lb-d"><b>${fmtD(l.tgl)}</b><div class="caption">${l.jam} jam</div></div>
    <div class="lb-b">${S.role === 'pkl' ? '' : `<div class="caption"><b>${esc(p?.nama || '')}</b> · ${esc(p?.divisi || '')}</div>`}<div>${esc(l.aktivitas)}</div>
      ${l.bukti ? `<div class="caption"><i class=fi-rr-clip></i> ${/^https?:/.test(l.bukti) ? `<a href="${esc(l.bukti)}" target="_blank" rel="noopener">${esc(l.bukti)}</a>` : esc(l.bukti)}</div>` : ''}
      ${l.komentar ? `<div class="lb-c"><i class=fi-rr-comment></i> ${esc(l.komentar)}${l.reviewer ? ` <span class="caption">— ${esc(l.reviewer)}</span>` : ''}</div>` : ''}</div>
    <div class="lb-a">${lbBadge(l.status)}${actions}</div></div>`;
}
const lbWeeks = list => {
  const g = {}; list.forEach(l => { (g[weekStart(l.tgl)] ||= []).push(l); });
  return Object.keys(g).sort().reverse().map(w => ({ w, items: g[w].sort((a, b) => b.tgl.localeCompare(a.tgl)) }));
};
function lbSave(p, edit) {
  const tgl = $('#lbTgl').value, jam = +$('#lbJam').value, akt = $('#lbAkt').value.trim(), file = $('#lbFile').files[0], link = $('#lbLink').value.trim();
  const dup = LOGBOOK.find(l => l.pkl_id === p.id && l.tgl === tgl && l.id !== edit?.id);
  const okFile = !file || (/\.(png|jpe?g|pdf)$/i.test(file.name) && file.size <= 2 * 1024 * 1024);
  const chk = { lbTgl: !!tgl && tgl >= p.mulai && tgl <= iso(TODAY) && tgl <= p.selesai && !dup, lbJam: jam >= 1 && jam <= 12, lbAkt: akt.length >= 20, lbFile: okFile, lbLink: !link || /^https:\/\/\S+$/.test(link) };
  Object.entries(chk).forEach(([id, ok]) => $('#' + id).closest('.field').classList.toggle('has-err', !ok));
  const bad = Object.keys(chk).find(k => !chk[k]);
  if (bad) { if (bad === 'lbTgl' && dup) toast(`Logbook ${fmtD(tgl)} sudah ada (${dup.status}).`, 'warn'); $('#' + bad).focus(); return; }
  const bukti = file ? file.name : link, now = iso(TODAY);
  if (edit) Object.assign(edit, { tgl, jam, aktivitas: akt, bukti: bukti || edit.bukti, status: 'Menunggu', reviewer: '', reviewed_at: '', created_at: now });
  else LOGBOOK.push({ id: `LB-${String(Math.max(0, ...LOGBOOK.map(l => +l.id.slice(3))) + 1).padStart(4, '0')}`, pkl_id: p.id, tgl, aktivitas: akt, jam, bukti, status: 'Menunggu', komentar: '', reviewer: '', reviewed_at: '', created_at: now });
  audit(edit ? 'Perbaiki' : 'Isi', 'Logbook PKL', `${p.nama} — ${fmtD(tgl)} (${jam} jam)`);
  emitEvent('pkl.logbook.submitted', { pkl_id: p.id, date: tgl, hours: jam });
  persistDemo(); buildNav();
  simToast(`Logbook ${fmtD(tgl)} terkirim ke pembimbing (${esc(p.pembimbing)})`, 'success'); render();
}
function lbDecide(ids, status, komentar = '') {
  const list = LOGBOOK.filter(l => ids.includes(l.id) && l.status === 'Menunggu' && canReviewLog(PKL.find(p => p.id === l.pkl_id)));
  if (!list.length) { toast('Tidak ada logbook menunggu yang bisa Anda tinjau', 'warn'); return; }
  list.forEach(l => Object.assign(l, { status, komentar, reviewer: currentUser().nama, reviewed_at: iso(TODAY) }));
  audit(status === 'Disetujui' ? 'Setujui' : 'Minta revisi', 'Logbook PKL', `${list.length} entri${komentar ? ' — ' + komentar : ''}`);
  emitEvent('pkl.logbook.reviewed', { ids: list.map(l => l.id), status });
  persistDemo(); buildNav();
  toast(status === 'Disetujui' ? `${list.length} logbook disetujui` : 'Revisi diminta — peserta mendapat notifikasi', status === 'Disetujui' ? 'success' : 'info'); render();
}
reg('logbook', 'Logbook PKL', ['Manajemen PKL', 'Logbook'], () => {
  const scope = logScope();
  if (S.role === 'pkl') {
    const p = scope[0], st = logStats(p), L = logsOf(p.id), edit = L.find(l => l.id === S.lbEdit && l.status === 'Revisi');
    return `<div class="grid g4 mb-16">
      <div class="card stat ${st.pct >= S.settings.logbookMin ? 'ok' : 'warn'}"><div class="k">Progres logbook</div><div class="v">${st.pct}%</div><div class="s muted">${st.approved} dari ${st.total} hari kerja disetujui</div></div>
      <div class="card stat"><div class="k">Jam disetujui</div><div class="v">${st.hours}</div><div class="s muted">total jam kerja</div></div>
      <div class="card stat warn"><div class="k">Menunggu review</div><div class="v">${st.pending}</div><div class="s muted">oleh ${esc(p.pembimbing)}</div></div>
      <div class="card stat inf"><div class="k">Perlu revisi</div><div class="v">${st.revisi}</div><div class="s muted">perbaiki lalu kirim ulang</div></div></div>
    <div class="banner ${st.pct >= S.settings.evalThreshold ? 'ok' : 'info'}"><i class=fi-rr-info></i> <span>Evaluasi bisa diajukan saat progres logbook ≥ <b>${S.settings.evalThreshold}%</b>; sertifikat butuh ≥ <b>${S.settings.logbookMin}%</b>. Periode berjalan ${periodPct(p)}%.</span></div>
    <div class="grid g-main">
      <div class="card"><div class="card-h"><h3>Riwayat logbook</h3><span class="caption">${L.length} entri</span></div><div class="card-b">
        ${L.length ? lbWeeks(L).map(({ w, items }) => `<div class="lb-week"><div class="lb-wh">Minggu ${fmtD(w)} · ${items.reduce((a, l) => a + l.jam, 0)} jam</div>${items.map(l => lbRow(l, l.status === 'Revisi' ? `<button class="btn btn-sm" data-lbfix="${l.id}">Perbaiki</button>` : '')).join('')}</div>`).join('') : '<div class="empty-state"><b>Belum ada logbook</b><div>Isi aktivitas harian Anda di formulir.</div></div>'}
      </div></div>
      <div class="card" id="lbFormCard"><div class="card-h"><h3>${edit ? 'Perbaiki logbook' : 'Isi logbook harian'}</h3></div><div class="card-b">
        ${edit ? `<div class="banner info"><i class=fi-rr-comment></i> <span>${esc(edit.komentar)}</span></div>` : ''}
        <div class="field"><label class="lbl" for="lbTgl">Tanggal <span class="req" aria-hidden="true">*</span></label><input class="input" type="date" id="lbTgl" min="${p.mulai}" max="${[iso(TODAY), p.selesai].sort()[0]}" value="${edit?.tgl || iso(TODAY)}"><div class="err">Tanggal di dalam periode PKL, tidak di masa depan, dan belum diisi</div></div>
        <div class="field"><label class="lbl" for="lbJam">Jam kerja <span class="req" aria-hidden="true">*</span></label><input class="input" type="number" id="lbJam" min="1" max="12" value="${edit?.jam || 8}"><div class="err">1–12 jam</div></div>
        <div class="field"><label class="lbl" for="lbAkt">Aktivitas <span class="req" aria-hidden="true">*</span></label><textarea class="input" id="lbAkt" rows="4" placeholder="Apa yang dikerjakan, hasilnya, dan kendalanya…">${esc(edit?.aktivitas || '')}</textarea><div class="err">Minimal 20 karakter</div></div>
        <div class="field"><label class="lbl" for="lbFile">Bukti foto/PDF (opsional, maks 2 MB)</label><input class="input" type="file" id="lbFile" accept=".png,.jpg,.jpeg,.pdf"><div class="err">Hanya PNG/JPG/PDF maks 2 MB</div></div>
        <div class="field"><label class="lbl" for="lbLink">atau link bukti (opsional)</label><input class="input" id="lbLink" placeholder="https://github.com/…/pull/12" value="${edit && /^https:/.test(edit.bukti) ? esc(edit.bukti) : ''}"><div class="err">Link harus diawali https://</div></div>
        <div class="row gap-8"><button class="btn btn-primary" id="lbSave"><i class="fi-rr-paper-plane"></i> ${edit ? 'Kirim ulang' : 'Kirim ke pembimbing'}</button>${edit ? '<button class="btn" id="lbCancel">Batal</button>' : ''}</div>
      </div></div></div>`;
  }
  const pf = lbState.pkl, sf = lbState.status, reviewable = scope.some(canReviewLog);
  const list = LOGBOOK.filter(l => scope.some(p => p.id === l.pkl_id) && (!pf || l.pkl_id === pf) && (sf === 'Semua' || l.status === sf)).sort((a, b) => b.tgl.localeCompare(a.tgl));
  const pendIds = list.filter(l => l.status === 'Menunggu' && canReviewLog(PKL.find(p => p.id === l.pkl_id))).map(l => l.id);
  const miss = noLogThisWeek();
  return `${miss.length ? `<div class="banner warn"><i class=fi-rr-triangle-warning></i> <span><b>${miss.length} peserta belum mengisi logbook minggu ini:</b> ${miss.map(p => esc(p.nama)).join(', ')}</span></div>` : ''}
    <div class="card mb-16"><div class="card-h"><h3>Ringkasan peserta</h3><span class="caption">Progres = hari disetujui / hari kerja periode · sertifikat ≥ ${S.settings.logbookMin}%</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Peserta</th><th>Pembimbing</th><th>Progres logbook</th><th class="num">Menunggu</th><th class="num">Revisi</th><th class="num">Minggu ini</th></tr></thead><tbody>
      ${scope.map(p => { const st = logStats(p); return `<tr><td>${person(p.nama, p.instansi + (p.status === 'Selesai' ? ' · Selesai' : ''))}</td><td>${esc(p.pembimbing || '—')}</td><td>${lbBar(p, st)}</td><td class="num">${st.pending || '—'}</td><td class="num">${st.revisi || '—'}</td><td class="num">${p.status === 'Aktif' ? (st.thisWeek || lz('Belum', 'warning')) : '—'}</td></tr>`; }).join('')}
      </tbody></table></div></div>
    <div class="card"><div class="card-h"><h3>Entri logbook</h3><span class="caption">${list.length} entri</span></div>
      <div class="toolbar" style="padding:0 16px 12px;flex-wrap:wrap;gap:8px">
        <select class="input" id="lbP" aria-label="Filter peserta"><option value="0">Semua peserta</option>${scope.map(p => `<option value="${p.id}" ${pf === p.id ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select>
        <select class="input" id="lbS" aria-label="Filter status">${['Menunggu', 'Revisi', 'Disetujui', 'Semua'].map(s => `<option ${sf === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <span class="spacer"></span>${reviewable && pendIds.length ? `<button class="btn btn-success btn-sm" id="lbAll">Setujui ${pendIds.length} yang menunggu</button>` : ''}</div>
      <div class="card-b" style="padding-top:0">${list.length ? list.slice(0, 40).map(l => lbRow(l, l.status === 'Menunggu' && canReviewLog(PKL.find(p => p.id === l.pkl_id)) ? `<button class="btn btn-sm btn-success" data-lbok="${l.id}">Setujui</button><button class="btn btn-sm" data-lbrev="${l.id}">Revisi</button>` : '')).join('') + (list.length > 40 ? `<div class="caption mt-8">Menampilkan 40 dari ${list.length} entri — persempit filter.</div>` : '')
        : `<div class="empty-state"><b>Tidak ada logbook ${sf === 'Semua' ? '' : sf.toLowerCase()}</b><div>${sf === 'Menunggu' ? 'Semua logbook sudah ditinjau.' : 'Ubah filter untuk melihat entri lain.'}</div></div>`}</div></div>`;
}, () => {
  if (S.role === 'pkl') {
    const p = PKL.find(x => x.id === ME_PKL_ID);
    const edit = LOGBOOK.find(l => l.id === S.lbEdit && l.status === 'Revisi');
    if ($('#lbSave')) $('#lbSave').onclick = () => { S.lbEdit = null; lbSave(p, edit); };
    if ($('#lbCancel')) $('#lbCancel').onclick = () => { S.lbEdit = null; render(); };
    $$('[data-lbfix]').forEach(b => b.onclick = () => { S.lbEdit = b.dataset.lbfix; render(); setTimeout(() => $('#lbAkt')?.focus(), 30); });
    return;
  }
  if ($('#lbP')) $('#lbP').onchange = e => { lbState.pkl = +e.target.value; render(); };
  if ($('#lbS')) $('#lbS').onchange = e => { lbState.status = e.target.value; render(); };
  if ($('#lbAll')) $('#lbAll').onclick = () => {
    const ids = $$('[data-lbok]').map(b => b.dataset.lbok);
    const all = LOGBOOK.filter(l => logScope().some(p => p.id === l.pkl_id) && (!lbState.pkl || l.pkl_id === lbState.pkl) && l.status === 'Menunggu').map(l => l.id);
    lbDecide(all.length ? all : ids, 'Disetujui');
  };
  $$('[data-lbok]').forEach(b => b.onclick = () => lbDecide([b.dataset.lbok], 'Disetujui'));
  $$('[data-lbrev]').forEach(b => b.onclick = () => {
    const l = LOGBOOK.find(x => x.id === b.dataset.lbrev);
    openModal(`Minta revisi — ${fmtD(l.tgl)}`, `<div class="ev-quote mb-12">${esc(l.aktivitas)}</div><div class="field"><label class="lbl" for="lbKom">Komentar untuk peserta <span class="req" aria-hidden="true">*</span></label><textarea class="input" id="lbKom" rows="3" placeholder="Apa yang perlu diperbaiki?"></textarea><div class="err">Minimal 10 karakter</div></div>`,
      '<button class="btn" id="lbKC">Batal</button><button class="btn btn-primary" id="lbKS">Minta revisi</button>');
    $('#lbKC').onclick = closeModal;
    $('#lbKS').onclick = () => { const k = $('#lbKom').value.trim(); $('#lbKom').closest('.field').classList.toggle('has-err', k.length < 10); if (k.length < 10) return; closeModal(); lbDecide([l.id], 'Revisi', k); };
  });
});

/* ===== Evaluasi PKL (PKL-12, PKL-17 s/d PKL-22) =====
   Alur: peserta mengajukan (penilaian diri + refleksi) → pembimbing/HR menyetujui, mengubah nilai, atau meminta revisi.
   Nilai final = nilai pembimbing. */
let evState = { tab: 'Diajukan', school: 'ALL' };
const evScope = () => PKL.filter(p => ['Aktif', 'Selesai'].includes(p.status) && (S.role !== 'pembimbing' || p.pembimbing === ME_PEMB));
const deltaChip = d => `<span class="ev-delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : 'sama'}</span>`;
function evTasks() {
  const rows = PKL.filter(p => EVALREQ[p.id]?.status === 'Diajukan' && canDecideEval(p)).map(p => `<div class="row">${av(p.nama)}<div class="flex-1"><b>${esc(p.nama)}</b><div class="caption">Evaluasi PKL · ${esc(p.instansi)}</div></div><a class="btn btn-sm" href="#evaluasi">Tinjau</a></div>`);
  if (S.role === 'pkl' && evCanSubmit(PKL.find(p => p.id === ME_PKL_ID))) rows.push(`<div class="row"><div class="flex-1"><b>Evaluasi PKL siap diajukan</b><div class="caption">Isi penilaian diri dan refleksi</div></div><a class="btn btn-sm btn-primary" href="#evaluasi_saya">Ajukan</a></div>`);
  return rows.join('');
}
function evDrawer(id) {
  const p = PKL.find(x => x.id === id), rq = EVALREQ[id]; if (!p || !rq) return;
  const decide = canDecideEval(p) && rq.status === 'Diajukan';
  const fin = rq.status === 'Disetujui' ? EVALS[id] : null;
  const init = fin || rq.self, selfN = weighted(rq.self);
  const crit = CRITERIA.map(c => {
    const v = init[c.k] ?? 75;
    return `<div class="ev-crit">
      <div class="row jc-sb ai-c">
        <b>${esc(c.k)} <span class="caption">(${c.w}%)</span></b>
        <span class="row gap-6"><span class="caption">Peserta: <b>${rq.self[c.k]}</b></span>${decide ? `<span id="evd-${sl(c.k)}"></span>` : fin ? deltaChip(fin[c.k] - rq.self[c.k]) : ''}</span>
      </div>
      ${decide ? `<div class="row gap-10 mt-6"><input type="range" id="ev-${sl(c.k)}" min="0" max="100" value="${v}" style="flex:1;accent-color:var(--primary)" aria-label="Nilai pembimbing ${esc(c.k)}"><b id="ev-v-${sl(c.k)}" style="min-width:28px;text-align:right">${v}</b></div>`
        : fin ? `<div class="caption mt-4">Nilai pembimbing: <b>${fin[c.k]}</b></div>` : ''}
    </div>`;
  }).join('');
  const body = `
    <div class="person mb-12">${av(p.nama)}<div><div class="fw-600">${esc(p.nama)} ${lz(rq.status)}</div><div class="caption">${esc(p.instansi)} · ${esc(p.jurusan || '-')}</div><div class="caption">Divisi ${esc(p.divisi || '-')} · Pembimbing ${esc(p.pembimbing || '-')}</div></div></div>
    <dl class="kv"><dt>Periode</dt><dd>${fmtD(p.mulai)} – ${fmtD(p.selesai)}</dd><dt>Diajukan</dt><dd>${fmtD(rq.diajukan)}${rq.revisi ? ` · pengajuan ke-${rq.revisi + 1}` : ''}</dd></dl>
    ${rq.revisi && rq.status !== 'Disetujui' && rq.catatan ? `<div class="banner warn mt-10"><i class=fi-rr-triangle-warning></i> <span><b>Catatan revisi sebelumnya:</b> ${esc(rq.catatan)}</span></div>` : ''}
    <h4 class="my-14-6">Refleksi peserta</h4><div class="ev-quote">${esc(rq.refleksi)}</div>
    <h4 style="margin:14px 0 2px">Penilaian per kriteria</h4>${crit}
    <div class="card card-b ev-score" style="margin:14px 0">
      <div><div class="caption">Nilai peserta</div><div class="num">${selfN}</div><div>${lz(predOf(selfN), predCls(selfN))}</div></div>
      <div><div class="caption">Nilai pembimbing</div><div class="num c-primary" id="evFinal">${fin ? p.score : decide ? selfN : '—'}</div><div id="evGrade">${fin ? lz(predOf(p.score), predCls(p.score)) : ''}</div></div>
    </div>
    ${decide ? `<div class="field"><label class="lbl" for="evNote">Catatan untuk peserta <span class="caption">(wajib jika meminta revisi)</span></label><textarea class="input" id="evNote" rows="3" placeholder="Tuliskan umpan balik, rekomendasi, atau alasan revisi…"></textarea></div>`
      : rq.status === 'Disetujui' && rq.catatan ? `<h4 style="margin:0 0 6px">Catatan pembimbing</h4><div class="ev-quote">${esc(rq.catatan)}</div><div class="caption mt-6">Disetujui oleh ${esc(rq.oleh)} · ${fmtD(rq.disetujui)}</div>` : ''}
    ${!decide && rq.status === 'Diajukan' ? '<div class="banner info"><i class=fi-rr-eye></i> <span>Hanya HR Admin atau pembimbing peserta ini yang dapat memutuskan.</span></div>' : ''}`;
  const foot = decide ? '<button class="btn" id="evRev">Minta Revisi</button><button class="btn btn-success" id="evOk"><i class=fi-rr-check></i> <span id="evOkTxt">Setujui</span></button>'
    : rq.status === 'Disetujui' && S.role === 'hr' ? '<button class="btn" id="evClose">Tutup</button><button class="btn btn-primary" id="evCert">Buka Generator Sertifikat</button>' : '<button class="btn" id="evClose">Tutup</button>';
  openDrawer('Evaluasi — ' + p.nama, body, foot);
  const calcF = () => {
    const sc = Object.fromEntries(CRITERIA.map(c => [c.k, +$('#ev-' + sl(c.k)).value]));
    CRITERIA.forEach(c => { $('#ev-v-' + sl(c.k)).textContent = sc[c.k]; $('#evd-' + sl(c.k)).innerHTML = deltaChip(sc[c.k] - rq.self[c.k]); });
    const n = weighted(sc); $('#evFinal').textContent = n; $('#evGrade').innerHTML = lz(predOf(n), predCls(n));
    $('#evOkTxt').textContent = CRITERIA.some(c => sc[c.k] !== rq.self[c.k]) ? 'Ubah nilai & setujui' : 'Setujui';
    return sc;
  };
  if (decide) {
    $$('#drawerBody input[type=range]').forEach(r => r.oninput = calcF); calcF();
    $('#evOk').onclick = () => {
      const sc = calcF(), note = $('#evNote').value.trim(), changed = CRITERIA.some(c => sc[c.k] !== rq.self[c.k]);
      EVALS[id] = { ...sc, _note: note }; p.score = weighted(sc); p.evalNote = note;
      Object.assign(rq, { status: 'Disetujui', disetujui: iso(TODAY), oleh: ACTOR[S.role], catatan: note });
      audit(changed ? 'Ubah & Setujui' : 'Setujui', 'Evaluasi PKL', `${p.nama} — nilai peserta ${weighted(rq.self)}, nilai final ${p.score}`);
      simToast(`Evaluasi ${esc(p.nama)} disetujui - nilai final ${p.score}. Notifikasi dikirim ke peserta.`, 'success');
      closeDrawer(); buildNav(); render();
    };
    $('#evRev').onclick = () => {
      const note = $('#evNote').value.trim();
      if (!note) { toast('Tulis catatan revisi untuk peserta terlebih dahulu', 'warn'); $('#evNote').focus(); return; }
      Object.assign(rq, { status: 'Revisi', catatan: note, revisi: (rq.revisi || 0) + 1 });
      audit('Minta Revisi', 'Evaluasi PKL', `${p.nama} — revisi ke-${rq.revisi}`);
      toast(`Permintaan revisi dikirim ke ${esc(p.nama)}`, 'info');
      closeDrawer(); buildNav(); render();
    };
  }
  if ($('#evCert')) $('#evCert').onclick = () => { closeDrawer(); location.hash = '#sertifikat'; };
  if ($('#evClose')) $('#evClose').onclick = closeDrawer;
}
reg('evaluasi', 'Evaluasi PKL', ['Manajemen PKL', 'Evaluasi'], () => {
  const scope = evScope(), cnt = k => scope.filter(p => evStatusOf(p.id) === k).length;
  const belum = scope.filter(p => p.status === 'Aktif' && evStatusOf(p.id) === 'Belum Diajukan').length;
  const schools = [...new Set(scope.map(p => p.instansi))].sort();
  if (evState.school !== 'ALL' && !schools.includes(evState.school)) evState.school = 'ALL';
  const viewOnly = !['hr', 'pembimbing'].includes(S.role);
  return `
  ${viewOnly ? '<div class="banner info"><i class=fi-rr-eye></i> <span>Mode lihat saja — hanya HR Admin dan pembimbing yang dapat menyetujui atau mengubah nilai.</span></div>' : ''}
  <div class="grid g4 mb-16">
    <div class="card stat warn"><div class="k">Menunggu persetujuan</div><div class="v">${cnt('Diajukan')}</div><div class="s muted">Sudah diajukan peserta</div></div>
    <div class="card stat inf"><div class="k">Perlu revisi</div><div class="v">${cnt('Revisi')}</div><div class="s muted">Menunggu pengajuan ulang</div></div>
    <div class="card stat ok"><div class="k">Disetujui</div><div class="v">${cnt('Disetujui')}</div><div class="s muted">Siap untuk sertifikat</div></div>
    <div class="card stat"><div class="k">Belum mengajukan</div><div class="v">${belum}</div><div class="s muted">Belum dapat dinilai</div></div>
  </div>
  <div class="banner info"><i class=fi-rr-info></i> <span>Peserta baru muncul di antrean ini setelah <b>mengajukan evaluasi</b> (penilaian diri + refleksi). Nilai final adalah nilai pembimbing.</span></div>
  <div class="tabs" id="evTabs">${[['Diajukan', 'Menunggu'], ['Revisi', 'Revisi'], ['Disetujui', 'Disetujui']].map(([k, l]) => `<button class="${evState.tab === k ? 'on' : ''}" data-t="${k}">${l} <span class="caption">(${cnt(k)})</span></button>`).join('')}</div>
  <div class="card">${table('evq', {
    rows: () => evScope().filter(p => evStatusOf(p.id) === evState.tab && (evState.school === 'ALL' || p.instansi === evState.school)).map(p => {
      const rq = EVALREQ[p.id]; return { id: p.id, nama: p.nama, jurusan: p.jurusan || '', instansi: p.instansi, divisi: p.divisi || '', pembimbing: p.pembimbing || '', diajukan: rq ? rq.diajukan : '', status: evStatusOf(p.id), revisi: rq ? rq.revisi || 0 : 0, nilaiDiri: rq ? weighted(rq.self) : null, nilaiFinal: p.score ?? null };
    }),
    toolbar: () => `<select class="input w-auto" id="evSchool" aria-label="Filter instansi"><option value="ALL">Semua instansi</option>${schools.map(sc => `<option value="${esc(sc)}" ${evState.school === sc ? 'selected' : ''}>${esc(sc)}</option>`).join('')}</select>`,
    onRow: id => evDrawer(id),
    cols: [
      { k: 'nama', label: 'Peserta', fmt: r => person(r.nama, r.jurusan) },
      { k: 'instansi', label: 'Instansi' },
      { k: 'divisi', label: 'Divisi / Pembimbing', fmt: r => `${esc(r.divisi || '-')}<div class="caption">${esc(r.pembimbing || '-')}</div>` },
      { k: 'diajukan', label: 'Diajukan', fmt: r => r.diajukan ? fmtD(r.diajukan) : '—' },
      { k: 'nilaiDiri', label: 'Nilai peserta', cls: 'r num', fmt: r => r.nilaiDiri ?? '—' },
      { k: 'nilaiFinal', label: 'Nilai final', cls: 'r num', fmt: r => r.nilaiFinal != null && r.status === 'Disetujui' ? `<b>${r.nilaiFinal}</b>` : '—' },
      { k: 'status', label: 'Status', fmt: r => lz(r.status) + (r.revisi && r.status !== 'Disetujui' ? `<div class="caption">revisi ke-${r.revisi}</div>` : '') },
      { k: 'x', label: '', sort: false, fmt: r => `<button class="btn btn-sm ${r.status === 'Diajukan' && canDecideEval(PKL.find(p => p.id === r.id)) ? 'btn-primary' : ''}" data-ev="${r.id}">${r.status === 'Diajukan' && canDecideEval(PKL.find(p => p.id === r.id)) ? 'Tinjau' : 'Lihat'}</button>` }
    ],
    after: h => {
      const sel = $('#evSchool', h); if (sel) sel.onchange = () => { evState.school = sel.value; paintTable('evq'); };
      $$('[data-ev]', h).forEach(bt => bt.onclick = () => evDrawer(+bt.dataset.ev));
    }
  })}</div>`;
}, () => {
  $$('#evTabs button').forEach(bt => bt.onclick = () => { evState.tab = bt.dataset.t; render(); });
  paintAll();
});

/* ===== Evaluasi Saya (khusus Peserta PKL — PKL-17, PKL-20) ===== */
reg('evaluasi_saya', 'Evaluasi Saya', ['Manajemen PKL', 'Evaluasi Saya'], () => {
  const p = PKL.find(x => x.id === ME_PKL_ID), rq = EVALREQ[p.id], st = evStatusOf(p.id), prog = progressOf(p), th = S.settings.evalThreshold;
  const open = st === 'Belum Diajukan' || st === 'Revisi', can = evCanSubmit(p), cert = CERTS.find(c => c.placement === p.id);
  const head = `<div class="card card-b mb-16"><div class="row jc-sb wrap gap-12">
    <div class="person">${av(p.nama)}<div><div class="fw-600">${esc(p.nama)} ${lz(st)}</div><div class="caption">${esc(p.instansi)} · ${esc(p.jurusan || '-')}</div><div class="caption">Divisi ${esc(p.divisi || '-')} · Pembimbing ${esc(p.pembimbing || '-')}</div></div></div>
    <div style="min-width:240px"><div class="caption">Periode PKL · ${fmtD(p.mulai)} – ${fmtD(p.selesai)}</div><div class="bar ${prog >= th ? 'ok' : ''}" style="margin:6px 0 4px"><i style="width:${prog}%"></i></div><div class="caption">Progres logbook ${prog}% · periode ${periodPct(p)}% · pengajuan dibuka saat logbook ≥ ${th}% · <a href="#logbook">Isi logbook</a></div></div></div></div>`;
  let note = '';
  if (st === 'Revisi') note = `<div class="banner danger"><i class=fi-rr-triangle-warning></i> <span><b>Pembimbing meminta revisi.</b> ${esc(rq.catatan || '')}</span></div>`;
  else if (st === 'Diajukan') note = `<div class="banner info"><i class=fi-rr-clock></i> <span>Evaluasi diajukan ${fmtD(rq.diajukan)} dan sedang ditinjau oleh <b>${esc(p.pembimbing)}</b>.</span></div>`;
  else if (st === 'Disetujui') note = `<div class="banner ok"><i class=fi-rr-check-circle></i> <span>Evaluasi disetujui oleh <b>${esc(rq.oleh)}</b> pada ${fmtD(rq.disetujui)}.</span></div>`;
  else if (!can) note = `<div class="banner warn"><i class=fi-rr-triangle-warning></i> <span>Pengajuan evaluasi dibuka saat progres logbook (hari yang disetujui pembimbing) mencapai <b>${th}%</b>. Progres Anda saat ini <b>${prog}%</b>.</span></div>`;
  if (open) {
    const vals = rq?.self || {};
    const sliders = CRITERIA.map(c => { const v = vals[c.k] ?? 75; return `<div class="ev-crit"><div class="row jc-sb"><label class="lbl m-0" for="es-${sl(c.k)}"><b>${esc(c.k)}</b> <span class="caption">(${c.w}%)</span></label><b id="es-v-${sl(c.k)}">${v}</b></div><input type="range" id="es-${sl(c.k)}" min="0" max="100" value="${v}" ${can ? '' : 'disabled'} style="width:100%;accent-color:var(--primary)"></div>`; }).join('');
    return `${head}${note}<div class="grid g-main">
      <div class="card"><div class="card-h"><h3>Penilaian diri</h3><span class="caption">Skala 0 – 100</span></div><div class="card-b">${sliders}
        <div class="field mt-14"><label class="lbl" for="esRef">Refleksi <span class="caption">(minimal 20 karakter)</span></label><textarea class="input" id="esRef" rows="4" ${can ? '' : 'disabled'} placeholder="Ceritakan apa yang Anda kerjakan, pelajari, dan ingin tingkatkan selama PKL…">${esc(rq?.refleksi || '')}</textarea></div>
        <button class="btn btn-primary mt-12" id="esSubmit" ${can ? '' : 'disabled'}>${st === 'Revisi' ? 'Ajukan Ulang Evaluasi' : 'Ajukan Evaluasi'}</button></div></div>
      <div class="card"><div class="card-h"><h3>Perkiraan nilai diri</h3></div><div class="card-b ta-c"><div class="num" id="esTotal" style="font-size:var(--fs-hero);font-weight:700;color:var(--primary);line-height:1">0</div><div class="my-10" id="esGrade"></div>
        <div class="caption">Bobot: ${CRITERIA.map(c => `${c.k} ${c.w}%`).join(' · ')}<br>Nilai final ditentukan oleh pembimbing.</div></div></div></div>`;
  }
  if (st === 'Diajukan') {
    return `${head}${note}<div class="card"><div class="card-h"><h3>Pengajuan Anda</h3></div><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kompetensi</th><th class="r">Bobot</th><th class="r">Nilai diri</th></tr></thead><tbody>${CRITERIA.map(c => `<tr><td>${esc(c.k)}</td><td class="r">${c.w}%</td><td class="r num">${rq.self[c.k]}</td></tr>`).join('')}<tr><th colspan="2">Nilai diri</th><th class="r num">${weighted(rq.self)}</th></tr></tbody></table></div>
      <h4 class="my-14-6">Refleksi</h4><div class="ev-quote">${esc(rq.refleksi)}</div></div></div>`;
  }
  const fin = EVALS[p.id], n = p.score ?? weighted(fin || {});
  return `${head}${note}<div class="card"><div class="card-h"><h3>Hasil evaluasi</h3>${lz(predOf(n), predCls(n))}</div><div class="card-b"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kompetensi</th><th class="r">Bobot</th><th class="r">Nilai diri</th><th class="r">Nilai final</th></tr></thead><tbody>${CRITERIA.map(c => `<tr><td>${esc(c.k)}</td><td class="r">${c.w}%</td><td class="r num">${rq.self[c.k]}</td><td class="r num"><b>${fin?.[c.k] ?? '-'}</b></td></tr>`).join('')}<tr><th colspan="2">Nilai akhir</th><th class="r num">${weighted(rq.self)}</th><th class="r num">${n}</th></tr></tbody></table></div>
    ${rq.catatan ? `<h4 class="my-14-6">Catatan pembimbing</h4><div class="ev-quote">${esc(rq.catatan)}</div>` : ''}
    <div class="banner ${cert ? 'ok' : 'info'}" style="margin:14px 0 0"><i class=fi-rr-medal></i> <span>${cert ? `Sertifikat telah terbit: <b>${esc(cert.no)}</b> (${cert.tampil ? 'dengan nilai' : 'tanpa nilai'}).` : 'Sertifikat akan diterbitkan oleh HR Admin.'}</span></div></div></div>`;
}, () => {
  if (!$('#esSubmit')) return;
  const p = PKL.find(x => x.id === ME_PKL_ID);
  const upd = () => {
    const sc = Object.fromEntries(CRITERIA.map(c => [c.k, +$('#es-' + sl(c.k)).value]));
    CRITERIA.forEach(c => { $('#es-v-' + sl(c.k)).textContent = sc[c.k]; });
    const n = weighted(sc); $('#esTotal').textContent = n; $('#esGrade').innerHTML = lz(predOf(n), predCls(n));
    return sc;
  };
  $$('input[type=range]').forEach(r => r.oninput = upd); upd();
  $('#esSubmit').onclick = () => {
    if (!evCanSubmit(p)) { toast('Pengajuan belum dibuka untuk Anda', 'warn'); return; }
    const refleksi = $('#esRef').value.trim();
    if (refleksi.length < 20) { toast('Tulis refleksi minimal 20 karakter', 'warn'); $('#esRef').focus(); return; }
    const self = upd(), prev = EVALREQ[p.id];
    EVALREQ[p.id] = { status: 'Diajukan', diajukan: iso(TODAY), self, refleksi, revisi: prev?.revisi || 0, catatan: prev?.catatan };
    audit('Ajukan', 'Evaluasi PKL', `${p.nama} — nilai diri ${weighted(self)}`);
    simToast(`Evaluasi diajukan. Notifikasi dikirim ke pembimbing (${esc(p.pembimbing)}).`, 'success');
    buildNav(); render();
  };
});

/* ===== Desain template sertifikat & surat (HR-100 3.8) =====
   Prototype: PNG/JPG dikompres di browser lalu disimpan di localStorage (SIMULASI — backend: storage privat + virus scan, SEC-002).
   PDF belum bisa dijadikan latar (perlu render/convert di backend, B-03). Posisi field memakai preset, bukan drag bebas. */
const DTPL_KEY = 'asta.hr.templates.v1';
const DTPL_TYPES = {
  sertifikat_pkl: { nama: 'Sertifikat PKL', orientation: 'landscape', presets: { tengah: 'Rata tengah', kiri: 'Rata kiri' }, fields: ['nama', 'instansi', 'jurusan', 'periode', 'nomor', 'nilai', 'divisi', 'pembimbing', 'qr', 'ttd'], required: ['nama', 'nomor', 'periode'] },
  surat_penerimaan_pkl: { nama: 'Surat Penerimaan PKL', orientation: 'portrait', presets: { surat: 'Kop di atas, isi di tengah' }, fields: ['isi', 'qr', 'ttd'], required: ['isi'] },
  surat_penolakan_pkl: { nama: 'Surat Penolakan PKL', orientation: 'portrait', presets: { surat: 'Kop di atas, isi di tengah' }, fields: ['isi', 'qr', 'ttd'], required: ['isi'] }
};
const DTPL_FIELD = { nama: '{{nama}}', instansi: '{{instansi}}', jurusan: '{{jurusan}}', periode: '{{periode}}', nomor: '{{nomor}}', nilai: '{{nilai}}', divisi: '{{divisi}}', pembimbing: '{{pembimbing}}', qr: '{{qr}}', ttd: '{{ttd}}', isi: 'Isi surat (dari Template Surat)' };
let DTPL = (() => { try { return JSON.parse(localStorage.getItem(DTPL_KEY) || 'null') || []; } catch (_) { return []; } })();
const saveDtpl = () => { try { localStorage.setItem(DTPL_KEY, JSON.stringify(DTPL)); return true; } catch (e) { toast('Penyimpanan browser penuh — hapus template lama atau pakai gambar lebih kecil.', 'error'); return false; } };
const activeDtpl = type => DTPL.find(t => t.type === type && t.is_active) || null;
const sanitizeName = n => String(n).split(/[\\/]/).pop().replace(/[^\w.\- ]+/g, '_').replace(/\s+/g, '_').replace(/^\.+/, '').slice(0, 80) || 'template';
const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
// Data overlay — data asli peserta/pengajuan
const certData = (p, showGrades, no) => ({ nama: p.nama, instansi: p.instansi, jurusan: p.jurusan || '', periode: `${fmtD(p.mulai)} s.d. ${fmtD(p.selesai)}`, nomor: no, nilai: showGrades && p.score != null ? `Nilai akhir ${p.score} · ${predOf(p.score)}` : '', divisi: p.divisi || '', pembimbing: p.pembimbing || '' });
const qrBox = () => '<div class="qr" title="QR verifikasi"></div>';
const ttdBox = () => `<div class="dt-ttd"><div class="sig">Rina A.</div><div class="dt-sign">${esc(S.settings.signer)}</div></div>`;
function designPaper(t, d) {
  const on = k => (t.fields || []).includes(k), land = t.orientation === 'landscape';
  const bg = `<img class="dt-bg" src="${t.data}" alt="">`;
  if (t.type === 'sertifikat_pkl') {
    return `<div class="paper dt ${land ? 'land' : 'port'} preset-${t.preset}">${bg}<div class="dt-safe">
      ${on('nomor') ? `<div class="dt-no">No. ${esc(d.nomor)}</div>` : ''}
      <div class="dt-body">${on('nama') ? `<div class="dt-nama">${esc(d.nama)}</div>` : ''}
        ${on('instansi') || on('jurusan') ? `<div class="dt-line">${[on('instansi') && d.instansi, on('jurusan') && d.jurusan].filter(Boolean).map(esc).join(' — ')}</div>` : ''}
        ${on('divisi') && d.divisi ? `<div class="dt-line">Divisi ${esc(d.divisi)}${on('pembimbing') && d.pembimbing ? ` · Pembimbing ${esc(d.pembimbing)}` : ''}</div>` : on('pembimbing') && d.pembimbing ? `<div class="dt-line">Pembimbing ${esc(d.pembimbing)}</div>` : ''}
        ${on('periode') ? `<div class="dt-line">${esc(d.periode)}</div>` : ''}
        ${on('nilai') && d.nilai ? `<div class="dt-line"><b>${esc(d.nilai)}</b></div>` : ''}</div>
      <div class="dt-foot">${on('qr') ? qrBox() : '<span></span>'}${on('ttd') ? ttdBox() : ''}</div></div></div>`;
  }
  return `<div class="paper dt port letter-dt">${bg}<div class="dt-safe dt-letter">${on('isi') ? `<pre class="dt-text">${esc(d.isi)}</pre>` : ''}
    <div class="dt-foot">${on('qr') ? qrBox() : '<span></span>'}${on('ttd') ? ttdBox() : ''}</div></div></div>`;
}
// Validasi file: ekstensi + MIME + magic bytes + ukuran + bisa didecode.
async function readDesignFile(file, onStep) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!file.size) throw new Error('File kosong.');
  if (file.size > 5 * 1024 * 1024) throw new Error(`Ukuran ${fmtSize(file.size)} melebihi batas 5 MB.`);
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4E && head[3] === 0x47, isJpg = head[0] === 0xFF && head[1] === 0xD8 && head[2] === 0xFF;
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
  if (ext === 'pdf' || file.type === 'application/pdf') {
    if (!isPdf) throw new Error('File PDF rusak atau bukan PDF.');
    const pages = ((await file.text()).match(/\/Type\s*\/Page(?!s)/g) || []).length;
    throw new Error(pages > 1 ? `PDF berisi ${pages} halaman. Template harus satu halaman — dan di prototype PDF belum bisa dipakai sebagai latar.` : 'PDF belum bisa dipakai sebagai latar di prototype (konversi PDF → gambar diproses backend, B-03). Ekspor desain sebagai PNG/JPG lalu unggah ulang.');
  }
  if (!['png', 'jpg', 'jpeg'].includes(ext) || !['image/png', 'image/jpeg', ''].includes(file.type)) throw new Error('Format tidak didukung. Gunakan PNG atau JPG.');
  if (!(isPng && ext === 'png') && !(isJpg && ext !== 'png')) throw new Error('Isi file tidak cocok dengan ekstensinya (file rusak atau diganti namanya).');
  onStep('Membaca gambar…', 35);
  const url = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Gambar rusak dan tidak bisa dibaca.')); i.src = url; });
  URL.revokeObjectURL(url);
  onStep('Mengompres untuk penyimpanan lokal…', 70);
  const w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1754 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const data = c.toDataURL('image/jpeg', 0.85);
  onStep('Selesai', 100);
  const warn = [];
  if (Math.max(w, h) < 1600) warn.push(`Resolusi ${w}×${h}px rendah — hasil cetak A4 bisa buram (disarankan sisi panjang ≥ 1600px).`);
  const ratio = Math.max(w, h) / Math.min(w, h);
  if (Math.abs(ratio - 1.414) > 0.12) warn.push(`Rasio ${ratio.toFixed(2)} tidak sesuai A4 (1,41) — gambar akan diregangkan.`);
  return { data, w, h, size: file.size, mime: isPng ? 'image/png' : 'image/jpeg', orientation: w >= h ? 'landscape' : 'portrait', warn };
}
function dtplSample(type) {
  if (type === 'sertifikat_pkl') { const p = PKL.find(x => x.id === 8) || PKL[0]; return certData(p, true, 'CERT/ASTA/2026/013'); }
  const p = PKL.find(x => x.status === 'Menunggu') || PKL[0];
  return { isi: letterText(type === 'surat_penerimaan_pkl' ? 'accept' : 'reject', p, '024/ASTA-HR/PKL/2026') };
}
function uploadDesign(type, replace) {
  const T = DTPL_TYPES[type]; let file = null, res = null;
  openModal(`${replace ? 'Ganti file' : 'Unggah desain'} — ${T.nama}`, `
    <div class="banner warn mb-12"><i class=fi-rr-triangle-warning></i> <span><b>Simulasi:</b> file disimpan di browser ini (localStorage). Produksi memakai storage privat + pemindaian virus (SEC-002). PNG/JPG maks 5 MB, A4 ${T.orientation === 'landscape' ? 'landscape' : 'portrait'}; PDF belum bisa dipakai sebagai latar (B-03).</span></div>
    <label class="dropzone" id="dzone" tabindex="0"><input type="file" id="dzFile" accept=".png,.jpg,.jpeg,.pdf" hidden><i class="fi-rr-cloud-upload"></i><b>Seret file ke sini</b><span class="caption">atau klik untuk memilih file</span></label>
    <div id="dzStat" class="caption mt-8" role="status" aria-live="polite"></div>
    <div class="dz-bar" hidden><i id="dzBar"></i></div>
    <div id="dzMsg"></div>
    ${replace ? '' : `<div class="form-grid mt-12"><div class="field"><label class="lbl" for="dtName">Nama template <span class="req" aria-hidden="true">*</span></label><input class="input" id="dtName" value="${esc(T.nama)} ${DTPL.filter(t => t.type === type).length + 1}"><div class="err">Wajib diisi</div></div>
      <div class="field"><label class="lbl" for="dtPreset">Preset posisi field</label><select class="input" id="dtPreset">${Object.entries(T.presets).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
      <div class="field full"><span class="lbl">Field yang ditampilkan</span><div class="row wrap gap-6">${T.fields.map(f => `<label class="chip"><input type="checkbox" data-fld="${f}" checked> ${DTPL_FIELD[f]}</label>`).join('')}</div></div></div>`}
    <div class="mt-12" id="dzPrev"></div>`,
    '<button class="btn" id="dzCancel">Batal</button><button class="btn btn-primary" id="dzSave" disabled>Simpan</button>', true);
  const cur = replace ? activeDtpl(type) : null;
  const draft = () => ({ type, data: res.data, orientation: res.orientation, preset: cur?.preset || $('#dtPreset').value, fields: cur?.fields || $$('[data-fld]').filter(x => x.checked).map(x => x.dataset.fld) });
  const preview = () => { if (!res) return; const d = draft(), miss = T.required.filter(f => !d.fields.includes(f));
    $('#dzPrev').innerHTML = `${miss.length ? `<div class="banner warn"><i class=fi-rr-triangle-warning></i> <span>Field wajib tidak ditampilkan: ${miss.map(f => DTPL_FIELD[f]).join(', ')}. Dokumen bisa tidak sah.</span></div>` : ''}<div class="caption mb-6">Pratinjau dengan data asli (${type === 'sertifikat_pkl' ? 'peserta ' + esc(dtplSample(type).nama) : 'pengajuan terbaru'})</div>${designPaper(d, dtplSample(type))}`; };
  const pick = async f => {
    file = f; res = null; $('#dzSave').disabled = true; $('#dzMsg').innerHTML = ''; $('#dzPrev').innerHTML = '';
    const bar = $('.dz-bar'); bar.hidden = false;
    const step = (t, pct) => { $('#dzStat').textContent = `${sanitizeName(f.name)} · ${fmtSize(f.size)} — ${t}`; $('#dzBar').style.width = pct + '%'; };
    step('Memvalidasi…', 10);
    try {
      res = await readDesignFile(f, step);
      $('#dzMsg').innerHTML = res.warn.map(w => `<div class="banner warn mt-8"><i class=fi-rr-triangle-warning></i> <span>${esc(w)}</span></div>`).join('') +
        (res.orientation !== T.orientation ? `<div class="banner warn mt-8"><i class=fi-rr-triangle-warning></i> <span>Orientasi ${res.orientation === 'landscape' ? 'landscape' : 'portrait'}, umumnya ${T.nama} memakai ${T.orientation}.</span></div>` : '');
      $('#dzSave').disabled = false; preview();
    } catch (err) {
      bar.hidden = true; $('#dzStat').textContent = `${sanitizeName(f.name)} ditolak`;
      $('#dzMsg').innerHTML = `<div class="banner danger mt-8"><i class=fi-rr-cross-circle></i> <span>${esc(err.message)}</span></div>`;
    }
  };
  const dz = $('#dzone');
  $('#dzFile').onchange = e => e.target.files[0] && pick(e.target.files[0]);
  dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#dzFile').click(); } };
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); };
  dz.ondragleave = () => dz.classList.remove('over');
  dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) pick(f); };
  $$('[data-fld], #dtPreset').forEach(x => x.onchange = preview);
  $('#dzCancel').onclick = closeModal;
  $('#dzSave').onclick = () => {
    if (!res) return;
    const now = new Date().toISOString(), by = currentUser().nama, fname = sanitizeName(file.name);
    if (cur) {
      const prev = { ...cur };
      Object.assign(cur, { file: fname, mime: res.mime, size: res.size, width: res.w, height: res.h, data: res.data, orientation: res.orientation, version: cur.version + 1, uploaded_by: by, updated_at: now });
      if (!saveDtpl()) { Object.assign(cur, prev); return; }
      audit('Ganti file', 'Template desain', `${cur.name} → ${fname} (v${cur.version})`);
    } else {
      const name = $('#dtName').value.trim(); $('#dtName').closest('.field').classList.toggle('has-err', !name); if (!name) return;
      const t = { template_id: `TPL-${Date.now().toString(36).toUpperCase()}`, type, name, file: fname, mime: res.mime, size: res.size, width: res.w, height: res.h, data: res.data,
        orientation: res.orientation, paper_size: 'A4', preset: $('#dtPreset').value, fields: draft().fields, version: 1, is_active: !activeDtpl(type), uploaded_by: by, updated_at: now };
      DTPL.push(t);
      if (!saveDtpl()) { DTPL.pop(); return; }
      audit('Upload', 'Template desain', `${name} (${fname}, ${fmtSize(res.size)})${t.is_active ? ' — aktif' : ''}`);
    }
    emitEvent('document_template.uploaded', { type, file: fname });
    closeModal(); toast('Template desain tersimpan', 'success'); render();
  };
}
function previewDesign(t) {
  openModal(`Pratinjau — ${t.name}`, `<div id="dtPrintArea">${designPaper(t, dtplSample(t.type))}</div>`, `<button class="btn" id="dtClose">Tutup</button><button class="btn btn-primary" id="dtPrint"><i class=fi-rr-print></i> Cetak/PDF</button>`, true);
  $('#dtClose').onclick = closeModal; $('#dtPrint').onclick = () => printPaper($('#dtPrintArea .paper'), t.orientation);
}
// Cetak satu kertas A4 (sertifikat/surat) tanpa UI lain.
/* Cetak dokumen A4 (HR-100 4.5): satu atau beberapa .paper (mis. sertifikat + transkrip) → 1 halaman A4 per kertas.
   kind: 'doc' (tinggi tetap 1 halaman) atau 'flow' (slip: tinggi mengikuti isi). */
function printPaper(el, orientation = 'landscape', kind = 'doc') {
  const els = (el instanceof Element ? [el] : [...(el || [])]).filter(Boolean); if (!els.length) return;
  let host = $('#printHost'); if (!host) { host = document.createElement('div'); host.id = 'printHost'; document.body.appendChild(host); }
  host.innerHTML = els.map(x => x.outerHTML).join(''); host.dataset.o = orientation; host.dataset.k = kind;
  let st = $('#printPage'); if (!st) { st = document.createElement('style'); st.id = 'printPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:A4 ${orientation};margin:0}`;
  document.body.classList.add('print-doc');
  const done = () => { document.body.classList.remove('print-doc'); host.innerHTML = ''; st.textContent = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1500);
}
const designTab = () => `<div class="banner info"><i class=fi-rr-info></i> <span>Desain aktif dipakai otomatis oleh halaman <b>Sertifikat</b> dan surat di <b>Pengajuan PKL</b>. Jika belum ada desain aktif, dipakai desain bawaan. Posisi field memakai preset (editor geser bebas = versi lanjut).</span></div>
  <div class="dt-grid">${Object.entries(DTPL_TYPES).map(([type, T]) => { const act = activeDtpl(type), all = DTPL.filter(t => t.type === type);
    return `<div class="card"><div class="card-h"><h3>${T.nama}</h3>${act ? lz('Desain kustom', 'success') : lz('Desain bawaan', 'neutral')}</div><div class="card-b">
      <div class="dt-thumb">${act ? designPaper(act, dtplSample(type)) : type === 'sertifikat_pkl' ? certHTML(PKL.find(x => x.id === 8), false, 'CERT/ASTA/2026/013', true) : letterPaper(dtplSample(type).isi, true, null)}</div>
      ${act ? `<dl class="kv mt-10"><dt>File</dt><dd>${esc(act.file)} · ${fmtSize(act.size)} · ${act.width}×${act.height}px</dd><dt>Versi</dt><dd>v${act.version} · ${act.orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'}</dd><dt>Diunggah</dt><dd>${esc(act.uploaded_by)} · ${fmtTs(act.updated_at)}</dd></dl>` : '<div class="caption mt-10">Belum ada desain kustom aktif.</div>'}
      ${canManageHR() ? `<div class="row mt-10 wrap gap-6"><button class="btn btn-sm btn-primary" data-dtup="${type}"><i class=fi-rr-upload></i> Upload</button>${act ? `<button class="btn btn-sm" data-dtrep="${type}">Ganti</button><button class="btn btn-sm" data-dtprev="${act.template_id}">Preview</button><button class="btn btn-sm" data-dtreset="${type}">Reset ke default</button>` : ''}</div>` : ''}
      ${all.length ? `<div class="sep"></div><div class="caption mb-4">Semua desain (${all.length})</div>${all.map(t => `<div class="row dt-item"><div style="flex:1;min-width:0"><b>${esc(t.name)}</b><div class="caption">${esc(t.file)} · v${t.version} · ${fmtTs(t.updated_at)}</div></div>${t.is_active ? lz('Aktif', 'success') : canManageHR() ? `<button class="btn btn-sm" data-dtact="${t.template_id}">Aktifkan</button>` : ''}${canManageHR() ? `<button class="btn btn-sm" data-dtprev="${t.template_id}" aria-label="Preview ${esc(t.name)}">Preview</button><button class="btn btn-sm btn-danger" data-dtdel="${t.template_id}" aria-label="Hapus ${esc(t.name)}">Hapus</button>` : ''}</div>`).join('')}` : ''}
    </div></div>`; }).join('')}</div>`;
function bindDesignTab() {
  const byId = id => DTPL.find(t => t.template_id === id);
  $$('[data-dtup]').forEach(b => b.onclick = () => uploadDesign(b.dataset.dtup, false));
  $$('[data-dtrep]').forEach(b => b.onclick = () => uploadDesign(b.dataset.dtrep, true));
  $$('[data-dtprev]').forEach(b => b.onclick = () => previewDesign(byId(b.dataset.dtprev)));
  $$('[data-dtact]').forEach(b => b.onclick = () => { const t = byId(b.dataset.dtact); DTPL.forEach(x => { if (x.type === t.type) x.is_active = x === t; }); t.updated_at = new Date().toISOString(); saveDtpl(); audit('Aktifkan', 'Template desain', t.name); toast(`${t.name} aktif`, 'success'); render(); });
  $$('[data-dtreset]').forEach(b => b.onclick = () => { const ty = b.dataset.dtreset; DTPL.forEach(x => { if (x.type === ty) x.is_active = false; }); saveDtpl(); audit('Reset ke default', 'Template desain', DTPL_TYPES[ty].nama); toast(`${DTPL_TYPES[ty].nama} kembali ke desain bawaan`, 'info'); render(); });
  $$('[data-dtdel]').forEach(b => b.onclick = () => {
    const t = byId(b.dataset.dtdel);
    openModal('Hapus template desain', `<p>Hapus <b>${esc(t.name)}</b> (${esc(t.file)})?${t.is_active ? ' Template ini sedang aktif — dokumen berikutnya akan memakai desain bawaan.' : ''}</p>`, '<button class="btn" id="dtN">Batal</button><button class="btn btn-danger" id="dtY">Hapus</button>');
    $('#dtN').onclick = closeModal;
    $('#dtY').onclick = () => { DTPL = DTPL.filter(x => x !== t); saveDtpl(); audit('Hapus', 'Template desain', `${t.name} (${t.file})`); closeModal(); toast('Template dihapus', 'info'); render(); };
  });
}

/* ===== Sertifikat ===== */
function certHTML(p, showGrades, no, forceDefault) {
  const ev = EVALS[p.id] || {}, t = !forceDefault && activeDtpl('sertifikat_pkl');
  return `${t ? designPaper(t, certData(p, showGrades, no)) : `<div class="paper cert"><div class="brandline">ASTACODE · SOFTWARE HOUSE</div><h2 class="ct">SERTIFIKAT</h2><div class="caption">No. ${esc(no)}</div>
  <p class="muted mt-12">Diberikan kepada</p><div class="nm">${esc(p.nama)}</div>
  <p style="max-width:70%;margin:6px auto">${esc(p.instansi)} — telah menyelesaikan Praktik Kerja Lapangan pada divisi <b>${esc(p.divisi)}</b><br>${fmtD(p.mulai)} s.d. ${fmtD(p.selesai)}${showGrades ? `, dengan nilai akhir <b>${p.score ?? '-'}</b>` : ''}.</p>
  <div class="row" style="justify-content:space-between;position:absolute;left:36px;right:36px;bottom:24px"><div class="qr" title="QR verifikasi"></div><div class="ta-c"><div class="sig">Rina A.</div><div style="border-top:1px solid var(--ink);font-size:var(--fs-micro)">${esc(S.settings.signer)}</div></div></div></div>`}
  ${showGrades ? `<div class="paper cert" style="margin-top:12px;aspect-ratio:auto;padding-bottom:32px"><div class="brandline">TRANSKRIP NILAI KOMPETENSI</div><table class="transcript"><tr><th>Kompetensi</th><th>Bobot</th><th>Nilai</th></tr>${CRITERIA.map(c => `<tr><td>${c.k}</td><td>${c.w}%</td><td>${ev[c.k] ?? '-'}</td></tr>`).join('')}<tr><th colspan="2">Nilai Akhir</th><th>${p.score ?? '-'}</th></tr></table></div>` : ''}`;
}
reg('sertifikat', 'Sertifikat PKL', ['Manajemen PKL', 'Sertifikat'], () => `
  <div class="grid g-main"><div class="card"><div class="card-h"><h3>Generator sertifikat</h3></div><div class="card-b">
    <div class="field"><label class="lbl" for="cPes">Peserta</label><select class="input" id="cPes">${PKL.filter(p => ['Aktif', 'Selesai'].includes(p.status)).map(p => `<option value="${p.id}">${esc(p.nama)} — ${esc(p.instansi)} · Evaluasi: ${evStatusOf(p.id)} · Logbook ${logStats(p).pct}%</option>`).join('')}</select></div>
    <div class="row field" style="justify-content:space-between;padding:10px;border:1px solid var(--border);border-radius:8px"><div><b>Transkrip Nilai</b><div class="caption" id="tgDesc"></div></div><label class="switch"><input type="checkbox" id="tgGrades" checked aria-label="Toggle transkrip nilai"><span></span></label></div>
    <div id="certPrev"></div></div>
    <div class="drawer-foot jc-e"><button class="btn" id="certPrint"><i class=fi-rr-print></i> Cetak/PDF</button><button class="btn btn-primary" id="certIssue">Terbitkan Sertifikat</button></div></div>
  <div class="card"><div class="card-h"><h3>Riwayat dokumen terbit</h3></div><div class="card-b stack" id="certHist"></div></div></div>`, () => {
  const draw = () => {
    const p = PKL.find(x => x.id == $('#cPes').value), g = $('#tgGrades').checked;
    $('#tgDesc').textContent = g ? 'ON — sertifikat depan-belakang (nilai kompetensi)' : 'OFF — hanya keterangan menyelesaikan PKL';
    const lb = logStats(p), lbLow = lb.pct < S.settings.logbookMin, blocked = lbLow || (g && evStatusOf(p.id) !== 'Disetujui');
    $('#certPrev').innerHTML = (lbLow ? `<div class="banner danger"><i class=fi-rr-cross-circle></i> <span>Logbook disetujui baru <b>${lb.pct}%</b> (${lb.approved}/${lb.total} hari kerja). Sertifikat membutuhkan minimal <b>${S.settings.logbookMin}%</b>.</span></div>` : '') + (g && evStatusOf(p.id) !== 'Disetujui' ? `<div class="banner danger"><i class=fi-rr-cross-circle></i> <span>Evaluasi berstatus <b>${evStatusOf(p.id)}</b>. Sertifikat dengan Transkrip Nilai hanya dapat diterbitkan setelah evaluasi <b>Disetujui</b>. Matikan toggle untuk menerbitkan tanpa nilai.</span></div>` : '') + certHTML(p, g, 'PRATINJAU');
    $('#certIssue').disabled = blocked;
  };
  const hist = () => $('#certHist').innerHTML = CERTS.map(c => `<div class="row"><span class="fs-page"><i class=fi-rr-medal></i></span><div class="flex-1"><b>${esc(c.nama)}</b><div class="caption">${c.no} · ${fmtD(c.tgl)} · ${c.tampil ? 'dengan nilai' : 'tanpa nilai'}</div></div><button class="btn btn-sm" data-v="${c.no}">Verifikasi QR <span class="sim-badge">Simulasi</span></button></div>`).join('') || '<span class="muted">Belum ada.</span>';
  $('#cPes').onchange = draw; $('#tgGrades').onchange = draw; draw(); hist();
  $('#certPrint').onclick = () => printPaper($$('#certPrev .paper'), activeDtpl('sertifikat_pkl')?.orientation || 'landscape');
  $('#certIssue').onclick = () => {
    const p = PKL.find(x => x.id == $('#cPes').value), g = $('#tgGrades').checked;
    if (logStats(p).pct < S.settings.logbookMin) { toast(`Logbook disetujui belum mencapai ${S.settings.logbookMin}% — sertifikat belum dapat diterbitkan`, 'error'); return; }
    if (g && evStatusOf(p.id) !== 'Disetujui') { toast('Evaluasi belum disetujui — sertifikat dengan nilai tidak dapat diterbitkan', 'error'); return; }
    const no = `CERT/ASTA/${TODAY.getFullYear()}/${String(S.settings.certNo++).padStart(3, '0')}`;
    CERTS.unshift({ no, placement: p.id, nama: p.nama, tampil: g, tgl: iso(TODAY), token: Math.random().toString(36).slice(2, 8) });
    audit('Terbitkan', 'Sertifikat PKL', `${no} — ${p.nama}`); toast('Sertifikat ' + no + ' diterbitkan', 'success'); persistDemo(); hist();
  };
  $('#certHist').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const c = CERTS.find(x => x.no === b.dataset.v); openModal('Verifikasi Sertifikat (Simulasi)', `<div class="banner ok"><i class=fi-rr-check-circle></i> <span><b>Simulasi verifikasi.</b> ${esc(c.no)} diterbitkan untuk <b>${esc(c.nama)}</b> pada ${fmtD(c.tgl)}. Verifikasi publik nyata memerlukan backend.</span></div>`); };
});

/* ===== Payroll ===== */
let payTab = 'PR-2026-12';
const payExpanded = new Set();
const fmtTs = t => { if (!t) return '—'; const d = new Date(t); return `${fmtD(iso(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const payBreak = s => `<div class="pay-break"><div><div class="caption">Pendapatan</div>${s.items.map(i => `<div class="row"><span>${esc(i.n)}</span><span class="spacer"></span><span class="num">${rp(i.v)}</span></div>`).join('')}</div>
  <div><div class="caption">Potongan</div>${s.deds.length ? s.deds.map(d => `<div class="row"><span>${esc(d.n)}</span><span class="spacer"></span><span class="num down">-${rp(d.v)}</span></div>`).join('') : '<div class="caption">Tidak ada potongan</div>'}</div>
  <div class="pay-thp"><span>Take-home pay</span><b class="num">${rp(s.net)}</b></div></div>`;
function advancePayroll(run) {
  const next = PAY_FLOW[PAY_FLOW.indexOf(run.status) + 1]; if (!next) return;
  if (next === 'Review') run.lines = slips().map(slipLine); // bekukan angka saat dikirim ke Finance
  run.status = next;
  run.history = [...(run.history || []), { status: next, actor: currentUser().nama, module: S.role === 'finance' ? 'Finance' : 'HR', at: new Date().toISOString() }];
  emitEvent(next === 'Review' ? 'payroll.draft.created' : next === 'Approved' ? 'payroll.approved' : 'payroll.paid', { payroll_run_id: run.id, status: next });
  audit('Payroll', run.id, '→ ' + next);
  if (!run.frozen) publishPayroll(run);
  persistDemo(); toast(`Payroll ${run.periode}: ${next}`, 'success'); render();
}
reg('payroll', 'Payroll Engine', ['Payroll'], () => {
  const run = PAYRUN.find(r => r.id === payTab), sl = runSlips(run), t = runTotals(run);
  const idx = PAY_FLOW.indexOf(run.status), next = PAY_FLOW[idx + 1];
  const can = next === 'Review' ? S.role === 'hr' : ['Approved', 'Paid'].includes(next) ? S.role === 'finance' : false;
  const cell = (s, k) => s.items.filter(i => i.k === k).reduce((a, i) => a + i.v, 0);
  const bridge = readPayBridge(), synced = !run.frozen && bridge.payroll_run_id === run.id;
  return `
  <div class="tabs" id="payTabs" role="tablist" aria-label="Periode payroll">${PAYRUN.map(r => `<button role="tab" aria-selected="${r.id === payTab}" class="${r.id === payTab ? 'on' : ''}" data-r="${r.id}">${r.periode} ${lz(r.status, r.status === 'Paid' ? 'success' : r.status === 'Draft' ? 'neutral' : 'warning')}</button>`).join('')}</div>
  <div class="card card-b mb-16"><div class="row">${PAY_FLOW.map((f, i) => `<div class="row" style="flex:1;min-width:110px"><span class="av sm" style="${i <= idx ? 'background:var(--success-strong)' : 'background:var(--neutral-bg);color:var(--text-secondary);box-shadow:inset 0 0 0 1px var(--border-strong)'}">${i <= idx ? '<i class=fi-rr-check></i>' : i + 1}</span><b style="color:${i <= idx ? 'inherit' : 'var(--text-secondary)'}">${f}</b><span class="caption">${i === 0 ? 'HR' : i === 1 ? 'HR kirim' : 'Finance'}</span></div>`).join('')}</div></div>
  <div class="grid g4 mb-16"><div class="card stat"><div class="k">Take-home pay</div><div class="v">${rp(t.net)}</div><div class="s muted">${t.count} orang</div></div><div class="card stat inf"><div class="k">Pendapatan bruto</div><div class="v">${rp(t.gross)}</div></div><div class="card stat bad"><div class="k">Total potongan</div><div class="v">${rp(t.ded)}</div><div class="s muted">BPJS/PPh placeholder</div></div><div class="card stat warn"><div class="k">Freelance</div><div class="v">${sl.filter(s => s.e.tipe === 'Freelance').length}</div><div class="s muted">${sl.filter(s => s.e.tipe === 'Tetap').length} tetap</div></div></div>
  <div class="grid g-main mb-16">
    <div class="card"><div class="card-h"><h3>Riwayat approval</h3>${lz(run.status, run.status === 'Paid' ? 'success' : 'warning')}</div><div class="card-b">
      ${(run.history || []).length ? `<ol class="pay-hist">${run.history.map(h => `<li><b>${esc(h.status)}</b> · ${esc(h.actor)} <span class="caption">(${esc(h.module)}) · ${fmtTs(h.at)}</span></li>`).join('')}</ol>` : '<div class="caption">Belum ada approval. Draft masih bisa berubah mengikuti presensi, Workload Malam, dan time log PM.</div>'}
    </div></div>
    <div class="card"><div class="card-h"><h3>Sinkron ke Finance</h3>${run.frozen ? lz('Arsip', 'neutral') : synced ? lz(bridge.sync_status === 'success' ? 'Tersinkron' : 'Gagal', bridge.sync_status === 'success' ? 'success' : 'danger') : lz('Belum dikirim', 'warning')}</div><div class="card-b stack">
      <dl class="kv"><dt>Run</dt><dd class="tabular">${run.id}</dd><dt>Status di Finance</dt><dd>${synced ? esc(payStatusOf(bridge.status) || '—') : run.frozen ? 'Paid (arsip)' : '—'}</dd><dt>THP di Finance</dt><dd class="num">${synced ? rp(bridge.total_net || 0) : run.frozen ? rp(t.net) : '—'}</dd><dt>Sinkron terakhir</dt><dd>${synced ? fmtTs(bridge.last_synced_at) : '—'}</dd></dl>
      ${synced && bridge.total_net !== t.net ? '<div class="banner warn m-0"><i class=fi-rr-triangle-warning></i> <span>Angka draft berubah sejak sinkron terakhir.</span></div>' : ''}
      <div class="row">${!run.frozen && S.role === 'hr' ? '<button class="btn btn-sm" id="paySync"><i class=fi-rr-refresh></i> Sinkron ulang</button>' : ''}<a class="btn btn-sm" href="../finance/index.html#payroll">Buka Finance →</a></div>
    </div></div>
  </div>
  <div class="card"><div class="card-h"><h3>Rincian per karyawan</h3><div class="row">
    ${next ? `<button class="btn btn-primary" id="payNext" ${can ? '' : 'disabled'} title="${can ? '' : 'Hanya ' + (next === 'Review' ? 'HR Admin' : 'Finance') + ' dapat melanjutkan'}">${{ Review: 'Kirim ke Finance (Review)', Approved: 'Approve (Finance)', Paid: 'Tandai Dibayar' }[next]}</button>` : lz('Selesai dibayar', 'success')}
    <button class="btn" id="payCsv"><i class=fi-rr-download></i> CSV Bank</button></div></div>
  ${table('pay', {
    rows: () => sl.map(s => ({ id: s.e.id, nama: s.e.nama, tipe: s.e.tipe, gaji: s.e.tipe === 'Freelance' ? cell(s, 'jam') : cell(s, 'gaji'), tunj: cell(s, 'tunj'), insentif: cell(s, 'insentif'), gross: s.gross, ded: s.ded, net: s.net })),
    onRow: id => { payExpanded.has(id) ? payExpanded.delete(id) : payExpanded.add(id); paintTable('pay'); },
    cols: [{ k: 'nama', label: 'Karyawan', fmt: r => `<span class="row"><i class="fi-rr-angle-small-${payExpanded.has(r.id) ? 'down' : 'right'}" aria-hidden="true"></i>${person(r.nama)}</span>` }, { k: 'tipe', label: 'Tipe', fmt: r => lz(r.tipe, r.tipe === 'Tetap' ? 'primary' : 'info') },
      { k: 'gaji', label: 'Gaji pokok / jam', cls: 'r num', fmt: r => rp(r.gaji) }, { k: 'tunj', label: 'Tunjangan', cls: 'r num', fmt: r => r.tunj ? rp(r.tunj) : '—' }, { k: 'insentif', label: 'Insentif malam', cls: 'r num', fmt: r => r.insentif ? rp(r.insentif) : '—' },
      { k: 'ded', label: 'Potongan', cls: 'r num', fmt: r => r.ded ? `<span class="down">-${rp(r.ded)}</span>` : '—' }, { k: 'net', label: 'Take-home', cls: 'r num', fmt: r => `<b>${rp(r.net)}</b>` }, { k: 'x', label: '', sort: false, fmt: r => `<button class="btn btn-sm" data-slip="${r.id}">Slip</button>` }],
    after: h => {
      $$('tbody tr[data-id]', h).forEach(tr => { const id = +tr.dataset.id; tr.setAttribute('aria-expanded', String(payExpanded.has(id))); if (!payExpanded.has(id)) return; const s = sl.find(x => x.e.id === id); if (s) tr.insertAdjacentHTML('afterend', `<tr class="pay-detail"><td colspan="8">${payBreak(s)}</td></tr>`); });
      $$('[data-slip]', h).forEach(b => b.onclick = () => slipModal(+b.dataset.slip, run.id));
    }
  })}</div>
  <div class="mt-16">${integPanel(['fin_pay', 'pm_time'], 'Status integrasi payroll')}</div>`;
}, () => {
  $$('#payTabs button').forEach(b => b.onclick = () => { payTab = b.dataset.r; payExpanded.clear(); render(); });
  paintTable('pay');
  const run = PAYRUN.find(r => r.id === payTab);
  if ($('#payNext')) $('#payNext').onclick = () => advancePayroll(run);
  if ($('#paySync')) $('#paySync').onclick = () => { publishPayroll(run); audit('Sinkron', run.id, 'Kirim ulang ke Finance'); toast('Payroll disinkronkan ke Finance', 'success'); render(); };
  $('#payCsv').onclick = () => { downloadCsv(`payroll-bank-${run.id}.csv`, [['nama', 'employee_id', 'rekening', 'jumlah'], ...runSlips(run).map(s => [s.e.nama, s.e.employee_id, '0000000000', Math.round(s.net)])]); toast('CSV transfer massal diunduh', 'success'); };
});
function slipHtml(s, run) {
  return `<div class="paper letter slip-paper"><div class="brandline">ASTACODE · SLIP GAJI</div><div class="caption">Periode ${esc(run.periode)} · ${run.id} · Status ${esc(run.status)}</div><hr class="my-10">
    <dl class="kv"><dt>Nama</dt><dd>${esc(s.e.nama)}</dd><dt>Employee ID</dt><dd class="tabular">${esc(s.e.employee_id || '')}</dd><dt>Tipe</dt><dd>${esc(s.e.tipe)}</dd><dt>Jabatan</dt><dd>${esc(s.e.jabatan || '')}</dd></dl><div class="sep"></div>
    <table class="transcript"><tr><th class="ta-l" colspan="2">Pendapatan</th></tr>${s.items.map(i => `<tr><td>${esc(i.n)}</td><td class="ta-r">${rp(i.v)}</td></tr>`).join('')}<tr><td><b>Bruto</b></td><td class="ta-r"><b>${rp(s.gross)}</b></td></tr>
    <tr><th colspan="2" style="text-align:left;padding-top:10px">Potongan</th></tr>${s.deds.map(d => `<tr><td class="down">${esc(d.n)}</td><td class="down ta-r">-${rp(d.v)}</td></tr>`).join('') || '<tr><td colspan="2" class="caption">Tidak ada potongan</td></tr>'}
    <tr><th>Take-home pay</th><th class="ta-r">${rp(s.net)}</th></tr></table>
    <div class="caption mt-10">BPJS/PPh adalah placeholder konfigurasi, bukan perhitungan pajak resmi.${run.status === 'Draft' ? ' Draft = estimasi.' : ''}</div></div>`;
}
function slipModal(id, runId = payTab) {
  const run = PAYRUN.find(r => r.id === runId) || PAYRUN[PAYRUN.length - 1], s = runSlips(run).find(x => x.e.id === id);
  if (!s) return toast('Slip tidak tersedia untuk periode ini', 'warn');
  openModal('Slip Gaji — ' + s.e.nama, slipHtml(s, run),
    `<button class="btn" id="slipPrint"><i class=fi-rr-print></i> Cetak / PDF</button><button class="btn" id="slipDl"><i class=fi-rr-download></i> Unduh</button>${S.role === 'hr' || S.role === 'finance' ? '<button class="btn btn-primary" id="slipSend">Kirim via Email <span class="sim-badge">Simulasi</span></button>' : ''}`);
  $('#slipPrint').onclick = () => printPaper($('#modalBody .slip-paper'), 'portrait', 'flow');
  $('#slipDl').onclick = () => {
    const css = '<style>body{font-family:Inter,Arial,sans-serif;max-width:640px;margin:24px auto;color:#111}table{width:100%;border-collapse:collapse}td,th{padding:4px 0}.down{color:#B91C1C}.caption{color:#666;font-size:12px}dl{display:grid;grid-template-columns:130px 1fr;gap:4px}dd{margin:0}.brandline{font-weight:700;letter-spacing:.08em}</style>';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>Slip ${esc(s.e.nama)} ${run.id}</title>${css}<body>${slipHtml(s, run)}</body></html>`], { type: 'text/html' }));
    a.download = `slip-${s.e.employee_id || s.e.id}-${run.id}.html`; a.click(); audit('Unduh', 'Slip gaji', `${s.e.nama} · ${run.id}`);
  };
  if ($('#slipSend')) $('#slipSend').onclick = () => { simToast('Slip dikirim ke ' + s.e.email, 'success'); closeModal(); };
}
reg('payslip', 'Slip Gaji Saya', ['Payroll', 'Slip Gaji Saya'], () => {
  const me = leaveEmp();
  if (!me || me.tipe === 'PKL') return `<div class="card card-b empty-state" style="max-width:560px"><b>Slip gaji tidak tersedia</b><div>${me ? 'Peserta PKL tidak masuk payroll.' : 'Akun ini tidak terhubung ke data karyawan.'}</div></div>`;
  return `<div class="grid g2">${[...PAYRUN].reverse().map(r => { const s = runSlips(r).find(x => x.e.id === me.id); return s ? `<div class="card card-b"><div class="row"><h3>${r.periode}</h3><span class="spacer"></span>${lz(r.status, r.status === 'Paid' ? 'success' : 'warning')}</div><div class="num" style="font-size:var(--fs-display);font-weight:600;margin:8px 0">${rp(s.net)}</div>
    ${s.items.map(i => `<div class="row py-4"><span>${esc(i.n)}</span><span class="spacer"></span><span class="num">${rp(i.v)}</span></div>`).join('')}
    ${s.ded ? `<div class="row py-4"><span>Total potongan</span><span class="spacer"></span><span class="num down">-${rp(s.ded)}</span></div>` : ''}
    ${r.status === 'Draft' ? '<div class="caption">Estimasi — belum final.</div>' : ''}
    <button class="btn btn-primary mt-12" data-myslip="${r.id}">Lihat slip lengkap</button></div>` : ''; }).join('')}</div>`;
}, () => { const me = leaveEmp(); $$('[data-myslip]').forEach(b => b.onclick = () => slipModal(me.id, b.dataset.myslip)); });

/* ===== Dokumen & Template ===== */
let docTab = 'teks';
reg('dokumen', 'Dokumen & Template', ['Dokumen & Template'], () => `
  <div class="tabs emp-tabs" id="docTabs" role="tablist" aria-label="Dokumen">${[['teks', 'Template Surat'], ['desain', 'Desain Template']].map(([k, l]) => `<button role="tab" data-t="${k}" class="${docTab === k ? 'on' : ''}" aria-selected="${docTab === k}">${l}</button>`).join('')}</div>
  ${docTab === 'desain' ? designTab() : `<div class="grid g-main"><div class="card"><div class="card-h"><h3>Editor template (rich-text)</h3><select class="input w-auto" id="tplSel">${Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${t.nama}</option>`).join('')}</select></div><div class="card-b">
    <div class="row mb-8">${['{{nama_siswa}}', '{{sekolah}}', '{{tanggal_mulai}}', '{{tanggal_selesai}}', '{{nomor_surat}}'].map(v => `<button class="chip" data-var="${v}">${v}</button>`).join('')}</div>
    <textarea class="input" id="tplBody" style="min-height:300px;font-family:var(--font-mono)"></textarea>
    <div class="row mt-12"><button class="btn btn-primary" id="tplSave">Simpan template</button><button class="btn" id="tplReset">Pratinjau ulang</button></div></div></div>
  <div class="card"><div class="card-h"><h3>Pratinjau</h3></div><div class="card-b" id="tplPrev"></div></div></div>`}`, () => {
  $$('#docTabs button').forEach(b => b.onclick = () => { docTab = b.dataset.t; render(); });
  if (docTab === 'desain') { bindDesignTab(); return; }
  const sample = { nama: 'Contoh Siswa', instansi: 'SMKN 1 Jakarta', mulai: dOff(14), selesai: dOff(104) };
  const load = () => { $('#tplBody').value = TEMPLATES[$('#tplSel').value].body; prev(); };
  const prev = () => { const k = $('#tplSel').value; TEMPLATES[k]._d = $('#tplBody').value; const tmp = TEMPLATES[k].body; TEMPLATES[k].body = $('#tplBody').value; $('#tplPrev').innerHTML = letterPaper(letterText(k, sample, '001/ASTA-HR/PKL/2026'), true, { accept: 'surat_penerimaan_pkl', reject: 'surat_penolakan_pkl' }[k]); TEMPLATES[k].body = tmp; };
  $('#tplSel').onchange = load; $('#tplBody').oninput = prev; $('#tplReset').onclick = prev;
  $$('[data-var]').forEach(b => b.onclick = () => { const t = $('#tplBody'), s = t.selectionStart; t.value = t.value.slice(0, s) + b.dataset.var + t.value.slice(t.selectionEnd); t.focus(); prev(); });
  $('#tplSave').onclick = () => { const miss = ['{{nama_siswa}}', '{{nomor_surat}}'].filter(v => ['accept', 'reject'].includes($('#tplSel').value) && !$('#tplBody').value.includes(v)); if (miss.length) toast(`Peringatan: placeholder wajib ${miss.join(', ')} tidak ada di template`, 'warn'); TEMPLATES[$('#tplSel').value].body = $('#tplBody').value; audit('Ubah', 'Template', TEMPLATES[$('#tplSel').value].nama); toast('Template disimpan', 'success'); };
  load();
});

/* ===== Laporan (HR-100 3.6): semua angka dihitung dari data, bisa difilter rentang tanggal ===== */
const repDefault = () => ({ from: iso(new Date(TODAY.getFullYear(), TODAY.getMonth() - 5, 1)), to: iso(TODAY) });
let repRange = repDefault();
// Presensi: hari ini dari ATTENDANCE/Rekap Tim; hari sebelumnya = riwayat demo deterministik (backend: tabel attendance).
const attOn = (e, d) => {
  if (d < e.masuk || d > iso(TODAY) || !(parse(d).getDay() % 6)) return null;
  if (leaveOn(d).some(l => l.employee_id === e.employee_id)) return 'Cuti';
  if (d === iso(TODAY)) { const t = TEAM_TODAY.find(x => x.nama === e.nama); return t && t.status.startsWith('Hadir') ? 'Hadir' : 'Absen'; }
  const h = [...(e.employee_id + d)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
  return h % 100 < 94 ? 'Hadir' : 'Absen';
};
const repMonths = (from, to) => { const out = []; for (let d = new Date(parse(from).getFullYear(), parse(from).getMonth(), 1); iso(d) <= to; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(d); return out; };
const FUNNEL = ['Applied', 'Screening', 'Interview', 'Technical Test', 'Offering', 'Hired'];
function reportData({ from, to }) {
  const staff = EMP.filter(e => e.tipe !== 'PKL' && e.status === 'Aktif');
  const head = EMP.filter(e => e.status === 'Aktif' && e.masuk <= to);
  const byTipe = ['Tetap', 'Freelance', 'PKL'].map(t => [t, head.filter(e => e.tipe === t).length]);
  const byTim = [...new Set(head.map(e => e.tim))].sort().map(t => [t, head.filter(e => e.tim === t).length]);
  const days = workDays(from, to < iso(TODAY) ? to : iso(TODAY));
  const att = repMonths(from, to).map(m => {
    const ds = days.filter(d => d.startsWith(iso(m).slice(0, 7))); let h = 0, a = 0, c = 0;
    ds.forEach(d => staff.forEach(e => { const s = attOn(e, d); if (s === 'Hadir') h++; else if (s === 'Absen') a++; else if (s === 'Cuti') c++; }));
    return { label: `${BULAN[m.getMonth()].slice(0, 3)} ${String(m.getFullYear()).slice(2)}`, h, a, c, rate: h + a ? Math.round(h / (h + a) * 1000) / 10 : null };
  });
  const tot = att.reduce((s, m) => ({ h: s.h + m.h, a: s.a + m.a }), { h: 0, a: 0 });
  const lv = LEAVES.filter(l => l.start <= to && l.end >= from);
  const lvDays = l => workDays(l.start > from ? l.start : from, l.end < to ? l.end : to).length;
  const cuti = Object.entries(LEAVE_TYPES).map(([k, n]) => ({ n, hari: lv.filter(l => l.type === k && l.status === 'Disetujui').reduce((s, l) => s + lvDays(l), 0), req: lv.filter(l => l.type === k).length }));
  const pay = PAYRUN.filter(r => { const [y, m] = r.id.slice(3).split('-').map(Number), s = iso(new Date(y, m - 1, 1)), e = iso(new Date(y, m, 0)); return s <= to && e >= from; })
    .map(r => ({ periode: r.periode, status: r.status, ...runTotals(r) }));
  const apps = APP.filter(a => a.applied_at >= from && a.applied_at <= to);
  const reached = a => Math.max(...a.history.map(h => FUNNEL.indexOf(h.to)));
  const funnel = FUNNEL.map((s, i) => [s, apps.filter(a => reached(a) >= i).length]);
  const pkl = repMonths(from, to).map(m => { const st = monthStats(m.getFullYear(), m.getMonth()); return { label: `${BULAN[m.getMonth()].slice(0, 3)} ${String(m.getFullYear()).slice(2)}`, peak: st.peak, n: st.list.length }; });
  return { head, byTipe, byTim, att, attRate: tot.h + tot.a ? Math.round(tot.h / (tot.h + tot.a) * 1000) / 10 : null, cuti, lvPending: lv.filter(l => l.status === 'Menunggu').length,
    pay, payNet: pay.reduce((s, r) => s + r.net, 0), apps, funnel, rejected: apps.filter(a => a.stage === 'Rejected').length, pkl };
}
const repEmpty = msg => `<div class="empty-state"><div class="ei"><i class=fi-rr-folder-open></i></div><b>Tidak ada data</b><div>${msg}</div></div>`;
const hbars = (rows, unit = '') => { const mx = Math.max(1, ...rows.map(r => r[1])); return rows.map(([k, v]) => `<div><div class="row"><b>${esc(k)}</b><span class="spacer"></span><span class="num caption">${v}${unit}</span></div><div class="bar"><i style="width:${Math.round(v / mx * 100)}%"></i></div></div>`).join(''); };
reg('laporan', 'Laporan', ['Laporan'], () => {
  const { from, to } = repRange, bad = from > to, D = bad ? null : reportData(repRange);
  const preset = [['1m', 'Bulan ini'], ['3m', '3 bulan'], ['6m', '6 bulan'], ['ytd', 'Tahun ini']];
  const bar = `<div class="card card-b row rep-filter mb-16 wrap gap-10">
    <label class="lbl m-0" for="repFrom">Dari</label><input class="input w-auto" type="date" id="repFrom" value="${from}" max="${iso(TODAY)}">
    <label class="lbl m-0" for="repTo">sampai</label><input class="input w-auto" type="date" id="repTo" value="${to}">
    ${preset.map(([k, l]) => `<button class="chip" data-rp="${k}">${l}</button>`).join('')}<span class="spacer"></span>
    <button class="btn" id="repExp" ${bad ? 'disabled' : ''}><i class=fi-rr-download></i> Ekspor CSV</button></div>`;
  if (bad) return bar + `<div class="banner danger"><i class=fi-rr-cross-circle></i> <span>Tanggal awal harus sebelum tanggal akhir.</span></div>`;
  const pd = D.pkl.length ? Math.max(...D.pkl.map(p => p.peak)) : 0;
  return `${bar}
  <div class="grid g4 mb-16">
    <div class="card stat"><div class="k">Headcount aktif</div><div class="v">${D.head.length}</div><div class="s muted">per ${fmtD(to)}</div></div>
    <div class="card stat ${D.attRate === null ? '' : D.attRate >= 90 ? 'ok' : 'warn'}"><div class="k">Tingkat kehadiran</div><div class="v">${D.attRate === null ? '—' : String(D.attRate).replace('.', ',') + '%'}</div><div class="s muted">hadir / (hadir + absen), cuti tidak dihitung</div></div>
    <div class="card stat inf"><div class="k">Biaya payroll (THP)</div><div class="v">${D.pay.length ? rp(D.payNet) : '—'}</div><div class="s muted">${D.pay.length} periode payroll</div></div>
    <div class="card stat"><div class="k">Pelamar → hired</div><div class="v">${D.apps.length} → ${D.funnel[5][1]}</div><div class="s muted">melamar dalam rentang</div></div></div>
  <div class="grid g2 rep-grid">
    <div class="card"><div class="card-h"><h3>Kehadiran per bulan (%)</h3><span class="caption">Hari ini dari presensi; sebelumnya riwayat demo</span></div><div class="card-b">${D.att.some(m => m.rate !== null) ? `<div class="chart">${D.att.map(m => `<div class="c" title="${m.h} hadir · ${m.a} absen · ${m.c} cuti"><span class="num">${m.rate === null ? '—' : Math.round(m.rate)}</span><i style="height:${m.rate || 0}%"></i><span>${m.label}</span></div>`).join('')}</div>` : repEmpty('Belum ada hari kerja dalam rentang ini.')}</div></div>
    <div class="card"><div class="card-h"><h3>Headcount</h3><span class="caption">Aktif per ${fmtD(to)}</span></div><div class="card-b stack">${D.head.length ? `<div class="caption">Per tipe</div>${hbars(D.byTipe, ' orang')}<div class="caption mt-6">Per tim</div>${hbars(D.byTim, ' orang')}` : repEmpty('Belum ada karyawan aktif pada tanggal ini.')}</div></div>
    <div class="card"><div class="card-h"><h3>Cuti & izin</h3><a href="#cuti">Kelola →</a></div><div class="card-b stack">${D.cuti.some(c => c.req) ? hbars(D.cuti.map(c => [c.n, c.hari]), ' hari disetujui') + `<div class="caption">${D.cuti.reduce((s, c) => s + c.req, 0)} pengajuan · ${D.lvPending} menunggu</div>` : repEmpty('Tidak ada pengajuan cuti dalam rentang ini.')}</div></div>
    <div class="card"><div class="card-h"><h3>Biaya payroll</h3><a href="#payroll">Payroll →</a></div><div class="card-b">${D.pay.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Periode</th><th>Status</th><th class="num">Orang</th><th class="num">Bruto</th><th class="num">THP</th></tr></thead><tbody>${D.pay.map(r => `<tr><td>${r.periode}</td><td>${lz(r.status, r.status === 'Paid' ? 'success' : r.status === 'Draft' ? 'neutral' : 'warning')}</td><td class="num">${r.count}</td><td class="num">${rp(r.gross)}</td><td class="num">${rp(r.net)}</td></tr>`).join('')}</tbody></table></div>` : repEmpty('Tidak ada periode payroll dalam rentang ini.')}</div></div>
    <div class="card"><div class="card-h"><h3>Funnel rekrutmen</h3><a href="#pipeline">Pipeline →</a></div><div class="card-b stack">${D.apps.length ? hbars(D.funnel, ' pelamar') + `<div class="caption">${D.rejected} ditolak · konversi ${Math.round(D.funnel[5][1] / D.apps.length * 100)}%</div>` : repEmpty('Tidak ada pelamar dalam rentang ini.')}</div></div>
    <div class="card"><div class="card-h"><h3>Kuota PKL</h3><a href="#kalender">Kalender →</a></div><div class="card-b">${D.pkl.some(p => p.n) ? `<div class="chart">${D.pkl.map(p => `<div class="c" title="${p.n} peserta"><span class="num">${p.peak}/${S.settings.quotaMax}</span><i style="height:${Math.min(100, p.peak / S.settings.quotaMax * 100)}%;${p.peak >= S.settings.quotaMax ? 'background:var(--danger)' : ''}"></i><span>${p.label}</span></div>`).join('')}</div><div class="caption">Puncak okupansi ${pd}/${S.settings.quotaMax}</div>` : repEmpty('Tidak ada peserta PKL dalam rentang ini.')}</div></div>
  </div>`;
}, () => {
  const set = (from, to) => { repRange = { from, to }; render(); };
  $('#repFrom').onchange = e => set(e.target.value || repDefault().from, repRange.to);
  $('#repTo').onchange = e => set(repRange.from, e.target.value || iso(TODAY));
  $$('[data-rp]').forEach(b => b.onclick = () => {
    const y = TODAY.getFullYear(), m = TODAY.getMonth(), k = b.dataset.rp;
    set(iso(k === 'ytd' ? new Date(y, 0, 1) : new Date(y, m - ({ '1m': 0, '3m': 2, '6m': 5 }[k]), 1)), iso(TODAY));
  });
  $('#repExp') && ($('#repExp').onclick = () => {
    const D = reportData(repRange), rows = [['Laporan HR', `${repRange.from} s.d. ${repRange.to}`], [],
      ['Headcount aktif', D.head.length], ['Tingkat kehadiran (%)', D.attRate ?? ''], ['Biaya payroll THP', D.payNet], [],
      ['headcount_tipe', 'jumlah'], ...D.byTipe, [], ['headcount_tim', 'jumlah'], ...D.byTim, [],
      ['bulan', 'hadir', 'absen', 'cuti', 'kehadiran_%'], ...D.att.map(m => [m.label, m.h, m.a, m.c, m.rate ?? '']), [],
      ['jenis_cuti', 'hari_disetujui', 'pengajuan'], ...D.cuti.map(c => [c.n, c.hari, c.req]), [],
      ['periode_payroll', 'status', 'orang', 'bruto', 'potongan', 'thp'], ...D.pay.map(r => [r.periode, r.status, r.count, r.gross, r.ded, r.net]), [],
      ['stage_rekrutmen', 'pelamar'], ...D.funnel, ['Rejected', D.rejected], [],
      ['bulan', 'puncak_pkl', 'kuota', 'peserta'], ...D.pkl.map(p => [p.label, p.peak, S.settings.quotaMax, p.n])];
    downloadCsv(`laporan-hr-${repRange.from}_${repRange.to}.csv`, rows);
    audit('Ekspor', 'Laporan', `${repRange.from} s.d. ${repRange.to}`);
    toast('Laporan diekspor ke CSV', 'success');
  });
});

/* ===== Pengaturan ===== */
let setTab = 'lokasi';
reg('pengaturan', 'Pengaturan', ['Pengaturan'], () => `
  <div class="tabs" id="setTabs" role="tablist" aria-label="Pengaturan">${[['lokasi', 'Lokasi & Jaringan'], ['kebijakan', 'Kebijakan Lembur'], ['pkl', 'PKL'], ['role', 'Role & Permission'], ['payroll', 'Komponen Payroll'], ['integrasi', 'Integrasi'], ['audit', 'Audit Log'], ['demo', 'Demo & Reset']].map(([k, l]) => `<button class="${k === setTab ? 'on' : ''}" data-t="${k}" role="tab" id="tab-${k}" aria-selected="${k === setTab}" aria-controls="setBody">${l}</button>`).join('')}</div>
  <div id="setBody" role="tabpanel" aria-labelledby="tab-${setTab}"></div>`, () => {
  const s = S.settings, body = $('#setBody');
  const save = (fn) => { fn(); persistDemo(); audit('Ubah', 'Pengaturan', setTab); toast('Pengaturan disimpan', 'success'); };
  const P = {
    lokasi: () => `<div class="card card-b"><div class="form-grid"><div class="field"><label class="lbl" for="sSsid">SSID kantor</label><input class="input" id="sSsid" value="${esc(s.ssid)}"></div><div class="field"><label class="lbl" for="sBssid">BSSID (untuk app native)</label><input class="input" id="sBssid" value="${esc(s.bssid)}"></div><div class="field"><label class="lbl" for="sIp">Public IP statis kantor</label><input class="input" id="sIp" value="${esc(s.officeIp)}"></div><div class="field"><label class="lbl" for="sRad">Radius WFH default (m)</label><input class="input" id="sRad" type="number" value="${s.wfhRadius}"></div></div><button class="btn btn-primary" id="sSave">Simpan</button></div>`,
    kebijakan: () => `<div class="card card-b"><div class="form-grid"><div class="field"><label class="lbl" for="sTh">Ambang jam malam</label><input class="input" id="sTh" type="time" value="${s.nightThreshold}"></div><div class="field"><label class="lbl" for="sComp">Kompensasi default</label><select class="input" id="sComp"><option value="carryover" ${s.compensation === 'carryover' ? 'selected' : ''}>Carryover (masuk lebih siang)</option><option value="insentif" ${s.compensation === 'insentif' ? 'selected' : ''}>Insentif lembur</option></select></div><div class="field"><label class="lbl" for="sApp">Approval klaim</label><select class="input" id="sApp"><option value="approval" ${s.claimMode === 'approval' ? 'selected' : ''}>Manual Manajer</option><option value="auto" ${s.claimMode === 'auto' ? 'selected' : ''}>Auto-approve jika ada commit/task</option></select></div><div class="field"><label class="lbl" for="sRate">Rate insentif / jam (Rp)</label><input class="input" id="sRate" type="number" value="${s.incentiveRate}"></div><div class="field"><label class="lbl" for="sMax">Batas jam insentif / bulan</label><input class="input" id="sMax" type="number" value="${s.incentiveMax}"></div></div><button class="btn btn-primary" id="sSave">Simpan</button></div>`,
    pkl: () => `<div class="card card-b"><div class="form-grid"><div class="field"><label class="lbl" for="sQ">Kuota maksimal simultan</label><input class="input" id="sQ" type="number" min="1" value="${s.quotaMax}"></div><div class="field"><label class="lbl" for="sScope">Cakupan kuota</label><select class="input" id="sScope"><option value="global" ${s.pkgRule === 'global' ? 'selected' : ''}>Global</option><option value="divisi" ${s.pkgRule === 'divisi' ? 'selected' : ''}>Per divisi</option></select></div><div class="field"><label class="lbl" for="sEval">Ambang progres logbook untuk evaluasi (%)</label><input class="input" id="sEval" type="number" min="0" max="100" value="${s.evalThreshold}"></div><div class="field"><label class="lbl" for="sLbMin">Minimal logbook disetujui untuk sertifikat (%)</label><input class="input" id="sLbMin" type="number" min="0" max="100" value="${s.logbookMin}"></div><div class="field full"><label class="row"><span class="switch"><input type="checkbox" id="sAuto" ${s.autoReject ? 'checked' : ''}><span></span></span> Auto-reject surat penolakan bila kuota penuh</label></div><div class="field full"><label class="lbl" for="sSign">Penandatangan digital</label><input class="input" id="sSign" value="${esc(s.signer)}"></div></div><button class="btn btn-primary" id="sSave">Simpan</button></div>`,
    payroll: () => `<div class="card card-b"><div class="banner warn" style="margin:0 0 12px"><i class=fi-rr-triangle-warning></i> <span>Placeholder konfigurasi, <b>bukan tax engine</b> (B-04). Perubahan hanya memengaruhi payroll berstatus Draft.</span></div><div class="form-grid">
      <div class="field"><label class="lbl" for="sKes">BPJS Kesehatan karyawan (% gaji pokok)</label><input class="input" id="sKes" type="number" min="0" max="10" step="0.1" value="${s.bpjsKes}"></div>
      <div class="field"><label class="lbl" for="sTk">BPJS Ketenagakerjaan JHT (% gaji pokok)</label><input class="input" id="sTk" type="number" min="0" max="10" step="0.1" value="${s.bpjsTk}"></div>
      <div class="field"><label class="lbl" for="sPph">PPh 21 karyawan tetap (% bruto, flat)</label><input class="input" id="sPph" type="number" min="0" max="35" step="0.1" value="${s.pph21}"></div>
      <div class="field"><label class="lbl" for="sPphF">PPh 21 freelance (% bruto, flat)</label><input class="input" id="sPphF" type="number" min="0" max="35" step="0.1" value="${s.pphFreelance}"></div>
      </div><button class="btn btn-primary" id="sSave">Simpan</button></div>`,
    role: () => { const rows = [['Presensi & log progres', 1, 1, 1, 1, 1, 1, 0], ['Approve lembur/Workload Malam', 0, 0, 0, 0, 1, 1, 0], ['Lihat slip gaji sendiri', 1, 1, 0, 1, 1, 1, 1], ['Kelola rekrutmen', 0, 0, 0, 0, 2, 1, 0], ['Kelola PKL', 0, 0, 0, 3, 2, 1, 0], ['Jalankan payroll', 0, 0, 0, 0, 0, 4, 1], ['Konfigurasi sistem', 0, 0, 0, 0, 0, 1, 0]]; const sym = { 0: '<i class=fi-rr-cross-circle></i>', 1: '<i class=fi-rr-check-circle></i>', 2: '<i class=fi-rr-eye></i>', 3: '<i class=fi-rr-check-circle></i> (evaluasi)', 4: '<i class=fi-rr-check-circle></i> (draft)' }; return `<div class="card"><div class="tbl-wrap"><table class="tbl perm"><thead><tr><th>Fitur</th>${['Karyawan', 'Freelancer', 'PKL', 'Pembimbing', 'Manajer', 'HR Admin', 'Finance'].map(r => `<th>${r}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(v => `<td>${sym[v] || '<i class=fi-rr-check-circle></i> (final)'}</td>`).join('')}</tr>`).join('').replace('<i class=fi-rr-check-circle></i> (draft)</td><td><i class=fi-rr-check-circle></i></td>', '<i class=fi-rr-check-circle></i> (draft)</td><td><i class=fi-rr-check-circle></i> (final)</td>')}</tbody></table></div><div class="pager"><span><i class=fi-rr-eye></i> = hanya lihat · Gunakan pemilih peran di top bar untuk melihat menu dinamis.</span></div></div>`; },
    integrasi: () => { const L = [['Jira / Trello / ClickUp', 'Tarik ID task untuk Daily Log', 'P1', 1], ['GitHub / GitLab', 'Validasi commit/PR', 'P1', 1], ['Email (SMTP/API)', 'Notifikasi, surat, slip', 'P0', 1], ['Slack / WhatsApp', 'Pengingat presensi', 'P2', 0], ['Google/Microsoft SSO', 'Login', 'P1', 0], ['Google Calendar', 'Jadwal interview', 'P2', 0], ['LinkedIn', 'Butuh akses partner resmi', 'P2', 0]]; return `${integPanel(Object.keys(INTEGRATIONS), 'Integrasi internal HR–PM–Finance')}<h3 style="margin:20px 0 10px">Integrasi eksternal</h3><div class="grid g2">${L.map(([n, d, p, on]) => { const sync = SYNC_STATUS[n]; const syncLabel = sync.status === 'success' ? `Sinkron ${fmtD(sync.last_synced_at.slice(0, 10))}` : sync.last_error; return `<div class="card card-b row"><div class="flex-1"><b>${n}</b> ${lz(p, 'neutral')} <span class="sim-badge">Simulasi</span><div class="caption">${d}</div><div class="caption" style="margin-top:4px;color:${sync.status === 'success' ? 'var(--success-strong)' : 'var(--warning-strong)'}">${syncLabel}</div></div><label class="switch"><input type="checkbox" data-int="${n}" ${on ? 'checked' : ''} aria-label="${n}"><span></span></label></div>`; }).join('')}</div>`; },
    audit: () => `<div class="card">${table('audit', { rows: () => AUDIT.map((a, i) => ({ id: i + 1, ...a })), size: 10, cols: [{ k: 't', label: 'Waktu', cls: 'tabular' }, { k: 'actor', label: 'Aktor', fmt: r => person(r.actor) }, { k: 'aksi', label: 'Aksi', fmt: r => lz(r.aksi, 'primary') }, { k: 'entitas', label: 'Entitas' }, { k: 'detail', label: 'Detail' }] })}</div>`,
    demo: () => `<div class="card card-b stack">
      <div class="banner info m-0"><i class=fi-rr-info></i> <span>Data demo disimpan di <b>localStorage</b> browser ini (<code>${STORE_KEY}</code>). Reload tidak menghapus presensi atau log.</span></div>
      <dl class="kv"><dt>Tanggal demo</dt><dd>${fmtD(iso(DEMO_TODAY))}</dd><dt>Presensi tercatat</dt><dd>${Object.keys(ATTENDANCE).length} pengguna</dd><dt>Daily log</dt><dd>${LOGS.length} entri</dd><dt>Payroll</dt><dd>${PAYRUN.map(r => `${r.periode} (${r.status})`).join(' · ')}</dd></dl>
      <div class="row"><button class="btn btn-danger" id="demoReset"><i class=fi-rr-refresh></i> Reset data demo</button><span class="caption">Menghapus presensi, log, klaim, cuti, pengaturan, dan status payroll (termasuk sinkron Finance), lalu memuat ulang.</span></div>
    </div>`
  };
  const draw = () => {
    body.innerHTML = P[setTab]();
    body.setAttribute('aria-labelledby', 'tab-' + setTab);
    $$('#setTabs button').forEach(b => {
      const on = b.dataset.t === setTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    paintAll();
    if ($('#demoReset')) $('#demoReset').onclick = () => { [STORE_KEY, PAY_BRIDGE_KEY, 'asta.hr.leave.feed', EMP_FEED_KEY, DTPL_KEY].forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem('hr_draft'); toast('Data demo direset', 'info'); setTimeout(() => location.reload(), 400); };
    const sv = $('#sSave'); if (!sv) { $$('[data-int]').forEach(c => c.onchange = () => { audit('Ubah', 'Integrasi', c.dataset.int); persistDemo(); simToast(c.dataset.int + (c.checked ? ' diaktifkan' : ' dinonaktifkan'), 'success'); }); return; }
    sv.onclick = () => save(() => {
      if (setTab === 'lokasi') { s.ssid = $('#sSsid').value; s.bssid = $('#sBssid').value; s.officeIp = $('#sIp').value; s.wfhRadius = +$('#sRad').value; }
      if (setTab === 'kebijakan') { s.nightThreshold = $('#sTh').value; s.compensation = $('#sComp').value; s.claimMode = $('#sApp').value; s.incentiveRate = +$('#sRate').value; s.incentiveMax = +$('#sMax').value; }
      if (setTab === 'payroll') { const n = (id, max) => Math.min(max, Math.max(0, +$(id).value || 0)); s.bpjsKes = n('#sKes', 10); s.bpjsTk = n('#sTk', 10); s.pph21 = n('#sPph', 35); s.pphFreelance = n('#sPphF', 35); const d = PAYRUN.find(r => !r.frozen && r.status === 'Draft'); if (d) publishPayroll(d); }
      if (setTab === 'pkl') { s.quotaMax = Math.max(1, +$('#sQ').value);
        { const pk = monthStats(TODAY.getFullYear(), TODAY.getMonth()).peak; if (pk > s.quotaMax) toast(`Peringatan: okupansi bulan ini sudah ${pk} peserta (> kuota ${s.quotaMax}). Peserta aktif tidak dibatalkan; kuota baru berlaku untuk penerimaan berikutnya.`, 'warn'); } s.pkgRule = $('#sScope').value; s.autoReject = $('#sAuto').checked; s.signer = $('#sSign').value; s.evalThreshold = Math.min(100, Math.max(0, +$('#sEval').value)); s.logbookMin = Math.min(100, Math.max(0, +$('#sLbMin').value)); }
    });
  };
  $$('#setTabs button').forEach(b => {
    b.onclick = () => { setTab = b.dataset.t; draw(); };
    b.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const tabs = $$('#setTabs button'), i = tabs.indexOf(b);
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      setTab = tabs[j].dataset.t; draw(); tabs[j].focus();
    };
  }); draw();
});

/* ===== Profil ===== */
reg('profil', 'Profil Pengguna', ['Profil Pengguna'], () => {
  const u = currentUser();
  return `<div class="grid g2"><div class="card card-b"><div class="person mb-16"><span class="av" style="width:56px;height:56px;font-size:var(--fs-card);background:${colorOf(u.nama)}">${u.avatar}</span><div><h2>${u.nama}</h2><div class="muted">${u.roleLabel}${u.jabatan && u.jabatan !== u.roleLabel ? ' · ' + u.jabatan : ''}</div></div></div>
  <dl class="kv"><dt>Email</dt><dd>${u.email}</dd><dt>Employee ID</dt><dd class="tabular">${u.employee_id}</dd><dt>User ID</dt><dd class="tabular">${u.user_id}</dd><dt>Tim</dt><dd>${u.tim}</dd><dt>Bahasa</dt><dd>Bahasa Indonesia</dd><dt>2FA</dt><dd>${lz('Opsional', 'neutral')}</dd></dl></div>
  <div class="card card-b stack"><h3>Privasi & Persetujuan (UU PDP)</h3><label class="row"><span class="switch"><input type="checkbox" id="pConsent" ${S.consent ? 'checked' : ''}><span></span></span> Izinkan pemrosesan koordinat lokasi untuk presensi WFH</label><div class="caption">Anda berhak mengakses, memperbaiki, dan menghapus data pribadi.</div>
  <div class="sep"></div><h3>Lokasi WFH terdaftar</h3><div class="row"><span><i class=fi-rr-home></i> Rumah — radius ${S.settings.wfhRadius} m</span><span class="spacer"></span>${lz('Approved')}</div></div></div>`;
}, () => { $('#pConsent').onchange = e => { S.consent = e.target.checked; persistDemo(); toast(S.consent ? 'Persetujuan lokasi diberikan' : 'Persetujuan dicabut', 'info'); }; });

/* ---------------- Router ---------------- */
const currentRoute = () => (location.hash || '#beranda').slice(1).split('?')[0];
const GROUP_OF = { presensi: 'absensi', dailylog: 'absensi', rekap: 'absensi', lowongan: 'rekrutmen', pipeline: 'rekrutmen', pengajuan: 'pkl', kalender: 'pkl', peserta: 'pkl', evaluasi: 'pkl', sertifikat: 'pkl' };
let clockT;
function render() {
  syncChromeUser();
  let id = currentRoute();
  if (!R[id]) id = 'beranda';
  if (!allowed(id) && !(GROUP_OF[id] && allowed(GROUP_OF[id]) && false)) {
    $('#view').innerHTML = `<div class="empty-state"><div class="ei"><i class=fi-rr-lock></i></div><h3>Akses dibatasi</h3><p>Peran saat ini tidak memiliki izin untuk halaman ini.</p><a class="btn btn-primary mt-12" href="#beranda">Kembali ke Beranda</a></div>`;
    $('#pageTitle').textContent = 'Akses dibatasi'; $('#breadcrumb').innerHTML = ''; $('#pageActions').innerHTML = ''; buildNav(); return;
  }
  const r = R[id];
  document.title = `${r.title} — Asta HR`;
  $('#pageTitle').textContent = r.title;
  $('#breadcrumb').innerHTML = `<a href="#beranda">Asta HR</a> › ` + r.crumb.map((c, i) => i === r.crumb.length - 1 ? `<b>${c}</b>` : c).join(' › ');
  $('#pageActions').innerHTML = r.actions ? r.actions() : '';
  Object.keys(TBL).forEach(k => { if (!['rekap', 'emp', 'jobs', 'pkl', 'act', 'pay', 'audit'].includes(k)) delete TBL[k]; });
  $('#view').innerHTML = r.render(id);
  buildNav();
  buildSubnav(id);
  r.after && r.after();
  bindActions(id);
  $$('#view i[class^="fi-"], #pageActions i[class^="fi-"]').forEach(i => i.setAttribute('aria-hidden', 'true'));
  persistDemo();
  clearInterval(clockT);
  const ck = () => { const c = $('#clock'); if (c) { const n = new Date(); c.textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`; } };
  ck(); clockT = setInterval(ck, 1000);
}
function bindActions(id) {
  const on = (sel, fn) => { const e = $(sel); if (e) e.onclick = fn; };
  on('#btnAddEmp', () => { openModal('Tambah Karyawan', empForm(), '<button class="btn" id="mCancel">Batal</button><button class="btn btn-primary" id="mSave">Simpan</button>'); $('#mCancel').onclick = closeModal; $('#mSave').onclick = () => { if (saveEmp()) { closeModal(); paintAll(); } }; });
  on('#btnAddJob', () => openJob());
  on('#btnCareer', careerPage);
  on('#btnAddApp', () => applicantForm());
  on('#btnNewPkl', publicPklForm);
  on('#btnPublicForm', publicPklForm);
}
// Wire rendering to be done after view is injected (r.after is the 4th arg registered as render's callback)
// reg() stores arguments as (render, actions). The "after" hook is attached below for clarity.
function reg2() {}
// Re-map: reg(id,title,crumb,render,afterOrActions,actions) — normalise
Object.keys(R).forEach(k => { const r = R[k]; if (typeof r.actions === 'function') { /* second fn arg is "after" in our usage */ r.after = r.actions; r.actions = null; } });
// Pages that pass a 3rd function (actions) are re-registered below
const ACTIONS = {
  karyawan: () => S.role === 'hr' ? `<button class="btn btn-primary" id="btnAddEmp"><i class="fi-rr-plus"></i> Tambah Karyawan</button>` : '',
  lowongan: () => `<button class="btn btn-outline" id="btnCareer"><i class="fi-rr-globe"></i> Pratinjau Career Page</button>${S.role === 'hr' ? '<button class="btn btn-primary" id="btnAddJob"><i class="fi-rr-plus"></i> Tambah Lowongan</button>' : ''}`,
  pipeline: () => S.role === 'hr' ? '<button class="btn btn-primary" id="btnAddApp"><i class="fi-rr-user-add"></i> Tambah Pelamar</button>' : '',
  pengajuan: () => S.role === 'hr' ? `<button class="btn btn-primary" id="btnNewPkl"><i class="fi-rr-plus"></i> Form Pengajuan PKL</button><button class="btn btn-outline" id="btnPublicForm"><i class="fi-rr-globe"></i> Portal Publik</button>` : ''
};
Object.entries(ACTIONS).forEach(([k, f]) => R[k].actions = f);

window.addEventListener('hashchange', () => { closeDrawer(); render(); });

/* ---------------- Global UI wiring ---------------- */
const _on = (sel, ev, fn) => { const el = $(sel); if (el) el[ev] = fn; };
const _evt = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

_on('#btnCollapse', 'onclick', () => document.body.classList.toggle('collapsed'));
_on('#btnHamburger', 'onclick', () => document.body.classList.toggle('mobile-open'));
_on('#scrim', 'onclick', () => document.body.classList.remove('mobile-open'));
_evt('#sidebar-container', 'click', e => { if (e.target.closest('a')) document.body.classList.remove('mobile-open'); });
_on('#drawerClose', 'onclick', closeDrawer); _on('#modalClose', 'onclick', closeModal);
_evt('#modalWrap', 'click', e => { if (e.target.id === 'modalWrap') closeModal(); });
_evt('#cmdWrap', 'click', e => { if (e.target.id === 'cmdWrap') closeCmd(); });
function applyRole(role) {
  if (!DEMO_USERS[role]) return;
  S.role = role;
  syncAttendance();
  syncChromeUser();
  delete S.pendingMode;
  toast('Peran: ' + currentUser().roleLabel + ' (' + currentUser().nama + ')', 'info');
  if (!allowed(currentRoute())) location.hash = 'beranda'; else render();
}
_on('#roleSelect', 'onchange', e => applyRole(e.target.value));
_on('#btnAvatar', 'onclick', () => {
  if (window.innerWidth > 820) { location.hash = 'profil'; return; }
  const u = currentUser();
  openDrawer('Akun & Peran', `<div class="stack">
    <div class="row"><span class="av" style="width:44px;height:44px;background:${colorOf(u.nama)}">${u.avatar}</span><div><b>${u.nama}</b><div class="caption">${u.roleLabel}</div></div></div>
    <label class="field"><span class="lbl">Peran (simulasi demo)</span>
      <select id="drawerRole">${Object.entries(DEMO_USERS).map(([k, v]) => `<option value="${k}" ${k === S.role ? 'selected' : ''}>${v.roleLabel}</option>`).join('')}</select>
    </label>
    <div class="caption">Peran hanya simulasi. Otorisasi sebenarnya ada di backend.</div>
    <div class="sep"></div>
    <a class="btn jc-s" href="#profil"><i class="fi-rr-user"></i> Profil pengguna</a>
    <a class="btn jc-s" href="#pengaturan"><i class="fi-rr-settings"></i> Pengaturan</a>
  </div>`);
  $$('#drawerBody a').forEach(a => a.addEventListener('click', closeDrawer));
  $('#drawerRole').onchange = e => { const r = e.target.value; closeDrawer(); applyRole(r); };
});
/* ===== Notification center (HR-100 3.9) =====
   Notifikasi dihitung dari data (bukan daftar statis). Status baca disimpan per id + "signature" (jumlah/versi),
   sehingga notifikasi muncul lagi sebagai belum dibaca jika isinya berubah. */
function notifList() {
  const b = badges(), r = S.role, L = [], hrm = ['hr', 'manager'].includes(r);
  const add = (id, sig, tone, icon, text, href, go) => L.push({ id, sig: `${id}:${sig}`, tone, icon, text, href, go });
  const run = PAYRUN.find(x => !x.frozen);
  if (b.leave && hrm) add('leave', b.leave, 'warn', 'fi-rr-calendar-minus', `${b.leave} pengajuan cuti menunggu persetujuan`, 'cuti');
  if (b.workload && hrm) add('workload', b.workload, 'warn', 'fi-rr-moon', `${b.workload} klaim Workload Malam menunggu approval`, 'workload');
  if (b.evaluasi) add('evaluasi', b.evaluasi, 'info', 'fi-rr-star', `${b.evaluasi} evaluasi PKL menunggu persetujuan`, 'evaluasi');
  if (b.pengajuan && hrm) add('pengajuan', b.pengajuan, 'info', 'fi-rr-graduation-cap', `${b.pengajuan} pengajuan PKL baru`, 'pengajuan');
  if (run && r === 'hr' && run.status === 'Draft') { const close = iso(new Date(TODAY.getFullYear(), TODAY.getMonth(), 25)), d = Math.round((parse(close) - TODAY) / 86400000);
    if (d >= 0) add('pay-close', run.id + d, d <= 7 ? 'warn' : 'info', 'fi-rr-coins', `Payroll ${run.periode} ditutup ${fmtD(close)} (${d} hari lagi) — kirim ke Finance setelah data lengkap`, 'payroll'); }
  if (run && r === 'finance' && ['Review', 'Approved'].includes(run.status)) add('pay-fin', run.id + run.status, 'warn', 'fi-rr-coins', `Payroll ${run.periode} ${run.status === 'Review' ? 'menunggu approval Finance' : 'sudah disetujui — siap dibayar'}`, 'payroll');
  if (r === 'hr') contractAlerts().forEach(({ e, c }) => add('ctr-' + e.id, c.selesai, c.alert === 'danger' ? 'danger' : 'warn', 'fi-rr-document-signed', `Kontrak ${e.nama} berakhir ${fmtD(c.selesai)} (${c.daysLeft} hari)`, 'karyawan', () => setTimeout(() => empDrawer(e, 'kontrak'), 80)));
  if (['hr', 'pembimbing'].includes(r)) { const m = noLogThisWeek(); if (m.length) add('nolog', weekStart(iso(TODAY)) + m.map(p => p.id).join('.'), 'warn', 'fi-rr-book-alt', `${m.length} peserta PKL belum mengisi logbook minggu ini: ${m.map(p => p.nama).join(', ')}`, 'logbook'); }
  if (r === 'pembimbing' && b.logbook) add('lb-review', b.logbook, 'warn', 'fi-rr-book-alt', `${b.logbook} logbook PKL menunggu review`, 'logbook');
  if (r === 'pkl' && b.logbook) add('lb-revisi', b.logbook, 'danger', 'fi-rr-book-alt', `${b.logbook} logbook perlu direvisi`, 'logbook');
  if (['hr', 'finance'].includes(r)) integErrors().forEach(k => { const i = INTEGRATIONS[k], s = i.check();
    add('sync-' + k, s.error, 'danger', 'fi-rr-plug-circle-exclamation', `Sinkron ${i.nama} (${i.arah}) gagal: ${s.error}`, k === 'fin_pay' ? 'payroll' : 'pengaturan', k === 'fin_pay' ? null : () => { setTab = 'integrasi'; }); });
  const me = leaveEmp();
  if (me) LEAVES.filter(l => l.employee_id === me.employee_id && ['Disetujui', 'Ditolak'].includes(l.status) && l.end >= iso(TODAY)).forEach(l =>
    add('lv-' + l.id, l.status, l.status === 'Disetujui' ? 'ok' : 'danger', 'fi-rr-calendar-minus', `Cuti ${fmtD(l.start)} ${l.status.toLowerCase()}${l.approver ? ' oleh ' + l.approver : ''}`, 'cuti'));
  if (r === 'pkl') { const st = evStatusOf(ME_PKL_ID);
    if (st === 'Revisi') add('ev-me', st, 'danger', 'fi-rr-triangle-warning', 'Pembimbing meminta revisi evaluasi Anda', 'evaluasi_saya');
    if (st === 'Disetujui') add('ev-me', st, 'ok', 'fi-rr-check-circle', 'Evaluasi Anda telah disetujui', 'evaluasi_saya'); }
  const paid = PAYRUN.filter(x => x.status === 'Paid').slice(-1)[0];
  if (paid && r !== 'pkl') add('paid-' + paid.id, 1, 'ok', 'fi-rr-check-circle', `Payroll ${paid.periode} telah dibayar`, 'payslip');
  return L.filter(n => allowed(n.href));
}
const notifUnread = () => notifList().filter(n => (S.notifRead || {})[n.id] !== n.sig);
function notifDrawer() {
  const L = notifList(), un = new Set(notifUnread().map(n => n.id));
  openDrawer('Notifikasi', `<div class="row mb-10"><span class="caption">${un.size} belum dibaca · ${L.length} total</span><span class="spacer"></span>${un.size ? '<button class="btn btn-sm" id="nAll">Tandai semua dibaca</button>' : ''}</div>
    <div class="stack" role="list">${L.length ? L.map(n => `<a class="notif-item ${n.tone} ${un.has(n.id) ? 'unread' : ''}" role="listitem" href="#${n.href}" data-nid="${n.id}"><i class="${n.icon}" aria-hidden="true"></i><span class="nt">${esc(n.text)}</span>${un.has(n.id) ? '<span class="nd" aria-label="belum dibaca"></span>' : ''}</a>`).join('')
      : '<div class="empty-state"><div class="ei"><i class=fi-rr-bell></i></div><b>Tidak ada notifikasi</b><div>Semua sudah beres.</div></div>'}</div>`);
  const mark = ids => { S.notifRead = { ...(S.notifRead || {}) }; L.filter(n => ids.includes(n.id)).forEach(n => { S.notifRead[n.id] = n.sig; }); persistDemo(); buildNav(); };
  if ($('#nAll')) $('#nAll').onclick = () => { mark(L.map(n => n.id)); notifDrawer(); };
  $$('[data-nid]').forEach(a => a.onclick = ev => {
    const n = L.find(x => x.id === a.dataset.nid); mark([n.id]);
    ev.preventDefault(); closeDrawer(); if (n.go) n.go();
    if (location.hash === '#' + n.href) render(); else location.hash = n.href;
  });
}
_on('#btnNotif', 'onclick', notifDrawer);
_on('#btnHelp', 'onclick', () => openModal('Bantuan', '<p>Gunakan <kbd>Ctrl</kbd>+<kbd>K</kbd> untuk pencarian cepat. Ganti peran di top bar untuk melihat hak akses berbeda.</p><div class="banner warn mt-12"><i class=fi-rr-triangle-warning></i> Browser tidak bisa membaca SSID/BSSID — validasi onsite memakai Public IP statis.</div>'));
_on('#btnCreate', 'onclick', () => {
  openModal('Buat baru', `<div class="stack">${[['Daily Log', 'dailylog'], ['Karyawan', 'karyawan'], ['Lowongan', 'lowongan'], ['Pengajuan PKL (form publik)', 'pengajuan']].map(([l, h]) => `<button class="btn jc-s" data-c="${h}">+ ${l}</button>`).join('')}</div>`);
  $$('[data-c]').forEach(b => b.onclick = () => { closeModal(); location.hash = b.dataset.c; setTimeout(() => { if (b.dataset.c === 'karyawan') $('#btnAddEmp')?.click(); if (b.dataset.c === 'lowongan') $('#btnAddJob')?.click(); if (b.dataset.c === 'pengajuan') publicPklForm(); }, 50); });
});

/* Command palette (Ctrl/⌘+K) */
let cmdSel = 0, cmdItems = [];
function closeCmd() { const cw = $('#cmdWrap'); if(cw) cw.classList.remove('open'); syncScrollLock(); }
function cmdDraw() {
  const ci = $('#cmdInput'); if(!ci) return;
  const q = ci.value.toLowerCase();
  const pages = Object.entries(R).filter(([id]) => allowed(id)).map(([id, r]) => ({ l: r.title, t: 'Halaman', go: () => location.hash = id }));
  const data = [...EMP.map(e => ({ l: e.nama, t: 'Karyawan', go: () => { location.hash = 'karyawan'; setTimeout(() => empDrawer(e), 60); } })), ...APP.map(a => ({ l: a.nama, t: 'Pelamar', go: () => { location.hash = 'pipeline'; setTimeout(() => applicantDrawer(a, render), 60); } })), ...PKL.map(p => ({ l: p.nama, t: 'PKL', go: () => { location.hash = 'pengajuan'; setTimeout(() => reviewPkl(p.id), 60); } }))];
  cmdItems = [...pages, ...data].filter(i => i.l.toLowerCase().includes(q)).slice(0, 9); cmdSel = 0;
  const cl = $('#cmdList'); if(cl) cl.innerHTML = cmdItems.map((i, n) => `<li class="${n === 0 ? 'sel' : ''}" data-n="${n}"><span>${esc(i.l)}</span><span class="caption">${i.t}</span></li>`).join('') || '<li class="muted">Tidak ada hasil</li>';
  $$('#cmdList li[data-n]').forEach(li => li.onclick = () => { closeCmd(); cmdItems[li.dataset.n].go(); });
}
function openCmd() { const cw = $('#cmdWrap'); if(cw) cw.classList.add('open'); syncScrollLock(); const ci = $('#cmdInput'); if(ci) { ci.value = ''; cmdDraw(); ci.focus(); } }
_on('#btnSearch', 'onclick', openCmd); _on('#cmdInput', 'oninput', cmdDraw);
_on('#cmdInput', 'onkeydown', e => {
  const lis = $$('#cmdList li[data-n]');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdSel = (cmdSel + (e.key === 'ArrowDown' ? 1 : -1) + lis.length) % lis.length; lis.forEach((l, i) => l.classList.toggle('sel', i === cmdSel)); }
  if (e.key === 'Enter' && cmdItems[cmdSel]) { closeCmd(); cmdItems[cmdSel].go(); }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
  if (e.key === 'Escape') { closeCmd(); closeModal(); closeDrawer(); }
  if ($('#modalWrap').classList.contains('open')) trapFocus(e, $('.modal'));
  else if ($('#drawer').classList.contains('open')) trapFocus(e, $('#drawer'));
});
_on('#drawerScrim', 'onclick', closeDrawer);

/* ---------------- Boot ---------------- */
restoreDemo();
applyPayBridge();
{ const d = PAYRUN.find(r => !r.frozen); if (d && (d.status === 'Draft' || readPayBridge().payroll_run_id !== d.id)) publishPayroll(d); }
window.addEventListener('storage', ev => {
  if (ev.key === PM_TIMELOG_FEED_KEY) {
    // Jam approved PM berubah → payroll Draft dihitung ulang dan bridge Finance diterbitkan ulang (run yang sudah Review/Paid dibekukan).
    loadPmTimeLogs(); INTEG_META.pm_time = { at: new Date().toISOString() };
    const run = PAYRUN.find(r => !r.frozen); if (run && run.status === 'Draft') publishPayroll(run);
    render(); return;
  }
  if (ev.key !== PAY_BRIDGE_KEY) return;
  if (applyPayBridge()) { persistDemo(); toast('Status payroll diperbarui dari Finance', 'info'); }
  if (['payroll', 'payslip'].includes(currentRoute())) render();
});
syncLeaveFeed();
syncAttendance();
syncChromeUser();
setTimeout(syncChromeUser, 0);
window.addEventListener('load', syncChromeUser);
applyAttendanceToTeam();
const db = $('#demoBannerText'); if (db) db.innerHTML = `<b>Mode demo</b> — ${fmtD(iso(DEMO_TODAY))} · data lokal; email, sinkronisasi, PDF, dan QR masih simulasi.`;
// Skeleton first, then render (PRD: skeleton loading)
$('#view').innerHTML = '<div class="skel" style="height:120px"></div><div class="skel"></div><div class="skel" style="width:70%"></div>';
setTimeout(render, 250);
})();
