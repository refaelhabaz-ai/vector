#!/usr/bin/env node
/* Contrast regression test of the questionnaire: fails if any text / background pair, component edge, focus ring or primary button drops under WCAG AA anywhere in the colour journey.
   It runs the same engine as the full audit (contrast-lib.js), in its fast mode: every screen type, the gradient at its start, middle and end, all three accents,
   every state (default, hover, focus, selected, selected + focus, selected + hover, the primary and secondary buttons enabled / hover / focus / disabled), at 360x640 (small phone) and 1280.
   The full audit (11 gradient points, 390 as well): node tests/quiz-v2/contrast-audit.js.
   Also checked here: the primary button is one component on the start screen and in the questions; tap targets are at least 48px; keys 1-9 are hidden on touch screens;
   the helper's bubble does not open over the questions.   Run: node tests/quiz-v2/contrast.js   */
require('./jrn-patch.js');
const { chromium } = require('playwright'), path = require('path'), lib = require('./contrast-lib.js');
const URL = 'file://' + path.join(__dirname, '..', '..', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
(async () => {
  const b = await chromium.launch();
  console.log('== the whole questionnaire against WCAG AA (computed styles + pixels)');
  const t0 = Date.now(), rep = await lib.run(b, { url: URL, fast: true, widths: [360, 1280], tipWait: 0 });
  console.log(`  ${rep.shots} photographs, screens: ${[...new Set(rep.screens.map(s => s.split(':')[1]))].join(', ')} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  const need = ['intro', 'cards', 'choice', 'trans', 'scale', 'guess', 'multi', 'chips', 'day'];
  ok(need.every(n => rep.screens.some(s => s.endsWith(':' + n))), 'every screen type was reached and measured');
  const uniq = {}; rep.violations.forEach(v => { const k = [v.screen, v.w, v.type, v.where, v.el, v.text || '', v.state].join('|'); (uniq[k] = uniq[k] || v); });
  const U = Object.values(uniq);
  ok(U.length === 0, 'zero AA violations in the questionnaire' + (U.length ? ': ' + U.length + ' distinct' : ''));
  U.slice(0, 25).forEach(v => console.log(`      ${v.screen} ${v.w} ${v.state} ${v.type} ${v.where} ${v.el} "${v.text || ''}" ${v.ratio}:1 (need ${v.need}) ${v.fg ? v.fg + ' on ' + v.bg : ''} p=${v.point} g=${v.group}`));

  console.log('== one primary button, comfortable targets, quiet helper');
  for (const w of [360, 1280]) {
    const cx = await b.newContext({ viewport: { width: w, height: w === 360 ? 640 : 900 } }), p = await cx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('kivun3.jrn', JSON.stringify({ p: 1 })); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.jnTip', '1'); localStorage.setItem('kivun3.prof', JSON.stringify({ bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' })); } catch (e) {} });
    await p.goto(URL + '#dir'); await p.waitForTimeout(900);
    const look = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, radius: c.borderTopLeftRadius, weight: c.fontWeight, h: e.getBoundingClientRect().height, dis: e.disabled }; }, sel);
    const start = await look('.qi-go');
    await p.evaluate(() => document.querySelector('[data-vqstart]').click()); await p.waitForTimeout(500);
    /* walk to a screen with the "continue" button (multi / chips) and to the "to the results" button */
    const found = {};
    for (let i = 0; i < 60 && !(found.cont && found.trans); i++) {
      const st = await p.evaluate(() => document.documentElement.dataset.qs);
      if (st === 'day') break;
      if (st === 'trans' && !found.trans) found.trans = await look('[data-vqcont]');
      const g = await look('.vq-go');
      if (g && g.dis) { found.off = found.off || g; await p.evaluate(() => { const x = document.querySelector('.vq-o:not(.vq-sel)'); if (x) x.click(); }); }
      else if (g) { found.cont = found.cont || g; await p.evaluate(() => document.querySelector('.vq-go').click()); }
      else await p.evaluate(() => { const c = document.querySelector('[data-vqcont]'); if (c) return c.click(); const x = document.querySelector('.vq-o:not(.vq-sel),.vq-day'); if (x) x.click(); });
      await p.waitForTimeout(380);
    }
    const same = (a, c) => a && c && a.bg === c.bg && a.color === c.color && a.radius === c.radius && a.weight === c.weight;
    ok(start && same(start, found.cont) && same(start, found.trans), `@${w}: the start, continue and arrival buttons share colour, ink, radius and weight (${start && start.bg} / ${start && start.color})`);
    ok(found.off && found.cont && found.off.bg !== found.cont.bg && found.off.color !== found.cont.color, `@${w}: the disabled continue button looks different from the enabled one`);
    const heights = await p.evaluate(() => [...document.querySelectorAll('.vq-o,.vq-cta,.vq-foot .linkbtn')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)));
    ok(heights.length && Math.min(...heights) >= 48, `@${w}: answers and buttons are at least 48px tall (smallest of ${heights.length}: ${Math.min(...heights)}px)`);
    const tip = await p.evaluate(() => { const t = document.querySelector('.vb-tip'); return t ? getComputedStyle(t).display : 'none'; });
    ok(tip === 'none', `@${w}: the helper's speech bubble stays closed over the questions`);
    const pad = await p.evaluate(() => { const e = document.querySelector('.dirq,.qi'); return e ? parseFloat(getComputedStyle(e).paddingBottom) : 0; });
    ok(pad >= 96, `@${w}: the questionnaire leaves ${Math.round(pad)}px under its last control, so it can scroll clear of the floating buttons`);
    await cx.close();
  }
  {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await cx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('kivun3.jrn', JSON.stringify({ p: 1 })); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.prof', JSON.stringify({ bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' })); } catch (e) {} });
    await p.goto(URL + '#dir'); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('[data-vqstart]').click()); await p.waitForTimeout(500);
    const k = await p.evaluate(() => { const e = document.querySelector('.vq-k'); return e ? getComputedStyle(e).display : 'none'; });
    ok(k === 'none', 'on a touch screen the key hints 1-9 are hidden');
    await cx.close();
  }
  {
    const cx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await cx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('kivun3.jrn', JSON.stringify({ p: 1 })); localStorage.setItem('kivun3.seenProf', 'true'); localStorage.setItem('kivun3.prof', JSON.stringify({ bag: 'full', psy: 'has', heb: 'he', reg: 'c', stage: 'g12' })); } catch (e) {} });
    await p.goto(URL + '#dir'); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('[data-vqstart]').click()); await p.waitForTimeout(500);
    const k = await p.evaluate(() => { const e = document.querySelector('.vq-opts.cards .vq-k,.vq-opts.choice .vq-k'); return e ? getComputedStyle(e).display : 'none'; });
    ok(k !== 'none', 'on desktop the key hints 1-9 stay');
    await cx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
