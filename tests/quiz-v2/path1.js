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
    const road = await p.evaluate(() => { const pl = plan(), z = [...document.querySelectorAll('.mz-s b')].map(x => x.textContent.trim()), st = [...document.querySelectorAll('.mz-s')].map(x => x.className.split(' ')[1]);
      return { n: pl.zones.length, vis: z, st, nstg: [...document.querySelectorAll('.nstg')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).join('|'), pct: /\d+% מהדרך/.test(document.body.innerText), title: (document.querySelector('#mzCard .mz-t') || {}).textContent || '', cur: pl.cur }; });
    ok(road.vis.length === road.n && road.st.filter(x => x === 'cur').length === 1, `the map shows every stage of the road (${road.n}): ${road.vis.join(' > ')}`);
    ok(/שלב 1\/\d/.test(road.nstg) && road.title.length > 3 && !road.pct, `"stage 1 of ${road.n}" in the nav, the mission in the card, no percent anywhere: ${road.nstg} / ${road.title}`);
    /* a mission of the "studies begin" stage waits for an answer to my application */
    await p.evaluate(() => { setMark('answer', true); render(); }); await p.waitForTimeout(500);
    const open = await p.evaluate(() => ({ ans: answered(plan()), vis: visZones(plan(), 'reg').map(z => z.id), go: visZones(plan(), 'go').map(z => z.id) }));
    ok(open.ans && open.vis.includes('go'), `after the answer, "studies begin" follows registration (${open.vis.join(',')})`);
    await p.evaluate(() => { setMark('answer', false); render(); }); await p.waitForTimeout(300);
    /* the old map tab leads to the one map on the main screen */
    await p.evaluate(() => gotoTab('map')); await p.waitForTimeout(600);
    const map = await p.evaluate(() => ({ tab: KP.tab, n: document.querySelectorAll('.mz-s').length, dup: document.querySelectorAll('.vx-feats,#kpWhy,.vx-notes').length, pct: /\d+% מהדרך/.test(document.body.innerText) }));
    ok(map.tab === 'now' && map.n === road.n && map.dup === 0 && !map.pct, 'the map tab leads to the main screen, whose map is the only map (nothing repeated)');
    /* the goal card */
    await p.evaluate(() => { KP.view = 'hub'; render(); }); await p.waitForTimeout(800);
    const card = await p.evaluate(() => { const c = document.querySelector('.hb-row'); return c ? { ring: !!c.querySelector('.kp-ring,.kp-lane'), txt: c.innerText.replace(/\s+/g, ' '), btn: c.querySelector('.hb-open').getAttribute('aria-label') } : null; });
    /* phase 3h: the home shows only where I am (one stage chip) and the one line of what is next; the numbers and thresholds live inside the path */
    ok(card && !card.ring && !/\d+%/.test(card.txt), `the path row on the home has no ring and no percent: ${card && card.txt.slice(0, 120)}`);
    ok(card && /(כיתה|שירות|הכנה|הרשמה|הלימודים)/.test(card.txt) && card.txt.split(' ').length > 6 && /^להמשיך במסלול/.test(card.btn), 'the path row says the stage and the next mission (or what we wait for), and opens the path');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
    ok(errs.length === 0, 'no page errors ' + (errs[0] || ''));
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
