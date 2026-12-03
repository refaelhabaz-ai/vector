#!/usr/bin/env node
/* Phase 4: the companion. The road page plans a bagrut improvement with me (subjects, a target grade, a sitting), every choice goes to the calendar, the calendar card shows what is next,
   and the home of my paths is one centered column.   Run: node tests/quiz-v2/path4.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const calPage = async p => { await p.evaluate(() => gotoTab('cal')); await p.waitForTimeout(500); };
const roadPage = async p => { await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(500); };
const openPlan = async (p, k) => { if (!(await p.evaluate(() => !!document.querySelector('.cu2')))) await calPage(p); await p.evaluate(k => document.querySelector(`.cu2-t[data-wzopen="${k}"]`).click(), k); await p.waitForTimeout(300); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false);
    await p.evaluate(() => { calcInit(); CALC_ROWS.splice(0, CALC_ROWS.length, { k: 'math', u: 4, g: 78 }, { k: 'eng', u: 4, g: 84 }, { k: 'heb', u: 2, g: 88 }, { k: 'hist', u: 2, g: 90 }, { k: 'civ', u: 2, g: 86 }, { k: 'lit', u: 2, g: 82 }, { k: 'phys', u: 5, g: 75 }); store.set('calcRows', CALC_ROWS); PLC = null; });
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    ok(await p.evaluate(() => !!plan().tasks.find(t => t.id === 'bagImp')), `@${w} a person with grades below the threshold gets the improvement step`);
    await calPage(p);
    const cp = await p.evaluate(() => ({ tiles: document.querySelectorAll('.cu2-t[data-wzopen]').length, grid: !!document.querySelector('#cuMain'), sw: document.querySelectorAll('.rvs-b').length, say: !!document.getElementById('cuSay') || !!document.querySelector('.cu-hero,.cu-em,.cu-of'), words: (() => { const c = document.querySelector('.cu2').cloneNode(true); c.querySelectorAll('#cuMain').forEach(e => e.remove()); return c.innerText.split(/\s+/).length; })() }));
    ok(cp.tiles === 9 && cp.grid && cp.sw === 2 && !cp.say, `@${w} the calendar page: the two pages switch, nine plans, the calendar, none of the old paragraphs`);
    ok(cp.words < 260, `@${w} the calendar page is short (${cp.words} words)`);
    await roadPage(p);
    await p.evaluate(() => { KP.mzFocus = 'bagImp'; KP.mzOpen = 'bagImp'; mzRefresh({}); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelectorAll('[data-bpt]').length >= 5), `@${w} the plan lists the subjects I entered (with units and grade)`);
    await p.click('[data-bpt="math"]'); await p.waitForTimeout(200);
    const t1 = await p.evaluate(() => ({ bp: JSON.stringify(pth().bp), n: document.querySelectorAll('.bp-m').length, fx: !!document.querySelector('.bp-fx') }));
    ok(/"k":"math","to":90/.test(t1.bp) && t1.n >= 1 && t1.fx, `@${w} choosing a subject sets a first target (8 points up, on a multiple of five), offers the real sittings, and shows the effect on the average`);
    await p.click('[data-bpd="math:5"]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => pth().bp[0].to === 95), `@${w} the target moves in steps of five`);
    const first = await p.evaluate(() => document.querySelector('[data-bpe^="math|"]').dataset.bpe.split('|')[1]);
    await p.click(`[data-bpe="math|${first}"]`); await p.waitForTimeout(300);
    const c1 = await p.evaluate(id => ({ pick: pth().pick.includes(id), rem: pth().dates.some(d => d.id === 'my-bp-math'), card: mzCalHTML(plan()), e: pth().bp[0].e }), first);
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
    ok(await p.evaluate(() => { const h = document.getElementById('rvHead').innerText, g = document.getElementById('rvGoal').innerText; return h.includes(plan().X.d.n) && h.includes(plan().X.I.n) && /עוד \d+ צעדים|עוד צעד אחד|בוצעו/.test(g) && g.includes(plan().zones.find(z => z.id === plan().cur).t) && !document.querySelector('#rvHead .rv-rw'); }), `@${w} the header: the degree and the institution; one line says the stage and what is left`);
    await p.evaluate(() => cuOpenSheet({ d: todayISO(), kind: 'task' })); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const sh = document.querySelector('.sheet.cu-sheet'); return !!sh && ['cuT', 'cuD', 'cuN'].every(id => sh.contains(document.getElementById(id))) && !!sh.querySelector('fieldset.cu-kn'); }), `@${w} the add-to-calendar form sits inside the sheet (every field, the kinds in one fieldset)`);
    await p.click('[data-cuqd="7"]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.getElementById('cuD').value === isoD(new Date(today0().getTime() + 7 * 864e5))), `@${w} the quick date chips fill the date`);
    await p.evaluate(() => closeOv(true));
    /* phase 6: registration, scholarships, housing */
    await openPlan(p, 'rg');
    const nd = await p.evaluate(() => document.querySelectorAll('[data-rgd]').length);
    ok(nd >= 4, `@${w} the registration checklist is built from my profile (${nd} items)`);
    await p.click('[data-rgd="id"]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => pth().rg.docs.id === 1 && /1 מתוך/.test(document.getElementById('wzOv').innerText)), `@${w} ticking a document is saved and counted`);
    const close = await p.evaluate(() => isoD(new Date(today0().getTime() + 40 * 864e5)));
    await p.fill('#rgD', close); await p.click('#rgForm [type=submit]'); await p.waitForTimeout(300);
    ok(await p.evaluate(c => { const L = pth().dates.filter(d => d.id.startsWith('my-rg-')); return L.length === 4 && L.some(d => d.d === c && d.kind === 'event') && L.every(d => d.d >= todayISO()); }, close), `@${w} a closing date from the institution becomes four steps in the calendar`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await openPlan(p, 'sch');
    ok(await p.evaluate(() => document.querySelectorAll('#wzOv .wz-s').length >= 1 && /לפי מה שסיפרתי/.test(document.getElementById('wzOv').innerText)), `@${w} the scholarships that fit what I told the site, with a reminder that eligibility is not decided here`);
    const hasQ = await p.evaluate(() => !!document.querySelector('[data-wzq]'));
    if (hasQ) { const before = await p.evaluate(() => document.querySelector('[data-wzq]').dataset.wzq); await p.click('[data-wzq]'); await p.waitForTimeout(300);
      ok(await p.evaluate(b => { const k = b.split('|')[0]; return !!(S.prof || {})[k] && (document.querySelector('[data-wzq]') ? document.querySelector('[data-wzq]').dataset.wzq.split('|')[0] !== k : true); }, before), `@${w} one answer sharpens the list and the next question comes`); }
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await openPlan(p, 'dorm');
    await p.click('[data-drh="dorm"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => S.prof.house === 'dorm' && document.querySelectorAll('[data-drc]').length === 4), `@${w} choosing dorms saves it in the profile and shows what to ask`);
    await p.click('[data-drh="rent"]'); await p.waitForTimeout(200); await p.click('[data-drbuild]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => pth().dates.filter(d => d.id.startsWith('my-dr-')).length >= 1), `@${w} the flat search steps are in the calendar`);
    await p.click('[data-drclear]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => pth().dates.filter(d => d.id.startsWith('my-dr-')).length === 0), `@${w} and can be removed`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await p.reload(); await p.waitForTimeout(700);
    ok(await p.evaluate(() => { const P = pth(); return P.rg && P.rg.docs.id === 1 && Array.isArray(P.bp) && P.pp && P.pp.n >= 2; }), `@${w} the plan data survives a reload`);
    /* phase 7: the planning centre and four more plans */
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); if (e) e.click(); }); await p.waitForTimeout(900);
    await calPage(p);
    ok(await p.evaluate(() => document.querySelectorAll('.cu2-t[data-wzopen]').length === 9), `@${w} the calendar page lists nine plans`);
    for (const [k, pre, n] of [['od', 'my-od-', 3], ['yr', 'my-yr-', 7], ['svc', 'my-sv-', 3], ['eng', 'my-en-', 5]]) {
      await p.evaluate(k => document.querySelector(`.cu2-t[data-wzopen="${k}"]`).click(), k); await p.waitForTimeout(250);
      const far = await p.evaluate(() => isoD(new Date(today0().getTime() + 200 * 864e5)));
      await p.fill('#tbForm input[type=date]', far); await p.click('#tbForm [type=submit]'); await p.waitForTimeout(250);
      const c = await p.evaluate(pre => pth().dates.filter(d => d.id.startsWith(pre)).length, pre);
      ok(c >= n, `@${w} the "${k}" plan puts ${c} steps in the calendar`);
      await p.click(`[data-tbclear="${k}"]`); await p.waitForTimeout(200);
      ok(await p.evaluate(pre => pth().dates.filter(d => d.id.startsWith(pre)).length === 0, pre), `@${w} and "${k}" can be removed`);
      await p.click('[data-wzhub]'); await p.waitForTimeout(200);
      ok(await p.evaluate(() => document.querySelectorAll('#wzOv [data-wzopen]').length === 9), `@${w} "all plans" goes back to the list`);
      await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    }
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await p.evaluate(() => { const P = pth(); P.dates.push({ id: 'my-late1', t: 'משימה שעברה', d: isoD(new Date(today0().getTime() - 3 * 864e5)), kind: 'task' }); pthSave(); PLC = null; gotoTab('now'); gotoTab('cal'); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.querySelector('[data-mcmove]')), `@${w} a task that slipped shows "move everything to tomorrow"`);
    await p.click('[data-mcmove]'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => pth().dates.find(d => d.id === 'my-late1').d === isoD(new Date(today0().getTime() + 864e5)) && !document.querySelector('[data-mcmove]')), `@${w} and it moves to tomorrow`);
    await roadPage(p);
    /* phase 9: one screen: the header, the step, the explained stage, the calendar, the plans and the illustrated map, with no views to switch between */
    const pg = await p.evaluate(() => ({ head: document.getElementById('rvHead').innerText.includes(plan().X.d.n) && /עוד|בוצעו/.test(document.getElementById('rvGoal').innerText), tabs: document.querySelectorAll('.rv-t,.rv-nav').length, mission: !!document.getElementById('mzCard'), guide: !document.getElementById('rvGuide') && !document.querySelector('.mz-hero') && document.querySelectorAll('#mzBot .mz-rowb').length === 3 && !!document.querySelector('#mzMap .jm-e'), sw: document.querySelectorAll('.rvs-b').length, plans: document.querySelectorAll('.cu2-t').length, map: !!document.getElementById('mzMap'), stages: document.querySelectorAll('#mzMap .mz-s').length, z: plan().zones.length, nodes: document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length, fogN: +((document.querySelector('#mzMap .jm-f') || { innerText: '' }).innerText.match(/עוד (\d+) צעדים/) || [0, 0])[1], doneStage: plan().zones.find(z => z.id === plan().cur).tasks.filter(t => !mzOff(t) && mzDoneT(t)).length, curStage: plan().zones.find(z => z.id === plan().cur).tasks.filter(t => !mzOff(t)).length, end: !!document.querySelector('#mzMap .jm-end') }));
    ok(pg.head && pg.mission && pg.guide && pg.sw === 2 && pg.plans === 0 && pg.map, `@${w} the road page: a slim top with the two tools, the step, the map with the enrichment station; no parrot band; the two pages switch at the top, and the plans and calendar live on the other page`);
    ok(pg.stages === pg.z && pg.nodes <= 4 && pg.nodes + pg.fogN <= pg.curStage && pg.nodes + pg.fogN >= pg.curStage - pg.doneStage && pg.end, `@${w} the map: every stage (${pg.stages}), the nearest steps of my stage lit (${pg.nodes}) and the rest behind a cloud (${pg.fogN}), and the destination`);
    await p.evaluate(() => document.querySelector('#mzMap [data-jmbey]').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => { const sh = document.querySelector('.jm-sheet'); return !!sh && /הרחבת אופקים/.test(sh.innerText) && !!sh.querySelector('#kpBeyond [data-ktf]'); }), `@${w} enrichment is a station on the map and opens its programs`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#mzMap .jm-n:not(.jm-e) .jm-nb').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const sh = document.querySelector('.jm-sheet'); return !!sh && sh.innerText.length > 60 && !!sh.querySelector('[data-stfocus],.jm-ch.ok'); }), `@${w} a step of the map opens a sheet that explains it`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    const nBefore = await p.evaluate(() => document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length);
    await p.evaluate(() => document.querySelector('#mzMap .mz-s:not(.cur) .jm-x').click()); await p.waitForTimeout(250);
    ok(await p.evaluate(n => document.querySelectorAll('#mzMap .jm-n:not(.jm-e):not(.jm-f)').length > n, nBefore), `@${w} another stage opens to show its steps`);
    await p.evaluate(() => document.querySelector('#mzMap [data-jmz]').click()); await p.waitForTimeout(250);
    ok(await p.evaluate(() => /איך עוברים/.test((document.querySelector('.jm-sheet') || {}).innerText || '')), `@${w} a stage opens its explanation`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    /* phase 14-15: Vecti is with me; and the page is calm: no points, levels, streaks or per-step confetti */
    await roadPage(p);
    const cm = await p.evaluate(() => ({ t: (document.querySelector('#rvCmp .vc-t') || {}).textContent || '', q: document.querySelectorAll('#rvCmp .vc-q').length }));
    ok(cm.t.length > 20 && cm.q >= 2, `@${w} Vecti speaks in a message with quick replies: "${cm.t.slice(0, 40)}"`);
    await p.click('#rvCmp [data-vcq="hard"]'); await p.waitForTimeout(200);
    const cm2 = await p.evaluate(() => ({ t: document.querySelector('#rvCmp .vc-t').textContent, skip: !!document.querySelector('#rvCmp [data-kmzskip]'), small: !!document.querySelector('#rvCmp [data-vcq="small"]') }));
    ok(/אין לחץ/.test(cm2.t) && cm2.skip && cm2.small, `@${w} "this is hard for me" is met with calm and three gentle ways on`);
    await p.click('#rvCmp [data-vcq="later"]'); await p.waitForTimeout(200);
    const calm = await p.evaluate(() => ({ noGame: !document.querySelector('.jb-lv,.jb-wk,.jb-xp,.jb-f,.rw-pop') && !/נק'|ימים ברצף/.test(document.getElementById('rvHead').innerText), goal: /עוד \d+ צעדים|עוד צעד אחד|בוצעו/.test((document.getElementById('rvGoal') || {}).innerText || ''), miles: !!document.querySelector('[data-jbach]') }));
    ok(calm.noGame && calm.goal && calm.miles, `@${w} no points, levels or streaks; a plain line says how close the next stage is; milestones stay`);
    await p.evaluate(() => document.querySelector('[data-jbach]').click()); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelectorAll('.jm-sheet .bd').length >= 8 && /אבני הדרך/.test(document.querySelector('.jm-sheet h2').innerText)), `@${w} the milestones open in a sheet`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    await p.evaluate(() => { const pl = plan(), t = mzPick(pl, mtModel(pl)).t; mzComplete(t.id); }); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.querySelector('.rw-pop') && !document.querySelector('.burst') && !document.getElementById('ov')), `@${w} finishing an ordinary step is quiet: no points, no confetti, nothing blocks`);
    /* the map beside the work (wide) or below it (phone); focus mode */
    const lay = await p.evaluate(() => { const m = document.getElementById('jmWrap').getBoundingClientRect(), n = document.getElementById('mzNow').getBoundingClientRect(); return { side: m.left < n.left && Math.abs(m.top - n.top) < 700, below: m.top > n.bottom - 5 }; });
    ok(w >= 1024 ? lay.side : lay.below, `@${w} the map is ${w >= 1024 ? 'beside the work' : 'below the work, vertical'}`);
    await p.click('[data-focus]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelector('.jw').classList.contains('focus') && getComputedStyle(document.getElementById('jmWrap')).display === 'none' && getComputedStyle(document.getElementById('rvSum')).display === 'none' && !!document.getElementById('mzCard')), `@${w} focus mode shows only the step`);
    await p.click('[data-focus]'); await p.waitForTimeout(150);
    /* small steps inside a step, the plain summary, and the off-ramp */
    await p.evaluate(() => { KP.mzFocus = 'bagCore'; KP.mzOpen = 'bagCore'; mzRefresh({}); }); await p.waitForTimeout(250);
    const mt = await p.evaluate(() => ({ n: document.querySelectorAll('#mzCard .mt-b').length, h: (document.querySelector('#mzCard .mt-h') || {}).textContent }));
    if (mt.n) { await p.click('#mzCard .mt-b'); await p.waitForTimeout(150); }
    ok(mt.n >= 2 && (!mt.n || await p.evaluate(() => /1 מתוך/.test(document.querySelector('#mzCard .mt-h').textContent) && Object.keys(Object.values(pth().mt || {})[0] || {}).length === 1)), `@${w} a step is split into small steps that tick and are saved (${mt.h})`);
    await p.evaluate(() => { document.getElementById('rvMore').open = true; });
    const sm = await p.evaluate(() => ({ rows: document.querySelectorAll('#rvSum .smy-l li').length, txt: document.getElementById('rvSum').innerText }));
    ok(sm.rows === 3 && /כבר הושג/.test(sm.txt) && /בטיפול עכשיו/.test(sm.txt) && /ממתין אחר כך/.test(sm.txt), `@${w} a plain summary: done, in hand, waiting`);
    await p.click('[data-offr]'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelectorAll('.off-sheet .off-b').length === 3 && /לא קרה כלום/.test(document.querySelector('.off-sheet').innerText)), `@${w} the off-ramp opens calmly with three ways in`);
    await p.click('.off-sheet [data-offc="dir"]'); await p.waitForTimeout(250);
    const off = await p.evaluate(() => ({ same: document.querySelectorAll('.off-sheet [data-kpick]').length, imp: document.querySelectorAll('.off-sheet [data-wzopen]').length, dir: !!document.querySelector('.off-sheet [data-go="dir"]'), bad: /נכשל|כישלון/.test(document.querySelector('.off-sheet').innerText) }));
    ok(off.imp === 2 && off.dir && !off.bad, `@${w} after "my direction changed": roads to improve, a way to re-check the direction (${off.same} other places for the degree), and no word of failure`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `@${w} no sideways scroll`);
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); process.exit(fails ? 1 : 0);
})();
