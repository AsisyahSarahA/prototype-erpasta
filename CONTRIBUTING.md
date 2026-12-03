# Panduan Kerja Tim — prototype-erpasta (Astacode ERP)

Tujuan: semua modul (CRM, Finance, HR, Marketing, PM/MP, Project) tetap sinkron di `main` tanpa bentrok.

## 1. Kepemilikan folder

| Modul | Folder utama | Catatan |
|---|---|---|
| HR | `HR/`, `HR_PRD.md` | Sumber data karyawan (`employee_id`) |
| PM / MP | `MP/` | Sumber task & time log |
| Finance | `finance/`, `PRD_Finance.md` | Finalisasi payroll, jurnal |
| CRM | `crm/`, `PRD_CRM.md` | |
| Marketing | `marketing/` | |
| Project | `project/` | |

Ubah folder modul lain **hanya** bila perlu untuk kontrak data antarmodul, dan sebutkan di deskripsi PR agar pemilik modul bisa meninjau.

## 2. File bersama (rawan bentrok)

`sidebar.js`, `sidebar.html`, `sidebar.css`, `index.html`, `auth.js`, `package.json`, `MASTER_PRD.md`, `MASTER_PROMPT_ERP.md`, `.gitattributes`.

- Ubah seminimal mungkin, dalam commit/PR terpisah dari pekerjaan modul.
- Kabari tim sebelum mengubahnya.
- Jangan memformat ulang seluruh file (indentasi, urutan, akhir baris): itu membuat bentrok di semua branch lain.

## 3. Alur branch

```bash
# mulai kerja (setiap hari / sebelum task baru)
git checkout dev-<nama>
git fetch origin
git merge origin/main          # ambil perubahan terbaru tim; selesaikan bentrok di branch sendiri

# selesai task kecil
git add <file yang memang diubah>   # hindari "git add ." tanpa cek git status
git commit -m "feat(<modul>): ..."
git push origin dev-<nama>
# lalu buka Pull Request dev-<nama> → main di GitHub
```

Aturan:
1. **Jangan commit langsung ke `main`.** Semua lewat Pull Request.
2. **PR kecil dan sering** (idealnya ≤ 1–2 hari kerja). Branch yang tertinggal puluhan commit dari `main` hampir pasti bentrok.
3. Setelah PR di-merge, mulai lagi dari `main` terbaru: `git fetch origin && git merge origin/main`.
4. Sebelum PR: buka halaman modul di browser dan pastikan tidak ada error di console. Untuk HR: `node --check HR/hr.js` dan skrip di `HR/qa/`.

## 4. Akhir baris (CRLF/LF)

Repo memakai **LF** dan dikunci oleh `.gitattributes`. Di Windows boleh tetap `core.autocrlf=true`; Git yang mengonversi. Jangan menonaktifkan `.gitattributes`.

Jika `git status` tiba-tiba menunjukkan puluhan file berubah padahal Anda tidak mengubahnya, kemungkinan besar itu hanya akhir baris. Cek dengan:

```bash
git diff --ignore-cr-at-eol --stat     # kosong = hanya beda akhir baris
git add --renormalize .                # samakan ke LF sebelum commit
```

## 5. Kontrak data antarmodul

Bridge prototype memakai `localStorage` (lihat `HR/HR_BACKEND_HANDOFF.md` §6). Kunci yang dipakai:

| Kunci | Penulis → pembaca |
|---|---|
| `asta.hr.employee.feed` | HR → PM |
| `asta.hr.leave.feed` | HR → PM |
| `asta.pm.timelog.feed` | PM → HR |
| `asta.hr.payroll.sync` | HR ⇄ Finance |

Mengubah bentuk data di kunci ini = mengubah kontrak: perbarui PRD modul terkait dan beri tahu pemilik modul pembaca.

## 6. Agent AI (Claude Code / OpenCode)

Ikuti `CLAUDE.md` / `AGENTS.md`: baca worklog modul dan `git status` di awal sesi, jangan menimpa perubahan agent lain yang belum di-commit, catat perubahan di worklog.
