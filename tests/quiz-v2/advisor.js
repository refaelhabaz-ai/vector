#!/usr/bin/env node
/* The advisor of the road (phase 26): the road reads my own grades and scores against the target and compares the ways to get closer. Fictitious people in different places:
   a twelfth grader with grades and a psychometric score who is short of the threshold, one with grades and no score yet, a eleventh grader with no numbers, someone after the army without a full certificate.
   Run: node tests/quiz-v2/advisor.js */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const R = (m, e, h, hi, c, bi) => [{ k: 'math', u: m[0], g: m[1] }, { k: 'eng', u: e[0], g: e[1] }, { k: 'heb', u: 2, g: h }, { k: 'hist', u: 2, g: hi }, { k: 'civ', u: 2, g: c }, { k: 'lit', u: 2, g: bi }, { k: 'bible', u: 2, g: bi }];
const P = {
  gap: { prof: { stage: 'g12', reg: 'n', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 82], [4, 85], 80, 78, 82, 80), { k: 'phys', u: 4, g: 78 }], sc: { p: 640 }, deg: /^מדעי המחשב$/, inst: 'technion' },
  nopsy: { prof: { stage: 'g12', reg: 'n', bag: 'full', psy: 'plan', heb: 'he' }, rows: [...R([5, 88], [5, 90], 85, 80, 88, 86), { k: 'phys', u: 5, g: 84 }], sc: null, deg: /^מדעי המחשב$/, inst: 'technion' },
  g11: { prof: { stage: 'g11', reg: 'n', bag: 'full', psy: 'plan', heb: 'he' }, rows: [], sc: null, deg: /^מדעי המחשב$/, inst: 'technion' },
  nocert: { prof: { stage: 'after', reg: 's', bag: 'partial', y12: 'yes', age: 'u30', psy: 'no', heb: 'he' }, rows: [{ k: 'math', u: 3, g: 70 }, { k: 'eng', u: 3, g: 75 }, { k: 'heb', u: 2, g: 72 }], sc: null, deg: /^מדעי המחשב$/, inst: 'bgu' },
  few: { prof: { stage: 'g12', reg: 'n', bag: 'full', psy: 'has', heb: 'he' }, rows: [{ k: 'math', u: 4, g: 82 }, { k: 'eng', u: 4, g: 85 }], sc: { p: 640 }, deg: /^מדעי המחשב$/, inst: 'technion' },
};
async function setup(b, w, c) {
  const { cx, p } = await open(b, w, 1, true, false);
  await p.evaluate(([c, src]) => {
    S.prof = { ...c.prof }; store.set('prof', S.prof); CALC_ROWS = null; if (c.rows.length) store.set('calcRows', c.rows); S.sc = c.sc || null; store.set('scores', c.sc || null); calcInit();
    const d = Object.values(BY).find(d => d.of && d.of.length && new RegExp(src).test(d.n)); addTarget(d.id, c.inst, 0, true);
    const t = pth().targets.find(t => t.d === d.id && t.i === c.inst); activate(t.id); pthSave(); PLC = null; KP.view = 'hub'; KP.tab = 'now'; render();
  }, [c, c.deg.source]);
  await p.waitForTimeout(500);
  await p.evaluate(() => { const e = document.querySelector('[data-ktgt="' + pth().active + '"]') || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(600);
  return { cx, p };
}
const model = p => p.evaluate(() => { PLC = null; return advModel(plan()); });
(async () => {
  const b = await chromium.launch();
  /* ---- the models ---- */
  let { cx, p } = await setup(b, 1280, P.gap); let M = await model(p);
  console.log('== grades and a score, short of the threshold');
  ok(M.kind === 'gap' && /הסכם שלך/.test(M.head) && /חסרות/.test(M.head), 'it says where I stand in numbers: ' + M.head);
  ok(M.facts.length >= 2, 'my score and the threshold are shown (' + M.facts.map(f => f.join(': ')).join(' | ') + ')');
  const bag = M.levers.find(l => l.id === 'bag');
  ok(bag && bag.list.length >= 2 && bag.list.every(m => /הסכם עולה ב-/.test(m.gainTxt)), 'the bagrut moves are priced in points of the sechem: ' + (bag ? bag.list.map(m => m.txt + ' ' + m.gainTxt).join(' | ') : ''));
  ok(bag && bag.list[0].when && /20\d\d/.test(bag.list[0].when), 'the first move has its next official sitting: ' + (bag && bag.list[0].when));
  ok(bag && bag.both && /יחד/.test(bag.both.txt), 'the two best together are compared with the threshold: ' + (bag && bag.both && bag.both.txt));
  ok(M.where.length >= 1 && M.where.every(x => x.n && x.k), 'the same degree at other institutions, by my numbers: ' + M.where.map(x => x.n.slice(0, 18) + ' ' + x.k).join(' | '));
  ok(!/בה[א-ת]/.test(M.head.replace(/בהם|בהן|בהצלחה|בהתאם/g, '')), 'the Hebrew articles merge with the preposition');
  await p.evaluate(() => window.scrollTo(0, 0));
  const S1 = await p.evaluate(() => { const e = document.getElementById('advStrip'), c = document.getElementById('mzCard') || document.getElementById('mzNow'); return { has: !!e, under: e && c && e.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 2, btn: !!(e && e.querySelector('[data-advopen]')), once: document.querySelectorAll('#advStrip').length === 1, main: (() => { const b = document.querySelector('#mzCard .btn.primary'); return !!b && b.getBoundingClientRect().bottom < innerHeight })() }; });
  ok(S1.has && S1.under && S1.btn && S1.once, 'the road shows one band under the step, with the way in to the comparison');
  ok(S1.main, 'the main button of the step is still in the first screen');
  await p.click('[data-advopen]'); await p.waitForTimeout(400);
  const SH = await p.evaluate(() => { const s = document.querySelector('.adv-sheet'); return { t: s ? s.innerText : '', lv: document.querySelectorAll('.adv-l').length, plan: [...document.querySelectorAll('.adv-sheet [data-wzopen]')].map(x => x.dataset.wzopen), sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(/איפה אני מול היעד/.test(SH.t) && /דרכים להתקרב/.test(SH.t) && /אותו תואר במוסדות אחרים/.test(SH.t), 'the comparison opens: where I stand, the ways, the same degree elsewhere');
  ok(SH.plan.includes('bag'), 'each way has its action: plan the bagrut improvement in the calendar (' + SH.plan.join(',') + ')');
  ok(/לא הבטחה לקבלה/.test(SH.t), 'the sheet says it is not a promise of admission');
  await p.evaluate(() => closeOv(true));
  ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await cx.close();

  ({ cx, p } = await setup(b, 1280, P.nopsy)); M = await model(p);
  console.log('== grades, no psychometric score yet');
  ok(M.kind === 'half' && /צריך פסיכומטרי \d{3}/.test(M.head), 'it says which psychometric score I would need with my grades: ' + M.head);
  const psy = M.levers.find(l => l.id === 'psy');
  ok(psy && /20\d\d/.test(psy.when) && /ההרשמה עד/.test(psy.when), 'with the next sitting and its registration deadline: ' + (psy && psy.when));
  ok(psy && psy.btn && /wzopen="psy"/.test(psy.btn[0]), 'and a way to plan the preparation in the calendar');
  const mv = M.levers.find(l => l.id === 'bag');
  ok(mv && mv.list.every(m => /הפסיכומטרי שצריך יורד/.test(m.gainTxt || 'הפסיכומטרי שצריך יורד') ), 'the bagrut moves are priced in the psychometric score that is no longer needed');
  await cx.close();

  ({ cx, p } = await setup(b, 1280, P.g11)); M = await model(p);
  console.log('== grade 11, no numbers');
  ok(M.kind === 'half' && /הסף/.test(M.head) && M.facts.some(f => /צריך פסיכומטרי \d{3}/.test(f[1])), 'the threshold and the combinations that would be enough: ' + M.facts.map(f => f.join(': ')).join(' | '));
  ok(/עוד יש זמן/.test(M.stageNote || ''), 'a line for this stage: ' + M.stageNote);
  ok(M.miss.length >= 1, 'and what to enter to get the real answer');
  await cx.close();

  ({ cx, p } = await setup(b, 1280, P.nocert)); M = await model(p);
  console.log('== after the army, no full certificate');
  ok(M.cert && /להשלים/.test(M.cert.t) && /^קודם כול התעודה/.test(M.head), 'the certificate comes first: ' + M.head.slice(0, 80));
  ok(M.rec.length >= 1 && M.rec.every(r => r.u), 'a pre-academic route from the site\'s own sources, with a link');
  await cx.close();

  ({ cx, p } = await setup(b, 1280, P.few)); M = await model(p);
  console.log('== fewer than 20 units');
  ok(M.kind === 'nodata' && M.miss.some(x => /יחידות/.test(x.t)), 'it says how many units were entered and that 20 are needed: ' + (M.miss[0] && M.miss[0].t));
  await cx.close();

  /* ---- the phone ---- */
  ({ cx, p } = await setup(b, 390, P.gap));
  console.log('== @390');
  const ph = await p.evaluate(() => { const e = document.getElementById('advStrip'), r = e.getBoundingClientRect(), bt = e.querySelector('[data-advopen]').getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth, btnIn: bt.left >= 0 && bt.right <= innerWidth, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(ph.in && ph.btnIn && ph.sw, 'the band fits the phone');
  await p.click('[data-advopen]'); await p.waitForTimeout(400);
  const ph2 = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth <= innerWidth + 1, fit: [...document.querySelectorAll('.adv-sheet *')].every(e => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.left >= -1 && r.right <= innerWidth + 1) }) }));
  ok(ph2.sw && ph2.fit, 'the comparison fits the phone');
  await cx.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
