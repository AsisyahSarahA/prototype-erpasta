# HR-100 — Checklist Prototype HR 100%

> **Nama pendek:** HR-100  
> **Nama file:** `HR_PROTOTYPE_100_CHECKLIST.md`  
> **Lokasi final di project:** `HR/HR_PROTOTYPE_100_CHECKLIST.md`  
> **Dibuat:** 2026-12-03  
> **Agent pembuat:** OpenCode  
> **Branch kerja:** `dev-azi`  
> **Status keseluruhan:** `[~]` Fase 1 — trust & data integrity

---

## 0. Cara pakai file ini

### Untuk user
- Sebut cukup **“HR-100”** atau **“lanjut HR-100”**.
- File ini adalah checklist kerja aktif untuk menyelesaikan prototype HR sampai 100% sebelum backend.
- Setiap fase punya gate. Jangan lanjut ke fase berikutnya kalau gate fase sebelumnya belum lulus.
- Kalau ingin melihat progres, buka bagian **Progress Ringkas** dan **Log Pekerjaan** di bawah.

### Untuk agent (OpenCode / Claude Code)
1. **Wajib baca file ini sebelum mulai kerja.**
2. Baca juga:
   - `HR/HR_WORKLOG.md` — log kronologis lintas agent.
   - `HR/HR_REPAIR_CHECKLIST.md` — riwayat audit/perbaikan dan item backend yang masih blocked.
   - `HR_PRD.md` — spesifikasi produk/backend.
3. Sebelum mulai satu task:
   - ubah status task dari `[ ]` menjadi `[~]`;
   - tulis nama agent dan tanggal di log.
4. Setelah task selesai:
   - ubah `[~]` menjadi `[x]`;
   - tambahkan baris di **Log Pekerjaan**;
   - tulis file yang berubah, validasi yang dijalankan, dan catatan/blocker.
5. Jangan mencentang `[x]` tanpa bukti validasi.
6. Jangan menghapus baris lama. Append log di bawah.
7. Kalau ada keputusan yang belum jelas, tandai `[!]` dan tulis pertanyaannya. Jangan menebak.
8. Satu task = satu perubahan yang bisa diverifikasi. Hindari mencampur banyak task dalam satu commit.

### Status yang dipakai
- `[ ]` belum dikerjakan
- `[~]` sedang dikerjakan
- `[x]` selesai dan tervalidasi
- `[!]` blocked / butuh keputusan

### Aturan umum
- **Jangan menyentuh backend/build** pada fase 0–5 ini. Fokus prototype.
- **Jangan commit** `HR/prototype-erpasta.code-workspace` (file personal).
- Setiap fase diakhiri dengan:
  - smoke test route terkait;
  - cek role terkait;
  - cek desktop + mobile;
  - update log;
  - commit dengan pesan `feat(hr): ...` atau `fix(hr): ...`.
- Kalau perubahan menyentuh file shared (`sidebar.js`, `sidebar.css`, `HR_PRD.md`, `MASTER_PRD.md`), catat di log karena berpotensi memengaruhi modul lain.

---

## 1. Tujuan dan batas scope

### Tujuan
Membuat prototype HR:
- konsisten secara data dan identitas;
- navigasi dan RBAC-nya jelas;
- lengkap untuk alur HR inti;
- nyaman di desktop dan mobile;
- punya desain yang satu bahasa dengan modul lain;
- siap dijadikan acuan backend.

### Di luar scope fase ini
- Implementasi backend/API nyata.
- Payroll tax engine penuh (PPh 21/BPJS dihitung otomatis).
- Mobile app native.
- Performance review karyawan penuh.
- E-signature/TTE produksi.
- Dark mode CRM-style (boleh dievaluasi nanti, bukan target sekarang).

### Dokumen acuan
| Dokumen | Fungsi |
|---|---|
| `HR_PROTOTYPE_100_CHECKLIST.md` | Checklist eksekusi aktif (file ini) |
| `HR/HR_WORKLOG.md` | Log kronologis antar-agent |
| `HR/HR_REPAIR_CHECKLIST.md` | Riwayat audit/perbaikan + blocker backend |
| `HR_PRD.md` | Spesifikasi produk & blueprint backend |
| `MASTER_PRD.md` | Arsitektur lintas modul |
| `CLAUDE.md` / `AGENTS.md` | Aturan kolaborasi agent |

---

## 2. Keputusan yang sudah dikunci (Fase 0)

| ID | Keputusan | Nilai final |
|---|---|---|
| D-01 | Demo date | **3 Desember 2026** sebagai `DEMO_TODAY` tetap. Payroll: **November 2026 = Paid**, **Desember 2026 = Draft**. Semua tanggal, pengumuman, dan notifikasi mengikuti konstanta ini. Bisa diubah di satu tempat. |
| D-02 | Identitas demo | **Rina Anggraini — HR Admin** sebagai user default HR. Topbar, profil, actor audit, presensi, dan daily log memakai identitas yang sama. “Asisyah” dan “Aldyana” tidak boleh muncul bersamaan di layar HR. |
| D-03 | Cuti & Izin | **Masuk v1 minimal**: saldo, pengajuan, approval, kalender tim, dan feed ke PM. |
| D-04 | Navigasi | **Sidebar global + subnav ringkas role-aware** (maksimal 7 item + “Lainnya”). Tidak ada dua navigasi yang menampilkan daftar berbeda. |
| D-05 | Auth/demo | **Demo banner + guard sederhana**. Bukan auth produksi; hanya agar konsisten dengan Finance dan tidak terlihat seperti aplikasi terbuka. |
| D-06 | Template sertifikat & surat | **Masuk scope.** HR bisa upload/ganti desain sertifikat dan surat tanpa ubah kode. Prototype memakai penyimpanan lokal; backend nanti memakai tabel template. |
| D-07 | Arah visual | **Plus Jakarta Sans** untuk heading/UI, **Inter** untuk body (atau semuanya Plus Jakarta). Primary tetap **#305BA3** agar nyambung dengan sidebar. Radius: card 12px, button/input 8px, modal 16px. Jangan meniru CRM dark. |
| D-08 | Scope guard | Tidak ada backend, tax engine penuh, mobile native, atau performance review pada fase ini. |
| D-09 | Branch & commit | Kerja di `dev-azi`. Commit per fase. Jangan commit file workspace personal. |
| D-10 | Definition of Done | Route bisa dibuka, tidak ada console error, role diuji, responsive 390/768/1440, data konsisten, log diperbarui. |

---

## 3. Progress ringkas

| Fase | Fokus | Status | Gate |
|---|---|---|---|
| 0 | Keputusan & baseline | `[x]` | Semua keputusan dikunci, dokumen diperbarui |
| 1 | Trust & data integrity | `[x]` | Identitas, tanggal, KPI, presensi, payroll konsisten |
| 2 | IA, RBAC, responsive | `[x]` | Navigasi role-aware, mobile & a11y dasar lulus |
| 3 | Kelengkapan fitur | `[x]` (3.1–3.10 selesai; PDF latar template `[!]` B-03) | Cuti, employee 360, payroll, rekrutmen, PKL logbook, template upload |
| 4 | Design system polish | `[x]` (4.1–4.8 selesai) | Token, font, komponen, print, inline style bersih |
| 5 | QA & freeze | `[x]` (5.1–5.8 selesai; demo diterima 2026-12-04) | Matrix role/route, responsive, a11y, docs, baseline |

---

## 4. FASE 0 — Keputusan & baseline

**Tujuan:** mengunci arah kerja supaya tidak ada rework besar di fase berikutnya.

- [x] **0.1 — Buat checklist HR-100**
  - File: `HR_PROTOTYPE_100_CHECKLIST.md`
  - Kriteria: checklist fase 0–5, status, log, dan cara pakai tersedia.
  - Validasi: file bisa dibaca OpenCode/Claude Code.
  - Catatan: dibuat 2026-12-03 oleh OpenCode.

- [x] **0.2 — Kunci keputusan produk**
  - Kriteria: D-01 s.d. D-10 di atas disetujui user.
  - Status: disetujui 2026-12-03.

- [x] **0.3 — Kunci demo date & periode payroll**
  - Nilai: `DEMO_TODAY = 2026-12-03`; November 2026 Paid; Desember 2026 Draft.
  - Kriteria: tidak ada lagi teks “Payroll Oktober ditutup” atau “September telah dibayar” yang bertentangan dengan tanggal demo.

- [x] **0.4 — Kunci identitas demo**
  - Nilai: Rina Anggraini — HR Admin.
  - Kriteria: topbar, profil, audit actor, presensi, daily log, dan sidebar footer memakai identitas yang sama.

- [x] **0.5 — Kunci scope cuti & template upload**
  - Nilai: Cuti & Izin minimal v1; upload desain sertifikat & surat masuk v1.
  - Kriteria: task 3.1 dan 3.8 masuk checklist.

- [x] **0.6 — Kunci arah desain & navigasi**
  - Nilai: Plus Jakarta + Inter, primary #305BA3, radius 16/8/16 (kartu 12 → 16 disamakan dengan MP, keputusan user 2026-12-04); sidebar + subnav ringkas.
  - Kriteria: tidak ada lagi diskusi “mau ikut CRM atau MP” saat eksekusi.

- [x] **0.7 — Update dokumen project**
  - File: `HR_PRD.md`, `HR/HR_REPAIR_CHECKLIST.md`, `HR/HR_WORKLOG.md`, `CLAUDE.md`, `AGENTS.md`
  - Isi:
    - tambahkan Cuti & Izin ke scope v1 (sebelumnya non-goal);
    - tambahkan template upload sertifikat/surat;
    - tautkan HR-100 sebagai checklist aktif;
    - catat keputusan D-01 s.d. D-10.
  - Kriteria: agent lain bisa menemukan HR-100 dari worklog/AGENTS/CLAUDE.
  - Status: selesai 2026-12-03 — HR-100 ditautkan dari `CLAUDE.md`, `AGENTS.md`, `HR_PRD.md`, dan `HR_REPAIR_CHECKLIST.md`.

- [x] **0.8 — Baseline route & screenshot**
  - Daftar 20 route + cara ambil ulang ada di `HR/HR_BASELINE_ROUTES.md`.
  - Screenshot baseline 20 route × 2 viewport (1500×1000 dan 390×844) tersimpan di `%TEMP%\oc-shots\hr-baseline\`.
  - Kriteria: sebelum/sesudah perubahan bisa dibandingkan. Selesai 2026-12-03.

**Gate Fase 0:** 0.7 dan 0.8 selesai; semua keputusan tidak berubah lagi tanpa catatan.

---
## 5. FASE 1 — Trust & data integrity

**Tujuan:** menghilangkan kontradiksi yang paling terlihat saat demo. Fase ini **wajib selesai sebelum fitur baru**.

### 1.1 — Demo clock & periode payroll
- [x] Buat konstanta `DEMO_TODAY` (default `2026-12-03`) dan helper `demoNow()`.
- [x] Ganti pemakaian `new Date()` untuk tanggal bisnis agar memakai `DEMO_TODAY` (audit, event log, banner). Jam berjalan tetap real-time.
- [x] Generate periode payroll:
  - November 2026 — `Paid`
  - Desember 2026 — `Draft`
- [x] Dashboard: pengumuman payroll mengikuti periode berjalan.
- [x] Notifikasi: “Payroll November telah dibayar”, bukan September.
- [x] Tambahkan banner kecil “Mode demo — 3 Desember 2026” di topbar atau page header.
- **File:** `HR/hr.js`, `HR/hr.html`, `HR/hr.css`
- **Kriteria selesai:** tidak ada tanggal/periode yang bertentangan di Beranda, Payroll, Notifikasi, dan Pengumuman.
- **Validasi:** buka `#beranda`, `#payroll`, klik notifikasi; cek teks tanggal.

### 1.2 — Satu `currentUser`
- [x] Buat objek `currentUser` berisi: `employee_id`, `user_id`, `nama`, `role`, `jabatan`, `avatar`, `email`.
- [x] Default HR = Rina Anggraini.
- [x] Topbar, profil, audit actor, dan role switch memakai `currentUser`.
- [x] Hapus hardcode “Asisyah Sarah A.” dari `hr.html`.
- [x] Samakan sidebar footer dengan user aktif lewat override `#sidebarUserName` (tanpa mengubah `sidebar.js` shared).
- **File:** `HR/hr.html`, `HR/hr.js`, `sidebar.js` (jika perlu)
- **Kriteria selesai:** tidak ada dua nama berbeda di layar HR.
- **Validasi:** ganti role HR → Manager → Employee; cek topbar, profil, audit.

### 1.3 — Presensi & Daily Log per user
- [x] Ganti `S.attendance` menjadi map per `user_id` (`ATTENDANCE[userId]`).
- [x] Hapus hardcode `me = 'Dewi Lestari'`, `USR-003`, `EMP-003`.
- [x] Presensi memakai `currentUser.employee_id` dan `currentUser.user_id`.
- [x] Daily Log memakai user aktif; log masuk ke `LOGS` dengan nama yang benar.
- [x] Setelah presensi, ringkasan tim dan KPI berubah sesuai user aktif.
- [x] Reset presensi hanya lewat “Reset demo”, bukan reload.
- **File:** `HR/hr.js`
- **Kriteria selesai:** HR presensi → tercatat Rina; Employee presensi → tercatat Dewi; role lain tidak ikut “sudah hadir”.
- **Validasi:** login HR, presensi, ganti role employee, cek status; ulangi sebaliknya.

### 1.4 — Satukan identitas `EMP` / `APP` / `PKL`
- [x] Tambahkan `person_id` atau `employee_id` yang konsisten.
- [x] Pastikan `ME_PKL_ID` menunjuk peserta yang benar dan statusnya sesuai role PKL (`ME_PKL_ID = 1`, Nadin aktif).
- [x] Ganti seed `EMP` id 9 “Nadin”/email `kevin@...` agar konsisten.
- [x] Hubungkan pelamar yang di-hire ke `EMP` dan `PKL` bila relevan.
- **File:** `HR/hr.js`
- **Kriteria selesai:** role PKL melihat data dirinya sendiri; tidak ada Fikri/Nadin/Kevin bercampur.
- **Validasi:** ganti role PKL; buka evaluasi saya, profil, presensi.

### 1.5 — Hire conversion memakai `employeeIdentity()`
- [x] `aHire` memanggil `employeeIdentity()`.
- [x] Isi `skills`, `availability`, `capacity_weekly_hours`, `employee_id`, `user_id`.
- [x] Set `gaji`/`rate` default, cegah duplikat berdasarkan email, dan arahkan HR untuk melengkapi.
- **File:** `HR/hr.js`
- **Kriteria selesai:** karyawan hasil hire muncul di feed PM dan payroll tanpa error.
- **Validasi:** hire satu pelamar; cek drawer karyawan, payroll, dan feed PM.

### 1.6 — Perbaiki KPI & notifikasi
- [x] `badges()` menambahkan `workload: NIGHT.filter(n => n.status === 'Pending').length`.
- [x] KPI “Menunggu approval” = workload + pengajuan + evaluasi.
- [x] KPI “Progres terkirim” menghitung Daily Log hari ini, bukan `load > 0`.
- [x] Badge notifikasi memakai angka yang sama.
- [x] Hapus angka hardcode yang tidak berasal dari data.
- **File:** `HR/hr.js`
- **Kriteria selesai:** angka KPI, badge, dan isi notifikasi konsisten.
- **Validasi:** approve satu klaim malam; angka turun; klik notifikasi.

### 1.7 — Presensi: state & copy
- [x] Ganti “Waktu server” menjadi “Waktu sekarang”.
- [x] Status validasi membedakan “Siap presensi” vs status kehadiran; ada catatan bahwa centang = syarat validasi.
- [x] Aturan disamakan: Daily Log boleh tanpa presensi, dengan banner peringatan di kedua halaman.
- [x] Tampilkan tanggal demo di hero.
- **File:** `HR/hr.js`
- **Kriteria selesai:** tidak ada teks yang saling bertentangan di halaman Presensi.
- **Validasi:** buka `#presensi` sebelum dan sesudah presensi.

### 1.8 — Payroll: angka & format
- [x] Right-align kolom Pendapatan, Potongan, Bersih.
- [x] Format negatif potongan konsisten (`-Rp ...`).
- [x] Total potongan tampil di KPI dan rincian slip.
- [x] `computePayslip` memakai rate default sehingga tidak menghasilkan `NaN`.
- **File:** `HR/hr.js`, `HR/hr.css`
- **Kriteria selesai:** tabel payroll mudah dibaca dan totalnya cocok.
- **Validasi:** jumlahkan manual 8 baris; bandingkan dengan KPI.

### 1.9 — Persistence & reset demo
- [x] Simpan state demo penting di `localStorage` (`asta.hr.demo.v1`):
  - role aktif;
  - presensi per user;
  - settings & consent;
  - payroll status;
  - daily log & status klaim malam.
- [x] Tambahkan tombol “Reset demo” di Pengaturan → Demo & Reset.
- [x] Baseline tidak terpengaruh karena reset menghapus key demo sebelum reload.
- **File:** `HR/hr.js`
- **Kriteria selesai:** reload tidak menghilangkan presensi/role; reset mengembalikan seed awal.
- **Validasi:** presensi → reload → cek; reset → cek.

### 1.10 — Label simulasi & error overlay
- [x] Tandai aksi simulasi: email, sync Jira/GitHub/Slack, download dokumen, QR verify, pengumuman.
- [x] Buat komponen badge “Simulasi” atau banner demo.
- [x] `bulkExport` benar-benar membuat CSV; laporan export juga.
- [x] Gate error overlay merah di balik `?debug=1`; jangan tampilkan stack trace ke user biasa.
- **File:** `HR/hr.js`, `HR/hr.css`
- **Kriteria selesai:** user tidak mengira integrasi palsu sebagai koneksi nyata.
- **Validasi:** klik semua aksi simulasi; cek label.

### 1.11 — Gate Fase 1
- [x] `node --check HR/hr.js` lulus.
- [x] Semua route utama dibuka tanpa error (20 route, console bersih).
- [x] Role HR, Manager, Employee, PKL, Finance diuji (matriks 6 role).
- [x] Log diperbarui.
- **Gate:** tidak ada kontradiksi identitas/tanggal/KPI yang tersisa.

---
## 6. FASE 2 — IA, RBAC, responsive, aksesibilitas dasar

**Tujuan:** navigasi jelas, menu sesuai role, dan mobile tidak terpotong.

### 2.1 — Satu model navigasi role-aware
- [x] Sumber kebenaran menu: `NAV` + `SUBNAV_ORDER` di `HR/hr.js`; `allowed(route)` dipakai untuk sidebar, subnav, dan command palette.
- [x] Sidebar ERP (shared) difilter per role lewat `syncSharedSidebar()` — hanya menyentuh `a[data-module="hr"]` sehingga modul lain tidak terpengaruh.
- [x] Dead code `#sbNav` dihapus.
- [x] `sidebar.js` hanya ditambah 3 link HR yang memang hilang (Payroll, Slip Gaji Saya, Profil) di blok HR; perilaku shared tidak diubah.
- **Kriteria selesai:** role Employee hanya melihat Beranda/Presensi/Daily Log/Slip Gaji/Profil; Finance hanya Beranda/Payroll/Slip Gaji/Laporan/Dokumen/Profil.
- **Validasi:** matriks 6 role × 20 route lulus tanpa error; menu terfilter benar.

### 2.2 — Subnav ringkas + “Lainnya”
- [x] Subnav dibangun dinamis, maksimal 7 item (4 di ≤640px) dan otomatis mengurangi item jika belum muat.
- [x] “Lainnya” membuka drawer berisi sisa halaman (bukan dropdown yang terpotong `overflow-x`), dengan badge jumlah.
- [x] Badge “HR System Sync” dihapus dari subnav.
- [x] Di mobile subnav tetap bisa digeser; tidak ada tab terpotong.
- **Kriteria selesai:** semua halaman terjangkau tanpa scroll horizontal tersembunyi.
- **Validasi:** 390px, 768px, 1440px — screenshot di `%TEMP%\oc-shots\hr-p2\`.

### 2.3 — Lengkapi route yang hilang
- [x] `payslip` masuk sidebar HR dan subnav role Employee/Finance/Manager/Pembimbing.
- [x] `evaluasi_saya` masuk subnav role PKL.
- [x] Label disamakan: “Data Karyawan” → “Karyawan”, “Laporan HR” → “Laporan”, “Peserta PKL” → “Peserta Aktif”.
- **Kriteria selesai:** tidak ada route yang hanya bisa diakses lewat command palette.

### 2.4 — Active state & breadcrumb
- [x] Sidebar dan subnav sama-sama menandai halaman aktif (`aria-current` di sidebar).
- [x] Breadcrumb mengikuti hierarki route.
- [x] Hashchange memperbarui keduanya tanpa reload; klik link yang sama tetap menutup drawer.
- **Validasi:** pindah via sidebar, subnav, dan tombol back browser.

### 2.5 — Mobile topbar
- [x] Notifikasi dan avatar tampil utuh di 390px (overflow dokumen 0px).
- [x] Avatar membuka drawer “Akun & Peran” di mobile: ganti peran demo, Profil, Pengaturan.
- [x] Role selector tetap bisa diakses lewat drawer tersebut.
- **Validasi:** screenshot 390×844.

### 2.6 — Mobile layout
- [x] KPI 2 kolom di mobile (`.g4`), bukan 1 kolom.
- [x] Tap target button/icon/subnav minimal 40–44px di ≤820px.
- [x] Drawer full-screen (100vw, top 0) di mobile.
- [x] Tabel tetap bisa discroll; overflow horizontal dokumen 0px (grid/flex `min-width:0`).
- **Validasi:** `scrollWidth === innerWidth` di 390px.

### 2.7 — Modal/drawer accessibility
- [x] Focus trap di modal dan drawer.
- [x] Scroll lock saat modal/drawer/command palette terbuka.
- [x] Return focus ke tombol pemicu saat ditutup (diuji: `#btnNotif`).
- [x] Drawer punya scrim dan bisa ditutup klik luar; Escape menutup dialog.
- [x] `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-hidden` diterapkan.
- **Validasi:** Tab berputar di dalam dialog, fokus kembali ke pemicu.

### 2.8 — Keyboard & ARIA
- [x] Kanban bisa dipindah stage dengan `←`/`→` saat kartu fokus; Enter/Space membuka detail.
- [x] Baris tabel clickable bisa difokuskan dan diaktifkan dengan Enter/Space.
- [x] Tabs Pengaturan memakai `role="tab"`/`aria-selected` + navigasi panah/Home/End.
- [x] Icon dekoratif di view diberi `aria-hidden="true"`.
- [x] `prefers-reduced-motion` menonaktifkan animasi.
- **Validasi:** alur pipeline dan tabel selesai tanpa mouse.

### 2.9 — Gate Fase 2
- [x] Semua role melihat menu yang sesuai (matriks 6 role lulus).
- [x] Semua route bisa dijangkau dari navigasi (subnav + Lainnya + sidebar).
- [x] Mobile 390px lulus screenshot (tanpa overflow horizontal).
- [x] Keyboard test modal/drawer/kanban/tabel lulus.
- [x] Log diperbarui.

---
## 7. FASE 3 — Kelengkapan fitur

**Tujuan:** menutup fitur HR inti yang belum ada dan membuat integrasi terlihat di UI.

### 3.1 — Cuti & Izin (v1 minimal)
- [x] Model data: `leave_id`, `employee_id`, `type` (tahunan/sakit/izin), `start_date`, `end_date`, `reason`, `status`, `approver`, `balance`.
- [x] Halaman “Cuti & Izin”:
  - saldo cuti per karyawan;
  - form pengajuan;
  - list pengajuan saya;
  - approval untuk HR/Manager;
  - kalender tim.
- [x] Employee drawer: bagian “Cuti” dengan saldo dan riwayat (jadi tab di 3.2).
- [x] Dashboard: kartu “Cuti hari ini” / “Anggota cuti”.
- [x] Feed ke PM: `employee_id`, tanggal cuti, availability.
- [x] Notifikasi: pengajuan baru, approval/reject.
- [x] Validasi: tanggal mulai ≤ selesai; saldo cukup; tidak overlap.
- **File:** `HR/hr.js`, `HR/hr.html`, `HR/hr.css`, `HR_PRD.md`
- **Kriteria selesai:** karyawan bisa ajukan cuti; HR approve; PM melihat dampak kapasitas.
- **Validasi:** ajukan → approve → cek kalender & dashboard.

### 3.2 — Employee 360
- [x] Drawer karyawan menjadi tabs:
  - Data pribadi
  - Kontrak & probation
  - Dokumen
  - Cuti
  - Payroll
  - Proyek/PM
  - Aset/Onboarding (bisa read-only)
- [x] Tampilkan `employee_id`/`user_id` kecil di drawer.
- [x] Tampilkan skills, availability, capacity, atasan, tanggal masuk.
- [x] Kontrak: mulai, selesai, status, alert jika < 30/60 hari.
- [x] Riwayat payroll: periode, gross, net, status.
- [x] Proyek: project_id, role, jam approved dari PM.
- **File:** `HR/hr.js`, `HR/hr.css`
- **Kriteria selesai:** HR bisa menjawab “siapa orang ini, kontraknya sampai kapan, project apa, gajinya berapa” dari satu drawer.

### 3.3 — Payroll breakdown & sinkron Finance
- [x] Tabel payroll bisa expand per karyawan:
  - gaji pokok;
  - tunjangan;
  - insentif workload malam;
  - potongan (absence/BPJS/PPh placeholder);
  - take-home pay.
- [x] Komponen potongan configurable di Pengaturan (minimal BPJS/PPh sebagai placeholder, bukan tax engine).
- [x] Approval history: siapa, kapan, status.
- [x] Panel “Sinkron ke Finance”: last sync, status, link ke Finance.
- [x] Slip gaji: print/PDF, komponen lengkap, tombol download.
- [x] Status `DRAFT → REVIEW → APPROVED → PAID` konsisten dengan Finance.
- **File:** `HR/hr.js`, `HR/hr.html`, `finance/finance.js` (jika perlu)
- **Kriteria selesai:** HR dan Finance melihat angka/status yang sama.
- **Validasi:** ubah status di Finance; reload HR; cek status dan total.

### 3.4 — Rekrutmen
- [x] Tombol “Tambah Pelamar” di halaman Pipeline.
- [x] Form pelamar: nama, email, telepon, posisi, sumber, CV.
- [x] Import CV (simulasi parsing) atau minimal upload file.
- [x] Candidate drawer tabs: Profil, Stage history, Interview, Scorecard, Catatan.
- [x] Stage history: siapa memindahkan, kapan, dari → ke.
- [x] Jadwal interview (tanggal, interviewer, mode, link).
- [x] Offer/hire: konversi ke karyawan dengan `employeeIdentity()`.
- [x] Career page: form lamaran nyata, bukan “Pelamar Baru N”.
- **File:** `HR/hr.js`, `HR/hr.css`, `HR_PRD.md`
- **Kriteria selesai:** pelamar bisa ditambah, diinterview, dipindah stage, dan di-hire tanpa data placeholder.

### 3.5 — PKL logbook
- [x] Model logbook: `pkl_id`, tanggal, aktivitas, jam, bukti/foto, status, komentar pembimbing.
- [x] Halaman “Logbook PKL” atau tab di Peserta Aktif.
- [x] Peserta bisa isi logbook harian/mingguan.
- [x] Pembimbing bisa approve/komentar.
- [x] Progress peserta dihitung dari logbook yang approved, bukan sekadar tanggal.
- [x] Gate evaluasi/sertifikat: minimal X logbook approved + nilai.
- [x] Dashboard: peserta tanpa logbook minggu ini.
- **File:** `HR/hr.js`, `HR/hr.html`, `HR_PRD.md`
- **Kriteria selesai:** progress dan kelayakan sertifikat punya dasar kerja nyata.
- **Validasi:** isi logbook → approve → progress naik.

### 3.6 — Laporan berbasis data
- [x] Ganti `bars = [92, 88, 95, ...]` dengan perhitungan dari data.
- [x] Metrics:
  - headcount per tipe/tim;
  - attendance rate;
  - cuti;
  - payroll cost;
  - recruitment funnel;
  - PKL quota.
- [x] Date range filter.
- [x] Export CSV/Excel.
- [x] Empty state jika data kosong.
- **File:** `HR/hr.js`, `HR/hr.css`
- **Kriteria selesai:** angka laporan berubah saat data berubah.
- **Validasi:** tambah karyawan/cuti; cek laporan.

### 3.7 — Integration status panel
- [x] Satu panel untuk HR–PM–Finance:
  - nama integrasi;
  - status (success/error/not configured);
  - last sync;
  - error terakhir;
  - tombol retry (simulasi).
- [x] Tampilkan di Payroll, Employee drawer, dan Pengaturan.
- [x] Jangan hanya di Pengaturan.
- **File:** `HR/hr.js`, `HR/hr.css`
- **Kriteria selesai:** user tahu data mana yang sudah tersinkron dan mana yang belum.

---
### 3.8 — Upload desain sertifikat & surat

**Tujuan:** HR bisa mengganti desain sertifikat/surat dari UI tanpa mengubah kode.

#### 3.8.1 — Definisi template
- [x] Jenis template:
  - `sertifikat_pkl`
  - `surat_penerimaan_pkl`
  - `surat_penolakan_pkl`
  - `surat_offer` (opsional)
- [x] Metadata: `template_id`, `type`, `name`, `file`, `mime`, `orientation`, `paper_size`, `version`, `is_active`, `uploaded_by`, `updated_at`.
- [x] Hanya satu template aktif per type.

#### 3.8.2 — UI di “Dokumen & Template”
- [x] Tabs: “Template Surat” (teks) dan “Desain Template” (upload).
- [x] Kartu per template: preview, nama file, ukuran, versi, status aktif, tanggal upload.
- [x] Tombol: Upload, Ganti, Hapus, Reset ke default, Preview, Aktifkan.

#### 3.8.3 — Upload component
- [x] Drag & drop + file picker.
- [!] Format: PNG, JPG, PDF (PDF untuk preview; overlay teks memakai gambar hasil render/convert). — PNG/JPG selesai; PDF divalidasi (rusak/multi-halaman ditolak) lalu diminta ekspor PNG/JPG karena render PDF → gambar butuh backend (B-03).
- [x] Maksimal 5 MB.
- [x] Validasi MIME dan ekstensi.
- [x] Preview sebelum simpan.
- [x] Ganti file tanpa mengubah data lain.
- [x] Simpan ke `localStorage` untuk prototype (base64/object URL) atau IndexedDB jika terlalu besar.
- [x] Tampilkan progress/error yang jelas.

#### 3.8.4 — Layout & field mapping
- [x] Dukung A4 portrait/landscape.
- [x] Placeholder teks:
  - `{{nama}}`, `{{instansi}}`, `{{jurusan}}`, `{{periode}}`, `{{nomor}}`, `{{nilai}}`, `{{divisi}}`, `{{pembimbing}}`, `{{qr}}`, `{{ttd}}`.
- [x] Untuk MVP: posisi field memakai preset (bukan drag-drop bebas).
- [ ] Untuk versi lanjut: editor drag field di atas preview, simpan posisi. (belum — MVP memakai preset)
- [x] Pastikan area aman (safe margin) dan teks tidak menabrak border.

#### 3.8.5 — Generate & preview
- [x] Halaman Sertifikat PKL memakai template aktif.
- [x] Halaman Pengajuan PKL (surat) memakai template aktif.
- [x] Preview menampilkan data asli peserta/pengajuan.
- [x] Tombol Cetak/PDF memakai template aktif.
- [x] Jika template belum ada, fallback ke desain default.

#### 3.8.6 — Validasi & edge case
- [x] File rusak/kosong ditolak.
- [x] Resolusi terlalu kecil diberi peringatan.
- [x] PDF multi-page: ambil halaman pertama atau tolak dengan pesan.
- [x] Template tanpa placeholder wajib diberi peringatan.
- [x] Nama file sanitasi; jangan simpan path berbahaya.
- [x] Hanya role HR yang bisa upload/hapus/aktifkan.

#### 3.8.7 — Audit & keamanan
- [x] Setiap upload/ganti/hapus/aktifkan masuk audit log.
- [x] Catat `uploaded_by`, `updated_at`, `version`.
- [x] Tandai “Simulasi” untuk penyimpanan lokal; backend nanti storage privat + virus scan.
- [x] Catat SEC-002 sebagai blocker backend.

#### 3.8.8 — Data model backend (dokumentasi)
- [x] Tulis di `HR_PRD.md`:
  - tabel `document_templates`;
  - storage path;
  - endpoint upload/list/activate/delete;
  - kontrak render PDF;
  - RBAC.
- [x] Jangan implementasi backend sekarang.

#### 3.8.9 — Acceptance criteria
- [x] Upload desain baru → preview muncul.
- [x] Aktifkan template → sertifikat/surat berikutnya memakai desain baru.
- [x] Ganti template lagi tanpa mengubah kode.
- [x] Reset ke default berfungsi.
- [x] File invalid ditolak dengan pesan jelas.
- [x] Reload tidak menghilangkan template aktif.
- [x] Audit log mencatat perubahan.
- [x] Print/PDF tetap rapi di A4.

**File utama:** `HR/hr.js`, `HR/hr.html`, `HR/hr.css`, `HR_PRD.md`  
**Catatan:** kalau PDF overlay terlalu kompleks untuk prototype, gunakan PNG/JPG sebagai background + overlay HTML; PDF diterima sebagai preview dan diproses backend nanti. Tulis batas ini di UI.

---
### 3.9 — Notification center
- [x] Notifikasi actionable:
  - approval cuti/klaim/evaluasi;
  - payroll closing;
  - kontrak habis;
  - peserta PKL tanpa logbook;
  - sync error.
- [x] Tandai sudah dibaca.
- [x] Link ke halaman terkait.
- [x] Badge angka akurat.

### 3.10 — Gate Fase 3
- [x] Cuti & Izin end-to-end.
- [x] Employee 360 tabs.
- [x] Payroll breakdown + sync.
- [x] Rekrutmen tambah pelamar + hire.
- [x] PKL logbook + progress.
- [x] Laporan dari data.
- [x] Template upload sertifikat/surat (PDF sebagai latar `[!]` B-03).
- [x] Log diperbarui.

---

## 8. FASE 4 — Design system polish

**Tujuan:** HR terasa satu produk dengan sidebar/MP, bukan modul terpisah.

### 4.1 — Token desain ✅ 2026-12-03
- [x] Tambahkan token:
  - font heading/body;
  - primary `#305BA3`;
  - semantic success/warning/danger/info;
  - radius card 16 (semula 12; disamakan dengan MP 2026-12-04), button/input 8, modal 16;
  - shadow card/popover;
  - spacing 4/8/12/16/20/24/32.
- [x] Ganti hardcoded hex di `hr.js`/`hr.css` dengan token.
- **File:** `HR/hr.css`, `HR/hr.js`

### 4.2 — Tipografi ✅ 2026-12-03
- [x] Load Plus Jakarta Sans.
- [x] Heading/UI pakai Plus Jakarta; body Inter (atau semua Plus Jakarta).
- [x] Skala:
  - page title 24/32;
  - card title 16/24;
  - body 14/22;
  - caption 12/16;
  - table 13/20.
- [x] Hapus font-size aneh/inline.
- **File:** `HR/hr.html`, `HR/hr.css`

### 4.3 — Komponen konsisten ✅ 2026-12-03
- [x] Button: primary/secondary/danger/ghost, height 36 desktop/44 mobile.
- [x] Card: radius 12, padding 18–20.
- [x] Table: header sticky, row 12px, numeric right.
- [x] Form: label, help, error, required.
- [x] Badge/lozenge, tabs, toolbar, empty state, skeleton.
- [x] Modal/drawer: header/body/footer konsisten.
- [x] Toast: icon, color, close.
- **File:** `HR/hr.css`, `HR/hr.js`

### 4.4 — Bersihkan inline style ✅ 2026-12-03
- [x] Audit 291 `style=` di `hr.js` (saat dikerjakan: 363).
- [x] Pindahkan yang statis ke class (55 utilitas).
- [x] Sisakan inline hanya untuk nilai dinamis (width bar, posisi map) — plus kombinasi layout unik.
- [x] Target: turun signifikan, bukan harus 0 (363 → 125).
- **File:** `HR/hr.js`, `HR/hr.css`

### 4.5 — Print styles ✅ 2026-12-03
- [x] `@media print` untuk:
  - slip gaji;
  - sertifikat;
  - surat PKL.
- [x] A4, margin aman, hilangkan sidebar/topbar/tombol.
- [x] Pastikan template upload tetap tampil.
- **File:** `HR/hr.css`

### 4.6 — Motion & aksesibilitas visual ✅ 2026-12-03
- [x] Transisi halus untuk hover/drawer/modal.
- [x] `prefers-reduced-motion`.
- [x] Kontras teks minimal WCAG AA.
- [x] Fokus terlihat di semua elemen.

### 4.7 — Visual QA ✅ 2026-12-03
- [x] Screenshot 390/768/1440.
- [x] Bandingkan dengan sidebar/MP (catatan: radius MP 16/10 vs HR 12/8 sesuai spesifikasi 4.1).
- [x] Tidak ada layout shift/overflow.
- [x] Tidak ada font fallback aneh.

### 4.8 — Gate Fase 4 ✅ 2026-12-03
- [x] Font/radius/spacing konsisten.
- [x] Print lulus.
- [x] Inline style berkurang (363 → 125).
- [x] Log diperbarui.

---
## 9. FASE 5 — QA & freeze

**Tujuan:** memastikan prototype stabil dan siap jadi acuan backend.

### 5.1 — Matrix route × role ✅ 2026-12-03
- [x] 20 route × 6 role (aktual 22 route):
  - HR, Manager, Employee, PKL, Pembimbing, Finance.
- [x] Catat hasil: OK / access denied / error.
- [x] Tidak ada route yang hanya bisa diakses lewat command palette.
- **File:** `HR/HR_PROTOTYPE_100_CHECKLIST.md` (tabel hasil)

**Hasil 2026-12-03** (Playwright, file://, data demo bersih; ✅ = halaman tampil tanpa pageerror/console error, 🔒 = layar "Akses dibatasi"; ⚑ = OK tetapi tidak ada di menu — tidak ada):

| Route | HR | Manager | Employee | PKL | Pembimbing | Finance |
|---|---|---|---|---|---|---|
| `beranda` | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK |
| `presensi` | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK | 🔒 denied |
| `dailylog` | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK | 🔒 denied |
| `cuti` | ✅ OK | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied |
| `workload` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `rekap` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `karyawan` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `lowongan` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `pipeline` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `pengajuan` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `kalender` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `peserta` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | ✅ OK | 🔒 denied |
| `logbook` | ✅ OK | ✅ OK | 🔒 denied | ✅ OK | ✅ OK | 🔒 denied |
| `evaluasi` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | ✅ OK | 🔒 denied |
| `evaluasi_saya` | 🔒 denied | 🔒 denied | 🔒 denied | ✅ OK | 🔒 denied | 🔒 denied |
| `sertifikat` | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `payroll` | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied | ✅ OK |
| `payslip` | ✅ OK | ✅ OK | ✅ OK | 🔒 denied | ✅ OK | ✅ OK |
| `dokumen` | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied | ✅ OK |
| `laporan` | ✅ OK | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | ✅ OK |
| `pengaturan` | ✅ OK | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied | 🔒 denied |
| `profil` | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK | ✅ OK |

Ringkasan: 132 sel — 64 OK, 68 denied, 0 error. Semua route OK terjangkau dari subnav, menu *Lainnya*, atau sidebar; menu tidak menampilkan link ke route yang ditolak.

### 5.2 — Responsive ✅ 2026-12-03
- [x] 390×844, 768×1024, 1440×900, 1500×1000.
- [x] Cek topbar, subnav, KPI, tabel, modal, drawer, kanban, kalender.
- [x] Tidak ada horizontal scroll yang tidak disengaja (Kanban scroll di dalam board, disengaja).

### 5.3 — Data integrity ✅ 2026-12-03
- [x] Headcount = jumlah karyawan aktif.
- [x] Kuota PKL tidak over.
- [x] Total payroll = jumlah slip.
- [x] Jumlah approval = badge.
- [x] Presensi per user benar.
- [x] Template aktif benar.

### 5.4 — Accessibility ✅ 2026-12-03
- [x] Tab order logis.
- [x] Modal/drawer focus trap.
- [x] Kanban/table keyboard.
- [x] ARIA tabs/expanded/selected.
- [x] Kontras.
- [x] `prefers-reduced-motion`.

### 5.5 — Cross-module ✅ 2026-12-03
- [x] HR → PM: employee feed, leave, time log.
- [x] PM → HR: approved hours, task/commit.
- [x] HR → Finance: payroll draft/status.
- [x] Finance → HR: approved/paid.
- [x] Tidak ada data ganda yang bertentangan.

### 5.6 — Dokumentasi ✅ 2026-12-03
- [x] Update `HR/HR_WORKLOG.md` dengan ringkasan fase.
- [x] Update `HR/HR_REPAIR_CHECKLIST.md` untuk item yang selesai/blocked.
- [x] Update `HR_PRD.md` untuk cuti, template upload, dan kontrak data baru.
- [x] Update `CLAUDE.md`/`AGENTS.md` agar menunjuk HR-100.
- [x] Catat item backend yang masih `[!]` (SEC-001..004, DOC-004/006).

### 5.7 — Baseline & handoff ✅ 2026-12-03
- [x] Freeze versi prototype (tag/commit).
- [x] Simpan screenshot baseline.
- [x] Tulis “Definition of Done” final.
- [x] Handoff ke backend: daftar route, data model, event, endpoint.

### 5.8 — Gate Fase 5 ✅ 2026-12-04
- [x] Semua matrix lulus atau terdokumentasi.
- [x] Tidak ada console error.
- [x] Dokumentasi lengkap.
- [x] User menerima demo (2026-12-04).

---

## 10. Log Pekerjaan

> Tambahkan baris baru di bawah. Jangan hapus baris lama.

| Tanggal | Fase | ID | Agent | Status | File | Validasi | Catatan |
|---|---|---|---|---|---|---|---|
| 2026-12-03 | 0 | 0.1 | OpenCode | `[x]` | `HR/HR_PROTOTYPE_100_CHECKLIST.md` | File dibuat, dibaca, dan disalin ke `HR/` | Checklist HR-100 dibuat dan dipindahkan dari `.opencode/plan/` |
| 2026-12-03 | 0 | 0.2 | OpenCode | `[x]` | file ini | Keputusan dicatat | D-01 s.d. D-10 disetujui user |
| 2026-12-03 | 0 | 0.3 | OpenCode | `[x]` | file ini | — | Demo date 2026-12-03; Nov Paid, Dec Draft |
| 2026-12-03 | 0 | 0.4 | OpenCode | `[x]` | file ini | — | Identitas default: Rina Anggraini |
| 2026-12-03 | 0 | 0.5 | OpenCode | `[x]` | file ini | — | Cuti & template upload masuk scope |
| 2026-12-03 | 0 | 0.6 | OpenCode | `[x]` | file ini | — | Plus Jakarta/Inter, biru #305BA3, sidebar + subnav ringkas |
| 2026-12-03 | 0 | 0.7 | OpenCode | `[x]` | `HR_PRD.md`, `HR/HR_REPAIR_CHECKLIST.md`, `CLAUDE.md`, `AGENTS.md` | `git diff --check` | HR-100 ditautkan; cuti masuk scope; SET-03 diperluas |
| 2026-12-03 | 0 | 0.8 | OpenCode | `[x]` | `HR/HR_BASELINE_ROUTES.md` | 40 screenshot (20 route × desktop/mobile) | Baseline di `%TEMP%\oc-shots\hr-baseline\` |
| 2026-12-03 | 1 | 1.10 (partial) | OpenCode | `[~]` | `HR/hr.js`, `HR/hr.html`, `HR/hr.css` | `node --check HR/hr.js` | SEC-004: banner demo, badge Simulasi, toast "Simulasi:"; CSV & error overlay belum |
| 2026-12-03 | 1 | 1.1 | OpenCode | `[x]` | `HR/hr.js`, `HR/hr.html` | `node --check`, screenshot `#payroll`, 20 route tanpa console error | `DEMO_TODAY` 2026-12-03; Nov Paid, Des Draft; banner demo bertanggal |
| 2026-12-03 | 1 | 1.2 | OpenCode | `[x]` | `HR/hr.js`, `HR/hr.html` | ganti 6 role; topbar/profil/sidebar konsisten | `DEMO_USERS` + `currentUser()`; default Rina; footer sidebar di-override |
| 2026-12-03 | 1 | 1.3 | OpenCode | `[x]` | `HR/hr.js` | HR vs Employee presensi terpisah; daily log per user | `ATTENDANCE[user_id]`; hapus hardcode Dewi/USR-003 |
| 2026-12-03 | 1 | 1.4 | OpenCode | `[x]` | `HR/hr.js` | cek EMP-009/PKL-1/evaluasi_saya | `person_id`; Nadin email & tanggal; PKL id 1 terhubung |
| 2026-12-03 | 1 | 1.5 | OpenCode | `[x]` | `HR/hr.js` | hire pelamar → employee_id/user_id terisi | dedupe email; skills/availability/capacity |
| 2026-12-03 | 1 | 1.6 | OpenCode | `[x]` | `HR/hr.js` | KPI 6/8, 1, 5, 5/5 konsisten dengan data | badge workload; progres dari LOGS hari ini |
| 2026-12-03 | 1 | 1.7 | OpenCode | `[x]` | `HR/hr.js` | presensi sebelum/sesudah; copy konsisten | “Waktu sekarang”; “Siap presensi”; tanggal demo |
| 2026-12-03 | 1 | 1.8 | OpenCode | `[x]` | `HR/hr.js` | payroll numerik rata kanan; tanpa NaN | rate default freelance; total potongan |
| 2026-12-03 | 1 | 1.9 | OpenCode | `[x]` | `HR/hr.js` | reload mempertahankan presensi/log/role; reset demo | `asta.hr.demo.v1`; tab Demo & Reset |
| 2026-12-03 | 1 | 1.10 | OpenCode | `[x]` | `HR/hr.js` | CSV terunduh; overlay hanya `?debug=1` | `downloadCsv()` untuk karyawan & laporan |
| 2026-12-03 | 1 | 1.11 | OpenCode | `[x]` | `HR/hr.js` | matriks 6 role × 20 route, console bersih | Gate Fase 1 lulus |
| 2026-12-03 | 2 | 2.1 | OpenCode | `[x]` | `HR/hr.js`, `sidebar.js` | 6 role; sidebar HR terfilter | `syncSharedSidebar()`; hapus `#sbNav`; +3 link HR |
| 2026-12-03 | 2 | 2.2 | OpenCode | `[x]` | `HR/hr.html`, `HR/hr.js`, `HR/hr.css` | 390/768/1440; semua item terjangkau | subnav dinamis 7/4 item + drawer “Lainnya” |
| 2026-12-03 | 2 | 2.3 | OpenCode | `[x]` | `HR/hr.js`, `sidebar.js` | Employee/PKL/Finance cek menu | payslip + evaluasi_saya; label disamakan |
| 2026-12-03 | 2 | 2.4 | OpenCode | `[x]` | `HR/hr.js` | sidebar/subnav/back konsisten | `aria-current`; active state per route |
| 2026-12-03 | 2 | 2.5 | OpenCode | `[x]` | `HR/hr.js`, `HR/hr.html` | 390px topbar utuh; drawer peran | avatar menu mobile berisi role selector |
| 2026-12-03 | 2 | 2.6 | OpenCode | `[x]` | `HR/hr.css` | `scrollWidth === innerWidth` di 390px | KPI 2 kolom; tap target; drawer full-screen |
| 2026-12-03 | 2 | 2.7 | OpenCode | `[x]` | `HR/hr.js`, `HR/hr.html`, `HR/hr.css` | fokus masuk/kembali; scroll lock; Escape | scrim + focus trap + aria dialog |
| 2026-12-03 | 2 | 2.8 | OpenCode | `[x]` | `HR/hr.js`, `HR/hr.css` | kanban ←/→, tabel Enter, tabs panah | ARIA tabs, ikon dekoratif, reduced motion |
| 2026-12-03 | 2 | 2.9 | OpenCode | `[x]` | file ini | gate Fase 2 lengkap | Lanjut Fase 3 |
| 2026-12-03 | 3 | 3.1 | OpenCode + Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `sidebar.js`, `MP/vanilla/src/data/mockData.js`, `HR_PRD.md` | E2E Playwright: Karyawan ajukan → overlap ditolak → HR setujui → feed/dashboard/notif; 6 role tanpa pageerror; 390px tanpa overflow; PM feed diuji di Node | Route `#cuti`, saldo 12 hari, kalender tim, approval HR/Manager, feed `asta.hr.leave.feed` dibaca PM (`leaveHoursThisWeek`/`onLeave`); notif keputusan untuk pemohon; notif PKL hanya HR/Manager |
| 2026-12-03 | 3 | 3.2 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `HR_PRD.md` | Playwright: 7 tab tiap karyawan, panah ←/→ wrap, Manager tanpa tab Payroll, 390px tanpa overflow, tanpa pageerror | Drawer 7 tab (pribadi, kontrak, dokumen, cuti, payroll, proyek/PM, aset & onboarding); `contractInfo()` alert ≤30/≤60 hari; banner kontrak di halaman Karyawan (HR, non-PKL); seed `EMP_360` + `PM_PROJECT_MEMBERS` diperluas |
| 2026-12-03 | 3 | 3.3 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `finance/finance.js`, `finance/index.html`, `HR_PRD.md` | Playwright 2 tab (HR + Finance): HR kirim Review → Finance tak bisa lompat ke Paid → Approve (HR berubah live via `storage`) → Paid → reload HR tetap Paid; THP Rp 91.782.409 sama di kedua modul; ubah PPh setelah Paid tidak mengubah angka; smoke 21 route × 6 role tanpa pageerror; 390px tanpa overflow | Breakdown expand per baris; potongan BPJS/PPh placeholder di Pengaturan › Komponen Payroll; snapshot November dibekukan; riwayat approval; panel Sinkron ke Finance; slip cetak/unduh; Slip Gaji Saya per user (bukan hardcode Dewi) |
| 2026-12-03 | 3 | 3.4 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `HR_PRD.md` | Playwright: form kosong/CV .txt/email duplikat ditolak → pelamar masuk Applied → interview Online tanpa link ditolak → jadwal tersimpan (stage → Interview) → Selesai → scorecard + catatan → panah kanan → offer (tanggal lampau ditolak) → Jadikan Karyawan EMP-011 mulai 4 Jan 2027 → Hired terkunci → reload tetap; career page publik masuk Applied (sumber Career page, tanpa nama placeholder); Manager bisa scorecard/catatan, tidak bisa tambah/pindah/hire; payroll Desember tidak berubah (Rp 91.782.409); smoke 21 route × 6 role tanpa pageerror; 390px tanpa overflow | Tombol Tambah Pelamar; form + upload CV (PDF/DOC ≤2 MB) + isi dari CV (simulasi); drawer 5 tab (Profil, Riwayat stage, Interview, Scorecard, Catatan); offer (tipe, gaji/rate, mulai, atasan) → hire via `employeeIdentity()`; pelamar & hire disimpan di demo store; payroll Draft hanya karyawan yang mulai ≤ akhir bulan |
| 2026-12-03 | 3 | 3.5 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `sidebar.js`, `HR_PRD.md` | Playwright: Nadin isi logbook (aktivitas pendek & tanggal duplikat ditolak; bukti PNG) → perbaiki entri Revisi (link https) → HR minta revisi (komentar < 10 karakter ditolak) lalu setujui semua → progres Nadin 82% → 86% (56/65 hari); reload tetap; sertifikat Nadia (2%) terkunci, Fikri (91%) bisa tanpa nilai; dashboard & banner: Omar tanpa logbook minggu ini; notif pembimbing 2 logbook menunggu; employee/finance "Akses dibatasi", manager read-only; smoke 21 route × 6 role tanpa pageerror; 390px tanpa overflow (form di atas riwayat) | Route `#logbook` (PKL: isi/perbaiki + riwayat per minggu; pembimbing/HR: ringkasan peserta, filter, setujui/revisi, setujui massal); progres = hari disetujui / hari kerja periode; evaluasi ≥ 80% logbook, sertifikat ≥ 70% (Pengaturan › PKL) |
| 2026-12-03 | 3 | 3.6 | Claude Code | `[x]` | `HR/hr.js` | Playwright: default 6 bulan (headcount 10, kehadiran 92,8%, payroll 2 periode Rp 183.778.409, funnel 7 pelamar); preset Bulan ini; rentang 2025 Q1 → 4 empty state; rentang terbalik → pesan error; tambah karyawan + cuti disetujui → headcount 10 → 11, cuti & payroll Desember ikut berubah; CSV 39 baris; 390px tanpa overflow | `bars` statis & KPI target dihapus; `reportData(range)`: headcount per tipe/tim, kehadiran per bulan (hari ini dari presensi, sebelumnya riwayat demo deterministik), cuti per jenis, biaya payroll per periode, funnel dari riwayat stage, puncak kuota PKL |
| 2026-12-03 | 3 | 3.7 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html` | Playwright: panel Payroll menunjukkan Payroll HR⇄Finance Tersinkron + Time log PM→HR Gagal (4 time log Daily Log tidak ada di PM; retry tetap gagal dengan pesan); bridge Finance dirusak (run PR-2026-10) → Gagal, Coba lagi → Tersinkron; feed karyawan dihapus → drawer tab Proyek/PM Gagal, Coba lagi → Tersinkron (8 karyawan); Pengaturan › Integrasi menampilkan 4 integrasi internal + 7 eksternal; Manager tanpa tombol retry, Finance hanya retry payroll; smoke 22 route × 6 role tanpa pageerror | `INTEGRATIONS` (pm_emp, pm_leave, pm_time, fin_pay) dengan `check()` dari data nyata + `retry()`; `integPanel()` di Payroll, drawer karyawan (tab Proyek/PM & Payroll), Pengaturan; feed karyawan HR→PM ditulis ke `asta.hr.employee.feed` |
| 2026-12-03 | 3 | 3.8 | Claude Code | `[x]` (PDF `[!]` B-03) | `HR/hr.js`, `HR/hr.css`, `HR/hr.html`, `HR_PRD.md` | Playwright: Desain Template 3 kartu (bawaan); file palsu .png, file kosong, PDF 2 halaman, PDF 1 halaman ditolak dengan pesan jelas + tombol Simpan nonaktif; PNG 2000×1414 → pratinjau data asli Raka; field wajib dimatikan → peringatan; simpan → aktif; halaman Sertifikat memakai desain (Nadin) + transkrip halaman 2; Cetak/PDF → 1 halaman A4 landscape (842×595 pt); nama file berbahaya disanitasi; PNG 600px → peringatan resolusi; Aktifkan template lain & Ganti file → v2; reload tetap aktif; surat penerimaan dari Pengajuan memakai kop kustom; Reset ke default → desain bawaan; Finance tanpa tombol kelola; 390px tanpa overflow | Tab Template Surat / Desain Template; dropzone + progres; PNG/JPG dikompres (sisi panjang ≤1754px) ke localStorage `asta.hr.templates.v1`; preset posisi field; cetak A4 via `printPaper()`; peringatan placeholder wajib juga di editor teks |
| 2026-12-03 | 3 | 3.9 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html` | Playwright 6 role: HR 11 notifikasi (cuti, klaim, evaluasi, pengajuan PKL, payroll tutup 25 Des, 3 kontrak, PKL tanpa logbook, sync time log PM gagal, payroll Nov dibayar), Manager 5, Finance 1, Pembimbing 3, PKL 2, Karyawan 2; klik kontrak → Karyawan + drawer tab Kontrak, badge 11 → 10; klik sync → Pengaturan › Integrasi; Tandai semua dibaca → badge 0, tetap 0 setelah reload; cuti baru → item cuti kembali belum dibaca (badge 1); semua cuti disetujui → item hilang | `notifList()` dihitung dari data per role (hanya link ke halaman yang diizinkan); status baca per id + signature di demo store; badge lonceng = jumlah belum dibaca |
| 2026-12-03 | 3 | 3.10 | Claude Code | `[x]` | checklist, worklog | Regresi penuh Fase 3 (Playwright, file://): smoke 22 route × 6 role tanpa pageerror; 3.1 cuti (ajukan → overlap ditolak → approve → feed PM 4 entri → dashboard & notif); 3.2 Employee 360 (7 tab, banner kontrak, Manager tanpa Payroll); 3.3 payroll 2 tab HR+Finance (Review → Approved live → Paid, THP Rp 91.782.409 sama); 3.4 rekrutmen → hire EMP-011; 3.5 logbook 82% → 86%; 3.6 laporan berubah saat data berubah + CSV; 3.7 integrasi gagal/retry; 3.8 template → sertifikat/surat + PDF A4 1 halaman; 3.9 notifikasi 6 role + status baca; 390px tanpa overflow | Fase 3 selesai kecuali PDF sebagai latar template (`[!]` B-03) dan editor geser field (versi lanjut) |
| 2026-12-03 | 4 | 4.1 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.js`, `HR/hr.html` | Hex di `hr.css` di luar `:root`: 0 (sebelumnya ±190); hex di `hr.js`: 3 yang disengaja (overlay error darurat, `canvas.fillStyle`, CSS slip HTML yang diunduh) dari ±80; diff piksel sebelum/sesudah 8 halaman 0,2–1,4% (Beranda 7,5% karena jam berjalan + gradasi hero); smoke 22 route × 6 role tanpa pageerror | Token font (heading Plus Jakarta Sans/body Inter/serif/script/mono), primary `#305BA3`, semantic success/warning/danger/info (+bg/soft/fg/border/strong), radius card 12 · control 8 · modal 16, shadow card/pop, spacing 4–32, palet avatar `--av-1..8`; `.card`, `.btn`, `.input`, `.modal` memakai token radius |
| 2026-12-03 | 4 | 4.2 | Claude Code | `[x]` | `HR/hr.html`, `HR/hr.css`, `HR/hr.js` | Plus Jakarta Sans dimuat (`document.fonts.check` true); terukur: judul halaman Plus Jakarta 24/32, body Inter 14/22, tabel 13/20, caption 12/16, judul kartu 16/24; 12 halaman × 1440/768/390 tanpa overflow; smoke 22 route × 6 role tanpa pageerror | Token skala `--fs-*`/`--lh-*`; heading, tombol, subnav, angka KPI & jam memakai `--font-heading`; ukuran pecahan (10.5/12.5/13.5px) dihapus; semua `font-size` px inline di `hr.js` diganti token; sisa px di CSS hanya ukuran khusus (ikon, kertas sertifikat, avatar) |
| 2026-12-03 | 4 | 4.3 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.js`, `HR/hr.html` | Terukur: tombol 36px desktop / 44px di 390px, kartu radius 12 + padding 18/20, sel tabel padding 12px; kolom numerik (gaji/tunjangan/THP/beban) otomatis rata kanan + tabular-nums; 25 label wajib memakai `.req`; toast punya ikon berwarna + tombol tutup (tertutup saat diklik); smoke 132 kunjungan tanpa pageerror; 390px tanpa overflow | Varian tombol primary/secondary/danger (outline + `.solid`)/ghost/success + focus-visible; `.help` untuk teks bantuan; header modal/drawer seragam, footer kosong disembunyikan; badge/tabs/toolbar/empty state/skeleton sudah ada dan memakai token |
| 2026-12-03 | 4 | 4.4 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html` | `style=` di `hr.js`: 363 → 125 (−66%); sisa = nilai dinamis (lebar bar, warna avatar, posisi) + kombinasi unik layout. Diff piksel full-page 38 halaman (22 route HR + 8 PKL + 8 Karyawan, jam dibekukan): 35 identik, 3 beda hanya karena toast peran yang sedang memudar; smoke 132 kunjungan + tes 3.3/3.5/3.8/3.9 tanpa pageerror | 55 kelas utilitas (`mt-*`, `mb-*`, `gap-*`, `flex-1`, `ta-*`, `c-*`, `fw-*`, `fs-*`, `ai-c`, `jc-*`, `w-*`, `bd`, dll.) dengan `!important` agar setara inline |
| 2026-12-03 | 4 | 4.5 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.js`, `HR/hr.html` | PDF Chromium (`page.pdf`, `preferCSSPageSize`): slip 1 hal A4 portrait; sertifikat + transkrip 2 hal A4 landscape; surat PKL 1 hal A4 portrait; sertifikat dari template upload 2 hal landscape dengan gambar latar ikut tercetak; Ctrl+P halaman biasa: sidebar/topbar/subnav/banner/tombol/toolbar `display:none`; tangkapan cetak A4 dicek visual (margin ≥ 14mm, TTD sejajar margin kanan) | Semua cetak lewat `printPaper(el\|list, orientation, kind)`; transkrip ikut dicetak; `@page` dibersihkan setelah cetak; aturan lama `print-slip` dihapus |
| 2026-12-03 | 4 | 4.6 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.js`, `HR/hr.html` | Audit otomatis 22 route × 2 peran (HR, PKL): kontras teks AA (4.5:1 normal, 3:1 besar; warna efektif dengan latar berlapis) 7 pola gagal → 0; semua elemen interaktif di konten (link, tombol, input, baris tabel) punya outline/box-shadow fokus; durasi transisi drawer .25s/modal .2s/tombol .15s, dan ≈0 dengan `prefers-reduced-motion: reduce`; smoke 132 kunjungan tanpa pageerror | Palet avatar digelapkan (`--av-2/4/5/6`), `.btn-success` & teks `.up` memakai `--success-strong`, gradasi avatar pengguna memakai `--info-strong`, langkah alur payroll yang belum tercapai abu-abu muda dengan teks gelap |
| 2026-12-03 | 4 | 4.7 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.html` | 22 route × 390/768/1440 (66 screenshot): overflow halaman 0, teks keluar kartu 0, CLS ≤ 0,05 (terukur 0), font Inter/Plus Jakarta termuat dan tanpa fallback; kolom Kanban Pipeline melebar di dalam `.board` (`overflow-x:auto`, disengaja). Dibandingkan dengan MP (`MP/vanilla`, via server lokal): sidebar & font heading Plus Jakarta sama; MP memakai radius kartu 16/tombol 10, HR mengikuti spesifikasi 4.1 (12/8) | Perbaikan: angka KPI 20px di ≤560px + `overflow-wrap` (sebelumnya "Rp 100.090.000" terpotong di 390px); nilai numerik tabel `nowrap` (Rupiah tidak pecah baris) |
| 2026-12-03 | 4 | 4.8 | Claude Code | `[x]` | checklist, worklog | Regresi penuh Fase 4 (Playwright, file://): smoke 22 route × 6 role; tes 3.1–3.9 (cuti, Employee 360, payroll HR⇄Finance, rekrutmen, logbook, laporan, integrasi, template, notifikasi); print 4.5 (slip 1 hal portrait, sertifikat+transkrip 2 hal landscape, surat 1 hal, template upload ikut tercetak); audit a11y 4.6 (kontras 0 gagal, fokus 0 tanpa gaya); visual QA 4.7 (0 isu); semua tanpa pageerror | Fase 4 selesai. Catatan: radius MP (16/10) ≠ spesifikasi HR (12/8) — keputusan design system lintas modul |
| 2026-12-03 | 5 | 5.1 | Claude Code | `[x]` | checklist, worklog | Playwright (file://, data demo bersih): 22 route × 6 role = 132 sel → 64 OK, 68 akses ditolak, 0 error/pageerror/console error, 0 halaman kosong; hasil sesuai `ROLE_ACCESS`/`ROLE_ONLY`; semua route OK terjangkau dari subnav/menu Lainnya/sidebar (0 hanya-command-palette); menu tidak menautkan halaman yang ditolak (0) | Tabel hasil di §5.1 |
| 2026-12-03 | 5 | 5.2 | Claude Code | `[x]` | checklist, worklog | Playwright 21 route × 390×844, 768×1024, 1440×900, 1500×1000 + drawer karyawan, modal Tambah Karyawan, menu Lainnya: overflow halaman 0, elemen topbar keluar layar 0, tinggi topbar ≤ 64px, drawer/modal di dalam viewport; KPI 2 kolom (390/768) → 4 kolom (1440/1500); subnav 4 item + Lainnya (390) / 7 + Lainnya; Kanban 7 kolom scroll di dalam `.board` (`overflow-x:auto`, disengaja); kalender kuota 2/3/4/4 kolom muat; screenshot dicek visual | Tidak ada perubahan kode; 0 isu |
| 2026-12-03 | 5 | 5.3 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.html` | Playwright 13 cek lulus: headcount Laporan 10 = 10 baris AKTIF di Karyawan; kalender kuota tiap bulan ≤ maks; terima Qonita (puncak harian 4/5) berhasil, kuota diturunkan ke 3 → muncul peringatan + tombol Terima Putra nonaktif + status tetap Menunggu; THP KPI = Σ kolom = Σ 8 slip = bridge Finance (Rp 91.782.409); badge subnav = item yang bisa diputuskan untuk 6 role (HR cuti 2/klaim 1/pengajuan 1/evaluasi 2/logbook 8; Manager cuti 2/klaim 1; Pembimbing evaluasi 1/logbook 2; PKL revisi 1); presensi Dewi tidak mengubah presensi Rina (HR), rekap tim menampilkan Dewi Hadir Onsite; 2 template sertifikat → tepat 1 aktif dan dipakai halaman Sertifikat; smoke + t39 + matrix 5.1 ulang tanpa pageerror | Perbaikan: `badges()` memakai kunci route `cuti` (sebelumnya `leave` → badge Cuti tak pernah tampil) dan sadar peran (karyawan tidak melihat antrean cuti orang lain; pengajuan PKL hanya HR; logbook untuk HR juga); peringatan saat kuota PKL diturunkan di bawah okupansi bulan berjalan |
| 2026-12-03 | 5 | 5.4 | Claude Code | `[x]` | `HR/hr.js`, `HR/hr.css`, `HR/hr.html` | Playwright `t54`: Tab order 4 halaman (mulai skip link, mengikuti DOM, tidak ada fokus tersembunyi, tabindex positif 0); drawer karyawan: 40× Tab/Shift+Tab tetap di drawer, Escape kembali ke baris; modal: fokus awal di modal, trap, `role=dialog` + `aria-modal` + label, Escape kembali ke tombol; Kanban → memindahkan kartu Applied → Screening dan fokus tetap; baris tabel Spasi/Enter membuka drawer; header sortable fokus + Enter mengurutkan + `aria-sort`; 21 route: semua `.tabs` = tablist, tepat 1 `aria-selected`, sinkron dengan `.on`, panah berpindah tab; hamburger & Lainnya `aria-expanded` benar; kontras & fokus (audit 4.6) 0 gagal; reduced motion (4.6) | Perbaikan: header sortable belum bisa dipakai keyboard; tablist Presensi (mode)/Rekap/Evaluasi tanpa role/aria, Payroll/Dokumen tanpa roving tabindex & panah → helper `ariaTabs()` generik + handler panah terdelegasi; `#mobileMenu` kini punya `aria-expanded`/`aria-controls` (sinkron dengan sidebar tanpa mengubah `sidebar.js`) |
| 2026-12-03 | 5 | 5.5 | Claude Code | `[x]` | `HR/hr.js`, `MP/vanilla/src/data/mockData.js`, `MP/vanilla/src/state/store.js` | Playwright `t55` (HR, PM, Finance dari origin http yang sama, localStorage berbagi) 8/8: feed karyawan dipakai PM (5 anggota, konflik nama 0); cuti disetujui mengurangi kapasitas PM; feed time log PM dibaca HR (8 log, status integrasi `feed PM` tersinkron, tab Proyek Dewi 7.5 jam); THP tidak berubah karena penyelarasan seed; log freelancer baru di PM → payroll Draft + bridge Finance naik live, dihapus → kembali; HR Review → Finance Approved → Paid tampil live di HR; time log/nama/total payroll identik di tiga modul. Regresi smoke 132, t33, t53, t360, t37 tanpa pageerror | Temuan: (1) PM memakai nama lain untuk EMP-001..005 (Asisyah/Azi/Aldyana/Jaka/Parhan ≠ Rina/Bagas/Dewi/Fajar/Citra) → PM kini membaca `asta.hr.employee.feed` (HR = master identitas); (2) 6 time log yang dirujuk HR (Daily Log TL-003..006, freelancer TL-007/008) tidak ada di PM, dan HR memegang salinan sendiri → PM jadi master, terbitkan `asta.pm.timelog.feed`, HR membaca feed (seed cadangan identik bila PM belum dibuka); (3) jam approved baru dari PM tidak menerbitkan ulang bridge Finance → HR menerbitkan ulang saat run masih Draft. Perubahan di file MP perlu dikonfirmasi pemilik modul PM |
| 2026-12-03 | 5 | 5.6 | Claude Code | `[x]` | `HR/HR_REPAIR_CHECKLIST.md`, `HR_PRD.md`, checklist, worklog | `git diff --check`; tautan CLAUDE.md/AGENTS.md → HR-100 sudah ada (0.7) | Ringkasan fase di worklog; repair checklist: progress + log HR-100; PRD §26 riwayat revisi HR-100 (cuti, template upload, kontrak time log baru); daftar `[!]` backend: SEC-001..004, B-02..B-05; DOC-004/006 sudah diputuskan `[x]` |
| 2026-12-03 | 5 | 5.7 | Claude Code | `[x]` | `HR/HR_BACKEND_HANDOFF.md`, `HR/baseline/hr-100/`, `HR/qa/` | Baseline 31 screenshot (22 route desktop HR, 2 route PKL, 8 route mobile; jam dibekukan) tanpa pageerror/console error; skrip QA di `HR/qa/` dijalankan ulang dari repo (keyboard/ARIA 5/5, matrix 64/68/0) | Freeze: tag lokal `hr-100-baseline`. Handoff: route × role, pemetaan state → tabel, 18 event, endpoint tambahan di luar PRD §18 (cuti, logbook, template, render PDF, notifikasi, Employee 360, webhook PM/Finance), bridge localStorage → integrasi nyata, DoD final, item terbuka |
| 2026-12-03 | 5 | 5.8 | Claude Code | `[~]` | checklist, worklog | Regresi penuh pada kode final: smoke 132 kunjungan; matrix 64 OK / 68 denied / 0 error; t (3.1), t360, t33, t34, t35, t36b, t37, t38, t39, t45 (print), a11y 0/0, t47 (visual QA, 0 isu), t52 (responsive, 0 isu), t53 13/13, t54 5/5, cross-module 8/8, baseline 31 gambar — 0 pageerror, 0 console error | 3 dari 4 gate terpenuhi. `t39` disesuaikan: sejak 5.5 time log tersinkron sehingga notifikasi "Sinkron gagal" kini disimulasikan dengan feed PM yang kehilangan log. **Menunggu: user menerima demo** — fase 5 belum ditandai `[x]` |
| 2026-12-04 | 5 | 5.8 | Claude Code | `[x]` | `HR/hr.css`, `HR/hr.js`, `HR/hr.html`, `HR/baseline/hr-100/`, `HR/HR_BACKEND_HANDOFF.md`, `HR/HR_REPAIR_CHECKLIST.md` | Radius terukur di 11 route: semua `.card` 16px (49 elemen); smoke 132, a11y 0/0, responsive 4 viewport 0 isu; baseline 31 gambar diregenerasi tanpa pageerror/console error | **User menerima demo** → 5.8 & Fase 5 `[x]`. Keputusan user: B-06 bridge MP disetujui; B-07 radius kartu 12 → 16 (token `--r-card`, dropzone & career page ikut token; tombol/input tetap 8). Tag `hr-100-baseline` dipindah ke commit ini, **tidak di-push** (keputusan user) |

---

## 11. Blocker & keputusan terbuka

| ID | Hal | Status | Catatan |
|---|---|---|---|
| B-01 | `sidebar.js` shared dipakai semua modul | `[~]` | Menu HR kini difilter per role dari `hr.js`; `sidebar.js` hanya ditambah 3 link HR. Perubahan lintas modul tetap perlu koordinasi. |
| B-02 | Auth produksi | `[!]` | Di luar scope; hanya demo guard |
| B-03 | PDF overlay template | `[!]` | Prototype pakai gambar background + overlay; PDF penuh butuh backend/pdf.js |
| B-04 | Tax/BPJS | `[!]` | Placeholder/configurable; bukan tax engine |
| B-05 | Backend storage template | `[!]` | Perlu tabel/storage privat + virus scan (SEC-002) |
| B-06 | Bridge di `MP/vanilla` (feed karyawan HR → PM, feed time log PM → HR) | `[x]` | Dibuat di HR-100 5.5 agar tidak ada data bertentangan; perlu konfirmasi pemilik modul PM. Nama anggota demo PM kini mengikuti HR. |
| B-07 | Radius MP (kartu 16 / tombol 10) vs HR (12 / 8) | `[x]` | Keputusan user 2026-12-04: kartu HR = 16 seperti MP; tombol HR tetap 8 |
| B-08 | SEC-001..004 (auth server-side, upload, data sensitif, integrasi nyata) | `[!]` | Lihat `HR/HR_REPAIR_CHECKLIST.md` §F; tidak ditandai selesai karena simulasi |

---

## 12. Next task

Fase 0–2 selesai. Lanjut **Fase 3 — Kelengkapan fitur**:

1. ~~**3.1** — Cuti & Izin v1~~ ✅ selesai 2026-12-03.
2. ~~**3.2** — Employee 360~~ ✅ selesai 2026-12-03.
3. ~~**3.3** — Payroll breakdown & sinkron Finance~~ ✅ selesai 2026-12-03.
4. ~~**3.4** — Rekrutmen (job detail, hire → employee)~~ ✅ selesai 2026-12-03.
5. ~~**3.5** — PKL logbook~~ ✅ selesai 2026-12-03.
6. ~~**3.6** — Laporan berbasis data~~ ✅ selesai 2026-12-03.
7. ~~**3.7** — Integration status panel~~ ✅ selesai 2026-12-03.
8. ~~**3.8** — Upload desain sertifikat & surat~~ ✅ selesai 2026-12-03 (PDF latar `[!]` B-03).
9. ~~**3.9** — Notification center~~ ✅ selesai 2026-12-03.
10. ~~**3.10** — Gate Fase 3~~ ✅ selesai 2026-12-03 (PDF latar template `[!]` B-03).
11. ~~**4.1–4.8** — Fase 4 Design system polish~~ ✅ selesai 2026-12-03 (token, tipografi, komponen, inline style 363 → 125, print A4, WCAG AA, visual QA).
12. ~~**5.1** — Matrix route × role~~ ✅ selesai 2026-12-03 (64 OK / 68 denied / 0 error).
13. ~~**5.2** — Responsive~~ ✅ selesai 2026-12-03 (4 viewport, 0 isu).
14. ~~**5.3** — Data integrity~~ ✅ selesai 2026-12-03 (13 cek; badge Cuti diperbaiki).
15. ~~**5.4** — Accessibility~~ ✅ selesai 2026-12-03.
16. ~~**5.5** — Cross-module~~ ✅ selesai 2026-12-03.
17. ~~**5.6** — Dokumentasi~~ ✅ selesai 2026-12-03.
18. ~~**5.7** — Baseline & handoff~~ ✅ selesai 2026-12-03 (tag lokal `hr-100-baseline`, `HR/HR_BACKEND_HANDOFF.md`).
19. ~~**5.8** — Gate Fase 5~~ ✅ selesai 2026-12-04 (demo diterima user).

**HR-100 selesai.** Sisa hanya item `[!]` backend (§11, `HR/HR_BACKEND_HANDOFF.md` §8). Tag `hr-100-baseline` lokal; push menunggu persetujuan user.

**Cara memanggil:** cukup bilang **“lanjut HR-100”**.

**Lokasi file:** `HR/HR_PROTOTYPE_100_CHECKLIST.md` (dipindahkan dari `.opencode/plan/` pada 2026-12-03).