#!/usr/bin/env node
/* Phase 2 of the road page: the "Now" block (one mission, why now, what it changes), the horizon, everything else folded under "more", and no percent made from counting steps.
   Samples: grade 12 with grades (92 / 640), grade 12 without grades, grade 10, after service without a certificate, two goals; at 390 and 1280.   Run: node tests/quiz-v2/path2.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const PROFILES = {
  'grade 12, grades 92 / 640': { prof: { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' }, sc: { b: 92, p: 640 } },
  'grade 12, no grades': { prof: { bag: 'full', psy: 'plan', heb: 'he', reg: 'c', stage: 'g12' }, sc: null },
  'grade 10': { prof: { bag: 'full', psy: 'no', heb: 'he', reg: 'c', stage: 'g10' }, sc: null },
  'after service, no certificate': { prof: { bag: 'none', psy: 'no', heb: 'he', reg: 'c', stage: 'after' }, sc: null },
  'two goals': { prof: { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' }, sc: { b: 92, p: 640 }, two: true },
};
async function open(b, P, w) {
  const cx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.addInitScript(([P]) => { try { if (!localStorage.getItem('kivun3.prof')) { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(P.prof)); if (P.sc) localStorage.setItem('kivun3.scores', JSON.stringify(P.sc)); } } catch (e) {} }, [P]);
  await p.goto(URL); await p.waitForTimeout(600);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const e = document.querySelector('[data-ppick]'); if (e) e.click(); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
  if (P.two) { await p.evaluate(() => { const d = BY.d20, o = d.of.find(x => x.i !== pth().active && x.i) || d.of[1]; addTarget('d20', (o.i || o)); loadT(pth(), pth().targets[0]); KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(800); }
  p.cx = cx; return p;
}
(async () => {
  const b = await chromium.launch();
  for (const [name, P] of Object.entries(PROFILES)) for (const w of [390, 1280]) {
    console.log(`== ${name} @${w}`);
    const p = await open(b, P, w);
    const r = await p.evaluate(() => { const tab = document.getElementById('kpTab'), m = tab.querySelector('.mz-m'), det = document.getElementById('stMore'), q = tab.querySelector('.kp-qc'), now = tab.querySelector('.mz-now');
      return { now: !!now, h3: tab.querySelectorAll('.mz-m h3').length, prim: tab.querySelectorAll('[data-kmz]').length, status: !!tab.querySelector('.mz-st'), why: /למה עכשיו|דחיתי|כל הצעדים/.test(m ? m.innerText : ''), hz: (!!tab.querySelector('.mz-hz')) === (mzHorizon(plan()).length > 0) && !tab.querySelector('.mz-none'),
        more: !!det && !det.open, stepIn: !!(det && det.querySelector('#kpStep')), pct: /\d+% מהדרך/.test(document.body.innerText), qAfter: q ? !!(now.compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING) : true,
        title: m ? (m.querySelector('h3') || {}).textContent : '', nstg: [...document.querySelectorAll('.nstg')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), ring: document.querySelectorAll('.nring').length, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(r.now && r.h3 === 1 && r.status && r.why, `one mission with its status sentence and "why now": ${r.title}`);
    ok(r.prim <= 1 && r.hz, 'one primary button for the mission; the horizon block is there only when something is dated');
    const h = await p.evaluate(() => { const tab = document.getElementById('kpTab'), t = tab.querySelector('.mz-m h3'), st = tab.querySelector('.mz-st'), fs = e => e ? parseFloat(getComputedStyle(e).fontSize) : 0, map = tab.querySelector('.mz-map [data-ktab="map"]'), btn = tab.querySelector('[data-kmz]');
      return { big: fs(t) > fs(st) + 6 && fs(t) >= 24, labels: [...tab.querySelectorAll('.mz-now h2,.mz-now small')].map(x => x.textContent.trim()).filter(x => /עכשיו/.test(x)).length, map: !!map && !map.closest('details'), stg: /שלבים/.test((tab.querySelector('.mz-stg h2') || {}).textContent || ''), btn: btn ? btn.textContent.trim() : '', gap: (() => { const f = document.querySelector('footer'), m = document.querySelector('.st-more'); return f && m ? Math.round(f.getBoundingClientRect().top - m.getBoundingClientRect().bottom) : 0; })() }; });
    ok(h.big, 'the mission title is larger than the status sentence');
    ok(h.labels === 1, 'one label "now" (no duplicate)');
    ok(h.map && h.stg, 'the map link is under the mission (not inside "more"), and the stage rail has its own heading');
    ok(!/לפתוח את המשימה/.test(h.btn) && h.btn.length > 6, 'the button names the action: ' + h.btn);
    ok(w > 600 || h.gap < 120, `no big empty gap above the footer (${h.gap}px)`);
    ok(r.more && r.stepIn, 'everything else is under "more", closed by default (the big step card is inside)');
    ok(!r.pct && r.ring === 0 && r.nstg.every(t => /שלב \d\/\d/.test(t)), `no percent of the way; the nav shows the stage: ${r.nstg.join(' | ')}`);
    ok(r.qAfter && r.sw, 'a micro-question (when there is one) comes after the mission; no sideways scroll');
    /* "more": keyboard and session memory */
    await p.focus('#stMore > summary'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.getElementById('stMore').open), '"more" opens from the keyboard (Enter on the summary)');
    await p.evaluate(() => { paint(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('stMore').open), 'and stays open when the page is drawn again (session memory)');
    await p.keyboard.press('Escape'); await p.focus('#stMore > summary'); await p.keyboard.press('Space'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !document.getElementById('stMore').open), 'Space closes it again');
    /* postpone the mission for 14 days: another step takes its place, and it survives a reload */
    const t0 = await p.evaluate(() => document.querySelector('[data-kmzskip]') && document.querySelector('[data-kmzskip]').dataset.kmzskip);
    if (t0) {
      await p.click('[data-kmzskip]'); await p.waitForTimeout(400);
      const t1 = await p.evaluate(() => { const e = document.querySelector('[data-kmz],[data-kmzun]'); return e ? (e.dataset.kmz || 'UN') : null; });
      ok(t1 && t1 !== t0, `postponing the mission shows another one (${t0} to ${t1})`);
      ok(await p.evaluate(k => { const P = pth(); return !!P.qs[mzKey(k)] && daysTo(P.qs[mzKey(k)]) > -14; }, t0), 'it is remembered in the path (the same date map as a postponed question)');
      await p.reload(); await p.waitForTimeout(900);
      ok(await p.evaluate(k => mzSnoozed(k), t0), 'and still postponed after a reload');
      await p.evaluate(() => { const pl = plan(); pl.tasks.filter(t => !t.done).forEach(t => { const P = pth(); P.qs[mzKey(t.id)] = todayISO(); }); pthSave(); PLC = null; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
      ok(await p.evaluate(() => !!document.querySelector('[data-kmzun]') && !document.querySelector('[data-kmz]')), 'when every open step is postponed, one button brings them back');
      await p.click('[data-kmzun]'); await p.waitForTimeout(400);
      ok(await p.evaluate(() => !!document.querySelector('[data-kmz]')), 'and a mission is there again');
    }
    /* everything marked: a short congratulation, no empty state */
    const dn = await p.evaluate(() => { const pl = plan(), f = { ...pl, tasks: pl.tasks.map(t => ({ ...t, done: true })) }, d = document.createElement('div'); d.innerHTML = mzNowHTML(f); const m = d.querySelector('.mz-m'); return m ? m.textContent.replace(/\s+/g, ' ') : ''; }); /* a plan with every step done (some steps are marked by the data itself, so they cannot all be ticked by hand) */
    ok(/כל הצעדים/.test(dn) && /כל הכבוד/.test(dn), 'all steps marked: a short congratulation: ' + dn.slice(0, 60));
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  console.log('== the rules (pure)');
  {
    const p = await open(b, PROFILES['grade 12, grades 92 / 640'], 1280);
    const r = await p.evaluate(() => {
      const pl = plan(), tk = (id, o) => pl.tasks.map(t => t.id === id ? { ...t, done: false, ...o } : t), mk = tasks => ({ ...pl, tasks });
      const date = mzPick(mk(tk('eng', { due: '2026-12-03', n: 5 })), { st: 'gap' }), far = mzPick(mk(tk('eng', { due: '2026-12-30', n: 32 })), { st: 'gap' });
      const gap = mzPick(mk(tk('psy', {})), { st: 'gap' }), nogap = mzPick(mk(tk('psy', {})), { st: 'ok' });
      const two = mzPick(mk(tk('eng', { due: '2026-12-03', n: 5 }).map(t => t.id === 'know' ? { ...t, due: '2026-12-01', n: 3 } : t)), null);
      const P = pth(); P.qs[mzKey('know')] = todayISO(); const snz = mzPick(pl, null);
      return { date: [date.t.id, date.why], far: [far.t.id, far.why], gap: [gap.t.id, gap.why], nogap: [nogap.t.id, nogap.why], two: [two.t.id, two.why], snz: snz.t && snz.t.id,
        fx: mzImpact({ id: 'psy' }, { st: 'ok', moves: [{ k: 'psy', fx: 'x' }] }), fx2: mzImpact({ id: 'psy' }, { st: 'gap', moves: [{ k: 'psy', fx: 'מוריד **5**' }] }), fx3: mzImpact({ id: 'know' }, { st: 'gap', moves: [{ k: 'psy', fx: 'y' }] }),
        wins: mtWins(pl).map(x => x.t).join(' | '),
        note1: (progressNote({ done: 1, total: 4, pct: 20, zones: [{ id: 'a', t: 'כיתה י"ב', done: 1, total: 2 }] }, { done: 2, total: 4, pct: 50, zones: [{ id: 'a', t: 'כיתה י"ב', done: 2, total: 2 }] }) || {}).t,
        note2: (progressNote({ done: 3, total: 4, pct: 75, zones: [{ id: 'a', t: 'x', done: 1, total: 2 }] }, { done: 3, total: 4, pct: 75, zones: [{ id: 'a', t: 'x', done: 1, total: 2 }] }) || {}).t || null,
        note3: (progressNote({ done: 3, total: 4, pct: 75, zones: [{ id: 'a', t: 'x', done: 1, total: 2 }, { id: 'b', t: 'y', done: 2, total: 2 }] }, { done: 4, total: 4, pct: 100, zones: [{ id: 'a', t: 'x', done: 2, total: 2 }, { id: 'b', t: 'y', done: 2, total: 2 }] }) || {}).t };
    });
    ok(r.date[0] === 'eng' && r.date[1] === 'date', 'a step with an official date within 21 days comes first: ' + r.date);
    ok(r.far[1] !== 'date', 'a date further than 21 days does not outrank the rest: ' + r.far);
    ok(r.gap[0] === 'psy' && r.gap[1] === 'gap' && r.nogap[1] !== 'gap', 'below the threshold, the step that changes the numbers is next; otherwise the road order: ' + r.gap + ' / ' + r.nogap);
    ok(r.two[0] === 'know', 'two dated steps: the closer date wins: ' + r.two);
    ok(r.snz !== 'know', 'a postponed step is never the mission: ' + r.snz);
    ok(r.fx === '' && r.fx3 === '' && /5/.test(r.fx2), 'an effect on the gap is shown only when the lab model has one for that step');
    ok(!/%/.test(r.wins), 'the nudges carry no percent: ' + r.wins);
    ok(/סיימתי את שלב/.test(r.note1) && !/%/.test(r.note1) && r.note2 === null && /כל הצעדים/.test(r.note3) && !/%/.test(r.note3), 'milestone messages speak of stages and steps: ' + r.note1 + ' / ' + r.note3);
    /* the progress tab */
    await p.evaluate(() => gotoTab('prog')); await p.waitForTimeout(700);
    const pg = await p.evaluate(() => ({ v: [...document.querySelectorAll('.pg-v')].map(x => x.textContent.trim()), pct: /\d+%/.test(document.getElementById('pgChart').innerText) }));
    ok(pg.v.length >= 3 && pg.v.every(t => /^\d+\/\d+$/.test(t)) && !pg.pct, 'the progress tab shows stages with done steps, no percent: ' + pg.v.join(' '));
    await p.cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
