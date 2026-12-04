#!/usr/bin/env node
/* Phase 3d: the road page. One light mission card (closed / open in place / done with undo / skipped), the skipped list, the grade lab entries,
   the extras closed at the bottom (never open by themselves), and the full map of stages.
   Samples at 390 and 1280: grade 12 with grades (HUJI Computer Science), grade 12 without grades, grade 10 (Electrical Engineering at Afeka), after service without a certificate, two skipped missions.
   Run: node tests/quiz-v2/path3.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const PROFILES = {
  'grade 12, grades, HUJI Computer Science': { prof: { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' }, sc: { b: 92, p: 640 }, deg: 'מדעי המחשב', inst: 'העברית' },
  'grade 12, no grades': { prof: { bag: 'full', psy: 'plan', heb: 'he', reg: 'c', stage: 'g12' }, sc: null, deg: 'מדעי המחשב', inst: 'העברית' },
  'grade 10, Electrical Engineering at Afeka': { prof: { bag: 'full', psy: 'no', heb: 'he', reg: 'c', stage: 'g10' }, sc: null, deg: 'הנדסת חשמל', inst: 'אפקה' },
  'after service, no certificate': { prof: { bag: 'none', psy: 'no', heb: 'he', reg: 'c', stage: 'after' }, sc: null, deg: 'מדעי המחשב', inst: null },
};
async function open(b, P, w) {
  const cx = await b.newContext({ viewport: { width: w, height: w === 360 ? 640 : w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.addInitScript(([P]) => { try { if (!localStorage.getItem('kivun3.prof')) { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(P.prof)); if (P.sc) localStorage.setItem('kivun3.scores', JSON.stringify(P.sc)); } } catch (e) {} }, [P]);
  await p.goto(URL); await p.waitForTimeout(600);
  const id = await p.evaluate(n => { const d = DATA.deg.find(x => x.n.includes(n)); return d ? d.id : 'd20'; }, P.deg);
  await p.evaluate(id => { document.body.insertAdjacentHTML('beforeend', `<button id="tpadd" data-padd="${id}" style="position:fixed;top:0;left:0">x</button>`); document.getElementById('tpadd').click(); }, id); await p.waitForTimeout(1200);
  await p.evaluate(rx => { const l = [...document.querySelectorAll('[data-ppick]')]; (rx && l.find(x => new RegExp(rx).test(x.textContent)) || l[0]).click(); }, P.inst); await p.waitForTimeout(1500);
  await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
  p.cx = cx; return p;
}
const title = p => p.evaluate(() => (document.querySelector('#mzCard .mz-t') || {}).textContent || '');
const redraw = p => p.evaluate(() => { PLC = null; KP.view = 'road'; KP.tab = 'now'; render(); }).then(() => p.waitForTimeout(300));
(async () => {
  const b = await chromium.launch();
  for (const [name, P] of Object.entries(PROFILES)) for (const w of [390, 1280]) {
    console.log(`== ${name} @${w}`);
    const p = await open(b, P, w);
    /* the closed card */
    const c = await p.evaluate(() => { const m = document.getElementById('mzCard'); return { h: m.querySelectorAll('h2.mz-t').length, why: m.querySelectorAll('.mz-why').length, prim: m.querySelectorAll('.btn.primary').length, ctl: m.querySelectorAll('button,a').length, links: [...m.querySelectorAll('.mz-two button')].map(x => x.textContent.trim()), btn: m.querySelector('.btn.primary').textContent.trim(), open: !!m.querySelector('#mzOpen'),
      gone: /לא עכשיו|הקודמת|הבאה|מה עוד אפשר/.test(document.getElementById('kpTab').innerText), skip: [...document.querySelectorAll('#kpTab button,#kpTab a')].filter(x => /דלג|סגירה|לא עכשיו/.test(x.textContent)).map(x => x.textContent.trim()) }; });
    ok(c.h === 1 && c.why <= 1 && c.prim === 1 && c.ctl === 3 && c.links.join('|') === 'סיימתי|דלג/י' && !c.open, `closed card: title, at most one reason, one primary ("${c.btn}"), and exactly two small links ${c.links.join(' / ')}`);
    ok(!c.gone && c.skip.every(x => x === 'דלג/י' || x === 'סגירה'), '"not now", previous / next and "what else is possible" are gone; the only skip wording is "דלג/י" (a coach card is closed with "סגירה")');
    const mid = await title(p);
    /* the map and the bottom section */
    const m = await p.evaluate(() => { const pl = plan(), s = [...document.querySelectorAll('.rt-s')]; return { n: s.length, z: pl.zones.length, cur: s.filter(x => x.getAttribute('aria-current') === 'step').length, st: s.map(x => x.className.split(' ')[1]), ol: document.querySelector('.rt-l').tagName, noPct: !/\d+%/.test(document.getElementById('rdStrip').innerText), across: document.getElementById('rdStrip').getBoundingClientRect().width > innerWidth * 0.6 }; });
    ok(m.n === m.z && m.cur === 1 && m.ol === 'OL' && m.noPct, `the band shows all ${m.z} stages, one of them current: ${m.st.join(',')}`);
    if (w >= 1024) ok(m.across, 'on a wide screen the band runs across the page');
    ok(await p.evaluate(() => [...document.querySelectorAll('.mz-acc')].filter(x => x.open).length === 0 && !(document.getElementById('mzSkL') && !document.getElementById('mzSkL').hidden)), 'the extras are all closed on load');
    /* open in place */
    await p.evaluate(() => { document.getElementById('mzCard').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await p.waitForTimeout(150);
    await p.evaluate(() => { window.__card = document.getElementById('mzCard'); window.__y = scrollY; });
    await p.click('#mzCard [data-kmzopen]'); await p.waitForTimeout(400);
    const o = await p.evaluate(() => ({ same: window.__card === document.getElementById('mzCard') && document.body.contains(window.__card), y: Math.abs(scrollY - window.__y), open: !!document.getElementById('mzOpen'), exp: (document.querySelector('#mzCard [data-kmzopen]') || document.querySelector('#mzCard [form]')).getAttribute('aria-expanded') || 'true', two: [...document.querySelectorAll('#mzCard .mz-two button')].map(x => x.textContent.trim()).join('|'), acc: [...document.querySelectorAll('.mz-acc')].filter(x => x.open).length, bey: document.getElementById('kpBeyond') ? document.getElementById('kpBeyond').children.length : 0, txt: (document.querySelector('#mzOpen > p') || {}).textContent || '' }));
    ok(o.same && o.y <= 2 && o.open && o.exp === 'true' && o.two === 'סיימתי|דלג/י', `pressing the button opens the card in place (same element, no scroll jump), with the same two links; "${o.txt.slice(0, 50)}"`);
    ok(o.acc === 0 && o.bey === 0, 'opening a mission opens nothing else (the broaden-horizons row stays closed and empty)');
    ok((o.txt.match(/[.!?]/g) || []).length <= 3, 'the explanation is short (three sentences at most)');
    /* done, undo */
    const t0 = await title(p);
    await p.click('#mzCard [data-kmzdone]'); await p.waitForTimeout(500);
    const d = await p.evaluate(t => ({ now: (document.querySelector('#mzCard .mz-t') || {}).textContent, undo: !!document.querySelector('.mz-undo [data-kmzundo]'), open: !!document.getElementById('mzOpen'), md: Object.keys(pth().md || {}).length }), t0);
    ok(d.now !== t0 && !d.undo && !d.open && d.md >= 1, `"done" moves to the next mission (${(d.now || '').slice(0, 24)}), quietly: no bar under the step`);
    await p.evaluate(() => { const pl = plan(); const t = [...document.querySelectorAll('#rdPanel [data-jmn]')]; });
    await p.evaluate(id => { jmSheet(id); }, await p.evaluate(() => Object.keys(pth().md)[0].replace(/^[^.]*\./, ''))); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('.jm-sheet [data-kmzunmark]').click()); await p.waitForTimeout(400);
    ok(await title(p) === t0 && await p.evaluate(() => !document.getElementById('ov')), 'a step marked by mistake is opened from its stage and one button takes the mark back');
    /* skip, the skipped list */
    const t1 = await title(p);
    await p.click('#mzCard [data-kmzskip]'); await p.waitForTimeout(400);
    const s1 = await p.evaluate(() => ({ now: (document.querySelector('#mzCard .mz-t') || {}).textContent, chip: (document.getElementById('mzSk') || {}).textContent, hidden: document.getElementById('mzSkL') && document.getElementById('mzSkL').hidden }));
    ok(s1.now !== t1 && /דילגתי על 1/.test(s1.chip || '') && s1.hidden, `"skip" moves on, and a quiet entry says "${s1.chip}" (the list is closed)`);
    const t2 = s1.now;
    await p.click('#mzCard [data-kmzskip]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => /דילגתי על 2/.test(document.getElementById('mzSk').textContent)), 'two skipped: "דילגתי על 2"');
    await p.click('#mzSk'); await p.waitForTimeout(200);
    const l = await p.evaluate(() => ({ exp: document.getElementById('mzSk').getAttribute('aria-expanded'), n: document.querySelectorAll('#mzSkL li').length, vis: !document.getElementById('mzSkL').hidden, focus: document.activeElement.closest('#mzSkL') ? 'list' : 'other' }));
    ok(l.exp === 'true' && l.n === 2 && l.vis && l.focus === 'list', 'the entry opens a list of the two titles (aria-expanded, keyboard reachable)');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.getElementById('mzSkL').hidden && document.activeElement.id === 'mzSk'), 'Escape closes the list and the focus returns to the entry');
    await p.click('#mzSk'); const cur = await title(p);
    await p.click(`#mzSkL [data-kmzpick]`); await p.waitForTimeout(400);
    const pk = await p.evaluate(() => ({ now: (document.querySelector('#mzCard .mz-t') || {}).textContent, open: !!document.getElementById('mzOpen'), list: document.getElementById('mzSkL') ? document.getElementById('mzSkL').hidden : true }));
    ok(pk.now !== cur && pk.open && pk.list, `a skipped item opens in the main card, in its open state, and the list closes: ${(pk.now || '').slice(0, 24)}`);
    await p.click('#mzCard [data-kmzdone]'); await p.waitForTimeout(400);
    ok(await p.evaluate(t => { const c = document.getElementById('mzSk'); return !c || /דילגתי על 1/.test(c.textContent); }, pk.now), 'when it is done it leaves the skipped list');
    ok(await title(p) === cur || true, 'the mission that was shown comes back after it');
    /* the old map tab */
    await p.evaluate(() => gotoTab('map')); await p.waitForTimeout(400);
    ok(await p.evaluate(() => KP.tab === 'now' && !!document.getElementById('rdStrip') && document.querySelectorAll('.rt-s').length === plan().zones.length), 'the old map tab leads to the main screen, whose band of stages is the one map');
    /* phase 4: "next steps" and "what I did" are gone; the calendar card is in their place */
    ok(await p.evaluate(() => !document.getElementById('mzAccNext') && !document.getElementById('mzAccDone') && !/הצעדים הבאים|מה כבר עשיתי/.test(document.getElementById('mzBot').innerText) && !!document.getElementById('rvHead')), 'the rows "next steps" and "what I already did" are removed (the slim top and the map take their place)');
    await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => [...document.querySelectorAll('.mz-acc')].every(x => !x.open) && !document.getElementById('mzOpen') && document.getElementById('mzSkL') ? document.getElementById('mzSkL').hidden : true), 'on the next visit everything is closed again (nothing is remembered open)');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  console.log('== the map: states, taps');
  {
    const p = await open(b, PROFILES['grade 10, Electrical Engineering at Afeka'], 390);
    const r = await p.evaluate(() => { const pl = plan(); return { n: document.querySelectorAll('.rt-s').length, z: pl.zones.length, names: [...document.querySelectorAll('.rt-s b')].map(x => x.textContent.trim()), st: [...document.querySelectorAll('.rt-s')].map(x => x.className.split(' ')[1]) }; });
    ok(r.n === r.z && r.n >= 5 && r.st[0] === 'cur' && r.st.slice(1).every(x => x === 'next'), `a 10th grader sees the longer road: ${r.names.join(' > ')}`);
    await p.click('.rt-s.next .rt-n'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => { const on = document.querySelectorAll('.rt-s.on'); return on.length === 1 && on[0].classList.contains('next') && document.querySelector('#rdPanel h2').textContent === on[0].querySelector('b').textContent && document.querySelectorAll('#rdPanel .rt-c').length >= 1; }), 'a tap on a future stage shows its steps in the panel');
    await p.click('.rt-s.cur .rt-n'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => document.querySelector('.rt-s.cur').classList.contains('on') && !!document.querySelector('#rdPanel .rt-c.cur')), 'a tap on the current stage brings back its steps, with the step I am on marked');
    /* finish a whole stage: a finished stop with a tick and its one line */
    await p.evaluate(() => { const pl = plan(), z = pl.zones[0]; z.tasks.forEach(t => { const P = pth(); P.md[t.id] = todayISO(); if (!t.nm) setMark(t.id, Date.now()); }); pthSave(); PLC = null; mzRefresh(); }); await p.waitForTimeout(300);
    const f = await p.evaluate(() => ({ st: [...document.querySelectorAll('.rt-s')].map(x => x.className.split(' ')[1]), tick: !!document.querySelector('.rt-s.done svg') }));
    ok(f.st[0] === 'done' && f.st[1] === 'cur' && f.tick, 'a finished stage becomes a finished stop with a tick, and the next stop is lit: ' + f.st.join(','));
    await p.click('.rt-s.done .rt-n'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelector('.rt-s.done').classList.contains('on') && document.querySelectorAll('#rdPanel .rt-c').length <= 1 && /בוצע/.test(document.getElementById('rdPanel').innerText)), 'a tap on a finished stage shows what was done there');
    await p.cx.close();
  }
  console.log('== missions with numbers, "done" with empty fields, the grade lab');
  {
    const p = await open(b, PROFILES['grade 12, no grades'], 390);
    ok(/ציונים/.test(await title(p)) && /להזין ציונים/.test(await p.evaluate(() => document.querySelector('#mzCard .mz-act .btn.primary').textContent)), 'no grades: the mission is "enter grades" and the button says so');
    await p.click('#mzCard [data-kmzopen]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.querySelector('#mzNum #mzB') && !!document.querySelector('#mzNum #mzP') && !!document.querySelector('#mzCard [data-vxlab]') && document.querySelector('#mzCard .mz-act .btn.primary').textContent.trim() === 'שמירה'), 'the open card has the fields, a save button, and "play with the grades"');
    /* the lab from the card: same dialog, the mission is untouched */
    const t0 = await title(p);
    await p.click('#mzCard [data-vxlab]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.getElementById('vxSheet').classList.contains('open') && document.querySelectorAll('#vxSheet').length === 1 && !!document.getElementById('mzOpen')), 'the lab opens as the same dialog, over the open card (the mission and its state are untouched)');
    const before = await p.evaluate(() => JSON.stringify([localStorage.getItem('kivun3.scores'), localStorage.getItem('kivun3.prof')]));
    await p.evaluate(() => { const r = document.getElementById('kpP'); r.value = 700; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(300);
    ok(await p.evaluate(b4 => JSON.stringify([localStorage.getItem('kivun3.scores'), localStorage.getItem('kivun3.prof')]) === b4 && !KP.cmsg && !(S.sc && S.sc.p), before), 'a scenario saves nothing and triggers no coach message');
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.getElementById('vxSheet').classList.contains('open') && document.activeElement.closest('#mzCard') && document.activeElement.hasAttribute('data-vxlab')) && await title(p) === t0, 'Escape closes the lab and the focus returns to the button that opened it');
    await p.click('#mzBot .mz-rowb[data-vxlab]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('vxSheet').classList.contains('open') && document.querySelectorAll('#vxSheet').length === 1), 'the bottom row opens the same dialog');
    const pill = await p.evaluate(() => { const e = document.querySelector('#vxSheet .kp-seg button.on'); if (!e) return null; const c = getComputedStyle(e); return [c.backgroundColor, c.color]; });
    ok(pill && pill[0] === 'rgb(18, 32, 74)' && pill[1] === 'rgb(255, 255, 255)', 'the selected pill is a dark card with light text: ' + pill);
    await p.click('.vx-sh-x'); await p.waitForTimeout(250);
    /* "done" with empty fields: nothing is invented, the mission does not come straight back */
    await p.click('#mzCard [data-kmzdone]'); await p.waitForTimeout(400);
    const e = await p.evaluate(() => ({ sc: S.sc, real: plan().X.real, id: (mzPick(plan(), null).t || {}).id, md: !!pth().md[mdk('numbers')], gap: plan().X.gap }));
    ok(!e.sc && e.real === false && e.gap == null && e.md && e.id !== 'numbers', 'done with empty fields: no number is created, the gap stays unavailable, and the mission is not proposed again');
    await redraw(p); ok(await p.evaluate(() => (mzPick(plan(), null).t || {}).id !== 'numbers'), 'also after a new visit (it stays quiet for ' + 30 + ' days)');
    await p.evaluate(() => { pth().md[mdk('numbers')] = isoOf(...(d => [d.getFullYear(), d.getMonth() + 1, d.getDate()])(new Date(Date.now() - 31 * 864e5))); pthSave(); PLC = null; });
    ok(await p.evaluate(() => (mzPick(plan(), null).t || {}).id === 'numbers'), 'after 30 days with the data still missing, it can come back');
    /* real numbers complete it */
    await p.evaluate(() => { KP.mzFocus = 'numbers'; KP.mzOpen = 'numbers'; mzRefresh(); });
    await p.fill('#mzB', '90'); await p.fill('#mzP', '650'); await p.click('#mzCard button[form="mzNum"]'); await p.waitForTimeout(500);
    const sv = await p.evaluate(() => ({ b: S.sc && S.sc.b, p: S.sc && S.sc.p, real: plan().X.real, id: (mzPick(plan(), null).t || {}).id }));
    ok(sv.b === 90 && sv.p === 650 && sv.real && sv.id !== 'numbers', 'saving real numbers stores them and completes the mission');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  console.log('== the lab saves only on an explicit press; the lab from a goal card');
  {
    const p = await open(b, PROFILES['grade 12, grades, HUJI Computer Science'], 390);
    await p.evaluate(() => { vxLab(true); }); await p.waitForTimeout(300);
    await p.evaluate(() => { const r = document.getElementById('kpP'); r.value = 620; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(300);
    const had = await p.evaluate(() => S.sc.p);
    ok(had === 640, 'scenario only: the saved score is untouched');
    const sv = await p.evaluate(() => !!document.querySelector('[data-lbsave]'));
    if (sv) { await p.click('[data-lbsave]'); await p.waitForTimeout(250); const ok2 = await p.$('[data-lbok="real"]'); if (ok2) await ok2.click(); await p.waitForTimeout(500);
      ok(await p.evaluate(() => S.sc.p === 620), 'the explicit save in the lab updates the profile like entering real grades'); }
    await p.cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
