#!/usr/bin/env node
/* Phase 16: the road starts with one question (what confuses me most), Vecti is plain and practical, the stage I am in is shown with a few steps and a fog behind them.
   Run: node tests/quiz-v2/onboard.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const roadPage = async p => { await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false, true);
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    await roadPage(p);
    const q = await p.evaluate(() => ({ t: document.querySelector('#rvCmp .vc-t').textContent, opts: [...document.querySelectorAll('#rvCmp [data-vcq^="ob:"]')].map(x => x.dataset.vcq), ob: pth().ob }));
    ok(/מה הכי מבלבל/.test(q.t) && q.opts.length >= 4 && q.opts.includes('ob:') && q.ob === null, `@${w} the first thing Vecti says is one question, with the options that exist on this road (${q.opts.join(' ')})`);
    ok(!q.opts.includes('ob:army') || (await p.evaluate(() => !!plan().tasks.find(t => t.id === 'svcPlan'))), `@${w} an option appears only when the road has a step for it`);
    await p.click('#rvCmp [data-vcq="ob:money"]'); await p.waitForTimeout(500);
    const a = await p.evaluate(() => ({ ob: JSON.stringify(pth().ob), t: document.querySelector('#rvCmp .vc-t').textContent, fx: !!document.querySelector('#rvCmp [data-vcq="focus"]'), saved: /"ob":\{"f":"money"/.test(localStorage.getItem('kivun3.path') || '') }));
    ok(/"f":"money"/.test(a.ob) && a.saved && !/מבלבל/.test(a.t), `@${w} the answer is saved on the path and the question is not asked again`);
    ok(a.fx, `@${w} the answer gives a quick reply that takes me to the step about it`);
    await p.click('#rvCmp [data-vcq="focus"]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.querySelector('.jm-sheet') && /מלגות|שכר לימוד|תשלום/.test(document.querySelector('.jm-sheet').innerText)), `@${w} that reply opens the step of the money focus`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(200);
    /* the first screen is the step: its main button is in view without scrolling, and the rest waits behind "more" */
    const fs = await p.evaluate(() => { window.scrollTo(0, 0); const b = document.querySelector('#mzCard .btn.primary, #mzCard .btn.cta, #mzCard [data-kmzopen]'), r = b && b.getBoundingClientRect(), m = document.getElementById('rvMore'); return { vis: !!r && r.top >= 0 && r.bottom <= innerHeight, closed: !!m && !m.open, tools: !!m && !!m.querySelector('[data-vxlab]') && !!m.querySelector('#rvSum') && !!m.querySelector('#rvOff') }; });
    ok(fs.closed && fs.tools, `@${w} summary, tools and "something changed?" sit behind one closed "more"`);
    ok(fs.vis, `@${w} the main button of the step is in the first screen`);
    /* no cheering for a step I mark */
    const t0 = await p.evaluate(() => { const pl = plan(), M = mtModel(pl), t = mzPick(pl, M).t; return t.id; });
    await p.evaluate(id => { mzComplete(id, {}); }, t0); await p.waitForTimeout(400);
    const after = await p.evaluate(() => document.querySelector('#rvCmp .vc-t').textContent + ' ' + (document.getElementById('rvHead').innerText || ''));
    ok(!/נהדר|כל הכבוד|גאה|עברנו שלב|מגיע לך/.test(after), `@${w} marking a step brings no cheering: "${after.replace(/\s+/g, ' ').slice(0, 70)}"`);
    /* change the answer */
    await p.evaluate(() => document.querySelector('[data-vcob]').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => pth().ob === null && /מה הכי מבלבל/.test(document.querySelector('#rvCmp .vc-t').textContent)), `@${w} a button in the tools asks the question again`);
    await p.click('#rvCmp [data-vcq="ob:"]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => pth().ob && pth().ob.f === '' && !document.querySelector('#rvCmp [data-vcq^="ob:"]')), `@${w} "I do not know yet" is an answer too, and it is kept`);
    /* the fog */
    const fg = await p.evaluate(() => { const pl = plan(), z = pl.zones.find(z => z.id === pl.cur), tot = z.tasks.filter(t => !mzOff(t)).length, shown = () => document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length, f = document.querySelector('#mzMap .jm-f'); return { tot, shown: shown(), f: !!f, txt: f ? f.innerText : '' }; });
    ok(fg.tot > 4 && fg.shown <= 4 && fg.shown >= 3 && fg.f && /עוד \d+ צעדים/.test(fg.txt), `@${w} only the nearest steps are lit (${fg.shown} of ${fg.tot}), the rest is behind a cloud: "${fg.txt.replace(/\s+/g, ' ')}"`);
    await p.click('#mzMap .jm-f [data-jmx]'); await p.waitForTimeout(300);
    const op = await p.evaluate(() => ({ shown: document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length, txt: document.querySelector('#mzMap .jm-f').innerText }));
    ok(op.shown >= fg.tot && /להסתיר/.test(op.txt), `@${w} the cloud opens to the whole stage and closes again`);
    ok(p.errs.length === 0, `@${w} no page errors ${p.errs.join(' ; ')}`);
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
