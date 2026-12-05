#!/usr/bin/env node
/* Phase 27: every step is a guide: why it matters for me, what to do in order, what applies to my situation, what to watch, how I know I am done and what is next.
   For four fictitious people, every step of every stage opens a guide without holes (no "undefined", no empty numbers, no doubled prepositions), the important steps use my own numbers,
   a number the site could not confirm is never printed, and finishing a step says what the next one is for.   Run: node tests/quiz-v2/guide.js */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const R = (m, e, h, hi, c, bi) => [{ k: 'math', u: m[0], g: m[1] }, { k: 'eng', u: e[0], g: e[1] }, { k: 'heb', u: 2, g: h }, { k: 'hist', u: 2, g: hi }, { k: 'civ', u: 2, g: c }, { k: 'lit', u: 2, g: bi }, { k: 'bible', u: 2, g: bi }];
const P = {
  gap: { prof: { stage: 'g12', reg: 'n', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 82], [4, 85], 80, 78, 82, 80), { k: 'phys', u: 4, g: 78 }], sc: { p: 640 }, inst: 'technion' },
  nopsy: { prof: { stage: 'g12', reg: 'c', bag: 'full', psy: 'plan', heb: 'he' }, rows: [...R([5, 88], [5, 90], 85, 80, 88, 86), { k: 'phys', u: 5, g: 84 }], sc: null, inst: 'tau' },
  g11: { prof: { stage: 'g11', reg: 'j', bag: 'full', psy: 'plan', heb: 'he' }, rows: [], sc: null, inst: 'huji' },
  svc: { prof: { stage: 'svc', reg: 's', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 80], [4, 82], 78, 76, 80, 79), { k: 'phys', u: 4, g: 75 }], sc: { p: 600 }, inst: 'bgu' },
};
async function setup(b, w, c) {
  const { cx, p } = await open(b, w, 1, true, false);
  await p.evaluate(([c]) => {
    S.prof = { ...c.prof }; store.set('prof', S.prof); CALC_ROWS = null; if (c.rows.length) store.set('calcRows', c.rows); S.sc = c.sc || null; store.set('scores', c.sc || null); calcInit();
    const d = Object.values(BY).find(d => d.of && d.of.length && d.n === 'מדעי המחשב' && d.of.some(o => o.i === c.inst)); addTarget(d.id, c.inst, 0, true);
    const t = pth().targets.find(t => t.d === d.id && t.i === c.inst); activate(t.id); pthSave(); PLC = null; KP.view = 'hub'; KP.tab = 'now'; render();
  }, [c]);
  await p.waitForTimeout(500);
  await p.evaluate(() => { const e = document.querySelector('[data-ktgt="' + pth().active + '"]') || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(600);
  return { cx, p };
}
const BAD = /undefined|NaN|\[object|: \.|\(\)|בבטכניון|בהטכניון|בהאוניברסיטה|בהמכללה/;
(async () => {
  const b = await chromium.launch();
  for (const [name, c] of Object.entries(P)) {
    console.log('== ' + name);
    const { cx, p } = await setup(b, 1280, c);
    const R1 = await p.evaluate(() => { PLC = null; const pl = plan(); return pl.tasks.filter(t => !mzOff(t) && !t.dc).map(t => { const g = gdModel(pl, t); const h = guideHTML(pl, t); return { id: t.id, z: t.z, own: !!GUIDE[t.id], has: !!g, steps: g ? g.steps.length : 0, why: g ? g.why.length : 0, txt: h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ') }; }); });
    const own = R1.filter(x => x.own), none = R1.filter(x => !x.has);
    ok(R1.length > 10, 'the road has ' + R1.length + ' steps');
    ok(none.length <= 6, 'almost every step has a guide (' + none.length + ' without: ' + none.map(x => x.id).join(',') + ')');
    ok(own.every(x => x.steps >= 2 && x.why > 40), 'the steps with their own guide have a reason and at least two actions (' + own.map(x => x.id).join(',') + ')');
    const bad = R1.filter(x => BAD.test(x.txt));
    ok(!bad.length, 'no holes in any guide' + (bad.length ? ': ' + bad.map(x => x.id + ' [' + (x.txt.match(BAD) || [])[0] + ']').join(', ') : ''));
    const unconfirmed = await p.evaluate(() => { const pl = plan(), txt = pl.tasks.map(t => guideHTML(pl, t)).join(' '); const hid = FACTS.filter(f => f.hide && typeof f.v !== 'object').map(f => String(f.v)).filter(v => /\d{3}/.test(v)); return hid.filter(v => txt.includes(v)); });
    ok(!unconfirmed.length, 'a number the site could not confirm is not printed in any guide');
    /* the sheet and the open card show the guide */
    const id = own.find(x => x.id === 'know') ? 'know' : own[0].id;
    await p.evaluate(id => jmSheet(id), id); await p.waitForTimeout(300);
    const SH = await p.evaluate(() => { const s = document.querySelector('.jm-sheet'); return { gd: !!s.querySelector('.gd'), steps: s.querySelectorAll('.gd-st li').length, mine: !!s.querySelector('.gd-mine'), done: /איך אדע שסיימתי/.test(s.innerText), sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(SH.gd && SH.steps >= 2 && SH.done, 'the step sheet is a guide: ' + SH.steps + ' actions, "how do I know I am done"');
    await p.evaluate(() => closeOv(true));
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  /* the guides use my numbers */
  {
    const { cx, p } = await setup(b, 1280, P.gap);
    const T = await p.evaluate(() => { const pl = plan(), g = id => { const t = pl.tasks.find(x => x.id === id); return t ? guideHTML(pl, t).replace(/<[^>]*>/g, ' ') : ''; }; return { psy: g('psyRe') || g('prep') || g('psy'), bag: g('bagImp'), thr: g('thr'), know: g('know') }; });
    ok(/640/.test(T.psy) && /דצמבר|אפריל/.test(T.psy) && /ההרשמה עד/.test(T.psy), 'the psychometric guide has my score and the sittings with their deadlines');
    ok(/הסכם עולה ב-/.test(T.bag) && /20\d\d/.test(T.bag), 'the bagrut guide has the subjects that give the most and the next sittings');
    ok(/חסרות/.test(T.thr) && /השוואת דרכים/.test(T.thr), 'the threshold guide says how much is missing and opens the comparison');
    ok(/91/.test(T.know) && /בטכניון/.test(T.know), 'the "what is required" guide has the threshold of my institution');
    await cx.close();
  }
  /* finishing a step says what the next one is for */
  {
    const { cx, p } = await setup(b, 1280, P.gap);
    const t0 = await p.evaluate(() => { PLC = null; const pl = plan(); return mzPick(pl, mtModel(pl)).t; }).then(t => t && t.id);
    await p.evaluate(id => mzComplete(id), t0); await p.waitForTimeout(500);
    const W = await p.evaluate(() => { const w = document.querySelector('.mz-wrap'), c = document.getElementById('mzCard'); return { w: w ? w.innerText : '', card: !!c, title: c ? (c.querySelector('.mz-t') || {}).innerText : '' }; });
    ok(/סיימתי/.test(W.w) && W.w.length > 50, 'after a step the road says what was finished and what the next is for: ' + W.w.slice(0, 120));
    ok(W.card && W.title, 'and the next step is there');
    await p.evaluate(() => { const b = document.querySelector('[data-kmzopen]'); b && b.click(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.querySelector('.mz-wrap')), 'opening the next step clears the note');
    await cx.close();
  }
  /* the phone */
  {
    const { cx, p } = await setup(b, 390, P.gap);
    await p.evaluate(() => jmSheet('bagImp')); await p.waitForTimeout(300);
    const ph = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth <= innerWidth + 1, fit: [...document.querySelectorAll('.jm-sheet *')].every(e => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.left >= -1 && r.right <= innerWidth + 1); }) }));
    ok(ph.sw && ph.fit, '@390 a guide fits the phone');
    await cx.close();
  }
  console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
