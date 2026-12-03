// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
// HR-100 5.5 cross-module: HR, PM (MP/vanilla), Finance dimuat dari origin yang sama (http) agar localStorage berbagi.
const { chromium } = require(process.env.PW);
const O = 'http://127.0.0.1:8765', HR = O + '/HR/hr.html', MP = O + '/MP/vanilla/index.html', FIN = O + '/finance/index.html';
const R = []; const ok = (n, c, d) => R.push(`${c ? 'PASS' : 'FAIL'} ${n} — ${d}`);
const num = s => +String(s).replace(/[^\d]/g, '');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.EXE }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const errs = []; const watch = (pg, tag) => { pg.on('pageerror', e => errs.push(tag + ': ' + e.message)); };
  const hr = await ctx.newPage(); watch(hr, 'HR');
  await hr.goto(HR); await hr.evaluate(() => { localStorage.clear(); localStorage.setItem('asta_auth_user', JSON.stringify({ email: 'qa@example.com', name: 'qa', role: 'Executive / Super Admin', avatar: 'QA' })); }); await hr.reload(); await hr.waitForTimeout(500);
  const ls = (pg, k) => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const thpHR = async () => { await hr.goto(HR + '#payroll'); await hr.waitForTimeout(350); return num(await hr.evaluate(() => [...document.querySelectorAll('.stat')].find(s => /Take-home/.test(s.innerText)).querySelector('.v').textContent)); };
  const integ = async key => { await hr.goto(HR + '#pengaturan'); await hr.waitForTimeout(250); await hr.click('#setTabs [data-t="integrasi"]'); await hr.waitForTimeout(250); return hr.evaluate(k => { const c = [...document.querySelectorAll('#setBody .integ-row, #setBody [data-integ]')].find(x => x.innerText.includes(k)); return c ? c.innerText.replace(/\s+/g, ' ') : document.querySelector('#setBody').innerText.replace(/\s+/g, ' ').slice(0, 400); }, key); };
  const thp0 = await thpHR();
  const pmTime0 = await integ('Time log');

  // 1 HR → PM: feed karyawan, cuti
  const empFeed = await ls(hr, 'asta.hr.employee.feed'); const leaveFeed = await ls(hr, 'asta.hr.leave.feed');
  const pm = await ctx.newPage(); watch(pm, 'PM'); await pm.goto(MP); await pm.waitForTimeout(1500);
  const mem = await pm.evaluate(async () => { const { store } = await import('/MP/vanilla/src/state/store.js'); return store.state.teamMembers.map(m => ({ id: m.id, emp: m.employeeId, name: m.name, pmName: m.pmName, hr: m.hrStatus, leave: m.onLeave, lh: m.leaveHoursThisWeek, hrLeaves: m.hrLeaves })); });
  const byEmp = Object.fromEntries(empFeed.employees.map(e => [e.employee_id, e]));
  const nameConf = mem.filter(m => byEmp[m.emp] && byEmp[m.emp].nama !== m.name);
  const bodyHasHR = await pm.evaluate(n => document.body.innerText.includes(n), mem.find(m => m.hr === 'synced')?.name || '???');
  ok('HR → PM: feed karyawan dipakai PM (identitas tunggal)', !nameConf.length && mem.some(m => m.hr === 'synced'), `${empFeed.employees.length} karyawan di feed; anggota PM: ${mem.map(m => `${m.emp}=${m.name}${m.pmName ? ` (dulu ${m.pmName})` : ''}`).join(', ')}; nama HR tampil di UI PM ${bodyHasHR}; konflik nama ${nameConf.length}`);
  const leaveMem = mem.filter(m => m.hrLeaves && m.hrLeaves.length);
  ok('HR → PM: cuti disetujui mengurangi kapasitas PM', leaveFeed.length > 0 && leaveMem.length > 0 && leaveMem.every(m => leaveFeed.some(l => l.employee_id === m.emp)), `feed cuti ${leaveFeed.length} entri; anggota PM dengan cuti HR: ${leaveMem.map(m => `${m.emp} ${m.name} onLeave=${m.leave} jamCuti=${m.lh}`).join(', ') || '-'}`);

  // 2 PM → HR: time log (feed), task/commit
  const tlFeed = await ls(pm, 'asta.pm.timelog.feed');
  await hr.reload(); await hr.waitForTimeout(400);
  const pmTime1 = await integ('Time log');
  const thp1 = await thpHR();
  await hr.goto(HR + '#karyawan'); await hr.waitForTimeout(250);
  await hr.evaluate(() => [...document.querySelectorAll('#view tbody tr[data-id]')].find(t => /Dewi/.test(t.innerText))?.click()); await hr.waitForTimeout(350);
  await hr.click('#empTabs [data-t="proyek"]'); await hr.waitForTimeout(250);
  const dewiProj = (await hr.innerText('#empPanel')).replace(/\s+/g, ' ').slice(0, 160);
  await hr.keyboard.press('Escape');
  await hr.goto(HR + '#dailylog'); await hr.waitForTimeout(300);
  const dl = (await hr.innerText('#view')).replace(/\s+/g, ' ');
  const tlIds = (tlFeed?.time_logs || []).map(t => t.time_log_id);
  ok('PM → HR: time log dari feed PM, Daily Log tertaut', !!tlFeed && /feed PM/.test(pmTime1) && /Tersinkron|success|Sukses/i.test(pmTime1) && /7[.,]5/.test(dewiProj), `feed PM ${tlIds.length} log (${tlIds.join(', ')}); status HR sebelum PM dibuka: "${pmTime0.slice(0, 110)}"; sesudah: "${pmTime1.slice(0, 110)}"; Dewi tab Proyek/PM: "${dewiProj}"; Daily Log menampilkan task/commit ${/ASTA-212/.test(dl) && /github/i.test(dl)}`);
  ok('Payroll tidak berubah karena penyelarasan seed', thp0 === thp1, `THP sebelum ${thp0}, sesudah feed PM ${thp1}`);
  // PM menambah & approve log freelancer → HR payroll Draft & bridge Finance ikut berubah (live, event storage)
  const added = await pm.evaluate(async () => { const { store } = await import('/MP/vanilla/src/state/store.js');
    const logs = [{ timeLogId: 'TL-QA-55', employeeId: 'EMP-007', userId: null, projectId: 'PRJ-MOB-01', taskId: 'TASK-MOB-API', hours: 8, workDate: '2026-12-03', approvalStatus: 'approved', source: 'pm_timer' }, ...store.state.timeLogs];
    store.setState({ timeLogs: logs }); return JSON.parse(localStorage.getItem('asta.pm.timelog.feed')).time_logs.length; });
  await hr.goto(HR + '#payroll'); await hr.waitForTimeout(600);
  const thp2 = num(await hr.evaluate(() => [...document.querySelectorAll('.stat')].find(s => /Take-home/.test(s.innerText)).querySelector('.v').textContent));
  const bridge2 = await ls(hr, 'asta.hr.payroll.sync');
  const hana = await hr.evaluate(() => [...document.querySelectorAll('#view .tbl tbody tr[data-id]')].find(t => /Hana/.test(t.innerText))?.innerText.replace(/\s+/g, ' '));
  ok('PM → HR → Finance: jam approved baru mengalir ke payroll Draft', thp2 > thp1 && bridge2 && num(bridge2.total_net ?? bridge2.totals?.net ?? 0) === thp2, `PM feed kini ${added} log; THP ${thp1} → ${thp2}; bridge Finance ${bridge2 && (bridge2.total_net ?? JSON.stringify(bridge2.totals))}; baris Hana: ${hana && hana.slice(0, 90)}`);
  await pm.evaluate(async () => { const { store } = await import('/MP/vanilla/src/state/store.js'); store.setState({ timeLogs: store.state.timeLogs.filter(l => l.timeLogId !== 'TL-QA-55') }); });
  await hr.waitForTimeout(300); const thp3 = await thpHR();
  ok('PM → HR: log dihapus di PM → payroll kembali', thp3 === thp1, `THP ${thp3}`);

  // 3 HR → Finance → HR: Review, Approved, Paid
  await hr.goto(HR + '#payroll'); await hr.waitForTimeout(300);
  await hr.click('#payNext'); await hr.waitForTimeout(300);
  const b1 = await ls(hr, 'asta.hr.payroll.sync');
  const fin = await ctx.newPage(); watch(fin, 'Finance'); await fin.goto(FIN + '#payroll'); await fin.waitForTimeout(1200);
  const finView = await fin.evaluate(() => (document.querySelector('#hrPayrollBridge') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 220));
  const a1 = await fin.evaluate(() => typeof window.approveHrPayroll === 'function' && (window.approveHrPayroll(), true)); await hr.waitForTimeout(500);
  const hrAfterA = await hr.evaluate(() => document.querySelector('#payTabs [aria-selected="true"]')?.innerText.replace(/\s+/g, ' '));
  const a2 = await fin.evaluate(() => typeof window.payHrPayroll === 'function' && (window.payHrPayroll(), true)); await hr.waitForTimeout(500);
  const hrAfterP = await hr.evaluate(() => document.querySelector('#payTabs [aria-selected="true"]')?.innerText.replace(/\s+/g, ' '));
  const b2 = await ls(fin, 'asta.hr.payroll.sync');
  ok('HR → Finance → HR: status payroll', /^review$/i.test(b1?.status) && /review/i.test(finView) && /APPROVED/i.test(hrAfterA) && /^paid$/i.test(b2?.status) && /PAID/i.test(hrAfterP) && num(b2?.total_net ?? 0) === thp1, `HR kirim → bridge ${b1?.status}; Finance melihat: "${finView.slice(0, 120)}"; tombol Approve ${a1} → HR tab "${hrAfterA}"; tombol Paid ${a2} → HR tab "${hrAfterP}"; bridge akhir ${b2?.status}, total ${b2?.total_net}`);

  // 4 Tidak ada data ganda yang bertentangan
  await hr.reload(); await hr.waitForTimeout(400);
  const hrLogs = await hr.evaluate(() => JSON.parse(localStorage.getItem('asta.pm.timelog.feed')).time_logs.map(t => t.time_log_id).sort().join(','));
  const pmLogs = await pm.evaluate(async () => { const { store } = await import('/MP/vanilla/src/state/store.js'); return store.state.timeLogs.map(t => t.timeLogId).sort().join(','); });
  const mem2 = await (async () => { await pm.reload(); await pm.waitForTimeout(1200); return pm.evaluate(async () => { const { store } = await import('/MP/vanilla/src/state/store.js'); return store.state.teamMembers.map(m => [m.employeeId, m.name]); }); })();
  const emp2 = await ls(hr, 'asta.hr.employee.feed'); const conf = mem2.filter(([e, n]) => { const h = emp2.employees.find(x => x.employee_id === e); return h && h.nama !== n; });
  const finTot = await ls(hr, 'asta.hr.payroll.sync');
  ok('Tidak ada data ganda yang bertentangan', hrLogs === pmLogs && !conf.length && num(finTot?.total_net ?? 0) === thp1, `time log PM = yang dibaca HR (${pmLogs.split(',').length} id); nama EMP sama di HR & PM (konflik ${conf.length}); total payroll HR = bridge Finance (${finTot?.total_net})`);
  console.log(R.join('\n')); console.log('errors', errs); await b.close();
})();
