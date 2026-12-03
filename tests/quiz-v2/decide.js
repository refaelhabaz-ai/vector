#!/usr/bin/env node
/* Phase 18: forks in the road. A decision is a step that asks one question, shows the numbers it rests on, changes the steps after it, and can be taken back.
   Run: node tests/quiz-v2/decide.js   */
const { open, QDONE, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const ids = p => p.evaluate(() => { PLC = null; return plan().tasks.map(t => t.id); });
const pick = async (p, k, v) => { await p.evaluate(x => document.querySelector(`[data-dcpick="${x}"]`).click(), k + ':' + v); await p.waitForTimeout(350); };
const road = async (p, d, i) => {
  await p.evaluate(([d, i]) => { calcInit(); CALC_ROWS.splice(0, CALC_ROWS.length, { k: 'math', u: 4, g: 78 }, { k: 'eng', u: 4, g: 84 }, { k: 'heb', u: 2, g: 88 }, { k: 'hist', u: 2, g: 90 }, { k: 'civ', u: 2, g: 86 }, { k: 'lit', u: 2, g: 82 }, { k: 'phys', u: 5, g: 75 }); store.set('calcRows', CALC_ROWS); addTarget(d, i, 0, false); pth().ob = { f: '', at: '2026-12-01' }; pthSave(); PLC = null; KP.view = 'hub'; KP.tab = 'now'; render(); }, [d, i]);
  await p.waitForTimeout(600);
  await p.evaluate(() => { const a = pth().active, e = document.querySelector(`[data-ktgt="${a}"]`) || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(700);
  await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(400);
};
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false, false);
    await road(p, 'd20', 'tau');
    let L = await ids(p);
    ok(L.includes('dc_lever') && L.indexOf('dc_lever') < L.indexOf('bagImp') && L.includes('bagImp') && L.includes('psyRe'), `@${w} below the threshold with a psychometric score: a decision comes before the two ways to close the gap (${L.filter(x => /dc_|bagImp|psyRe/.test(x)).join(' ')})`);
    ok(await p.evaluate(() => { const t = plan().tasks.find(t => t.id === 'dc_lever'); return !!t && !t.done && /שתי דרכים/.test(t.s); }), `@${w} it is open until I choose`);
    await p.evaluate(() => { KP.mzFocus = 'dc_lever'; mzRefresh({}); }); await p.waitForTimeout(300);
    const c = await p.evaluate(() => ({ h: document.getElementById('mzH').textContent, facts: [...document.querySelectorAll('#mzCard .dc-f li')].map(x => x.textContent), opts: document.querySelectorAll('#mzCard [data-dcpick]').length, skip: !!document.querySelector('#mzCard [data-kmzskip]') }));
    ok(/בגרויות או פסיכומטרי/.test(c.h) && c.opts === 3 && c.skip && c.facts.length >= 2 && c.facts.some(x => /חסרות [\d.]+ נקודות|לא מספיק/.test(x)), `@${w} the card: the question, the numbers it rests on (${c.facts.length} lines) and three options`);
    ok(await p.evaluate(() => !!document.querySelector('#mzMap .jm-n.dc') && /בגרויות או פסיכומטרי/.test(document.querySelector('#mzMap .jm-n.dc').innerText)), `@${w} on the map the fork is a step of its own, drawn dashed`);
    await pick(p, 'lever', 'psy');
    L = await ids(p);
    ok(await p.evaluate(() => pth().dc.lever === 'psy' && /"dc":\{"lever":"psy"/.test(localStorage.getItem('kivun3.path'))) && !L.includes('bagImp') && L.includes('psyRe'), `@${w} choosing the psychometric keeps its step and removes the bagrut step; it is saved on the path`);
    ok(await p.evaluate(() => plan().tasks.find(t => t.id === 'dc_lever').done && /בחרתי: לשפר את הפסיכומטרי/.test(plan().tasks.find(t => t.id === 'dc_lever').s)), `@${w} the decision is done and its line says what I chose`);
    await p.evaluate(() => jmSheet('dc_lever')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.querySelectorAll('.jm-sheet [data-dcpick]').length === 3 && !!document.querySelector('.jm-sheet .dc-o.on')), `@${w} the sheet of the map shows the options, and my choice is marked`);
    await p.evaluate(() => document.querySelector('.jm-sheet [data-dcpick="lever:bag"]').click()); await p.waitForTimeout(400);
    L = await ids(p);
    ok(await p.evaluate(() => pth().dc.lever === 'bag' && !document.querySelector('.jm-sheet')) && L.includes('bagImp') && !L.includes('psyRe'), `@${w} changing the choice in the sheet closes it, and the road follows (bagrut stays, the retake goes)`);
    await pick(p, 'lever', 'both').catch(() => {});
    await p.evaluate(() => { pth().dc.lever = 'both'; pthSave(); PLC = null; });
    L = await ids(p);
    ok(L.includes('bagImp') && L.includes('psyRe'), `@${w} "both" keeps both steps`);
    await p.evaluate(() => { jmSheet('dc_lever'); }); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('.jm-sheet [data-dcpick="lever:both"]').click()); await p.waitForTimeout(350);
    ok(await p.evaluate(() => !pth().dc.lever && !plan().tasks.find(t => t.id === 'dc_lever').done), `@${w} a second tap on the same option takes the choice back`);
    /* the direction decision: only when the questionnaire was never done */
    ok(L.includes('dc_dir'), `@${w} without the direction questionnaire the road asks how sure I am`);
    await pick(p, 'dir', 'compare').catch(() => { });
    await p.evaluate(() => { pth().dc.dir = 'compare'; pthSave(); PLC = null; });
    L = await ids(p);
    ok(L.includes('dcCmp') && !L.includes('dcQ'), `@${w} "compare" adds the comparison step`);
    await p.evaluate(() => { KP.mzFocus = 'dcCmp'; KP.mzOpen = 'dcCmp'; mzRefresh({}); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('#mzCard [data-go="degrees"]')), `@${w} that step leads to the degrees`);
    await p.evaluate(() => { pth().dc.dir = 'unsure'; pthSave(); PLC = null; });
    L = await ids(p);
    ok(L.includes('dcQ') && !L.includes('dcCmp'), `@${w} "not sure" adds the questionnaire step instead`);
    await p.evaluate(() => { pth().dc.dir = 'sure'; pthSave(); PLC = null; });
    L = await ids(p);
    ok(!L.includes('dcQ') && !L.includes('dcCmp') && L.includes('dc_dir'), `@${w} "sure" adds nothing`);
    await p.evaluate(QDONE); await p.waitForTimeout(300);
    ok(!(await ids(p)).includes('dc_dir'), `@${w} after the questionnaire the road does not ask`);
    /* no psychometric score yet: how do I prepare */
    await p.evaluate(() => { S.sc = { ...(S.sc || {}), p: 0 }; store.set('scores', S.sc); PLC = null; });
    L = await ids(p);
    ok(L.includes('dc_prep') && L.indexOf('dc_prep') < L.indexOf('psyReg'), `@${w} before the exam: a decision about how I prepare, before registering`);
    await p.evaluate(() => { pth().dc.prep = 'course'; pthSave(); PLC = null; });
    ok(await p.evaluate(() => /בחרתי: קורס או מורה/.test(plan().tasks.find(t => t.id === 'dc_prep').s)), `@${w} its line says what I chose`);
    /* a bad save is cleaned: unknown decisions and options are dropped */
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('kivun3.path')); x.dc = { lever: 'zzz', nope: 'x', prep: 'self' }; localStorage.setItem('kivun3.path', JSON.stringify(x)); PTH = null; });
    ok(await p.evaluate(() => JSON.stringify(pth().dc) === '{"prep":"self"}'), `@${w} a saved decision that does not exist is dropped`);
    ok(!p.errs.length, `@${w} no page errors ${p.errs.join(' ; ')}`);
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
