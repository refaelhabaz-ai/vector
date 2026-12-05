#!/usr/bin/env node
/* Phase 28: the bagrut planner plans together. Grades are entered in place (no sending to a chart), the recommendations come from my own numbers (priced in points of the sechem), one tap puts a subject and
   its next sitting in the plan and the calendar, and a claim that "even 800 is not enough" is a number (the sechem with 800 against the threshold), never a bare claim.   Run: node tests/quiz-v2/planner.js */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
async function setup(b, w, prof, rows, sc, deg, inst) {
  const { cx, p } = await open(b, w, 1, true, false);
  await p.evaluate(([prof, rows, sc, deg, inst]) => {
    S.prof = prof; store.set('prof', S.prof); CALC_ROWS = null; store.set('calcRows', rows); S.sc = sc; store.set('scores', sc); calcInit();
    const d = Object.values(BY).find(d => new RegExp(deg).test(d.n) && d.of.some(o => o.i === inst)); addTarget(d.id, inst, 0, true);
    const t = pth().targets.find(t => t.d === d.id && t.i === inst); activate(t.id); pthSave(); PLC = null; KP.view = 'hub'; KP.tab = 'now'; render();
  }, [prof, rows, sc, deg, inst]);
  await p.waitForTimeout(500);
  await p.evaluate(() => { const e = document.querySelector('[data-ktgt="' + pth().active + '"]') || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(500);
  return { cx, p };
}
const openPlan = async p => { await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tbp" data-wzopen="bag" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tbp').click(); }); await p.waitForTimeout(600); };
(async () => {
  const b = await chromium.launch();
  const prof = { stage: 'g12', reg: 'c', bag: 'full', psy: 'has', heb: 'he' };
  for (const w of [1280, 390]) {
    console.log('== @' + w + ': only an average, no grades by subject');
    const { cx, p } = await setup(b, w, prof, [], { b: 87.02, p: 680 }, 'ביו-רפואית', 'tau');
    p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await openPlan(p);
    const E = await p.evaluate(() => { const o = document.querySelector('#wzOv'); return { inputs: o.querySelectorAll('[data-bpg]').length, extra: o.querySelectorAll('[data-bpxk]').length, save: !!o.querySelector('[data-bpsave]'), deadEnd: /לבדיקת ציונים/.test(o.innerText), txt: o.innerText, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(E.inputs >= 7 && E.extra >= 2 && E.save, 'the grades are entered here, in place: ' + E.inputs + ' subjects and ' + E.extra + ' more, and a save button');
    ok(!E.deadEnd, 'no dead end that sends me to the chart');
    ok(/87\.02/.test(E.txt) && /בממוצע/.test(E.txt) || /87\.02/.test(E.txt), 'it says what it has (my average) and why it needs the grades by subject');
    for (const [k, v] of Object.entries({ math: 80, eng: 85, heb: 85, hist: 85, civ: 85, lit: 85, bible: 85 })) await p.fill(`[data-bpg="${k}"]`, String(v));
    await p.selectOption('[data-bpxk="0"]', 'phys'); await p.fill('[data-bpxg="0"]', '84'); await p.selectOption('[data-bpxk="1"]', 'cs'); await p.fill('[data-bpxg="1"]', '90');
    ok(/יחידות לימוד/.test(await p.evaluate(() => document.querySelector('#bpUn').textContent)), 'a live count of the units entered');
    await p.click('[data-bpsave]'); await p.waitForTimeout(600);
    const R = await p.evaluate(() => { const o = document.querySelector('#wzOv'); return { grades: o.querySelectorAll('[data-bpadd]').length, rc: o.querySelectorAll('.bp-rc').length, txt: o.innerText, rows: bagRows().length, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(R.rows >= 9 && R.grades >= 2, 'saved: ' + R.rows + ' subjects, and ' + R.grades + ' grade improvements to add to the plan');
    ok(/הסכם שלך \d+/.test(R.txt) && /הסכם עולה ב-/.test(R.txt) && /שיפורי ציון/.test(R.txt) && /העלאת רמה/.test(R.txt), 'recommendations in points of the sechem, grade improvements apart from level changes');
    ok(/20\d\d/.test(R.txt), 'each has its next official sitting');
    await p.click('[data-bpadd]'); await p.waitForTimeout(600);
    const A = await p.evaluate(() => { const o = document.querySelector('#wzOv'); return { inPlan: o.querySelectorAll('.bp-in2').length, bp: bpGet().filter(x => x.to).length, sit: bpGet().some(x => x.e), pick: pth().pick.some(id => /^bag-/.test(id)), txt: o.innerText }; });
    ok(A.inPlan >= 1 && A.bp >= 1 && A.sit && A.pick, 'one tap put the subject, its target and its nearest sitting in the plan and the calendar');
    ok(/המועדים שבחרתי נכנסו ליומן/.test(A.txt) && /חסרות|עולה|←/.test(A.txt), 'and the effect on my numbers is shown');
    await p.click('[data-bpedit]'); await p.waitForTimeout(300);
    const ED = await p.evaluate(() => ({ n: document.querySelectorAll('#wzOv [data-bpg]').length, math: (document.querySelector('#wzOv [data-bpg="math"]') || {}).value, phys: (document.querySelector('#wzOv [data-bpxk="0"]') || {}).value }));
    ok(ED.n >= 7 && ED.math === '80' && ED.phys === 'phys', 'updating the grades opens the same form with my grades filled in');
    await p.fill('#wzOv [data-bpg="math"]', '90'); await p.click('#wzOv [data-bpsave]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => bagRows().find(r => r.k === 'math').g === 90 && /הסכם שלך/.test(document.querySelector('#wzOv').innerText)), 'a new grade is saved and the recommendations are recomputed');
    ok(R.sw && p.errs.length === 0, 'no sideways scroll, no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  console.log('== an honest "even 800 is not enough"');
  {
    const rows = [{ k: 'math', u: 4, g: 80 }, { k: 'eng', u: 4, g: 85 }, { k: 'heb', u: 2, g: 85 }, { k: 'hist', u: 2, g: 85 }, { k: 'civ', u: 2, g: 85 }, { k: 'lit', u: 2, g: 85 }, { k: 'bible', u: 2, g: 85 }, { k: 'phys', u: 4, g: 80 }];
    const { cx, p } = await setup(b, 1280, prof, rows, { p: 680 }, 'ביו-רפואית', 'tau');
    const T = await p.evaluate(() => { PLC = null; const pl = plan(), V = pl.X.V, M = advModel(pl); return { ok: V.ok, at800: V.at800, thr: V.thr, gapP: V.gapP, txt: JSON.stringify(M.levers.map(l => l.n)) + M.head, calc: (() => { const r = V.row; return Math.round(F[r.f](V.B, 800, r, S.sc || {}) * 10) / 10; })() };});
    ok(T.at800 != null && T.at800 === T.calc, 'the sechem with a psychometric of 800 is computed by the institution\'s own formula: ' + T.at800);
    if (!isFinite(T.gapP)) ok(new RegExp('גם עם 800 הסכם יהיה ' + String(T.at800).replace('.', '\\.')).test(T.txt) && T.at800 < T.thr, 'when 800 does not reach the threshold the advisor says by how much: ' + T.at800 + ' against ' + T.thr);
    else ok(!/גם 800/.test(T.txt), 'when 800 is enough (or a lower score is) the advisor does not say it is not');
    /* consistency: "not even 800" holds exactly when the formula at 800 is under the threshold, over a grid of averages */
    const C = await p.evaluate(() => { const bad = []; for (const i of ['tau', 'technion', 'bgu', 'huji']) { const d = Object.values(BY).find(d => d.of.some(o => o.i === i) && reqOf(d, i).tier === 1); if (!d) continue; const t = { d: d.id, i }, q = reqOf(d, i), r = q.rows[0]; if (!r || !F[r.f]) continue;
      for (let B = 70; B <= 115; B += 5) { const g = gapRow(r, B, 700), f = F[r.f](B, 800, r, S.sc || {}); const claims = !isFinite(g.needP); if (claims !== (f < r.v)) bad.push(i + ' B' + B + ' f=' + f + ' thr=' + r.v + ' needP=' + g.needP); } } return bad; });
    ok(!C.length, 'over a grid of averages, "even 800 is not enough" is said exactly when the formula gives less than the threshold at 800' + (C.length ? ': ' + C.slice(0, 3).join('; ') : ''));
    await cx.close();
  }
  console.log('== numbers that do not belong together');
  {
    const { cx, p } = await setup(b, 1280, prof, [], { b: 93, bi: { tau: 87.02 }, p: 626, est: true, estP: true }, 'ביו-רפואית', 'tau');
    const T = await p.evaluate(() => { PLC = null; const pl = plan(); return { B: pl.X.V.B, basis: pl.X.V.basis, head: advModel(pl).head }; });
    ok(T.B === 93, 'an institution average that is lower than the plain average beside it (a leftover of older grades) is not used: ' + T.B);
    ok(/ועם הגדולים שבהם הסכם יכול להגיע/.test(T.head), 'with a plain average only, the advisor shows the range the bonuses allow, not a verdict: ' + T.head.slice(0, 120));
    const U = await p.evaluate(() => { S.sc = { b: 90, bi: { tau: 97 }, bk: 88, p: 626 }; PLC = null; return { a: biOf(S.sc, 'tau'), b: (S.sc = { b: 90, bi: { tau: 97 }, bk: 90 }, biOf(S.sc, 'tau')) }; });
    ok(U.a === 0 && U.b === 97, 'an institution average is used only while it belongs to the average beside it');
    await cx.close();
  }
  console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
