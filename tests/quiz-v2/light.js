#!/usr/bin/env node
/* Phase 19: a light road page in the look of the site. The next step is a card, the stages are chips, three lines say what comes after, and the map and the rest are folded away. No chat with Vecti.
   Run: node tests/quiz-v2/light.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const innerW = w => w + 2;
const roadPage = async p => { await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(500); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false, false);
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    await roadPage(p);
    const g = await p.evaluate(() => { window.scrollTo(0, 0); const btn = document.querySelector('#mzCard .btn.primary'), r = btn && btn.getBoundingClientRect(), z = plan().zones.length, ch = [...document.querySelectorAll('#rdStrip .rt-s')], st = document.getElementById('rdStrip').getBoundingClientRect(), pn = document.getElementById('rdPanel').getBoundingClientRect(), mz = document.getElementById('mzNow').getBoundingClientRect();
      return { chat: !!document.getElementById('rvCmp') || !!document.querySelector('[data-vcq],.vc,.vc-q'), ask: /מה הכי מבלבל|שאלה אחת|איך הולך לי|שאלה קטנה/.test(document.body.innerText), vis: !!r && r.top >= 0 && r.bottom <= innerHeight, nodes: ch.length, z, cur: ch.filter(x => x.classList.contains('cur')).length,
        stripW: Math.round(st.width), col: Math.round(document.querySelector('.rd-wide').getBoundingClientRect().width), side: Math.abs(pn.top - mz.top) < 40 && pn.left !== mz.left, under: pn.top > mz.bottom - 5, old: !!document.getElementById('mzMap') || !!document.getElementById('rvMapBox'), more: !!document.getElementById('rvMore') || !!document.getElementById('rvSum') || !!document.getElementById('rvOff') }; });
    ok(!g.chat && !g.ask, `@${w} no chat with Vecti and no question on the road (no "how is my week", no "what confuses me")`);
    ok(await p.evaluate(() => { const c = document.getElementById('mzCard'), a = c.querySelector('.mz-act-end'); return !!a && a.getBoundingClientRect().top > c.querySelector('.mz-t').getBoundingClientRect().bottom + 100; }), `@${w} the buttons (done, skip, close) are at the end of the card, after the explanation`);
    ok(g.nodes === g.z && g.cur === 1, `@${w} the band has a node for every stage (${g.nodes}), one of them is where I am`);
    ok(!g.old && !g.more, `@${w} there is one map: the band (no second, long map), and no folded "more"`);
    ok(w < 1024 ? g.under && g.col <= innerW(w) : g.side && g.col >= 1100 && g.stripW >= 1100, `@${w} the layout uses the width: ${w < 1024 ? 'one column on a phone' : 'the step beside the steps, the band across ' + g.stripW + 'px'}`);
    const nx = await p.evaluate(() => ({ n: document.querySelectorAll('#rdPanel .rt-c[data-jmn],#rdPanel .rt-c[data-kmzpick],#rdPanel .rt-c[data-kmzfocus]').length, cur: document.querySelectorAll('#rdPanel .rt-c.cur').length }));
    ok(nx.n >= 1 && nx.n <= 5 && nx.cur === 1, `@${w} the panel shows the nearest steps of my stage (${nx.n}), the one I am on is marked`);
    const pk = await p.evaluate(() => { const r = document.querySelector('#rdPanel [data-kmzpick]'); return { id: r.dataset.kmzpick, title: r.querySelector('b').textContent }; });
    await p.evaluate(() => document.querySelector('#rdPanel [data-kmzpick]').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(t => (document.querySelector('#mzCard .mz-t') || {}).textContent === t && !!document.getElementById('mzOpen') && document.querySelector('#rdPanel .rt-c.cur b').textContent === t, pk.title), `@${w} a step of the list becomes the step in the card, open, and is marked in the list (one place to read a step)`);
    ok(await p.evaluate(() => document.querySelectorAll('#rdPanel .rt-body, #rdPanel details').length === 0 && document.querySelectorAll('#mzOpen').length === 1), `@${w} the list is only an outline: a step is never shown twice`);
    await p.evaluate(() => document.querySelector('#rdPanel [data-jmz]').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => /איך עוברים/.test((document.querySelector('.jm-sheet') || {}).innerText || '')), `@${w} "about the stage" explains the stage`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    /* the relevant steps first, the rest on request */
    const fg = await p.evaluate(() => { const pl = plan(), z = pl.zones.find(z => z.id === pl.cur), tot = z.tasks.filter(t => !mzOff(t)).length, m = document.querySelector('#rdPanel .rt-more'); return { tot, shown: document.querySelectorAll('#rdPanel .rt-g > li .rt-c:not(.rt-more):not(.rt-bey)').length, m: !!m, txt: m ? m.innerText : '' }; });
    ok(fg.tot > 4 && fg.shown === 4 && fg.m && /עוד \d+ צעדים/.test(fg.txt), `@${w} only the nearest steps are shown (${fg.shown} of ${fg.tot}); the rest is one tap away`);
    await p.click('#rdPanel .rt-more'); await p.waitForTimeout(250);
    ok(await p.evaluate(n => document.querySelectorAll('#rdPanel .rt-g > li .rt-c:not(.rt-more):not(.rt-bey)').length >= n && /להציג פחות/.test(document.querySelector('#rdPanel .rt-more').innerText), fg.tot), `@${w} "more" opens the whole stage and closes again`);
    await p.click('#rdStrip .rt-s.next .rt-n'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelectorAll('#rdStrip .rt-s.on').length === 1 && document.querySelector('#rdStrip .rt-s.on').classList.contains('next') && document.querySelector('#rdPanel h2').textContent === document.querySelector('#rdStrip .rt-s.on b').textContent), `@${w} a tap on a stage of the band shows that stage's steps`);
    await p.click('#rdStrip .rt-s.cur .rt-n'); await p.waitForTimeout(200);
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
  const bw = await p.evaluate(() => ({ nums: [...document.querySelectorAll('#mzCard .gd-mine li')].map(x => x.textContent), best: ((document.querySelector('#mzCard .gd-st li span') || {}).textContent || '').split(':')[0].replace(/^מ.*: /, '').slice(0, 7), btns: [...document.querySelectorAll('#mzCard .br-a .btn')].map(x => x.textContent.trim()) }));
  ok(bw.nums.length >= 1 && bw.nums.some(x => /הסף/.test(x)) && bw.nums.some(x => /חסרות|לא מספיק|מעל/.test(x)), `@advice the step says where I stand: the threshold, my score and what is missing (${bw.nums.length} lines)`);
  ok(/מתמטיקה/.test(bw.best) && bw.btns.some(x => /לתכנן שיפור בגרויות ביומן/.test(x)) && bw.btns.some(x => /לשחק עם הציונים/.test(x)), `@advice it names the subject worth the most, and offers the plan in the calendar and the grade lab ("${bw.btns.join('|')}")`);
  await p.evaluate(() => wzOpen('bag')); await p.waitForTimeout(400);
  const bp = await p.evaluate(() => ({ adv: [...document.querySelectorAll('.bp-adv')].map(x => x.textContent), first: (document.querySelector('.bp-r .bp-n b') || {}).textContent }));
  ok(bp.adv.length >= 1 && /הכי משתלם/.test(bp.adv[0]) && bp.first === 'מתמטיקה', `@advice in the plan the best subject comes first, with its effect: "${bp.adv[0]}"`);
  await cx.close();
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
