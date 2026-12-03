// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
const { chromium } = require(process.env.PW);
const HR = ROOT + '/HR/hr.html';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.EXE }); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(p.url().split('#')[1] + ': ' + e.message));
  await p.goto(HR); await p.evaluate(() => localStorage.clear()); await p.reload();
  const routes = ['beranda', 'presensi', 'dailylog', 'cuti', 'workload', 'rekap', 'karyawan', 'lowongan', 'pipeline', 'pengajuan', 'kalender', 'peserta', 'logbook', 'evaluasi', 'evaluasi_saya', 'sertifikat', 'payroll', 'payslip', 'laporan', 'dokumen', 'pengaturan', 'profil'];
  let n = 0;
  for (const r of ['hr', 'manager', 'employee', 'finance', 'pembimbing', 'pkl']) {
    await p.evaluate(r => { const s = document.querySelector('#roleSelect'); s.value = r; s.dispatchEvent(new Event('change', { bubbles: true })); }, r);
    for (const rt of routes) { await p.goto(HR + '#' + rt); await p.waitForTimeout(120); n++; }
  }
  console.log('visited', n, 'errors', errs); await b.close();
})();
