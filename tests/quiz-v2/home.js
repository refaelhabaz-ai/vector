#!/usr/bin/env node
/* Phase 3h: the home of my paths. The continue card opens the last path on its mission; the questionnaire row in both states (results / restart with a confirm / start); deleting a path asks first and removes only that path;
   the empty state; add respects MAXT; the removed blocks are gone; the page is short; AA contrast; no sideways scroll at 360 / 390 / 1280.   Run: node tests/quiz-v2/home.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path'), lib = require('./contrast-lib.js');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const prof = { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' };
const QDONE = () => { const st = VQE.init(vqEnv()), ans = []; for (let g = 0; g < 40; g++) { const nx = VQE.next(st); if (nx.done) break; const Q = VQE.Q[nx.id]; let a; if (nx.id === 'DAY') { const c = VQR.dayCards(st); a = { q: 'DAY', picks: ['DAY_pick'], occ: c[0].occ, never: null }; } else { a = { q: nx.id, picks: Q.fmt === 'multi' ? Q.options.slice(0, Q.maxPick).map(o => o.id) : [Q.options[0].id] }; if (nx.w) a.w = nx.w; } VQE.apply(st, a); ans.push(a); } VQU.answers = ans; VQU.done = Date.now(); vqSave(); VQU.mode = 'intro'; };
async function open(b, w, n, qdone) {
  const cx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.addInitScript(([prof]) => { try { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(prof)); localStorage.setItem('kivun3.scores', '{"b":92,"p":640}'); } catch (e) {} }, [prof]);
  await p.goto(URL); await p.waitForTimeout(500);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1300);
  await p.evaluate(() => { const l = [...document.querySelectorAll('[data-ppick]')], e = l.find(x => /העברית/.test(x.textContent)) || l[0]; if (e) e.click(); }); await p.waitForTimeout(1000);
  if (n > 1) await p.evaluate(n => { const all = Object.values(BY).filter(d => d.of && d.of.length); let k = 0; for (const d of all) { if (pth().targets.length >= n) break; if (d.id === 'd20') continue; addTarget(d.id, d.of[0].i, 0, true); k++; } pthSave(); }, n);
  if (qdone) await p.evaluate(QDONE);
  await p.evaluate(() => { KP.view = 'hub'; KP.tab = 'now'; render(); window.scrollTo(0, 0); }); await p.waitForTimeout(700);
  return { cx, p };
}
(async () => {
  const b = await chromium.launch();
  /* the content of the home, in both questionnaire states */
  let { cx, p } = await open(b, 390, 3, false);
  let H = await p.evaluate(() => ({ rows: document.querySelectorAll('.hb-row').length, hero: !!document.querySelector('.hb-hero,.hb-now,.hb-k,.hb-line'), start: !!document.querySelector('[data-hqstart]'), res: !!document.querySelector('[data-hqres]'),
    gone: ['.st-soon', '.kp-adm', '.kp-hc', '.kp-tag', '.kp-gauge', '.kp-hubtop', '.kp-addnote'].filter(s => document.querySelector(s)), txt: document.body.innerText, h: document.querySelector('.hb-page').getBoundingClientRect().bottom + scrollY, vh: innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1,
    listTop: document.querySelector('.hb-list').getBoundingClientRect().top, row1: document.querySelector('.hb-row').getBoundingClientRect().bottom, qTop: document.querySelector('.hb-q').getBoundingClientRect().top, h1: (document.querySelector('.hb-h') || {}).textContent, add: !!document.querySelector('.hb-add') }));
  ok(H.rows === 3 && !H.hero && H.add && H.h1 === 'המסלולים שלי', 'the title, three path rows and the add button; no hero band and no "continue" card');
  ok(H.start && !H.res, 'questionnaire not done: one line and a start button');
  ok(H.gone.length === 0 && !/מה מחכה לי בקרוב|מה מופיע בכרטיס|פתוח לאחרונה/.test(H.txt), 'the long subtitle, "what is coming", the gauge, the tags and the explanation accordion are gone ' + H.gone.join(','));
  ok(H.h / H.vh <= 2.0, `the home with 3 paths ends within about 2 screens at 390 (${(H.h / H.vh).toFixed(2)} screens; the site footer comes after)`);
  ok(H.listTop < H.vh * 0.4 && H.row1 < H.vh && H.listTop < H.qTop, `the paths list comes first and starts in the first screen (top ${Math.round(H.listTop)}px of ${H.vh}), before the questionnaire`);
  ok(H.sw && p.errs.length === 0, 'no sideways scroll, no page errors ' + (p.errs[0] || ''));
  const nm = await p.evaluate(() => [...document.querySelectorAll('.hb-del')].map(x => x.getAttribute('aria-label')).join('|') + '#' + [...document.querySelectorAll('.hb-open')].every(x => /^להמשיך במסלול/.test(x.getAttribute('aria-label'))));
  ok(/^למחוק את המסלול: .*#true$/.test(nm) && nm.split('|').length === 3, 'the trash buttons and the rows have accessible names');
  await p.click('[data-hqstart]').catch(() => {}); await p.waitForTimeout(300);
  await cx.close();
  /* a path row opens that path on its mission */
  ({ cx, p } = await open(b, 390, 3, true));
  const last = await p.evaluate(() => { const P = pth(), t = P.targets[1]; return { id: t.id, d: BY[t.d].n }; });
  await p.click(`.hb-row[data-id="${last.id}"] .hb-open`); await p.waitForTimeout(700);
  const R = await p.evaluate(() => ({ view: KP.view, act: pth().active, card: !!document.getElementById('mzCard'), h: !!document.getElementById('mzH') }));
  ok(R.view === 'road' && R.act === last.id && R.card && R.h, 'a path row opens that path on its mission card');
  /* the questionnaire row when done: results, restart with a confirm that changes nothing */
  await p.evaluate(() => { KP.view = 'hub'; render(); }); await p.waitForTimeout(400);
  const Q = await p.evaluate(() => ({ res: !!document.querySelector('[data-hqres]'), nw: !!document.querySelector('[data-hqnew]'), start: !!document.querySelector('[data-hqstart]'), t: document.querySelector('.hb-q h2').textContent }));
  ok(Q.res && Q.nw && !Q.start && /^הכיוון שלי:/.test(Q.t), `questionnaire done: "${Q.t}", results and restart`);
  await p.click('[data-hqnew]'); await p.waitForTimeout(400);
  const D = await p.evaluate(() => ({ dlg: !!document.querySelector('#ov[role=dialog]'), t: (document.querySelector('#ov h2') || {}).textContent, ok: !!document.querySelector('[data-hqnewok]'), done: !!VQU.done }));
  ok(D.dlg && D.ok && /להתחיל את השאלון מחדש/.test(D.t) && D.done, 'restart asks first and changes nothing yet');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(!(await p.evaluate(() => !!document.querySelector('#ov'))) && await p.evaluate(() => !!VQU.done && document.activeElement && document.activeElement.hasAttribute('data-hqnew')), 'Escape closes it, the answers stay, the focus returns to the button');
  /* deleting a path */
  const ids = await p.evaluate(() => pth().targets.map(t => t.id)); const victim = ids[1];
  await p.click(`.hb-row[data-id="${victim}"] .hb-del`); await p.waitForTimeout(300);
  const DD = await p.evaluate(() => ({ t: (document.querySelector('#ov h2') || {}).textContent, p: (document.querySelector('#ov p') || {}).textContent, n: pth().targets.length }));
  ok(/למחוק את המסלול הזה\?/.test(DD.t) && /ההתקדמות בו תימחק\. השאלון והמסלולים האחרים לא ישתנו\./.test(DD.p) && DD.n === 3, 'delete asks first, in the agreed words, and nothing is removed yet');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(v => document.activeElement && document.activeElement.getAttribute('data-hbdel') === v, victim) && await p.evaluate(() => pth().targets.length === 3), 'Escape closes it and returns the focus to the trash button, nothing removed');
  await p.click(`.hb-row[data-id="${victim}"] .hb-del`); await p.waitForTimeout(300); await p.click('[data-hbdelok]'); await p.waitForTimeout(700);
  const AF = await p.evaluate(() => ({ ids: pth().targets.map(t => t.id), act: pth().active, q: !!VQU.done, rows: document.querySelectorAll('.hb-row').length }));
  ok(AF.ids.length === 2 && !AF.ids.includes(victim) && AF.ids.includes(ids[0]) && AF.ids.includes(ids[2]) && AF.q && AF.rows === 2 && AF.ids.includes(AF.act), 'only that path is removed, the other two and the questionnaire stay, the active path is valid');
  /* deleting the active path switches properly */
  const act = AF.act; await p.click(`.hb-row[data-id="${act}"] .hb-del`); await p.waitForTimeout(300); await p.click('[data-hbdelok]'); await p.waitForTimeout(700);
  const A2 = await p.evaluate(() => ({ n: pth().targets.length, act: pth().active, has: hasGoal() }));
  ok(A2.n === 1 && A2.act !== act && A2.has, 'deleting the open path moves to the one that is left');
  /* the last one: a friendly empty state */
  const lastId = A2.act; await p.click(`.hb-row[data-id="${lastId}"] .hb-del`); await p.waitForTimeout(300); await p.click('[data-hbdelok]'); await p.waitForTimeout(700);
  const E = await p.evaluate(() => ({ e: !!document.querySelector('.hb-empty'), btn: (document.querySelector('.hb-empty .btn.primary') || {}).textContent, vec: !!document.querySelector('.hb-empty .mz-fv svg'), n: pth() ? pth().targets.length : 0, q: !!VQU.done }));
  ok(E.e && E.btn === 'לבחור יעד' && E.vec && E.n === 0 && E.q, 'deleting the last path shows the empty state with Vecti and "לבחור יעד"; the questionnaire stays');
  await p.click('.hb-empty [data-kadd]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => KP.wiz.active), '"לבחור יעד" starts choosing a goal');
  ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await cx.close();
  /* a finished path: a green chip, the finished card with two actions, the map with every stop done; it never is the one I land on after deleting another */
  ({ cx, p } = await open(b, 390, 3, true));
  const F = await p.evaluate(() => { const P = pth(), ids = P.targets.map(t => t.id); const fin = t => withTarget(t, () => { plan().tasks.forEach(x => { P.md[mdk(x.id)] = todayISO(); setMark(x.id, Date.now()); }); }); fin(P.targets[0]); fin(P.targets[1]); pthSave(); PLC = null; activate(ids[0]); KP.view = 'hub'; render(); return ids; }); await p.waitForTimeout(600);
  const C = await p.evaluate(() => [...document.querySelectorAll('.hb-row')].map(r => ({ id: r.dataset.id, chip: r.querySelector('.hb-chip').textContent.trim(), cls: r.querySelector('.hb-chip').className, ln: r.querySelector('.hb-ln').innerText.replace(/\s+/g, ' ') })));
  ok(C[0].chip === '✓ הושלם' && /fin/.test(C[0].cls) && /סיימתי את המסלול/.test(C[0].ln) && C[1].chip === '✓ הושלם' && C[2].chip !== '✓ הושלם', `finished paths show "✓ הושלם" and "סיימתי את המסלול"; the unfinished one shows its stage (${C.map(c => c.chip).join(' | ')})`);
  await p.click(`.hb-row[data-id="${F[0]}"] .hb-open`); await p.waitForTimeout(700);
  const FC = await p.evaluate(() => { const c = document.getElementById('mzCard'); return { fin: !!(c && c.classList.contains('fin')), go: !!(c && c.querySelector('[data-go="degrees"].btn.primary')), back: !!(c && c.querySelector('[data-khub].mz-sec')), n: c ? c.querySelectorAll('button,a[href]').length : 0, stops: document.querySelectorAll('.mz-s.done').length, all: document.querySelectorAll('.mz-s').length, more: !!document.querySelector('.mz-mend [data-go="degrees"]'), txt: c ? c.innerText : '' }; });
  ok(FC.fin && FC.go && FC.back && FC.n === 2 && FC.stops === FC.all && FC.more, `a finished path still opens: the finished card has "לגלות עוד תארים" and "חזרה למסלולים שלי", every stop of the map is done, the map offers more degrees too`);
  ok(/לגלות עוד תארים/.test(FC.txt) && /לחזור למסלולים שלי/.test(FC.txt), 'the card says it in two short sentences');
  await p.click('#mzCard [data-khub]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => KP.view === 'hub' && !!document.querySelector('.hb-list')), '"חזרה למסלולים שלי" goes back to the paths home');
  await p.click(`.hb-row[data-id="${F[0]}"] .hb-open`); await p.waitForTimeout(600); await p.click('#mzCard [data-go="degrees"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => S.route.v === 'degrees'), '"לגלות עוד תארים" goes to the degrees page');
  await p.evaluate(() => { go('path'); KP.view = 'hub'; render(); }); await p.waitForTimeout(600);
  await p.evaluate(id => { activate(id); KP.view = 'hub'; render(); }, F[0]); await p.waitForTimeout(400);
  await p.click(`.hb-row[data-id="${F[0]}"] .hb-del`); await p.waitForTimeout(300); await p.click('[data-hbdelok]'); await p.waitForTimeout(700);
  ok(await p.evaluate(id => pth().active === id, F[2]), 'after deleting the open path the next open path is the unfinished one, not a finished one');
  ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || '')); await cx.close();
  /* add respects MAXT */
  ({ cx, p } = await open(b, 390, 6, false));
  const M = await p.evaluate(() => ({ n: pth().targets.length, max: MAXT, add: !!document.querySelector('.hb-add'), rows: document.querySelectorAll('.hb-row').length }));
  ok(M.n === M.max && M.rows === M.max && !M.add, `at the maximum (${M.max}) there is no add button`);
  await p.evaluate(() => { const P = pth(); removeTarget(P.targets[0].id); KP.view = 'hub'; render(); }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.querySelector('.hb-add[data-kadd]')), 'below the maximum the add button is back');
  await cx.close();
  /* 1280: one centered column, no sideways scroll; 360 and 390: no sideways scroll; AA */
  for (const [n, q] of [[1, false], [3, true]]) for (const w of [360, 390, 1280]) {
    ({ cx, p } = await open(b, w, n, q));
    const L = await p.evaluate(() => { const a = document.querySelector('.hb-a').getBoundingClientRect(), c = document.querySelector('.hb-b').getBoundingClientRect(); return { two: Math.abs(a.left - c.left) < 4 && a.top > c.top, centered: Math.abs((document.querySelector('.hb-page').getBoundingClientRect().left + document.querySelector('.hb-page').getBoundingClientRect().right) / 2 - innerWidth / 2) < 3 && document.querySelector('footer').getBoundingClientRect().top >= innerHeight - 2, sw: document.documentElement.scrollWidth <= innerWidth + 1, clip: [...document.querySelectorAll('.hb-page *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length }; });
    ok(L.sw && L.clip === 0, `${n} path(s), questionnaire ${q ? 'done' : 'new'} @${w}: nothing overflows the screen`);
    if (w === 1280) ok(L.two && L.centered, `@1280 phase 4: one centered column (paths, then the questionnaire), and the white footer starts below the first screen`);
    if (w !== 360) {
      await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}.vb,.vb-tip,.a11y-fab,.to-top,#toast{display:none!important}' });
      const Hh = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: w, height: Math.min(6000, Hh) }); await p.waitForTimeout(300);
      const data = await p.evaluate(lib.PAGE_COLLECT); await p.addStyleTag({ content: lib.AUDIT_CSS });
      const img = lib.decodePng(await p.screenshot({ type: 'png' }));
      const V = lib.judge(img, data, { screen: 'home', w, state: n + String(q), group: '-', point: '-' }).filter(v => v.type !== 'covered-by-fixed' && !(v.where === 'site chrome' && /foot|credit|fine/.test(v.el)));
      V.forEach(v => console.log('     ', w, v.type, v.el, JSON.stringify(v.text), v.ratio, v.fg, v.bg));
      ok(V.length === 0, `${n} path(s), questionnaire ${q ? 'done' : 'new'} @${w}: ${V.length} AA violations on the page`);
    }
    await cx.close();
  }
  /* the delete dialog and the empty state: AA */
  for (const w of [390, 1280]) {
    ({ cx, p } = await open(b, w, 2, true)); await p.click('.hb-del'); await p.waitForTimeout(400);
    await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}.vb,.vb-tip,.a11y-fab,.to-top,#toast{display:none!important}' });
    const data = await p.evaluate(lib.PAGE_COLLECT); await p.addStyleTag({ content: lib.AUDIT_CSS });
    const img = lib.decodePng(await p.screenshot({ type: 'png' }));
    data.texts = data.texts.filter(t => t.dlg); data.comps = data.comps.filter(c => c.dlg);
    const V = lib.judge(img, data, { screen: 'home', w, state: 'dlg', group: '-', point: '-' }).filter(v => v.type !== 'covered-by-fixed');
    V.forEach(v => console.log('     ', w, v.type, v.el, JSON.stringify(v.text), v.ratio, v.fg, v.bg));
    ok(V.length === 0, `delete dialog @${w}: ${V.length} AA violations`); await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
