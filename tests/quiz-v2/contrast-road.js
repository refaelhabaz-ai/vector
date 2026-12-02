#!/usr/bin/env node
/* Contrast of the WHOLE road page (the mission card closed and open, the skipped list open, the grade lab dialog, the map, the bottom section with its rows open, the nav chip; the footer excluded) against WCAG AA, measured as the browser draws it (see contrast-lib.js).
   Samples: grade 12 with grades and without, "more" closed and open, at 390 and 1280.   Run: node tests/quiz-v2/contrast-road.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path'), lib = require('./contrast-lib.js');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
(async () => {
  const b = await chromium.launch();
  for (const [name, P] of [['grades 92 / 640', { prof: { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' }, sc: { b: 92, p: 640 } }], ['no grades', { prof: { bag: 'full', psy: 'plan', heb: 'he', reg: 'c', stage: 'g12' }, sc: null }]])
    for (const w of [390, 1280]) for (const more of ['closed', 'open', 'skipped', 'lab', 'beyond', 'meanwhile', 'calm', 'finished', 'waiting', 'answer-open', 'waiting-list', 'not-this-time']) {
      const cx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 }), p = await cx.newPage();
      await p.addInitScript(([P]) => { try { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(P.prof)); if (P.sc) localStorage.setItem('kivun3.scores', JSON.stringify(P.sc)); } catch (e) {} }, [P]);
      await p.goto(URL); await p.waitForTimeout(600);
      await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1200);
      await p.evaluate(() => { const e = document.querySelector('[data-ppick]'); if (e) e.click(); }); await p.waitForTimeout(1500);
      await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(700);
      if (more === 'open') await p.click('#mzCard [data-kmzopen]');
      if (more === 'skipped') { await p.click('#mzCard [data-kmzskip]'); await p.click('#mzCard [data-kmzskip]'); await p.click('#mzSk'); }
      if (more === 'meanwhile' || more === 'calm' || more === 'finished') await p.evaluate(m => {
        for (let i = 0; i < 90; i++) { const pl = plan(), pk = mzPick(pl, mtModel(pl)); if (m === 'finished') break; if (!pk.t || (m === 'meanwhile' && pk.why === 'mw')) break; mzComplete(pk.t.id); }
        if (m === 'finished') { const P = pth(); plan().tasks.forEach(t => { P.md[t.id] = todayISO(); }); pthSave(); PLC = null; }
        KP.mzUndo = null; mzRefresh(); document.querySelectorAll('.burst,.rw-pop').forEach(e => e.remove()); }, more); /* the confetti of the completions is not part of the screen */
      if (more === 'waiting' || more === 'answer-open' || more === 'waiting-list' || more === 'not-this-time') await p.evaluate(m => {
        for (let i = 0; i < 90; i++) { const pl = plan(), pk = mzPick(pl, mtModel(pl)); if (!pk.t || pk.t.wt || pk.t.mw) break; mzComplete(pk.t.id); }
        if (m === 'waiting-list') mzAnswer('wl'); if (m === 'not-this-time') mzAnswer('no'); if (m === 'answer-open') { KP.mzOpen = 'wt:answer'; }
        KP.mzUndo = null; mzRefresh(); document.querySelectorAll('.burst,.rw-pop').forEach(e => e.remove()); }, more);
      if (more === 'lab') await p.evaluate(() => vxLab(true));
      if (more === 'beyond') await p.evaluate(() => { const d = document.getElementById('mzAccBey'); if (d) d.open = true; });
      await p.waitForTimeout(400);
      await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}.vb,.vb-tip,.a11y-fab,.to-top,#toast{display:none!important}' });
      const H = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: w, height: Math.min(14000, H) }); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
      const data = await p.evaluate(lib.PAGE_COLLECT);
      /* only what this screen is made of: the Now block, the horizon, the "more" bar (the summary), the stage axis and the chip in the nav (the older cards inside "more" are not part of this check) */
      const boxes = await p.evaluate(() => [...document.querySelectorAll('.mz-now,.mz-map,.mz-bot,.nstg')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
      const inside = r => boxes.some(q => r.x >= q.x - 2 && r.y >= q.y - 2 && r.x + r.w <= q.x + q.w + 2 && r.y + r.h <= q.y + q.h + 2);
      if (more === 'lab') { data.texts = data.texts.filter(t => t.dlg); data.comps = data.comps.filter(c => c.dlg); }
      if (!true) { data.texts = data.texts.filter(t => inside(t.rects[0])); data.comps = data.comps.filter(c => c.rect && inside(c.rect)); }
      await p.addStyleTag({ content: lib.AUDIT_CSS });
      const img = lib.decodePng(await p.screenshot({ type: 'png' }));
      const V = lib.judge(img, data, { screen: 'road', w, state: more, group: '-', point: '-' }).filter(v => v.type !== 'covered-by-fixed' && !(true && v.where === 'site chrome' && /foot|credit|fine/.test(v.el)));
      if (true) V.forEach(v => console.log('     ', name, w, more, v.type, v.el, JSON.stringify(v.text), v.ratio, v.fg, v.bg));
      ok(data.texts.length >= 8, `${name} @${w}: measured ${data.texts.length} texts and ${data.comps.length} controls in ${boxes.length} areas`);
      ok(V.length === 0, `${name} @${w} ${more}: ${V.length} AA violations on the page` + (V.length ? ' ' + JSON.stringify(V.slice(0, 4).map(v => [v.type, v.el, v.text, v.ratio, v.fg, v.bg])) : ''));
      await cx.close();
    }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
