#!/usr/bin/env node
/* Phase 4: the companion. The road page plans a bagrut improvement with me (subjects, a target grade, a sitting), every choice goes to the calendar, the calendar card shows what is next,
   and the home of my paths is one centered column.   Run: node tests/quiz-v2/path4.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const view = async (p, v) => { await p.evaluate(v => document.getElementById('rvt-' + v).click(), v); await p.waitForTimeout(250); };
const openPlan = async (p, k) => { await view(p, 'plan'); await p.evaluate(k => document.querySelector(`.rp [data-wzopen="${k}"]`).click(), k); await p.waitForTimeout(300); };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false);
    await p.evaluate(() => { calcInit(); CALC_ROWS.splice(0, CALC_ROWS.length, { k: 'math', u: 4, g: 78 }, { k: 'eng', u: 4, g: 84 }, { k: 'heb', u: 2, g: 88 }, { k: 'hist', u: 2, g: 90 }, { k: 'civ', u: 2, g: 86 }, { k: 'lit', u: 2, g: 82 }, { k: 'phys', u: 5, g: 75 }); store.set('calcRows', CALC_ROWS); PLC = null; });
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(900);
    ok(await p.evaluate(() => !!plan().tasks.find(t => t.id === 'bagImp')), `@${w} a person with grades below the threshold gets the improvement step`);
    await view(p, 'plan');
    ok(await p.evaluate(() => !!document.getElementById('mzCal') && /היומן שלי/.test(document.getElementById('mzCal').innerText)), `@${w} the calendar card is in the plan view`);
    await view(p, 'now');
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
    await view(p, 'plan');
    ok(await p.evaluate(() => /המסע שלי/.test(document.getElementById('mzJc').innerText) && /איפה אני/.test(document.getElementById('mzJc').innerText) && /לאן אני הולך/.test(document.getElementById('mzJc').innerText)), `@${w} the journey card: where I am, what is missing, where I am going`);
    await view(p, 'now');
    ok(await p.evaluate(() => document.querySelectorAll('#mzTp li').length >= 1 && /עצה להיום/.test(document.getElementById('mzTp').innerText)), `@${w} tips from my profile and answers`);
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
    await view(p, 'plan');
    ok(await p.evaluate(() => document.querySelectorAll('.rp [data-wzopen]').length === 9), `@${w} the plan view lists nine plans`);
    for (const [k, pre, n] of [['od', 'my-od-', 3], ['yr', 'my-yr-', 7], ['svc', 'my-sv-', 3], ['eng', 'my-en-', 5]]) {
      await p.evaluate(k => document.querySelector(`.rp [data-wzopen="${k}"]`).click(), k); await p.waitForTimeout(250);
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
    await p.evaluate(() => { const P = pth(); P.dates.push({ id: 'my-late1', t: 'משימה שעברה', d: isoD(new Date(today0().getTime() - 3 * 864e5)), kind: 'task' }); pthSave(); PLC = null; mzRefresh({}); }); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !!document.querySelector('[data-mcmove]')), `@${w} a task that slipped shows "move everything to tomorrow"`);
    await p.click('[data-mcmove]'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => pth().dates.find(d => d.id === 'my-late1').d === isoD(new Date(today0().getTime() + 864e5)) && !document.querySelector('[data-mcmove]')), `@${w} and it moves to tomorrow`);
    await view(p, 'plan');
    ok(await p.evaluate(() => /%/.test(document.getElementById('mzJc').innerText)), `@${w} the journey card shows the progress`);
    /* phase 8: the road page in three views */
    await view(p, 'now');
    const rvN = await p.evaluate(() => ({ head: /כיתה/.test(document.getElementById('rvHead').innerText) && /שלב \d מתוך \d/.test(document.getElementById('rvHead').innerText), tabs: [...document.querySelectorAll('.rv-t')].map(x => x.textContent.trim()).join('|'), sel: document.querySelectorAll('.rv-t[aria-selected="true"]').length, guide: /על השלב/.test((document.getElementById('rvGuide') || {}).innerText || '') && /איך עוברים אותו/.test(document.getElementById('rvGuide').innerText) && /איך אני יודע שסיימתי/.test(document.getElementById('rvGuide').innerText), steps: document.querySelectorAll('#rvGuide .rg-s li').length, cur: document.querySelectorAll('#rvGuide .rg-s li.cur').length, mission: !!document.getElementById('mzCard') }));
    ok(rvN.head && rvN.sel === 1 && /עכשיו/.test(rvN.tabs) && /המפה/.test(rvN.tabs) && rvN.mission, `@${w} the header says where I am, three views, the mission is on the first one (${rvN.tabs})`);
    ok(rvN.guide && rvN.steps >= 3 && rvN.cur === 1, `@${w} the stage is explained (what it is for, how to pass it, how I know I am done) with its steps and the one I am on`);
    await view(p, 'map');
    const rvM = await p.evaluate(() => ({ zones: document.querySelectorAll('#rvList > .rm-z').length, z: plan().zones.length, open: [...document.querySelectorAll('#rvList details[open]')].map(d => d.dataset.rz).join(), cur: plan().cur, steps: document.querySelectorAll('#rvList .rm-st').length, all: plan().tasks.filter(t => !mzOff(t)).length, how: document.querySelectorAll('#rvList .rm-d .rg-h').length }));
    ok(rvM.zones === rvM.z && rvM.open === rvM.cur && rvM.steps === rvM.all && rvM.how === rvM.z, `@${w} the map lists every stage (${rvM.zones}) and every step (${rvM.steps}); my stage is open and each stage explains itself`);
    await p.evaluate(() => { const b = document.querySelector('#rvList .rm-st.cur .rm-sb') || document.querySelector('#rvList .rm-sb'); b.click(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => { const x = [...document.querySelectorAll('#rvList .rm-sx')].find(e => !e.hidden); return !!x && x.innerText.length > 40 && !!x.querySelector('[data-stfocus]'); }), `@${w} a step opens to explain itself, and can become the step I am on`);
    await p.evaluate(() => { document.querySelector('#rvList .rm-sx:not([hidden]) [data-stfocus]').click(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => KP.rv === 'now' && !!document.getElementById('mzCard')), `@${w} choosing a step in the map goes back to the first view with that step`);
    await view(p, 'plan');
    ok(await p.evaluate(() => !!document.getElementById('mzCal') && !!document.getElementById('mzJc') && document.querySelectorAll('.rp [data-wzopen]').length === 9), `@${w} the plan view holds the journey, the calendar and the nine plans`);
    await view(p, 'now');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `@${w} no sideways scroll`);
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); process.exit(fails ? 1 : 0);
})();
