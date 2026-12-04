#!/usr/bin/env node
/* Phase 19: a light road page in the look of the site. The next step is a card, the stages are chips, three lines say what comes after, and the map and the rest are folded away. No chat with Vecti.
   Run: node tests/quiz-v2/light.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const roadPage = async p => { await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false, false);
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    await roadPage(p);
    const g = await p.evaluate(() => { window.scrollTo(0, 0); const btn = document.querySelector('#mzCard .btn.primary'), r = btn && btn.getBoundingClientRect(), z = plan().zones.length, ch = [...document.querySelectorAll('#rvHead .rd-st li')];
      return { chat: !!document.getElementById('rvCmp') || !!document.querySelector('[data-vcq],.vc,.vc-q'), ask: /מה הכי מבלבל|שאלה אחת/.test(document.body.innerText), vis: !!r && r.top >= 0 && r.bottom <= innerHeight, chips: ch.length, z, cur: ch.filter(x => x.classList.contains('cur')).length, bg: getComputedStyle(document.body).backgroundColor,
        folded: ['rvMapBox', 'rvMore'].every(id => { const d = document.getElementById(id); return d && !d.open; }), col: Math.round(document.querySelector('.rd-col').getBoundingClientRect().width) }; });
    ok(!g.chat && !g.ask, `@${w} no chat with Vecti on the road: no message, no quick replies, no question`);
    ok(g.vis, `@${w} the main button of the step is in the first screen`);
    ok(g.chips === g.z && g.cur === 1, `@${w} the stages are chips (${g.chips}), one of them is where I am`);
    ok(g.folded, `@${w} the map and "more" are folded until I open them`);
    ok(g.bg !== 'rgb(228, 241, 251)' && g.col <= 680, `@${w} the page is no longer the light blue of the old road (${g.bg}), and it is one column of ${g.col}px`);
    const nx = await p.evaluate(() => ({ n: document.querySelectorAll('#rvNext .rdn-b').length, t: [...document.querySelectorAll('#rvNext .rdn-t')].map(x => x.textContent), cur: document.getElementById('mzH').textContent }));
    ok(nx.n >= 1 && nx.n <= 3 && !nx.t.includes(nx.cur), `@${w} "what comes after": ${nx.n} lines, never the step I am on`);
    await p.evaluate(() => document.querySelector('#rvNext .rdn-b').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('.jm-sheet') && document.querySelector('.jm-sheet h2').textContent.length > 3), `@${w} a line of "what comes after" opens that step`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#rvHead .rd-st .cur button').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => /איך עוברים/.test((document.querySelector('.jm-sheet') || {}).innerText || '')), `@${w} a stage chip explains the stage`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    /* the fog of war inside the folded map */
    await p.evaluate(() => { document.getElementById('rvMapBox').open = true; }); await p.waitForTimeout(200);
    const fg = await p.evaluate(() => { const pl = plan(), z = pl.zones.find(z => z.id === pl.cur), tot = z.tasks.filter(t => !mzOff(t)).length, f = document.querySelector('#mzMap .jm-f'); return { tot, shown: document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length, f: !!f, txt: f ? f.innerText : '' }; });
    ok(fg.tot > 4 && fg.shown <= 4 && fg.shown >= 3 && fg.f && /עוד \d+ צעדים/.test(fg.txt), `@${w} the map: only the nearest steps are lit (${fg.shown} of ${fg.tot}), the rest is behind a cloud`);
    await p.click('#mzMap .jm-f [data-jmx]'); await p.waitForTimeout(300);
    ok(await p.evaluate(n => document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length >= n && /להסתיר/.test(document.querySelector('#mzMap .jm-f').innerText), fg.tot), `@${w} the cloud opens to the whole stage and closes again`);
    /* no cheering for a step I mark */
    const t0 = await p.evaluate(() => { const pl = plan(); return mzPick(pl, mtModel(pl)).t.id; });
    await p.evaluate(id => { mzComplete(id, {}); }, t0); await p.waitForTimeout(400);
    ok(!/נהדר|כל הכבוד|גאה|עברנו שלב|מגיע לך/.test(await p.evaluate(() => document.querySelector('.rd').innerText)), `@${w} marking a step brings no cheering`);
    ok(!p.errs.length, `@${w} no page errors ${p.errs.join(' ; ')}`);
    await cx.close();
  }
  /* the bagrut advice: which subject is worth the most to improve */
  const { cx, p } = await open(b, 1280, 1, false, false);
  await p.evaluate(() => { calcInit(); CALC_ROWS.splice(0, CALC_ROWS.length, { k: 'math', u: 4, g: 78 }, { k: 'eng', u: 4, g: 84 }, { k: 'heb', u: 2, g: 88 }, { k: 'hist', u: 2, g: 90 }, { k: 'civ', u: 2, g: 86 }, { k: 'lit', u: 2, g: 82 }, { k: 'phys', u: 5, g: 75 }); store.set('calcRows', CALC_ROWS); addTarget('d20', 'tau', 0, false); PLC = null; });
  const ad = await p.evaluate(() => { const pl = plan(), a = bpAdvice(pl.X); return { n: a.length, first: a[0], sub: pl.tasks.find(t => t.id === 'bagImp').s }; });
  ok(ad.n >= 1 && /הכי משתלם/.test(ad.sub) && /\d+ נקודות/.test(ad.first.txt), `@advice the step says which subject is worth the most, and what it does for me: "${ad.sub}"`);
  ok(await p.evaluate(() => { const t = performance.now(); PLC = null; plan(); return performance.now() - t < 400; }), '@advice the plan is built in a fraction of a second (it is no longer built again inside itself)');
  await p.evaluate(() => { KP.view = 'hub'; KP.tab = 'now'; render(); }); await p.waitForTimeout(600);
  await p.evaluate(() => { const a = pth().active, e = document.querySelector(`[data-ktgt="${a}"]`) || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(700);
  await p.evaluate(() => { gotoTab('now'); KP.mzFocus = 'bagImp'; KP.mzOpen = 'bagImp'; mzRefresh({}); }); await p.waitForTimeout(400);
  const bw = await p.evaluate(() => ({ adv: [...document.querySelectorAll('#bpRoot .bp-adv')].map(x => x.textContent), first: (document.querySelector('#bpRoot .bp-r .bp-n b') || {}).textContent }));
  ok(bw.adv.length >= 1 && /הכי משתלם/.test(bw.adv[0]) && bw.first === 'מתמטיקה', `@advice in the plan the best subject comes first, with its effect: "${bw.adv[0]}"`);
  await cx.close();
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
