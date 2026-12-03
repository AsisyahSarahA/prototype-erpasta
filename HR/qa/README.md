# HR-100 QA scripts

Tes Playwright (Node, CommonJS) yang dipakai untuk gate HR-100 Fase 5. Tidak ada dependensi yang di-commit; pakai Playwright yang sudah terpasang.

```bash
# dari root repo
export PW="<folder node_modules/playwright>" EXE="<path chrome.exe Playwright>"
node HR/qa/smoke.cjs                 # 22 route x 6 role, pageerror
node HR/qa/matrix-route-role.cjs     # 5.1 OK/denied/error + jangkauan menu (tabel ke $SP/matrix51.md)
node HR/qa/a11y-contrast-focus.cjs   # 4.6 kontras AA + gaya fokus
node HR/qa/a11y-keyboard-aria.cjs    # 5.4 tab order, focus trap, Kanban/tabel, ARIA
node HR/qa/baseline-screenshots.cjs  # 5.7 baseline -> HR/baseline/hr-100 (jam dibekukan 2026-12-03 09:00 WIB)
# lintas modul butuh origin http yang sama agar localStorage berbagi:
python -m http.server 8765 --bind 127.0.0.1 &   # lalu
node HR/qa/cross-module.cjs          # 5.5 HR <-> PM <-> Finance
```

Hasil yang diharapkan (baseline 2026-12-03): smoke 132 kunjungan tanpa error; matrix 64 OK / 68 denied / 0 error; a11y 0 gagal; keyboard 5/5 PASS; cross-module 7/7 PASS; baseline 31 gambar tanpa pageerror/console error.
