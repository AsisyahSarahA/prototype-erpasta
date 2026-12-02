# HR Baseline Routes — Fase 0.8

- **Tanggal baseline:** 2026-12-03
- **Demo date:** 3 Desember 2026
- **Tujuan:** menyimpan daftar route dan screenshot sebelum Fase 1, agar perubahan bisa dibandingkan.
- **Status:** baseline awal; screenshot disimpan di folder kerja (tidak di-commit).

## Daftar route

| # | Route | Halaman | Akses default HR | Catatan |
|---:|---|---|:-:|---|
| 1 | `#beranda` | Beranda | Ya | Dashboard, KPI, pengumuman |
| 2 | `#presensi` | Presensi Saya | Ya | Clock, mode onsite/WFH, validasi |
| 3 | `#dailylog` | Daily Log | Ya | Form progres harian |
| 4 | `#workload` | Workload Malam | Ya | Klaim malam + approval |
| 5 | `#rekap` | Rekap Tim | Ya | Tabel kehadiran tim |
| 6 | `#karyawan` | Data Karyawan | Ya | Tabel + drawer karyawan |
| 7 | `#lowongan` | Lowongan | Ya | Daftar lowongan |
| 8 | `#pipeline` | Pipeline Pelamar | Ya | Kanban rekrutmen |
| 9 | `#pengajuan` | Pengajuan PKL | Ya | Antrean pengajuan |
| 10 | `#kalender` | Kalender Kuota | Ya | Kuota PKL per hari |
| 11 | `#peserta` | Peserta Aktif | Ya | Peserta PKL aktif |
| 12 | `#evaluasi` | Evaluasi PKL | Ya | Antrean evaluasi |
| 13 | `#evaluasi_saya` | Evaluasi Saya | Tidak | Khusus PKL; baseline tetap diambil |
| 14 | `#sertifikat` | Sertifikat PKL | Ya | Generator + riwayat |
| 15 | `#payroll` | Payroll Engine | Ya | Run payroll + slip |
| 16 | `#payslip` | Slip Gaji Saya | Tidak | Khusus karyawan/finance; baseline tetap diambil |
| 17 | `#dokumen` | Dokumen & Template | Ya | Editor template |
| 18 | `#laporan` | Laporan | Ya | Metrik HR |
| 19 | `#pengaturan` | Pengaturan | Ya | Lokasi, PKL, role, integrasi |
| 20 | `#profil` | Profil Pengguna | Ya | Profil + consent |

## Screenshot

- **Folder:** `%TEMP%\oc-shots\hr-baseline\`
- **Desktop:** `desktop-<route>.png` — 1500×1000
- **Mobile:** `mobile-<route>.png` — 390×844
- **Catatan:** route yang dibatasi role tetap di-screenshot; hasilnya menjadi baseline untuk kondisi "Akses dibatasi".

## Cara mengambil ulang

```powershell
# dari root project, dengan static server di 127.0.0.1:5500
python -m http.server 5500 --bind 127.0.0.1
```

Lalu buka `HR/hr.html#<route>` di browser, atau gunakan Chrome headless:

```powershell
chrome --headless=new --window-size=1500,1000 --screenshot=desktop-beranda.png "http://127.0.0.1:5500/HR/hr.html#beranda"
```
