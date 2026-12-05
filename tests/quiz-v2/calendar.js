#!/usr/bin/env node
/* Phase 21: the calendar. Whatever I add (a plan, a practice on days I choose, a task) shows itself in the calendar at once; every date is a row that opens one sheet; the plans remember
   the date and the days; nothing is asked twice.   Run: node tests/quiz-v2/calendar.js   */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const calPage = async p => { await p.evaluate(() => gotoTab('cal')); await p.waitForTimeout(600); };
const setDate = (p, sel, n) => p.evaluate(([sel, n]) => { const i = document.querySelector(sel), d = new Date(); d.setDate(d.getDate() + n); i.value = d.toISOString().slice(0, 10); i.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, n]);
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    const { cx, p } = await open(b, w, 1, false, false);
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
    await calPage(p);
    /* English: the days are mine, the preview says what will be added, the button adds it, the calendar shows it */
    await p.evaluate(() => document.querySelector('.cu2-t[data-wzopen="eng"]').click()); await p.waitForTimeout(400);
    await setDate(p, '#tbForm input[type=date]', 60); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelectorAll('.cp-y').length === 7 && /ייווצרו \d+ פריטים/.test(document.getElementById('cpPrev').innerText)), `@${w} the plan asks for a date and the days, and shows what will be added before it is added`);
    await p.evaluate(() => { cpSet('eng', { d: [0, 2, 4] }); document.querySelector('.cp').outerHTML = cpHTML('eng'); cpPrev(); document.querySelector('[data-cpl="eng:60"]').click(); document.querySelector('[data-cpt]').value = '18:30'; document.querySelector('[data-cpt]').dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(150);
    const pv = await p.evaluate(() => ({ n: +(document.getElementById('cpPrev').innerText.match(/ייווצרו (\d+)/) || [0, 0])[1], first: document.querySelector('#cpPrev li').innerText }));
    await p.evaluate(() => document.querySelector('#tbForm button[type=submit]').click()); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const L = pth().dates.filter(x => x.id.startsWith('my-en-')); return { n: L.length, days: [...new Set(L.map(x => new Date(x.d + 'T00:00:00').getDay()))].sort().join(), tm: L.every(x => x.tm === '18:30'), len: L.every(x => x.len === 60), grp: L.every(x => x.grp), sheet: !!document.getElementById('ov'), sel: KC.sel, first: L.map(x => x.d).sort()[0], dots: document.querySelectorAll('.cu-gd.has').length, row: document.querySelectorAll('#cuDP .ce').length, fresh: !!document.querySelector('#cuDP .ce.is-new'), msg: (document.getElementById('toast') || {}).textContent }; });
    ok(r.n === pv.n && r.days === '0,2,4' && r.tm && r.len && r.grp, `@${w} the sessions are on the days I chose (${r.days}), at my hour and length; ${r.n} added, as the preview said`);
    ok(!r.sheet && r.sel === r.first && r.dots >= 3 && r.row >= 1 && r.fresh, `@${w} the sheet closes and the calendar shows it at once: the month, ${r.dots} marked days, the first day selected and its new row marked`);
    ok(/נוספו \d+ שלבים/.test(r.msg || ''), `@${w} a message says how many were added`);
    /* the plan remembers: open again, nothing to type */
    await p.evaluate(() => document.querySelector('.cu2-t[data-wzopen="eng"]').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => /^\d{4}-\d{2}-\d{2}$/.test(document.querySelector('#tbForm input[type=date]').value) && cpGet('eng').d.join() === '0,2,4' && document.querySelector('.cp-ln.on') && /עדכון הלוח/.test(document.querySelector('#tbForm button[type=submit]').textContent)), `@${w} opened again, the plan shows the date, the days, the hour and the length I chose, and the button says "update"`);
    await p.evaluate(() => closeOv(true)); await p.waitForTimeout(200);
    /* a row: the title in full, one sheet with everything */
    const rw = await p.evaluate(() => { const t = document.querySelector('#cuDP .ce-t b'); return { w: Math.round(t.getBoundingClientRect().width), h: Math.round(t.getBoundingClientRect().height) }; });
    ok(rw.w >= 120 && rw.h <= 48, `@${w} the title of a row is in full and not squeezed (${rw.w}px wide, ${rw.h}px high)`);
    await p.evaluate(() => document.querySelector('#cuDP .ce-b').click()); await p.waitForTimeout(350);
    const sh = await p.evaluate(() => { const s = document.querySelector('.ce-sheet'); return { has: !!s, t: s && s.querySelector('h2').textContent, acts: s ? [...s.querySelectorAll('.ce-ac > *, .ce-rm > *, .ce-dn')].map(x => x.textContent.trim()).join('|') : '' }; });
    ok(sh.has && /אנגלית/.test(sh.t) && /עריכה/.test(sh.acts) && /למחר/.test(sh.acts) && /Google/.test(sh.acts) && /מחיקה/.test(sh.acts) && /למדתי/.test(sh.acts), `@${w} a tap on a row opens its sheet: when, done, edit, move, Google, file, delete ("${sh.acts.slice(0, 50)}")`);
    const d0 = await p.evaluate(() => KC.sel);
    await p.evaluate(() => document.querySelector('.ce-sheet [data-cu^="mv:"]').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(d0 => { const n = new Date(d0 + 'T00:00:00'); n.setDate(n.getDate() + 1); return !document.getElementById('ov') && KC.sel === isoD(n); }, d0), `@${w} "tomorrow" moves it a day, closes the sheet, and the calendar goes to the new day`);
    /* delete, with undo */
    await p.evaluate(() => document.querySelector('#cuDP .ce-b').click()); await p.waitForTimeout(300);
    const n0 = await p.evaluate(() => pth().dates.length);
    await p.evaluate(() => document.querySelector('.ce-sheet [data-cu^="del:"]').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(n0 => pth().dates.length === n0 - 1 && !!document.querySelector('#toast .toast-a'), n0), `@${w} delete removes it and offers to take it back`);
    await p.evaluate(() => document.querySelector('#toast .toast-a').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(n0 => pth().dates.length === n0, n0), `@${w} undo brings it back`);
    /* done from the sheet */
    await p.evaluate(() => document.querySelector('#cuDP .ce-b').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('.ce-sheet .ce-dn').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.getElementById('ov') && pth().dates.some(x => x.done)), `@${w} "I studied" in the sheet marks it and closes the sheet`);
    /* the quick line of the day */
    await p.evaluate(() => { const f = document.getElementById('cuQuick'); f.elements.t.value = 'לבדוק מלגות'; f.requestSubmit(); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => pth().dates.some(x => x.t === 'לבדוק מלגות' && x.d === KC.sel && x.kind === 'task') && [...document.querySelectorAll('#cuDP .ce-t b')].some(x => x.textContent === 'לבדוק מלגות')), `@${w} one line on the day adds a task to that day, and it is there at once`);
    /* a sitting I pick keeps the sheet open: the days, the hour and the length are still mine to set */
    await p.evaluate(() => { const P = pth(); P.sess = ''; pthSave(); PLC = null; wzOpen('psy'); }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('[data-pse]')[1].click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!document.getElementById('ov') && document.querySelectorAll('.cp-y').length === 7 && !!pth().sess && cuItems(plan()).some(x => x.id === 'psy-' + pth().sess)), `@${w} choosing a psychometric sitting puts it in the calendar and keeps the plan open, with the days still to choose`);
    await p.evaluate(() => closeOv(true));
    /* the same sitting from the picker offers the preparation plan */
    await p.evaluate(() => { const P = pth(); P.sess = ''; P.pick = P.pick.filter(x => !x.startsWith('psy-')); pthSave(); PLC = null; cuRepaint(); const z = PSYD.find(z => daysTo(z.d) > 40); bagPick('psy-' + z.id); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => /לתכנן הכנה/.test((document.querySelector('#toast .toast-a') || {}).textContent || '') && !!pth().sess), `@${w} picking a psychometric sitting in the list of official dates offers to plan the preparation`);
    await p.evaluate(() => document.querySelector('#toast .toast-a').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.querySelector('#wzOv') && document.querySelectorAll('.cp-y').length === 7), `@${w} and the offer opens the plan with the days`);
    await p.evaluate(() => closeOv(true));
    /* the psychometric: days of my own */
    await p.evaluate(() => { const z = PSYD.find(z => daysTo(z.d) > 40); const P = pth(); P.sess = z.id; pthSave(); PLC = null; cpSet('pp', { d: [1, 4], len: 120 }); document.querySelector('.cu2-t[data-wzopen="psy"]').click(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.querySelectorAll('.cp-y.on').length === 2 && !document.querySelector('[data-psn]') && /הכי|ייווצרו/.test(document.getElementById('cpPrev').innerText)), `@${w} the psychometric preparation lets me choose the days; no more "2, 3 or 4 a week"`);
    await p.evaluate(() => document.querySelector('[data-psbuild]').click()); await p.waitForTimeout(700);
    const pp = await p.evaluate(() => { const L = pth().dates.filter(x => x.id.startsWith('my-pp-')); return { n: L.length, days: [...new Set(L.map(x => new Date(x.d + 'T00:00:00').getDay()))].sort().join(), sheet: !!document.getElementById('ov'), fresh: KC.fresh.size }; });
    ok(pp.n >= 4 && pp.days === '1,4' && !pp.sheet && pp.fresh >= 4, `@${w} the sessions are on Monday and Thursday (${pp.days}), ${pp.n} of them, and the calendar shows them`);
    /* a weekly study of my own, on days I choose */
    await p.evaluate(() => document.querySelector('[data-cu^="add:"]').click()); await p.waitForTimeout(350);
    await p.evaluate(() => { document.querySelector('input[name=cuK][value=study]').click(); document.getElementById('cuT').value = 'חזרה על מתמטיקה'; const c = document.getElementById('cuRp'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('cuRn').value = '3'; document.querySelectorAll('input[name=rd]').forEach(x => { x.checked = ['0', '3'].includes(x.value); }); document.getElementById('cuD').value = isoD(new Date(today0().getTime() + 864e5)); });
    await p.evaluate(() => document.querySelector('#cuForm button[type=submit]').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const L = pth().dates.filter(x => x.t === 'חזרה על מתמטיקה'); return L.length >= 4 && L.length <= 6 && L.every(x => [0, 3].includes(new Date(x.d + 'T00:00:00').getDay())); }), `@${w} adding a weekly study by hand: I choose the days of the week`);
    /* a plan made from the road page: the calendar page is not open, so a message offers to show it, and the tap shows it */
    await p.evaluate(() => { KP.view = 'hub'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const a = pth().active, e = document.querySelector(`[data-ktgt="${a}"]`) || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { gotoTab('now'); pth().dates = pth().dates.filter(x => !x.id.startsWith('my-en-')); pthSave(); PLC = null; KP.mzFocus = 'eng'; KP.mzOpen = 'eng'; mzRefresh({}); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('#mzCard #tbForm') && !!document.querySelector('#mzCard [data-wzopen="eng"]') && !document.querySelector('#mzCard .wz-c,#mzCard .mt-b')), `@${w} the step itself explains and links; the planning form is not in it, and there is nothing to tick`);
    await p.evaluate(() => document.querySelector('#mzCard [data-wzopen="eng"]').click()); await p.waitForTimeout(400);
    await setDate(p, '#tbForm input[type=date]', 45); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('#tbForm button[type=submit]').click()); await p.waitForTimeout(600);
    ok(await p.evaluate(() => !document.getElementById('cuRoot') && /לראות ביומן/.test((document.querySelector('#toast .toast-a') || {}).textContent || '')), `@${w} from the road page the calendar is not open: a message offers "see it in the calendar"`);
    await p.evaluate(() => document.querySelector('#toast .toast-a').click()); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !!document.getElementById('cuRoot') && document.querySelectorAll('.cu-gd.has').length >= 3 && !!document.querySelector('#cuDP .ce.is-new')), `@${w} the tap opens the calendar on the new dates, the first one selected and marked`);
    ok(p.errs.length === 0, `@${w} no page errors ${p.errs.join(' ; ')}`);
    await cx.close();
  }
  /* a long practice plan is one line in the list, and a plan counted back from a near date keeps all its steps */
  {
    const { cx, p } = await open(b, 1280, 1, false, false);
    await p.evaluate(() => { const e = document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
    await calPage(p);
    await p.evaluate(() => { closeOv(true); wzOpen('rg'); }); await p.waitForTimeout(400);
    await setDate(p, '#rgD', 5); await p.click('#rgForm button[type=submit]'); await p.waitForTimeout(700);
    const R1 = await p.evaluate(() => ({ n: pth().dates.filter(x => x.id.startsWith('my-rg-')).length, msg: document.getElementById('toast').innerText, ds: pth().dates.filter(x => x.id.startsWith('my-rg-') && x.kind !== 'event').every(x => x.d >= todayISO()) }));
    ok(R1.n === 4 && R1.ds && /הוזזו לימים הקרובים/.test(R1.msg), 'a plan counted back from a date that is five days away keeps all four steps, moves the ones that fell before today, and says so: ' + R1.msg);
    await p.evaluate(() => { closeOv(true); const P = pth(), d = new Date(); d.setDate(d.getDate() + 30); for (let i = 0; i < 24; i++) { const x = new Date(d); x.setDate(x.getDate() + i * 2); P.dates.push({ id: 'my-pp-t' + i, t: 'הכנה לפסיכומטרי: חשיבה כמותית', d: x.toISOString().slice(0, 10), kind: 'study', grp: 'my-pp-g', len: 90 }); } pthSave(); PLC = null; KC.v = 'list'; cuRepaint(); }); await p.waitForTimeout(400);
    const L = await p.evaluate(() => ({ ser: document.querySelectorAll('.ce-ser').length, top: document.querySelectorAll('#cuMain .cu-gp > .ce-l > li:not(.ce-ser)').length, sum: (document.querySelector('.ce-sb') || {}).innerText, closed: !document.querySelector('.ce-ser details').open }));
    ok(L.ser === 1 && /24 מפגשים/.test(L.sum) && L.closed, 'twenty-four practice sessions are one closed line with their count and dates: ' + (L.sum || '').replace(/\n/g, ' | '));
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
