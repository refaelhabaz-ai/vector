#!/usr/bin/env node
/* Phase 1 of the road page: stages instead of percent, future stages hidden, closed programs hidden, goal cards with the gap and the nearest date, a map tab without the repeated content.
   Samples: a 12th grader with grades (92 / 640), a 10th grader with no grades, someone after service with no certificate; at 390 and 1280.   Run: node tests/quiz-v2/path1.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const PROFILES = {
  'grade 12, grades 92 / 640': { prof: { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' }, sc: { b: 92, p: 640 }, vis: 2, first: 'g12' },
  'grade 10, no grades': { prof: { bag: 'full', psy: 'no', heb: 'he', reg: 'c', stage: 'g10' }, sc: null, vis: 2, first: 'g10' },
  'after service, no certificate': { prof: { bag: 'none', psy: 'no', heb: 'he', reg: 'c', stage: 'after' }, sc: null, vis: 2, first: 'prep' },
};
(async () => {
  const b = await chromium.launch();
  for (const [name, P] of Object.entries(PROFILES)) for (const w of [390, 1280]) {
    console.log(`== ${name} @${w}`);
    const cx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } }), p = await cx.newPage();
    p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([P]) => { try { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(P.prof)); if (P.sc) localStorage.setItem('kivun3.scores', JSON.stringify(P.sc)); } catch (e) {} }, [P]);
    await p.goto(URL); await p.waitForTimeout(600);
    await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1200);
    await p.evaluate(() => { const e = document.querySelector('[data-ppick]'); if (e) e.click(); }); await p.waitForTimeout(1500);
    const road = await p.evaluate(() => { const pl = plan(), z = [...document.querySelectorAll('.st-z b')].map(x => x.textContent), here = ((document.querySelector('.mz-here') || {}).innerText || '') + ' ' + ((document.querySelector('.mz-m h3') || {}).innerText || '');
      return { n: pl.zones.length, ids: pl.zones.map(x => x.id), vis: z, here: here.replace(/\s+/g, ' '), pct: /\d+% מהדרך/.test(document.body.innerText), go: z.some(t => /הלימודים מתחילים/.test(t)), cur: pl.cur }; });
    ok(road.cur === P.first && road.vis.length === Math.min(2, road.n) && !road.go, `the road page shows the current stage and the next one only (${road.vis.join(' | ')}); of ${road.n} stages`);
    ok(new RegExp(`שלב 1 מתוך ${road.n}`).test(road.here) && road.here.replace(/\s+/g, ' ').length > 20 && !road.pct, `"stage 1 of ${road.n}" and the mission (the next step), no percent anywhere: ${road.here}`);
    /* after an answer to my application, "studies begin" opens */
    await p.evaluate(() => { setMark('answer', true); render(); }); await p.waitForTimeout(500);
    const open = await p.evaluate(() => ({ ans: answered(plan()), vis: visZones(plan(), 'reg').map(z => z.id), go: visZones(plan(), 'go').map(z => z.id) }));
    ok(open.ans && open.vis.includes('go'), `after the answer, "studies begin" is the stage after registration (${open.vis.join(',')})`);
    await p.evaluate(() => { setMark('answer', false); render(); }); await p.waitForTimeout(300);
    /* the map tab: the map and the step beside it, and nothing that the road page already has */
    await p.evaluate(() => gotoTab('map')); await p.waitForTimeout(800);
    const map = await p.evaluate(() => ({ dup: document.querySelectorAll('#kpBeyond,#kpWhy,.vx-feats,.vx-notes').length, map: !!document.querySelector('#kpJ .jn-w,.vx-mapcard'), pct: /\d+% מהדרך/.test(document.body.innerText) }));
    ok(map.map && map.dup === 0 && !map.pct, 'the map tab has the map and no repeated content (no tools row, no "broaden horizons", no "why")');
    /* the goal card */
    await p.evaluate(() => { KP.view = 'hub'; render(); }); await p.waitForTimeout(800);
    const card = await p.evaluate(() => { const c = document.querySelector('.kp-hc'); return c ? { ring: !!c.querySelector('.kp-ring,.kp-lane'), txt: c.innerText.replace(/\s+/g, ' '), btn: c.querySelector('.kp-hcm').getAttribute('aria-label') } : null; });
    ok(card && !card.ring && /שלב \d מתוך \d/.test(card.txt) && !/\d+%/.test(card.txt), `the goal card has no ring and no percent: ${card && card.txt.slice(0, 120)}`);
    ok(card && /הצעד הבא|הדרך הושלמה/.test(card.txt) && /(הסף|סף|דרכי קבלה|תנאי קבלה|ציונים|פער)/.test(card.txt), 'the goal card says where I stand against the threshold (or that there is no numeric threshold) and the next step');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
    ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
