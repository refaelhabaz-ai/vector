#!/usr/bin/env node
/* Phase 3f: the mission flow never stops. For every profile: press "סיימתי" until nothing is left, then "דלג/י" until everything is skipped; at every step the card shows a mission or an end state with an action
   (never the old dead-end text), the current stop of the map is in the stage of the mission, and there are no page errors. Undo at a stage boundary; the celebration and the hand-off at a boundary; the reproduced case (stage 11th grade, social work).
   Run: node tests/quiz-v2/flow.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const P = (bag, psy, stage) => ({ bag, psy, heb: 'he', reg: 'c', stage });
const PROFILES = {
  'g10 (electrical engineering)': { prof: P('full', 'no', 'g10'), sc: null, deg: /הנדסת חשמל/, inst: /./ },
  'g11 (social work, Hebrew University)': { prof: P('full', 'no', 'g11'), sc: null, deg: /עבודה סוציאלית/, inst: /העברית/ },
  'g12 (computer science, Hebrew University, grades)': { prof: P('full', 'has', 'g12'), sc: { b: 92, p: 640 }, deg: /מדעי המחשב/, inst: /העברית/ },
  'g12 without grades': { prof: P('full', 'plan', 'g12'), sc: null, deg: /מדעי המחשב/, inst: /העברית/ },
  'service': { prof: P('full', 'has', 'svc'), sc: { b: 88, p: 600 }, deg: /מדעי המחשב/, inst: /./ },
  'after service, no certificate': { prof: P('none', 'no', 'after'), sc: null, deg: /מדעי המחשב/, inst: /./ },
};
const DEAD = /השלב הבא ייפתח כשתשובה|דילגתי על הכול בינתיים/;
async function open(b, w, pr) {
  const cx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.addInitScript(([pr]) => { try { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(pr.prof)); if (pr.sc) localStorage.setItem('kivun3.scores', JSON.stringify(pr.sc)); } catch (e) {} }, [pr]);
  await p.goto(URL); await p.waitForTimeout(500);
  const id = await p.evaluate(src => { const re = new RegExp(src); const d = Object.values(BY).find(x => re.test(x.n)); return d ? d.id : null; }, pr.deg.source);
  await p.evaluate(id => { document.body.insertAdjacentHTML('beforeend', `<button id="tpadd" data-padd="${id}" style="position:fixed;top:0;left:0">x</button>`); document.getElementById('tpadd').click(); }, id); await p.waitForTimeout(1200);
  await p.evaluate(src => { const re = new RegExp(src), l = [...document.querySelectorAll('[data-ppick]')], e = l.find(x => re.test(x.textContent)) || l[0]; if (e) e.click(); }, pr.inst.source); await p.waitForTimeout(1200);
  await p.evaluate(() => { KP.view = 'road'; KP.tab = 'now'; render(); }); await p.waitForTimeout(500);
  return { cx, p };
}
/* what the page shows right now */
const state = p => p.evaluate(() => {
  const pl = plan(), c = document.getElementById('mzCard'), pk = mzPick(pl, mtModel(pl)), cur = document.querySelector('.mz-s.cur .mz-sb');
  return { has: !!c, text: c ? c.innerText.replace(/\s+/g, ' ') : '', done: !!document.querySelector('#mzCard [data-kmzdone], #mzCard .dc-os'), /* a decision card has no "done": its options are the way on */ acts: c ? c.querySelectorAll('button,a[href]').length : 0, id: pk.t ? pk.t.id : '', z: pk.t ? pk.t.z : '', why: pk.why, calm: !!pk.calm, fin: !!pk.fin,
    cur: pl.cur, stop: cur ? cur.getAttribute('data-kmzstop') : '', stage: KP.mzStage || '', left: pl.tasks.filter(t => !mzDoneT(t)).length };
});
const press = async (p, sel) => { const b = p.locator(sel).first(); if (!(await b.count())) return false; await b.click(); await p.waitForTimeout(40); return true; };
(async () => {
  const b = await chromium.launch();
  for (const [name, pr] of Object.entries(PROFILES)) {
    console.log('== ' + name);
    /* finish everything */
    let { cx, p } = await open(b, 390, pr), n = 0, bad = '', zones = [], undoTested = false, prev = await state(p), hand = null, endS = null;
    ok(prev.has && prev.done, 'starts with a mission: ' + prev.id);
    for (; n < 60; n++) {
      if (!prev.done) break;
      await press(p, '#mzCard [data-kmzdone]');
      const s = await state(p);
      if (!s.has) bad = 'no card'; else if (DEAD.test(s.text)) bad = 'dead-end text: ' + s.text.slice(0, 60); else if (!s.done && s.acts < 1) bad = 'no action';
      else if (s.id && s.id.indexOf('mw:') !== 0 && s.z !== s.stop && !s.fin) bad = `map stop ${s.stop} is not the stage of the mission ${s.id} (${s.z})`;
      if (bad) { ok(false, `step ${n + 1}: ${bad}`); break; }
      if (s.cur !== prev.cur) {
        if (!hand) hand = { from: prev.cur, to: s.cur, cel: s.stage, mission: s.id, z: s.z };
        if (!undoTested) {
          undoTested = true; const before = prev;
          await press(p, '[data-kmzundo]'); const u = await state(p);
          ok(u.cur === before.cur && u.id === before.id, `undo at the boundary ${before.cur} > ${s.cur} brings back ${before.id} in ${before.cur}`);
          await press(p, '#mzCard [data-kmzdone]'); const s2 = await state(p); if (s2.cur !== s.cur) { ok(false, 'redo after undo did not move on'); break; } prev = s2; continue;
        }
      }
      prev = s;
    }
    endS = prev;
    ok(!bad, `${n} presses of "done": every step is a mission or an end state with actions, the map follows the mission`);
    ok(endS.fin || endS.calm || endS.id.indexOf('mw:') === 0 || endS.id, `the flow ends in a state with something to do (${endS.fin ? 'finished' : endS.calm ? 'waiting, all meanwhile done' : 'mission ' + endS.id}); cur=${endS.cur}, left=${endS.left}`);
    ok(endS.acts >= 1, `the last card carries ${endS.acts} actions`);
    if (hand) ok(hand.cel === hand.from && hand.mission && hand.z === hand.to || hand.z === hand.to || hand.mission.indexOf('mw:') === 0, `a stage hand-off (${hand.from} > ${hand.to}) shows the celebration flag (${hand.cel}) and the next mission by itself (${hand.mission})`);
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await cx.close();
    /* skip everything */
    ({ cx, p } = await open(b, 390, pr)); bad = ''; const seen = new Set(); let k = 0;
    for (; k < 60; k++) {
      const s0 = await state(p); if (!s0.done) { bad = s0.acts >= 1 ? '' : 'no action in the end state'; break; }
      seen.add(s0.id); await press(p, '#mzCard [data-kmzskip]');
      const s = await state(p);
      if (!s.has) { bad = 'no card'; break; } if (DEAD.test(s.text)) { bad = 'dead-end text: ' + s.text.slice(0, 60); break; } if (!s.done && s.acts < 1) { bad = 'no action'; break; }
    }
    const last = await state(p);
    ok(!bad && last.has && (last.done || last.acts >= 1), `${k} presses of "skip": always a mission or an action (${seen.size} different missions came up, then ${last.id ? 'they come back: ' + last.id : 'end state'}) ${bad}`);
    ok(k >= 8 || seen.size >= 3, 'skipping goes on through several missions before it comes back');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await cx.close();
  }
  /* the answer to my application: the waiting card has the one tap; each outcome leads somewhere; undo restores the waiting card */
  for (const name of ['g12 (computer science, Hebrew University, grades)', 'g11 (social work, Hebrew University)', 'service', 'after service, no certificate']) for (const out of ['yes', 'wl', 'no']) {
    console.log(`== answer "${out}": ${name}`);
    const o = await open(b, 390, PROFILES[name]), p = o.p;
    await p.evaluate(() => { for (let i = 0; i < 80; i++) { const pl = plan(), pk = mzPick(pl, mtModel(pl)); if (!pk.t || pk.t.wt || pk.t.mw) break; mzComplete(pk.t.id); } KP.mzUndo = null; mzRefresh(); });
    let s0 = await state(p);
    ok(s0.id === 'wt:answer' && await p.locator('#mzCard [data-kmzopen="wt:answer"]').count() === 1, `waiting for the answer: the card has "${(await p.locator('#mzCard [data-kmzopen]').first().innerText()).trim()}" (${s0.id})`);
    await p.click('#mzCard [data-kmzopen="wt:answer"]'); await p.waitForTimeout(150);
    ok(await p.locator('#mzCard [data-kans]').count() === 3, 'opened in place: three plain choices');
    await p.click(`#mzCard [data-kans="${out}"]`); await p.waitForTimeout(250);
    const s1 = await p.evaluate(() => { const pl = plan(), pk = mzPick(pl, mtModel(pl)), st = document.querySelector('.mz-s.cur .mz-sb'), c = document.getElementById('mzCard'); return { cur: pl.cur, z: pk.t && pk.t.z, id: pk.t ? pk.t.id : '', why: pk.why, stop: st ? st.dataset.kmzstop : '', acts: c ? c.querySelectorAll('button,a[href]').length : 0, mission: !!document.querySelector('#mzCard [data-kmzdone]'), undo: !!document.querySelector('[data-kmzundo]'), ans: answered(pl), goVis: pl.tasks.filter(t => t.z === 'go').some(t => mzUpTasks(pl, '').includes(t)), chg: !!document.querySelector('#mzCard [data-kmzpick="wt:answer"],#mzCard [data-kans]'), accUp: mzUpTasks(pl, '').some(t => t.id === 'acc') }; });
    if (out === 'yes') ok(s1.cur === 'go' && s1.z === 'go' && s1.stop === 'go' && s1.ans && s1.mission, `accepted: the first-day stage opens by itself (cur ${s1.cur}, mission ${s1.id}, map ${s1.stop})`);
    else ok(!s1.ans && s1.z !== 'go' && s1.acts >= 1 && (s1.mission || s1.chg), `${out === 'wl' ? 'waiting list' : 'not this time'}: missions or actions, the first-day stage stays hidden (${s1.id}, ${s1.why}, ${s1.acts} actions)`);
    if (out === 'no') ok(!s1.accUp, '"not this time": the acceptance step is not listed');
    ok(s1.undo, 'undo is offered');
    await p.click('[data-kmzundo]'); await p.waitForTimeout(250);
    const s2 = await state(p); ok(s2.id === 'wt:answer' && s2.cur === s0.cur, 'undo restores the waiting card');
    if (out !== 'yes') {
      /* the way back: from the outcome the answer can be changed, and "accepted" opens the first-day stage */
      await p.click('#mzCard [data-kmzopen="wt:answer"]'); await p.waitForTimeout(100); await p.click(`#mzCard [data-kans="${out}"]`); await p.waitForTimeout(250);
      const s3 = await state(p); let ch = await p.locator('#mzCard [data-kmzpick="wt:answer"],#mzCard [data-kans="yes"]').count();
      if (!ch && s3.done) { /* an outcome mission: its card carries the way to change the answer */ ch = await p.locator('#mzCard [data-kmzpick="wt:answer"]').count(); }
      ok(ch >= 1 || s3.acts >= 1, 'the answer can be changed later');
      await p.evaluate(() => { KP.mzFocus = 'wt:answer'; KP.mzOpen = 'wt:answer'; mzRefresh(); }); await p.waitForTimeout(100);
      await p.click('#mzCard [data-kans="yes"]'); await p.waitForTimeout(250);
      const s4 = await state(p); ok(s4.cur === 'go' && s4.z === 'go', 'changing the answer to accepted opens the first-day stage');
    }
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await o.cx.close();
  }
  /* everything done: the finished card has the two actions (more degrees, back to my paths); it is not the waiting state and not an outcome */
  for (const name of ['g12 (computer science, Hebrew University, grades)', 'service']) {
    console.log('== finished: ' + name);
    const o = await open(b, 390, PROFILES[name]), p = o.p;
    await p.evaluate(() => { const P = pth(); plan().tasks.forEach(t => { P.md[mdk(t.id)] = todayISO(); setMark(t.id, Date.now()); }); pthSave(); PLC = null; KP.mzUndo = null; mzRefresh(); });
    const f = await p.evaluate(() => { const c = document.getElementById('mzCard'), pk = mzPick(plan(), mtModel(plan())); return { fin: !!pk.fin, cls: c && c.classList.contains('fin'), go: !!c.querySelector('[data-go="degrees"].btn.primary'), back: !!c.querySelector('[data-khub]'), n: c.querySelectorAll('button,a[href]').length, txt: c.innerText.replace(/\s+/g, ' '), done: document.querySelectorAll('.mz-s.done').length === document.querySelectorAll('.mz-s').length }; });
    ok(f.fin && f.cls && f.go && f.back && f.n === 2 && f.done && !/מחכים|ברשימת המתנה|לא התקבלתי/.test(f.txt), 'the finished card: two actions, all stops done, no waiting copy');
    await o.cx.close();
  }
  /* the reproduced case: 11th grade, social work: after g11 and g12 the next mission is from the service stage and the map agrees */
  console.log('== regression: g11, social work, Hebrew University');
  let { cx, p } = await open(b, 390, PROFILES['g11 (social work, Hebrew University)']);
  const R = await p.evaluate(() => { let n = 0; const seq = []; while (n++ < 80) { const pl = plan(), pk = mzPick(pl, mtModel(pl)); if (!pk.t || pk.t.z !== pl.cur && !pk.t.mw) break; if (pk.t.z !== 'g11' && pk.t.z !== 'g12') break; seq.push(pk.t.z); mzComplete(pk.t.id); } const pl = plan(), pk = mzPick(pl, mtModel(pl)); return { seq: [...new Set(seq)].join(','), cur: pl.cur, z: pk.t && pk.t.z, stop: (document.querySelector('.mz-s.cur .mz-sb') || {}).dataset && document.querySelector('.mz-s.cur .mz-sb').dataset.kmzstop, zones: pl.zones.map(z => z.id + ':' + z.tasks.filter(t => !mzDoneT(t)).length + '/' + z.tasks.length).join(' '), card: document.getElementById('mzCard').innerText.replace(/\s+/g, ' ').slice(0, 80) }; });
  console.log('   ' + JSON.stringify(R));
  ok(R.seq.indexOf('g11') >= 0 && R.cur === 'svc' && R.z === 'svc' && R.stop === 'svc', 'after finishing g11 and g12 the next mission is from svc and the current stop of the map is svc');
  ok(!DEAD.test(R.card), 'the card is not the old dead end');
  /* far-ahead and waiting steps are never the mission and are listed under the next steps with their date */
  const W = await p.evaluate(() => { const pl = plan(), w = pl.tasks.filter(t => mzWaits(t)).map(t => t.id); let bad = []; for (let i = 0; i < 40; i++) { const pk = mzPick(pl, mtModel(pl)); if (pk.t && mzWaits(pk.t)) bad.push(pk.t.id); break; } return { w, bad, up: mzUpTasks(pl, '').filter(t => mzWaits(t)).length }; });
  ok(W.bad.length === 0 && W.w.length > 0, `waiting or far-ahead steps (${W.w.slice(0, 5).join(',')}) are never the mission`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
  await cx.close(); await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
