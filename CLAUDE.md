# CLAUDE.md â€” prototype-erpasta (Astacode ERP)

## Project
Prototype ERP multi-modul (CRM, Finance, HR, Marketing, MP, Project). Frontend statis di root; modul di subfolder (`HR/`, `finance/`, `crm/`, `MP/`, ...). Modul yang sedang dikerjakan user: **HR** (`HR/`).

Sumber kebenaran: `MASTER_PRD.md`, `MASTER_PROMPT_ERP.md`, `HR_PRD.md`, `HR/HR_REPAIR_CHECKLIST.md`, `HR/HR_PROTOTYPE_100_CHECKLIST.md`, `PM.md`, `PRD_Finance.md`.

## Collaboration: OpenCode â†” Claude Code
Dua agent (OpenCode dan Claude Code) mengerjakan repo yang sama. Agar pekerjaan sinkron:

1. **Awal sesi**: baca `HR/HR_WORKLOG.md` (log berbagi) + `HR/HR_REPAIR_CHECKLIST.md` + `git status`/`git log -5`. Jangan mulai dari nol.
2. **Sebelum edit**: cek `git status`. Jika ada perubahan belum commit dari agent lain, baca dulu; jangan timpa.
3. **Setelah perubahan bermakna**: append entri ke `HR/HR_WORKLOG.md` (tanggal, agent, task, file berubah, next step, blocker). Format template ada di file.
4. **Git**: kerja di branch `dev-azi` (atau feature branch `dev-hr-*`), commit kecil, message jelas. Push setelah selesai task.
5. **Rate limit handoff**: jika Claude Code limit, user beralih ke OpenCode (atau sebaliknya). Agent penerima membaca worklog + `git diff`/log terakhir untuk melanjutkan. Jangan ulang audit.
6. **Batas modul**: HR = sumber data karyawan; PM = sumber timer task; Finance = pemilik finalisasi payroll. Hormati kontrak data di checklist Â§Bâ€“D.

## HR key files
- `HR/hr.html`, `HR/hr.css`, `HR/hr.js` â€” prototype HR.
- `HR/HR_REPAIR_CHECKLIST.md` â€” status & log.
- `HR/HR_PROTOTYPE_100_CHECKLIST.md` â€” checklist eksekusi HR-100 (baca sebelum mulai kerja).
- `HR/HR_WORKLOG.md` â€” log berbagi (baca/update tiap sesi).
- `HR_PRD.md` (root) â€” detail HR + blueprint backend.
- `HR/prototype-erpasta.code-workspace`.

## Validasi
- `node --check HR/hr.js` (dan finance.js bila relevan).
- Buka `hr.html#<route>` di browser, pastikan tidak ada `pageerror`.
- `git diff --check`.

## Catatan
- Prototype statis; item `[!]` di checklist membutuhkan backend/keputusan, jangan ditandai selesai hanya karena simulasi.

