# HR Backend Handoff — Baseline HR-100

> Dokumen serah terima dari prototype statis (`HR/hr.html` + `HR/hr.js`) ke tim backend. Spesifikasi lengkap tetap di `HR_PRD.md` §16–25; dokumen ini merangkum **apa yang dibekukan**, **apa yang harus dibangun**, dan **apa yang masih terbuka**.

## 1. Freeze

| Hal | Nilai |
|---|---|
| Tag git (lokal, belum di-push atas keputusan user) | `hr-100-baseline` di branch `dev-azi` (commit penerimaan demo HR-100) |
| Tanggal demo dibekukan | 2026-12-03 (November = Paid, Desember = Draft) |
| Screenshot baseline | `HR/baseline/hr-100/` — 22 route desktop 1440 (HR), 2 route peran PKL, 8 route mobile 390; jam dibekukan 09:00 WIB |
| QA otomatis | `HR/qa/` (lihat `HR/qa/README.md`) |
| Cache bust aset | `hr.css?v=21`, `hr.js?v=21` |
| Radius | kartu 16 (sama dengan MP), tombol/input 8, modal 16 |

Perubahan UI setelah baseline dibandingkan dengan screenshot ini; perbedaan yang disengaja dicatat di `HR/HR_WORKLOG.md`.

## 2. Route × role

Sumber: `ROLE_ACCESS` / `ROLE_ONLY` di `HR/hr.js`. Backend **wajib** menegakkan hal yang sama di server (SEC-001); selector role di browser hanya simulasi.

| Route | Judul | HR | Manager | Karyawan | Finance | Pembimbing | PKL |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `beranda` | Beranda | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `presensi` | Presensi Saya | ✓ | ✓ | ✓ | – | ✓ | ✓ |
| `dailylog` | Daily Log | ✓ | ✓ | ✓ | – | ✓ | ✓ |
| `cuti` | Cuti & Izin | ✓ | ✓ | ✓ | – | – | – |
| `workload` | Workload Malam | ✓ | ✓ | – | – | – | – |
| `rekap` | Rekap Tim | ✓ | ✓ | – | – | – | – |
| `karyawan` | Karyawan / Employee 360 | ✓ | ✓ | – | – | – | – |
| `lowongan` | Lowongan | ✓ | ✓ | – | – | – | – |
| `pipeline` | Pipeline Pelamar | ✓ | ✓ | – | – | – | – |
| `pengajuan` | Pengajuan PKL | ✓ | ✓ (lihat) | – | – | – | – |
| `kalender` | Kalender Kuota | ✓ | ✓ | – | – | – | – |
| `peserta` | Peserta Aktif | ✓ | ✓ | – | – | ✓ | – |
| `logbook` | Logbook PKL | ✓ | ✓ | – | – | ✓ | ✓ |
| `evaluasi` | Evaluasi PKL | ✓ | ✓ | – | – | ✓ | – |
| `evaluasi_saya` | Evaluasi Saya | – | – | – | – | – | ✓ |
| `sertifikat` | Sertifikat PKL | ✓ | – | – | – | – | – |
| `payroll` | Payroll Engine | ✓ | – | – | ✓ | – | – |
| `payslip` | Slip Gaji Saya | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| `dokumen` | Dokumen & Template | ✓ | – | – | ✓ | – | – |
| `laporan` | Laporan | ✓ | ✓ | – | ✓ | – | – |
| `pengaturan` | Pengaturan | ✓ | – | – | – | – | – |
| `profil` | Profil Pengguna | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

Hak **memutuskan** lebih sempit daripada hak melihat: keputusan pengajuan PKL hanya HR; cuti & Workload Malam oleh HR/Manager; logbook & evaluasi oleh pembimbing (HR mengawasi); status payroll Approved/Paid hanya Finance.

## 3. Data model

Skema tabel: `HR_PRD.md` §17.1–17.5. Pemetaan state prototype → tabel:

| State prototype (`hr.js`) | Tabel backend |
|---|---|
| `EMP` | `employees`, `employee_skills`, `employee_projects`, `employee_availability`, `users`, `user_roles` |
| presensi (`S.attendance`, rekap) | `attendances`, `office_networks`, `wfh_locations` |
| `LOGS` (Daily Log) | `daily_logs` (+ referensi `task_id`, `project_id`, commit/PR, `time_log_id`) |
| `NIGHT` | `night_claims` |
| `LEAVES` | `leave_requests`, `leave_balances` (§17.1 Cuti & Izin v1) |
| lowongan, `apps`, `hires` | `job_postings`, `applicants` (+ stage history, interview, scorecard) |
| `PKL`, kuota | `pkl_requests`, `pkl_quota_rules`, `pkl_placements`, `pkl_settings` |
| logbook PKL | `pkl_logbooks` (status Menunggu/Disetujui/Revisi) |
| evaluasi, sertifikat | `pkl_evaluations`, `certificates` (token publik QR) |
| `PAYRUN`, slip | `payroll_runs`, payroll items, `payslips` (snapshot immutable sejak Review) |
| template upload | `document_templates` (storage privat, SEC-002) |
| `S.settings` | settings per tenant |
| audit (Pengaturan › Audit) | `audit_logs` |

## 4. Event

Semua event yang sudah disimulasikan di prototype (`hr.js` mencatatnya ke audit/notifikasi):

| Event | Produsen → konsumen |
|---|---|
| `attendance.recorded` | HR → Rekap, payroll |
| `daily_log.submitted` | HR → PM (tautan task/commit) |
| `night_claim.approved` | HR → payroll Draft |
| `employee.created`, `employee.updated`, `employee.hired` | HR → PM (feed karyawan), Finance |
| `employee.availability.changed` (`leave_hours_week`) | HR → PM (kapasitas, cuti) |
| `time_log.approved` | PM → HR (jam approved, payroll freelancer) |
| `payroll.draft.created`, (Review oleh HR) | HR → Finance |
| `payroll.approved`, `payroll.paid` | Finance → HR |
| `applicant.created`, `applicant.stage_changed`, `interview.scheduled` | Rekrutmen |
| `pkl.logbook.submitted`, `pkl.logbook.reviewed` | PKL ↔ pembimbing |
| `document_template.uploaded` | Dokumen → audit |
| `integration.retry` | Panel integrasi → audit |

Kontrak payload: `HR_PRD.md` §20. Webhook signed, idempotent berdasarkan ID sumber (`time_log_id`, `payroll_run_id`), dapat di-replay.

## 5. Endpoint

Daftar utama: `HR_PRD.md` §18. Endpoint yang **belum** tercantum di §18 tetapi dibutuhkan oleh fitur HR-100:

```text
GET/POST /api/v1/hr/leave-requests            # Cuti & Izin (filter employee_id, status, periode)
POST     /api/v1/hr/leave-requests/{id}/approve|reject
GET      /api/v1/hr/leave-balances?employee_id=
GET/POST /api/v1/hr/pkl/placements/{id}/logbooks
POST     /api/v1/hr/pkl/logbooks/{id}/approve|request-revision
GET/POST /api/v1/hr/document-templates        # upload multipart → storage privat + virus scan
PATCH    /api/v1/hr/document-templates/{id}/activate
DELETE   /api/v1/hr/document-templates/{id}
POST     /api/v1/hr/documents/render          # kontrak render PDF (HR_PRD §17.1, B-03)
GET      /api/v1/hr/notifications             # notification center (per user, read/unread)
PATCH    /api/v1/hr/notifications/{id}/read
GET      /api/v1/hr/employees/{employeeId}/360 # agregat presensi, cuti, proyek PM, payroll, dokumen
POST     /api/v1/integrations/pm/time-logs    # webhook PM → HR time_log.approved
POST     /api/v1/integrations/finance/payroll-status  # webhook Finance → HR approved/paid
```

## 6. Bridge prototype → integrasi nyata

| Kunci localStorage (prototype) | Penulis → pembaca | Pengganti produksi |
|---|---|---|
| `asta.hr.employee.feed` | HR → PM (`MP/vanilla/src/data/mockData.js`) | event `employee.*` / `GET /employees` |
| `asta.hr.leave.feed` | HR → PM | event `employee.availability.changed` |
| `asta.pm.timelog.feed` | PM (`MP/vanilla/src/state/store.js`) → HR | webhook `time_log.approved` |
| `asta.hr.payroll.sync` | HR ⇄ Finance (`finance/finance.js`) | `submit-finance` + webhook status Finance |
| `asta.hr.templates.v1` | HR | `document_templates` + object storage |
| `asta.hr.demo.v1` | HR (state demo) | database |

## 7. Definition of Done (final)

**Prototype HR-100 — selesai bila:**

- [x] 22 route × 6 role: 0 error, akses sesuai matrix (§2), tidak ada link menu ke halaman yang ditolak.
- [x] Tidak ada `pageerror` / console error di smoke, matrix, baseline.
- [x] Responsive 390 / 768 / 1440 / 1500 tanpa overflow; WCAG AA kontras; keyboard & ARIA lulus.
- [x] Angka konsisten: headcount, kuota PKL, total payroll = slip = bridge Finance, badge = antrean yang bisa diputuskan.
- [x] Lintas modul: satu identitas per `employee_id`, satu master time log (PM), status payroll dua arah.
- [x] Semua aksi eksternal berlabel Simulasi (SEC-004 sisi prototype).
- [x] Dokumentasi: checklist HR-100, worklog, repair checklist, PRD, handoff ini.
- [x] Demo diterima user (2026-12-04).

**Backend HR — selesai bila** (`HR_PRD.md` §25): semua route di §2 punya endpoint produksi; RBAC server-side; audit & idempotency; dokumen privat; payroll snapshot immutable; bridge PM/Finance dua arah dengan retry; migrasi seed dengan `source=prototype_seed`; acceptance test §23 lulus; screenshot baseline tetap setara.

## 8. Masih terbuka

| ID | Hal | Status |
|---|---|---|
| SEC-001 / B-02 | Authorization & auth server-side | `[!]` backend |
| SEC-002 / B-05 | Validasi upload, storage privat, virus scan | `[!]` backend |
| SEC-003 | Enkripsi & audit data sensitif (KTP/NPWP, koordinat, gaji) | `[!]` backend |
| SEC-004 | Integrasi nyata per tombol (prototype sudah berlabel Simulasi) | `[~]` |
| B-03 | Render PDF latar template | `[!]` backend |
| B-04 | Engine pajak/BPJS (prototype placeholder configurable) | `[!]` keputusan + backend |
| B-06 | Bridge di `MP/vanilla` (feed karyawan & time log) | `[x]` disetujui user 2026-12-04 |
| B-07 | Radius kartu HR disamakan dengan MP (16) | `[x]` 2026-12-04 |
