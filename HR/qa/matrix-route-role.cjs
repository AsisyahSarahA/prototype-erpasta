// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
const { chromium } = require(process.env.PW); const fs = require('fs');
const HR = ROOT + '/HR/hr.html';
const routes = 'beranda presensi dailylog cuti workload rekap karyawan lowongan pipeline pengajuan kalender peserta logbook evaluasi evaluasi_saya sertifikat payroll payslip dokumen laporan pengaturan profil'.split(' ');
const roles = ['hr', 'manager', 'employee', 'pkl', 'pembimbing', 'finance'];
const setRole = (p, r) => p.evaluate(r => { const s = document.querySelector('#roleSelect'); s.value = r; s.dispatchEvent(new Event('change', { bubbles: true })); }, r);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.EXE }); const M = {}, nav = {}, notes = [];
  for (const role of roles) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); let errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await p.goto(HR); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300); await setRole(p, role); await p.waitForTimeout(200);
    // jangkauan navigasi (tanpa command palette): subnav terlihat + menu Lainnya + link sidebar HR yang terlihat + link di halaman beranda
    await p.goto(HR + '#beranda'); await p.waitForTimeout(250);
    const reach = new Set(await p.evaluate(() => [...document.querySelectorAll('#hrSubnav a[href^="#"], #sidebar-container a.nav-sub-btn[data-module="hr"]')].filter(a => a.offsetParent !== null || a.closest('#hrSubnav')).map(a => (a.getAttribute('href') || '').split('#')[1]).filter(Boolean)));
    if (await p.$('#subnavMore')) { await p.click('#subnavMore'); await p.waitForTimeout(250); (await p.$$eval('#drawerBody a[href^="#"]', a => a.map(x => x.getAttribute('href').slice(1)))).forEach(x => reach.add(x)); await p.keyboard.press('Escape'); }
    nav[role] = reach; M[role] = {};
    for (const r of routes) {
      errs = []; await p.goto(HR + '#' + r); await p.waitForTimeout(180);
      const st = await p.evaluate(() => ({ t: document.querySelector('#pageTitle').textContent, len: document.querySelector('#view').innerText.trim().length, hash: location.hash.slice(1) }));
      const allowed = await p.evaluate(r => { try { return null; } catch (e) { return null; } }, r);
      let res = errs.length ? 'ERROR' : st.t === 'Akses dibatasi' ? 'DENIED' : st.len < 20 ? 'EMPTY' : 'OK';
      if (errs.length) notes.push(`${role}/${r}: ${errs[0]}`);
      M[role][r] = res;
    }
    await p.close();
  }
  // tabel markdown
  const sym = { OK: '✅ OK', DENIED: '🔒 denied', ERROR: '❌ error', EMPTY: '⚠️ kosong' };
  let md = '| Route | ' + roles.map(r => ({ hr: 'HR', manager: 'Manager', employee: 'Employee', pkl: 'PKL', pembimbing: 'Pembimbing', finance: 'Finance' })[r]).join(' | ') + ' |\n|---|' + roles.map(() => '---').join('|') + '|\n';
  for (const r of routes) md += `| \`${r}\` | ` + roles.map(role => sym[M[role][r]] + (M[role][r] === 'OK' && !nav[role].has(r) ? ' ⚑' : '')).join(' | ') + ' |\n';
  fs.writeFileSync(process.env.SP + '/matrix51.md', md);
  console.log(md);
  const unreach = []; roles.forEach(role => routes.forEach(r => { if (M[role][r] === 'OK' && !nav[role].has(r)) unreach.push(role + '/' + r); }));
  const tot = {}; roles.forEach(role => routes.forEach(r => tot[M[role][r]] = (tot[M[role][r]] || 0) + 1));
  console.log('TOTAL', JSON.stringify(tot)); console.log('OK tapi tidak ada di nav (hanya via URL/command palette):', unreach.length ? unreach : 'none'); const leak = []; roles.forEach(role => nav[role].forEach(r => { if (M[role][r] === 'DENIED') leak.push(role + '/' + r); })); console.log('Link nav ke halaman ditolak:', leak.length ? leak : 'none'); console.log('notes', notes);
  await b.close();
})();
