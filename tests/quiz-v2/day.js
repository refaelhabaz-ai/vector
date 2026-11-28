#!/usr/bin/env node
/* The last question (the three work days): the card is the control.
   Data: choosing a card gives the same answer the old "that's me" button gave ({q:'DAY', picks:['DAY_pick'], occ, never:null}); going back marks the earlier choice again;
   an old saved state that holds a rejection ("no way") is still read, replayed and shown, even though the screen no longer produces one.
   Run: node tests/quiz-v2/day.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
async function toDay(b, w) {
  const cx = await b.newContext({ viewport: { width: w, height: w === 360 ? 640 : 900 } }), d = await cx.newPage();
  d.setDefaultTimeout(8000); d.errs = []; d.on('pageerror', e => d.errs.push(String(e)));
  await d.goto(URL); await d.evaluate(() => { localStorage.setItem('kivun3.jrn', JSON.stringify({ p: 1 })); });
  await d.goto(URL + '#dir'); await d.reload(); await d.waitForTimeout(600);
  await d.evaluate(() => {
    const st = VQE.init(vqEnv()), ans = [];
    for (let g = 0; g < 40; g++) { const nx = VQE.next(st); if (nx.done || nx.id === 'DAY') break; const Q = VQE.Q[nx.id]; const a = { q: nx.id, picks: Q.fmt === 'multi' ? Q.options.slice(0, Q.maxPick).map(o => o.id) : [Q.options[0].id] }; if (nx.w) a.w = nx.w; VQE.apply(st, a); ans.push(a); }
    VQU.answers = ans; vqSave(); VQU.preDone = ''; vqStep(); vqPaint();
  });
  for (let g = 0; g < 3 && (await d.evaluate(() => VQU.mode)) === 'trans'; g++) { await d.click('[data-vqcont]'); await d.waitForTimeout(200); }
  d.cx = cx; return d;
}
(async () => {
  const b = await chromium.launch();
  for (const w of [1280, 360]) {
    console.log('== @' + w);
    const d = await toDay(b, w);
    ok(await d.evaluate(() => VQU.mode) === 'day', 'the day screen opens');
    const cards = await d.evaluate(() => VQU.dayCards.map(c => c.occ));
    await d.click('.vq-day:nth-child(2)');
    await d.click('[data-vqnext]'); await d.waitForTimeout(500);
    const last = await d.evaluate(() => VQU.answers[VQU.answers.length - 1]);
    ok(last.q === 'DAY' && JSON.stringify(last.picks) === '["DAY_pick"]' && last.occ === cards[1] && last.never === null && JSON.stringify(last.cards) === JSON.stringify(cards),
      'the answer is exactly what the old "that\'s me" flow gave: ' + JSON.stringify({ q: last.q, picks: last.picks, occ: last.occ, never: last.never }));
    ok(await d.evaluate(() => VQU.mode) === 'res', 'the results open straight away');
    /* the same choices, the same results: the engine replays the answers to the same scores as applying them one by one */
    const same = await d.evaluate(() => { const env = vqEnv(), st = VQE.init(env); VQU.answers.forEach(a => VQE.apply(st, a)); const r = VQE.replay(VQU.answers, env); return JSON.stringify(VQE.rank(st.p).slice(0, 3)) === JSON.stringify(VQE.rank(r.p).slice(0, 3)); });
    ok(same, 'the results are those of the same answers replayed');
    /* back: the earlier choice is marked again */
    await d.evaluate(() => vqBack()); await d.waitForTimeout(600);
    ok(await d.evaluate(() => VQU.mode) === 'day', 'back returns to the day screen');
    ok(await d.evaluate((o) => { const c = [...document.querySelectorAll('.vq-day')]; return c.length === 3 && c[1].getAttribute('aria-checked') === 'true' && !document.querySelector('[data-vqnext]').disabled; }, cards[1]), 'the earlier choice is marked again and "to the results" is enabled');
    /* "I don't know" goes on without a card */
    await d.click('.vq-day:nth-child(2)'); /* clear it */
    ok(await d.evaluate(() => document.querySelector('[data-vqnext]').disabled), 'cleared: the button is disabled');
    await d.click('[data-vqskip]'); await d.waitForTimeout(500);
    ok(await d.evaluate(() => VQU.mode) === 'res', '"I don\'t know" goes to the results');
    ok(d.errs.length === 0, 'no page errors ' + (d.errs[0] || ''));
    await d.cx.close();
  }
  console.log('== an old saved state with a rejection');
  {
    const d = await toDay(b, 1280);
    const sc = await d.evaluate(() => {
      const cards = VQU.dayCards.map(c => c.occ), env = vqEnv();
      const base = VQU.answers.slice();
      const A = base.concat([{ q: 'DAY', picks: ['DAY_pick'], occ: cards[0], never: null, cards }]);
      const B = base.concat([{ q: 'DAY', picks: ['DAY_pick'], occ: cards[0], never: cards[2], cards }]);
      const ra = VQE.replay(A, env), rb = VQE.replay(B, env);
      return { thrown: false, differs: JSON.stringify(ra.p) !== JSON.stringify(rb.p) || (ra.bonus[cards[2]] || 0) !== (rb.bonus[cards[2]] || 0), B };
    });
    ok(sc.differs, 'the engine still reads an old rejection (it moves the score of the rejected profession)');
    /* saved, reloaded, shown */
    await d.evaluate((B) => { VQU.answers = B; VQU.done = Date.now(); vqSave(); }, sc.B);
    await d.reload(); await d.waitForTimeout(800);
    const res = await d.evaluate(() => { vqLoad(); const R = VQR.results(vqSt()); return { n: R.dirs.length, never: (VQU.answers[VQU.answers.length - 1] || {}).never }; });
    ok(res.n >= 1 && res.never, 'the saved state with a rejection loads and gives results (' + res.n + ' directions)');
    await d.evaluate(() => { VQU.mode = 'res'; vqPaint(); }); await d.waitForTimeout(500);
    ok(await d.evaluate(() => !!document.querySelector('.rs-hero,.dres-hero,.vq-dirs')), 'the results screen draws from it');
    /* going back from there: the DAY screen is drawn, the rejection is not shown anywhere */
    await d.evaluate(() => vqBack()); await d.waitForTimeout(600);
    ok(await d.evaluate(() => document.querySelectorAll('[data-vqnever],.vq-nv').length) === 0, 'no rejection control and no rejected card on the screen');
    ok(d.errs.length === 0, 'no page errors ' + (d.errs[0] || ''));
    await d.cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
