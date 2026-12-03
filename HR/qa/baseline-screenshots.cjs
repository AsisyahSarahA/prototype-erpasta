// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
// HR-100 5.7 baseline screenshots (jam dibekukan) + pengumpulan pageerror/console error.
const { chromium } = require(process.env.PW);
const fs = require('fs');
const HR = ROOT + '/HR/hr.html';
const OUT = path.resolve(__dirname, '../baseline/hr-100');
const routes = 'beranda presensi dailylog cuti workload rekap karyawan lowongan pipeline pengajuan kalender peserta logbook evaluasi sertifikat payroll payslip dokumen laporan pengaturan profil'.split(' ');
const mobile = 'beranda presensi cuti karyawan pipeline kalender payroll laporan'.split(' ');
const setRole = (p, r) => p.evaluate(r => { const s = document.querySelector('#roleSelect'); s.value = r; s.dispatchEvent(new Event('change', { bubbles: true })); }, r);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.EXE });
  const errs = [], cons = [], shots = [];
  const shoot = async (vp, list, role, prefix, full) => {
    const p = await b.newPage({ viewport: vp, reducedMotion: 'reduce' });
    await p.clock.setFixedTime(new Date('2026-12-03T09:00:00+07:00'));
    p.on('pageerror', e => errs.push(`${prefix}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error') cons.push(`${prefix}: ${m.text()}`); });
    await p.goto(HR); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
    await setRole(p, role); await p.waitForTimeout(300);
    for (const r of list) {
      await p.goto(HR + '#' + r); await p.waitForTimeout(450);
      await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
      const f = `${OUT}/${prefix}-${r}.jpg`;
      await p.screenshot({ path: f, fullPage: full, type: 'jpeg', quality: 72 }); shots.push(f);
    }
    await p.close();
  };
  await shoot({ width: 1440, height: 900 }, routes, 'hr', 'desktop', true);
  await shoot({ width: 1440, height: 900 }, ['evaluasi_saya', 'logbook'], 'pkl', 'desktop-pkl', true);
  await shoot({ width: 390, height: 844 }, mobile, 'hr', 'mobile', false);
  const size = shots.reduce((a, f) => a + fs.statSync(f).size, 0);
  console.log('shots', shots.length, 'MB', (size / 1048576).toFixed(1));
  console.log('pageerror', errs); console.log('console.error', cons);
  await b.close();
})();
