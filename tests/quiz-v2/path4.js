#!/usr/bin/env node
/* Phase 4: the companion. The road page plans a bagrut improvement with me (subjects, a target grade, a sitting), every choice goes to the calendar, the calendar card shows what is next,
   and the home of my paths is one centered column.   Run: node tests/quiz-v2/path4.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false);
    await p.evaluate(() => { calcInit(); CALC_ROWS.splice(0, CALC_ROWS.length, { k: 'math', u: 4, g: 78 }, { k: 'eng', u: 4, g: 84 }, { k: 'heb', u: 2, g: 88 }, { k: 'hist', u: 2, g: 90 }, { k: 'civ', u: 2, g: 86 }, { k: 'lit', u: 2, g: 82 }, { k: 'phys', u: 5, g: 75 }); store.set('calcRows', CALC_ROWS); PLC = null; });
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    ok(await p.evaluate(() => !!plan().tasks.find(t => t.id === 'bagImp')), `@${w} a person with grades below the threshold gets the improvement step`);
    ok(await p.evaluate(() => !!document.getElementById('mzCal') && /היומן שלי/.test(document.getElementById('mzCal').innerText)), `@${w} the calendar card is on the road page`);
    await p.evaluate(() => { KP.mzFocus = 'bagImp'; KP.mzOpen = 'bagImp'; mzRefresh({}); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelectorAll('[data-bpt]').length >= 5), `@${w} the plan lists the subjects I entered (with units and grade)`);
    await p.click('[data-bpt="math"]'); await p.waitForTimeout(200);
    const t1 = await p.evaluate(() => ({ bp: JSON.stringify(pth().bp), n: document.querySelectorAll('.bp-m').length, fx: !!document.querySelector('.bp-fx') }));
    ok(/"k":"math","to":90/.test(t1.bp) && t1.n >= 1 && t1.fx, `@${w} choosing a subject sets a first target (8 points up, on a multiple of five), offers the real sittings, and shows the effect on the average`);
    await p.click('[data-bpd="math:5"]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => pth().bp[0].to === 95), `@${w} the target moves in steps of five`);
    const first = await p.evaluate(() => document.querySelector('[data-bpe^="math|"]').dataset.bpe.split('|')[1]);
    await p.click(`[data-bpe="math|${first}"]`); await p.waitForTimeout(300);
    const c1 = await p.evaluate(id => ({ pick: pth().pick.includes(id), rem: pth().dates.some(d => d.id === 'my-bp-math'), card: document.getElementById('mzCal').innerText, e: pth().bp[0].e }), first);
    ok(c1.pick && c1.rem && c1.e === first, `@${w} a sitting goes to the calendar, with a reminder to start reviewing`);
    ok(/בחינת הבגרות במתמטיקה|מתמטיקה/.test(c1.card), `@${w} the calendar card shows it`);
    await p.click(`[data-bpe="math|${first}"]`); await p.waitForTimeout(300);
    ok(await p.evaluate(id => !pth().pick.includes(id) && !pth().dates.some(d => d.id === 'my-bp-math'), first), `@${w} picking it again takes it out of the calendar`);
    await p.click('[data-bpt="math"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => pth().bp.length === 0), `@${w} taking the subject out empties the plan`);
    /* phase 5: the psychometric plan, the journey card, the tips, the week line */
    await p.evaluate(() => { S.sc = { b: 86 }; store.set('sc', S.sc); S.prof = { ...S.prof, psy: 'plan' }; store.set('prof', S.prof); PLC = null; KP.mzFocus = 'prep'; KP.mzOpen = 'prep'; mzRefresh({}); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelectorAll('[data-pse]').length >= 2 && !!document.querySelector('[data-psg]') && document.querySelectorAll('[data-psn]').length === 3), `@${w} the psychometric plan offers the sittings, a target and a weekly rhythm`);
    ok(await p.evaluate(() => document.querySelector('[data-psbuild]').disabled), `@${w} the schedule cannot be built before a sitting is chosen`);
    await p.evaluate(() => document.querySelectorAll('[data-pse]')[1].click()); await p.waitForTimeout(200);
    await p.click('[data-psn="2"]'); await p.waitForTimeout(150); await p.click('[data-psbuild]'); await p.waitForTimeout(300);
    const pp = await p.evaluate(() => { const L = pth().dates.filter(d => d.id.startsWith('my-pp-')); return { n: L.length, sess: !!pth().sess, all: L.every(d => d.kind === 'study' && d.d >= todayISO()), first: L[0] && L[0].t, last: L[L.length - 1].d, ex: PSYD.find(z => z.id === pth().sess).d, n2: pth().pp.n }; });
    ok(pp.n >= 8 && pp.n <= 30 && pp.all && /כמותית/.test(pp.first) && pp.last < pp.ex && pp.n2 === 2, `@${w} the preparation schedule is in the calendar (${pp.n} study sessions, two a week, all before the sitting)`);
    await p.click('[data-psclear]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => pth().dates.filter(d => d.id.startsWith('my-pp-')).length === 0), `@${w} the schedule can be removed`);
    ok(await p.evaluate(() => /המסע שלי/.test(document.getElementById('mzJc').innerText) && /איפה אני/.test(document.getElementById('mzJc').innerText) && /לאן אני הולך/.test(document.getElementById('mzJc').innerText)), `@${w} the journey card: where I am, what is missing, where I am going`);
    ok(await p.evaluate(() => document.querySelectorAll('#mzTp li').length >= 1 && /עצה להיום/.test(document.getElementById('mzTp').innerText)), `@${w} tips from my profile and answers`);
    await p.evaluate(() => cuOpenSheet({ d: todayISO(), kind: 'task' })); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const sh = document.querySelector('.sheet.cu-sheet'); return !!sh && ['cuT', 'cuD', 'cuN'].every(id => sh.contains(document.getElementById(id))) && !!sh.querySelector('fieldset.cu-kn'); }), `@${w} the add-to-calendar form sits inside the sheet (every field, the kinds in one fieldset)`);
    await p.click('[data-cuqd="7"]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.getElementById('cuD').value === isoD(new Date(today0().getTime() + 7 * 864e5))), `@${w} the quick date chips fill the date`);
    await p.evaluate(() => closeOv(true));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `@${w} no sideways scroll`);
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); process.exit(fails ? 1 : 0);
})();
