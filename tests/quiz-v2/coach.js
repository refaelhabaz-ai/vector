#!/usr/bin/env node
/* Phase 3a: the coach (rules only) and the Now screen for goals without a computed threshold.
   Weekly check-in and its snooze, calm mode ("tense") and the lost follow-up, the shrunk mission after a week away, the new-grades and closed-gap messages (once), one coach card at a time,
   old saves without the new fields, the floating buttons never over the mission, and what a goal with only published routes / past admits / nothing shows.
   Run: node tests/quiz-v2/coach.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const PROF = { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' };
async function open(b, w, o) {
  o = o || {};
  const cx = await b.newContext({ viewport: { width: w, height: w === 360 ? 640 : w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.addInitScript(([prof, sc]) => { try { if (!localStorage.getItem('kivun3.prof')) { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(prof)); if (sc) localStorage.setItem('kivun3.scores', JSON.stringify(sc)); } } catch (e) {} }, [PROF, o.noScores ? null : { b: 92, p: 640 }]);
  await p.goto(URL); await p.waitForTimeout(600);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1200);
  await p.evaluate(rx => { const l = [...document.querySelectorAll('[data-ppick]')]; const e = (rx && l.find(x => new RegExp(rx).test(x.textContent))) || l[0]; e.click(); }, o.inst || null); await p.waitForTimeout(1500);
  await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
  p.cx = cx; return p;
}
const redraw = p => p.evaluate(() => { PLC = null; KP.view = 'road'; KP.tab = 'now'; render(); }).then(() => p.waitForTimeout(350));
const cards = p => p.evaluate(() => ({ co: document.querySelectorAll('.mz-co').length, q: document.querySelectorAll('.kp-qc:not(.mz-co)').length, wel: document.querySelectorAll('.kp-wel:not(.kp-sn)').length, ci: !!document.querySelector('[data-kci]'), score: !!document.querySelector('.mz-co[role=status]'), lost: !!document.querySelector('[data-kcadd]'), hz: !!document.querySelector('.mz-hz'), soft: !!document.querySelector('.mz-soft'), btn: (document.querySelector('#mzCard .mz-act .btn.primary') || {}).textContent || '' }));
const isoAgo = n => `new Date(Date.now()-${n}*864e5)`;
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1280]) {
    console.log('== the weekly check-in @' + w);
    const p = await open(b, w);
    let c = await cards(p);
    ok(c.ci && c.co === 1, 'a due check-in is shown after the mission, with three answers');
    ok(await p.evaluate(() => { const m = document.querySelector('.mz-now'), k = document.querySelector('[data-kci]').closest('section'); return !!(m.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'and it comes after the mission block');
    await p.click('[data-kci="c"]'); await p.waitForTimeout(300);
    c = await cards(p); const st = await p.evaluate(() => ({ v: pth().ci.v, d: pth().ci.d === todayISO() }));
    ok(!c.ci && st.v === 'c' && st.d, 'answering "calm" stores the day and the answer, and the card goes');
    await redraw(p); ok(!(await cards(p)).ci, 'it does not come back the same week');
    await p.evaluate(() => { pth().ci.d = isoOf(...(d => [d.getFullYear(), d.getMonth() + 1, d.getDate()])(new Date(Date.now() - 8 * 864e5))); pthSave(); }); await redraw(p);
    ok((await cards(p)).ci, 'after 7 days it is asked again');
    await p.click('[data-kcinow]'); await p.waitForTimeout(300);
    ok(!(await cards(p)).ci && await p.evaluate(() => !!pth().qs.ci), '"not now" snoozes it (kept like a postponed question)');
    await p.evaluate(() => { const d = new Date(Date.now() - 15 * 864e5); pth().qs.ci = isoOf(d.getFullYear(), d.getMonth() + 1, d.getDate()); pthSave(); }); await redraw(p);
    ok((await cards(p)).ci, 'and it returns after the snooze');

    console.log('== calm mode ("tense") @' + w);
    await p.click('[data-kci="t"]'); await p.waitForTimeout(400);
    c = await cards(p);
    ok(c.q === 0 && /^בקטן/.test(c.btn) && await p.evaluate(() => !!document.querySelector('.mz-page.calm')), `calm mode: only the mission, no small question, a smaller start ("${c.btn.slice(0, 30)}"), quieter motion`);
    await p.evaluate(() => { const d = new Date(Date.now() - 8 * 864e5); pth().ci.d = isoOf(d.getFullYear(), d.getMonth() + 1, d.getDate()); pthSave(); }); await redraw(p);
    ok(await p.evaluate(() => !document.querySelector('.mz-page.calm')), 'after 7 days the calm mode is over');

    console.log('== "lost" @' + w);
    await p.evaluate(() => { pth().ci = null; delete pth().qs.ci; pthSave(); }); await redraw(p);
    await p.click('[data-kci="l"]'); await p.waitForTimeout(400);
    c = await cards(p);
    ok(c.lost && await p.evaluate(() => !!document.querySelector('.mz-co [data-go="dir"]')) && await p.evaluate(() => !!document.querySelector('#mzCard [data-kmzopen]')), 'a kind message with "back to the direction questionnaire" and "choose another goal"; the mission is still there');
    await p.click('[data-kcadd]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => KP.wiz.active === true), '"choose another goal" opens the goal wizard');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  {
    console.log('== a week away, new grades, one card at a time');
    const p = await open(b, 390);
    await p.evaluate(() => { const d = new Date(Date.now() - 2 * 864e5); pth().ci = { d: isoOf(d.getFullYear(), d.getMonth() + 1, d.getDate()), v: 'c' }; pthSave(); KP.away = 10; KP.wbDone = false; }); await redraw(p);
    let c = await cards(p);
    ok(c.wel === 1 && c.co === 0 && /^5 דקות/.test(c.btn), `after a week away: the welcome-back card, and the mission shrinks to its smallest start ("${c.btn.slice(0, 30)}")`);
    ok(!/רצף|הפסדת|איבדת/.test(await p.evaluate(() => document.getElementById('kpTab').innerText)), 'no streaks and no "you lost progress"');
    /* new grades: said once; closed gap: celebrated once */
    await p.evaluate(() => { const P = pth(); P.sg = { b: 70, p: 500, g: null, ok: false, t: P.active }; pthSave(); KP.wbDone = false; KP.cmsg = null; }); await redraw(p);
    c = await cards(p);
    ok(c.score && c.wel === 0 && c.ci === false && c.co === 1, 'new grades: ONE message (it wins over the welcome-back and the check-in), nothing else');
    const msg = await p.evaluate(() => document.querySelector('.mz-co[role=status]').innerText.replace(/\s+/g, ' '));
    ok(/מעל הסף/.test(msg) && /משתנים משנה לשנה/.test(msg) && await p.evaluate(() => !!pth().cc), 'a closed gap is celebrated, with "thresholds change", and the day is kept: ' + msg.slice(0, 70));
    await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(400);
    ok(!(await cards(p)).score, 'it does not come back on the next visit');
    await p.evaluate(() => { const P = pth(); P.sg = { b: 70, p: 500, g: null, ok: false, t: P.active }; pthSave(); KP.cmsg = null; }); await redraw(p);
    const again = await p.evaluate(() => (document.querySelector('.mz-co[role=status]') || {}).innerText || '');
    ok(/הציונים התעדכנו/.test(again) && !/כל הכבוד/.test(again), 'the celebration is not repeated; a plain update message instead: ' + again.replace(/\s+/g, ' ').slice(0, 80));
    await p.click('[data-kcoachok]'); await p.waitForTimeout(300);
    ok(!(await cards(p)).score, '"got it" closes it');
    /* the order: check-in before welcome-back before the small question */
    await p.evaluate(() => { pth().ci = null; delete pth().qs.ci; pthSave(); KP.away = 10; KP.wbDone = false; KP.cmsg = null; }); await redraw(p);
    c = await cards(p); ok(c.ci && c.wel === 0 && c.q === 0 && c.co === 1, 'check-in due and a week away: the check-in wins');
    await p.click('[data-kci="c"]'); await p.waitForTimeout(300); c = await cards(p);
    ok(c.wel === 1 && c.co === 0 && c.q === 0, 'then the welcome-back (one card)');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  {
    console.log('== old saves without the new fields');
    const p = await open(b, 390);
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('kivun3.path')); delete x.ci; delete x.sg; delete x.cc; localStorage.setItem('kivun3.path', JSON.stringify(x)); });
    await p.reload(); await p.waitForTimeout(900);
    await p.evaluate(() => { KP.first = false; KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const P = pth(); return { ci: P.ci, sg: !!P.sg, cc: P.cc, mission: !!document.querySelector('#mzCard .mz-t') }; });
    ok(r.ci === null && r.cc === '' && r.mission, 'a path saved before phase 3a loads: no check-in yet, a mission, no errors');
    await p.evaluate(() => { const P = pth(); P.ci = { d: 'garbage', v: 'x' }; P.sg = { b: 'x', p: 9999 }; pthSave(); PTH = null; });
    ok(await p.evaluate(() => { const P = pth(); return P.ci === null && (P.sg === null || (P.sg.b === null && P.sg.p === null)); }), 'damaged coach fields are cleaned on load');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  for (const w of [360, 390]) {
    console.log('== the floating buttons never cover the road page @' + w);
    const p = await open(b, w);
    const r = await p.evaluate(() => {
      const fixed = [...document.querySelectorAll('.vb-launch,.a11y-fab,.vb-tip')].filter(e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect());
      const bad = [], sel = '#mzCard .mz-t,#mzCard .btn,#mzCard .linkbtn,.mz-sb,.mz-bot summary,.mz-rowb';
      for (const e of document.querySelectorAll(sel)) { if (!e.offsetParent || e.closest('details:not([open])')) continue; /* what is folded away cannot be covered */ e.scrollIntoView({ block: 'start', behavior: 'instant' }); const r = e.getBoundingClientRect(); if (fixed.some(f => { const q = [...document.querySelectorAll('.vb-launch,.a11y-fab')].map(x => x.getBoundingClientRect()); return q.some(f2 => Math.min(r.right, f2.right) - Math.max(r.left, f2.left) > 2 && Math.min(r.bottom, f2.bottom) - Math.max(r.top, f2.top) > 2); })) bad.push(e.className || e.tagName); }
      const q = [...document.querySelectorAll('.vb-launch,.a11y-fab')].map(x => Math.round(innerHeight - x.getBoundingClientRect().top));
      return { bad, strip: q, pad: parseFloat(getComputedStyle(document.body).paddingBottom), tip: [...document.querySelectorAll('.vb-tip')].every(e => getComputedStyle(e).display === 'none') };
    });
    ok(r.bad.length === 0, 'the mission, its buttons, the "more" bar and the stage line are never under a floating button' + (r.bad.length ? ': ' + r.bad.join(',') : ''));
    ok(Math.max(...r.strip) <= 64 && r.pad >= 56 && r.tip, `the buttons live in a 56px strip at the bottom (${r.strip.join(',')}px), the page ends above it, the speech bubble stays closed`);
    await p.cx.close();
  }
  console.log('== a goal with no computed threshold');
  {
    const p = await open(b, 390, { inst: 'העברית' });
    const pre = await p.evaluate(() => (document.querySelector('#mzCard .mz-act .btn.primary') || {}).textContent || '');
    await p.click('#mzCard [data-kmzopen]'); await p.waitForTimeout(400);
    const a = await p.evaluate(pre => { const pl = plan(), m = document.getElementById('mzCard'); return { tier: pl.X.q.tier, routes: !!m.querySelector('.mz-routes'), txt: m.innerText.replace(/\s+/g, ' '), btn: pre, dead: /אין לנו חישוב אוטומטי/.test(document.getElementById('kpTab').innerText) }; }, pre);
    ok(a.tier >= 2 && a.routes && !a.dead, 'a published threshold is shown in the opened mission card (no dead end sentence): ' + a.txt.slice(0, 110));
    ok(/הספים משתנים משנה לשנה/.test(a.txt) && /מקור/.test(a.txt) && !/undefined|NaN/.test(a.txt), 'with the "thresholds change" wording and the source');
    ok(/לראות את דרכי הקבלה/.test(a.btn), 'the button names the action: ' + a.btn);
    /* all four shapes, on real data */
    const shapes = await p.evaluate(() => {
      const out = {}, tryOne = (d, i) => { try { setGoal(d.id, i, true, false); PLC = null; const pl = plan(), X = pl.X, h = mzRoutes(pl); return { tier: X.q.tier, routes: (X.V.routes || []).length, pub: !!X.V.pubBest, bench: !!X.q.bench, html: h ? h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : '' }; } catch (e) { return { err: String(e) }; } };
      for (const d of DATA.deg) { for (const o of d.of) { const i = o.i || o; let q; try { q = reqOf(d, i); } catch (e) { continue; }
        const k = q.tier === 2 && (q.routes || []).length ? 'routes' : q.tier === 2 && q.pub && q.pub.length ? 'pub' : q.tier === 3 && q.bench ? 'bench' : q.tier === 3 ? 'none' : '';
        if (k && !out[k]) out[k] = tryOne(d, i); }
        if (out.routes && out.pub && out.bench && out.none) break; }
      return out; });
    ok(shapes.routes && /הדרך הקרובה אליי|דרכי הקבלה שפורסמו/.test(shapes.routes.html) && /(מספיקים|חסרות|מתחת|אי אפשר להשוות|לא משווים)/.test(shapes.routes.html), 'published routes: each is compared with my numbers (above / below / cannot compare): ' + (shapes.routes && shapes.routes.html.slice(0, 120)));
    ok(shapes.pub && /הסף שפורסם/.test(shapes.pub.html), 'a published threshold in a scale I cannot recompute: shown, marked as not compared');
    ok(shapes.bench && /ממוצע המתקבלים/.test(shapes.bench.html) && /לא סף/.test(shapes.bench.html) && /עבודאטה/.test(shapes.bench.html), 'only past admits: labelled "ממוצע המתקבלים", "not a threshold", with its source: ' + (shapes.bench && shapes.bench.html.slice(0, 120)));
    ok(shapes.none && /לא פרסם סף/.test(shapes.none.html) && !/\d{3}/.test(shapes.none.html.replace(/משנה לשנה/g, '')), 'nothing published: it says so, and shows no number');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await p.cx.close();
  }
  {
    const p = await open(b, 390, { noScores: true, inst: 'העברית' });
    const a = await p.evaluate(() => ({ t: document.querySelector('#mzCard .mz-t').textContent, btn: document.querySelector('#mzCard .mz-act .btn.primary').textContent, routes: !!document.querySelector('.mz-routes') }));
    ok(/ציונים/.test(a.t) && /להזין ציונים/.test(a.btn) && !a.routes, 'no numbers: the mission stays "enter grades": ' + a.t);
    await p.cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
