/* the setup of home.js (a profile, N paths, the questionnaire done or not), for the tests of the road page */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path'), lib = {};
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const prof = { bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' };
const QDONE = () => { const st = VQE.init(vqEnv()), ans = []; for (let g = 0; g < 40; g++) { const nx = VQE.next(st); if (nx.done) break; const Q = VQE.Q[nx.id]; let a; if (nx.id === 'DAY') { const c = VQR.dayCards(st); a = { q: 'DAY', picks: ['DAY_pick'], occ: c[0].occ, never: null }; } else { a = { q: nx.id, picks: Q.fmt === 'multi' ? Q.options.slice(0, Q.maxPick).map(o => o.id) : [Q.options[0].id] }; if (nx.w) a.w = nx.w; } VQE.apply(st, a); ans.push(a); } VQU.answers = ans; VQU.done = Date.now(); vqSave(); VQU.mode = 'intro'; };
async function open(b, w, n, qdone, askOb) {
  const cx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 } }), p = await cx.newPage();
  p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await p.addInitScript(([prof]) => { try { localStorage.setItem('kivun3.jrn', '{"p":1}'); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify(prof)); localStorage.setItem('kivun3.scores', '{"b":92,"p":640}'); } catch (e) {} }, [prof]);
  await p.goto(URL); await p.waitForTimeout(500);
  await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="tpadd" data-padd="d20" style="position:fixed;top:0;left:0">x</button>'); document.getElementById('tpadd').click(); }); await p.waitForTimeout(1300);
  await p.evaluate(() => { const l = [...document.querySelectorAll('[data-ppick]')], e = l.find(x => /העברית/.test(x.textContent)) || l[0]; if (e) e.click(); }); await p.waitForTimeout(1000);
  if (n > 1) await p.evaluate(n => { const all = Object.values(BY).filter(d => d.of && d.of.length); let k = 0; for (const d of all) { if (pth().targets.length >= n) break; if (d.id === 'd20') continue; addTarget(d.id, d.of[0].i, 0, true); k++; } pthSave(); }, n);
  if (qdone) await p.evaluate(QDONE);
  if (!askOb) await p.evaluate(() => { pth().ob = { f: '', at: '2026-12-01' }; pthSave(); }); /* the first question of the road is tested in onboard.js; the other tests start after it */
  await p.evaluate(() => { KP.view = 'hub'; KP.tab = 'now'; render(); window.scrollTo(0, 0); }); await p.waitForTimeout(700);
  return { cx, p };
}
module.exports={open,QDONE,chromium};
