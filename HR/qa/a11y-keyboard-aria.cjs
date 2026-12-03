// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
const { chromium } = require(process.env.PW);
const HR = ROOT + '/HR/hr.html';
const routes = 'beranda presensi dailylog cuti workload rekap karyawan lowongan pipeline pengajuan kalender peserta logbook evaluasi sertifikat payroll payslip dokumen laporan pengaturan profil'.split(' ');
const R = []; const ok = (n, c, d) => R.push(`${c ? 'PASS' : 'FAIL'} ${n} — ${d}`);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.EXE }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(HR); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
  // 1 Tab order: tidak ada tabindex positif; urutan fokus mengikuti DOM; semua yang terfokus terlihat
  const tabIssues = []; let posTab = 0;
  for (const r of ['beranda', 'karyawan', 'cuti', 'pengaturan']) {
    await p.goto(HR + '#' + r); await p.waitForTimeout(250); await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
    posTab += await p.$$eval('[tabindex]', a => a.filter(x => +x.getAttribute('tabindex') > 0).length);
    await p.keyboard.press('Tab');
    const first = await p.evaluate(() => document.activeElement.className);
    if (r === 'beranda' && !/skip-link/.test(first)) tabIssues.push('Tab pertama bukan skip link: ' + first);
    let prev = null;
    for (let i = 0; i < 45; i++) {
      if (await p.evaluate(() => document.activeElement === document.body)) break; // akhir dokumen
      const info = await p.evaluate(() => { const e = document.activeElement; const rc = e.getBoundingClientRect(); window.__cur = e; return { tag: e.tagName + '.' + String(e.className).split(' ')[0], vis: !!(rc.width || rc.height) && getComputedStyle(e).visibility !== 'hidden' }; });
      if (!info.vis && !/skip-link/.test(info.tag)) tabIssues.push(`${r}: fokus ke elemen tak terlihat ${info.tag}`);
      const same = await p.evaluate(() => window.__prev === window.__cur);
      if (prev && !same) { const order = await p.evaluate(() => { const a = window.__prev, c = window.__cur; return !a || !!(a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); }); if (!order) tabIssues.push(`${r}: urutan mundur ${prev} → ${info.tag}`); }
      await p.evaluate(() => { window.__prev = document.activeElement; }); prev = info.tag;
      await p.keyboard.press('Tab');
    }
  }
  ok('Tab order logis', !tabIssues.length && !posTab, tabIssues.length ? tabIssues.slice(0, 5).join(' | ') : `4 halaman × 45 Tab: mulai dari skip link, mengikuti urutan DOM, semua terlihat; tabindex positif ${posTab}`);
  // 2 Focus trap drawer & modal + kembali ke pemicu
  await p.goto(HR + '#karyawan'); await p.waitForTimeout(250);
  await p.focus('#view tbody tr[data-id]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  let inside = true; for (let i = 0; i < 40; i++) { await p.keyboard.press(i % 3 ? 'Tab' : 'Shift+Tab'); if (!(await p.evaluate(() => !!document.activeElement.closest('#drawer')))) { inside = false; break; } }
  await p.keyboard.press('Escape'); await p.waitForTimeout(350);
  const backRow = await p.evaluate(() => document.activeElement.matches('#view tbody tr[data-id]'));
  ok('Drawer: focus trap + Escape kembali ke baris', inside && backRow, `fokus tetap di drawer selama 40 Tab/Shift+Tab: ${inside}; kembali ke baris tabel: ${backRow}`);
  await p.focus('#pageActions .btn-primary'); await p.keyboard.press('Enter'); await p.waitForTimeout(350);
  const firstIn = await p.evaluate(() => !!document.activeElement.closest('.modal'));
  inside = true; for (let i = 0; i < 40; i++) { await p.keyboard.press(i % 4 ? 'Tab' : 'Shift+Tab'); if (!(await p.evaluate(() => !!document.activeElement.closest('.modal')))) { inside = false; break; } }
  const modalAria = await p.evaluate(() => { const w = document.querySelector('#modalWrap'), m = w.querySelector('[role="dialog"]') || w; return [m.getAttribute('role'), m.getAttribute('aria-modal'), !!(m.getAttribute('aria-labelledby') || m.getAttribute('aria-label'))].join(','); });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const backBtn = await p.evaluate(() => document.activeElement.matches('#pageActions .btn-primary'));
  ok('Modal: fokus awal, trap, Escape kembali ke tombol', firstIn && inside && backBtn && /dialog,true,true/.test(modalAria), `fokus awal di modal ${firstIn}; trap ${inside}; kembali ke tombol ${backBtn}; role/aria-modal/label ${modalAria}`);
  // 3 Kanban & tabel keyboard
  await p.goto(HR + '#pipeline'); await p.waitForTimeout(300);
  const card = await p.$('.board .kcard[tabindex="0"]');
  const before = await card.evaluate(c => c.closest('.col').querySelector('.col-h').innerText.split('\n')[0]); const name = await card.evaluate(c => c.querySelector('.t')?.innerText || c.innerText.split('\n')[0]);
  await card.focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400);
  const after = await p.evaluate(n => { const c = [...document.querySelectorAll('.board .kcard')].find(k => k.innerText.includes(n)); return c && c.closest('.col').querySelector('.col-h').innerText.split('\n')[0]; }, name);
  const focusKept = await p.evaluate(n => document.activeElement.closest?.('.kcard')?.innerText.includes(n) || false, name);
  await p.goto(HR + '#karyawan'); await p.waitForTimeout(250); await p.focus('#view tbody tr[data-id]'); await p.keyboard.press(' '); await p.waitForTimeout(350);
  const sp = await p.evaluate(() => document.querySelector('#drawer').classList.contains('open')); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.focus('#view .tbl th.sortable'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const sortKb = await p.evaluate(() => /▲|▼/.test(document.querySelector('#view .tbl thead').innerText));
  const thFocusable = await p.$$eval('#view .tbl th.sortable', a => a.every(t => t.tabIndex >= 0 || t.querySelector('button')));
  ok('Kanban & tabel keyboard', before !== after && focusKept && sp && sortKb && thFocusable, `kartu "${name}" ${before} → ${after} dengan →, fokus tetap di kartu ${focusKept}; baris tabel Spasi membuka drawer ${sp}; header sortable bisa difokus ${thFocusable} & diurutkan via Enter ${sortKb}`);
  // 4 ARIA tabs / expanded / selected di semua route
  const aria = [];
  for (const r of routes) {
    await p.goto(HR + '#' + r); await p.waitForTimeout(150);
    const res = await p.evaluate(() => {
      const out = [];
      document.querySelectorAll('#main .tabs, #drawer .tabs').forEach(t => { if (t.getAttribute('role') !== 'tablist') out.push('`.tabs` tanpa role=tablist: ' + (t.id || t.className)); });
      document.querySelectorAll('#main [role="tablist"]').forEach(tl => {
        const tabs = [...tl.querySelectorAll('[role="tab"]')]; const btns = [...tl.querySelectorAll('button')];
        if (tabs.length !== btns.length) out.push(`${tl.id}: ${btns.length - tabs.length} tombol tanpa role=tab`);
        const sel = tabs.filter(x => x.getAttribute('aria-selected') === 'true');
        if (sel.length !== 1) out.push(`${tl.id}: aria-selected=true ${sel.length}`);
        tabs.forEach(x => { if ((x.getAttribute('aria-selected') === 'true') !== x.classList.contains('on')) out.push(`${tl.id}: aria-selected ≠ .on (${x.innerText.trim().slice(0, 12)})`); if (x.getAttribute('aria-selected') !== 'true' && x.tabIndex !== -1) out.push(`${tl.id}: tab tak aktif masih di urutan Tab (${x.innerText.trim().slice(0, 12)})`); });
      });
      return out;
    });
    res.forEach(x => aria.push(r + ': ' + x));
    const tl = await p.$('#main [role="tablist"]');
    const id0 = tl && await tl.evaluate(t => t.id);
    if (tl && await p.$(`#${id0} [role="tab"][aria-selected="true"]`)) {
      const id = id0;
      await p.focus(`#${id} [role="tab"][aria-selected="true"]`); const a = await p.evaluate(() => document.activeElement.innerText.trim()); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
      const bIn = await p.evaluate(id => { const e = document.activeElement; return e.closest('#' + id) && e.getAttribute('role') === 'tab' ? e.innerText.trim() : null; }, id);
      if (!bIn || bIn === a) aria.push(`${r}: panah → di #${id} tidak memindahkan fokus tab (${a} → ${bIn})`);
    }
  }
  const mm = await (async () => { const m = await b.newPage({ viewport: { width: 390, height: 844 } }); await m.goto(HR + '#beranda'); await m.waitForTimeout(300); const a = await m.getAttribute('#mobileMenu', 'aria-expanded'); await m.click('#mobileMenu'); await m.waitForTimeout(250); const c = await m.getAttribute('#mobileMenu', 'aria-expanded'); await m.close(); return [a, c]; })();
  if (mm[0] !== 'false' || mm[1] !== 'true') aria.push(`#mobileMenu aria-expanded ${mm.join(' → ')}`);
  await p.goto(HR + '#beranda'); await p.waitForTimeout(200);
  if (await p.$('#subnavMore')) { await p.click('#subnavMore'); await p.waitForTimeout(250); const o = await p.getAttribute('#subnavMore', 'aria-expanded'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); const c = await p.getAttribute('#subnavMore', 'aria-expanded'); if (o !== 'true' || c !== 'false') aria.push(`#subnavMore aria-expanded ${o} → ${c}`); }
  const cur = await p.$$eval('#hrSubnav [aria-current="page"]', a => a.length);
  if (cur !== 1) aria.push(`subnav aria-current=page ${cur}`);
  ok('ARIA tabs/expanded/selected', !aria.length, aria.length ? aria.slice(0, 12).join(' | ') + (aria.length > 12 ? ` (+${aria.length - 12})` : '') : `21 route: semua .tabs = tablist, tepat 1 aria-selected, sinkron dengan .on, panah → berpindah tab; hamburger & Lainnya aria-expanded ${mm.join('→')}/true→false; aria-current 1`);
  console.log(R.join('\n')); console.log('errors', errs); await b.close();
})();
