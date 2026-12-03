// HR-100 QA — dijalankan dari root repo: lihat HR/qa/README.md (env PW = folder paket playwright, EXE = chrome.exe).
const path = require('path'), ROOT = 'file:///' + path.resolve(__dirname, '../..').replace(/\\/g, '/');
process.env.SP = process.env.SP || require('os').tmpdir();
const { chromium } = require(process.env.PW);
const HR = ROOT + '/HR/hr.html';
const routes = 'beranda presensi dailylog cuti workload rekap karyawan lowongan pipeline pengajuan kalender peserta logbook evaluasi evaluasi_saya sertifikat payroll payslip dokumen laporan pengaturan profil'.split(' ');
const setRole = (p, r) => p.evaluate(r => { const s = document.querySelector('#roleSelect'); s.value = r; s.dispatchEvent(new Event('change', { bubbles: true })); }, r);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.EXE }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(HR); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  const fails = new Map(), nofocus = new Map();
  for (const role of ['hr', 'pkl']) { await setRole(p, role); await p.waitForTimeout(200);
  for (const r of routes) { await p.goto(HR + '#' + r); await p.waitForTimeout(150);
    const res = await p.evaluate(() => {
      const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
      const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const bgOf = el => { let layers = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; if (/gradient/.test(cs.backgroundImage)) { const m = cs.backgroundImage.match(/rgba?\([^)]+\)/g); if (m) { layers.push(parse(m[0])); break; } }
          const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } } let out = [255, 255, 255];
        for (const l of layers.reverse()) out = out.map((v, i) => l[i] * l[3] + v * (1 - l[3])); return out; };
      const fails = [];
      const sidebar = document.querySelector('#sidebar-container');
      document.querySelectorAll('#main *').forEach(el => {
        if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .99 || !el.getClientRects().length) return;
        if (el.closest('[disabled],.paper,.dt-thumb,.map,.qr,[aria-hidden="true"]')) return;
        const fg = parse(cs.color); const bg = bgOf(el); if (!fg || !bg) return;
        const f = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
        const L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
        const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (bold && size >= 18.66);
        if (ratio < (large ? 3 : 4.5)) fails.push(`${(el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName)} "${el.textContent.trim().slice(0, 24)}" ${ratio.toFixed(2)} ${cs.color}/${bg.map(Math.round)}`);
      });
      const nf = []; document.querySelectorAll('#main a[href],#main button,#main input,#main select,#main textarea,#main [tabindex="0"]').forEach(el => {
        if (!el.getClientRects().length || el.disabled) return; el.focus({ focusVisible: true }); if (document.activeElement !== el) return;
        const cs = getComputedStyle(el); const ok = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
        if (!ok) nf.push(el.tagName + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : '') + (el.type ? '[' + el.type + ']' : '')); });
      return { fails, nf };
    });
    res.fails.forEach(f => { const k = f.replace(/"[^"]*"/, '""'); fails.set(k, (fails.get(k) || []).concat(r)); });
    res.nf.forEach(k => nofocus.set(k, (nofocus.get(k) || 0) + 1)); } }
  console.log('CONTRAST FAILS', fails.size); [...fails].slice(0, 40).forEach(([k, v]) => console.log(' ', k, '←', [...new Set(v)].slice(0, 3).join(',')));
  console.log('NO FOCUS STYLE', nofocus.size); [...nofocus].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log(' ', v, k));
  console.log('errors', errs); await b.close();
})();
