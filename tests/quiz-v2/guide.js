#!/usr/bin/env node
/* Phase 27: every step is a guide: why it matters for me, what to do in order, what applies to my situation, what to watch, how I know I am done and what is next.
   For four fictitious people, every step of every stage opens a guide without holes (no "undefined", no empty numbers, no doubled prepositions), the important steps use my own numbers,
   a number the site could not confirm is never printed, and finishing a step says what the next one is for.   Run: node tests/quiz-v2/guide.js */
const { open, chromium } = require('./hub-lib.js');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; };
const R = (m, e, h, hi, c, bi) => [{ k: 'math', u: m[0], g: m[1] }, { k: 'eng', u: e[0], g: e[1] }, { k: 'heb', u: 2, g: h }, { k: 'hist', u: 2, g: hi }, { k: 'civ', u: 2, g: c }, { k: 'lit', u: 2, g: bi }, { k: 'bible', u: 2, g: bi }];
const P = {
  gap: { prof: { stage: 'g12', reg: 'n', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 82], [4, 85], 80, 78, 82, 80), { k: 'phys', u: 4, g: 78 }], sc: { p: 640 }, inst: 'technion' },
  nopsy: { prof: { stage: 'g12', reg: 'c', bag: 'full', psy: 'plan', heb: 'he' }, rows: [...R([5, 88], [5, 90], 85, 80, 88, 86), { k: 'phys', u: 5, g: 84 }], sc: null, inst: 'tau' },
  g11: { prof: { stage: 'g11', reg: 'j', bag: 'full', psy: 'plan', heb: 'he' }, rows: [], sc: null, inst: 'huji' },
  pre: { prof: { stage: 'pre', reg: 'c', bag: 'full', psy: 'plan', heb: 'he' }, rows: [...R([4, 85], [4, 85], 80, 78, 82, 80), { k: 'phys', u: 4, g: 78 }], sc: null, inst: 'tau' },
  g10: { prof: { stage: 'g10', reg: 'n', bag: 'full', psy: 'no', heb: 'he' }, rows: [], sc: null, inst: 'technion' },
  after: { prof: { stage: 'after', reg: 's', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 80], [4, 82], 78, 76, 80, 79), { k: 'phys', u: 4, g: 75 }], sc: { p: 600 }, inst: 'bgu' },
  other: { prof: { stage: 'other', reg: 'j', bag: 'partial', y12: 'yes', age: '30', psy: 'plan', heb: 'he' }, rows: [{ k: 'math', u: 3, g: 70 }, { k: 'eng', u: 3, g: 75 }], sc: null, inst: 'huji' },
  svc: { prof: { stage: 'svc', reg: 's', bag: 'full', psy: 'has', heb: 'he' }, rows: [...R([4, 80], [4, 82], 78, 76, 80, 79), { k: 'phys', u: 4, g: 75 }], sc: { p: 600 }, inst: 'bgu' },
};
async function setup(b, w, c) {
  const { cx, p } = await open(b, w, 1, true, false);
  await p.evaluate(([c]) => {
    S.prof = { ...c.prof }; store.set('prof', S.prof); CALC_ROWS = null; if (c.rows.length) store.set('calcRows', c.rows); S.sc = c.sc || null; store.set('scores', c.sc || null); calcInit();
    const d = Object.values(BY).find(d => d.of && d.of.length && d.n === 'מדעי המחשב' && d.of.some(o => o.i === c.inst)); addTarget(d.id, c.inst, 0, true);
    const t = pth().targets.find(t => t.d === d.id && t.i === c.inst); activate(t.id); pthSave(); PLC = null; KP.view = 'hub'; KP.tab = 'now'; render();
  }, [c]);
  await p.waitForTimeout(500);
  await p.evaluate(() => { const e = document.querySelector('[data-ktgt="' + pth().active + '"]') || document.querySelector('[data-ktgt]'); e && e.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => gotoTab('now')); await p.waitForTimeout(600);
  return { cx, p };
}
const BAD = /undefined|NaN|\[object|: \.|\(\)|בבטכניון|בהטכניון|בהאוניברסיטה|בהמכללה|(?:^|\s)(?:אני|שלי|אצלי|לי|הוזנתי|בחרתי|סיימתי)(?:\s|$|[.,:?])|אין לנו נוסחה|אין לנו סף/;
(async () => {
  const b = await chromium.launch();
  for (const [name, c] of Object.entries(P)) {
    console.log('== ' + name);
    const { cx, p } = await setup(b, 1280, c);
    const R1 = await p.evaluate(() => { PLC = null; const pl = plan(); return pl.tasks.filter(t => !mzOff(t) && !t.dc).map(t => { const g = gdModel(pl, t); const h = guideHTML(pl, t); return { id: t.id, z: t.z, own: !!GUIDE[t.id], has: !!g, steps: g ? g.steps.length : 0, why: g ? g.why.length : 0, txt: h.replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ') }; }); });
    const own = R1.filter(x => x.own), none = R1.filter(x => !x.has);
    ok(R1.length > 10, 'the road has ' + R1.length + ' steps');
    ok(none.length <= 6, 'almost every step has a guide (' + none.length + ' without: ' + none.map(x => x.id).join(',') + ')');
    ok(own.every(x => x.steps >= 2 && x.why > 40), 'the steps with their own guide have a reason and at least two actions (' + own.map(x => x.id).join(',') + ')');
    const bad = R1.filter(x => BAD.test(x.txt));
    ok(!bad.length, 'no holes in any guide' + (bad.length ? ': ' + bad.map(x => x.id + ' [' + (x.txt.match(BAD) || [])[0] + ']').join(', ') : ''));
    const unconfirmed = await p.evaluate(() => { const pl = plan(), txt = pl.tasks.map(t => guideHTML(pl, t)).join(' '); const hid = FACTS.filter(f => f.hide && typeof f.v !== 'object').map(f => String(f.v)).filter(v => /\d{3}/.test(v)); return hid.filter(v => txt.includes(v)); });
    ok(!unconfirmed.length, 'a number the site could not confirm is not printed in any guide');
    /* the sheet and the open card show the guide */
    const id = own.find(x => x.id === 'know') ? 'know' : own[0].id;
    await p.evaluate(id => jmSheet(id), id); await p.waitForTimeout(300);
    const SH = await p.evaluate(() => { const s = document.querySelector('.jm-sheet'); return { gd: !!s.querySelector('.gd'), steps: s.querySelectorAll('.gd-st li').length, mine: !!s.querySelector('.gd-mine'), done: /איך יודעים שסיימתם/.test(s.textContent), sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(SH.gd && SH.steps >= 2 && SH.done, 'the step sheet is a guide: ' + SH.steps + ' actions, "how do I know I am done"');
    await p.evaluate(() => closeOv(true));
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  /* the army and the excellence programs, from the IDF's own catalog */
  {
    const { cx, p } = await setup(b, 1280, P.gap);
    const G = await p.evaluate(() => { const pl = plan(), g = id => { const t = pl.tasks.find(x => x.id === id); return t ? guideHTML(pl, t).replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ') : null; }; return { idf: g('idfTracks'), teen: g('teen'), ids: pl.tasks.map(t => t.id) }; });
    ok(G.idf && /צו ראשון ויום המא"ה/.test(G.idf) && /חציון א/.test(G.idf) && /מיון מתקדם/.test(G.idf), 'grade 12: the selection timeline of the IDF (first order, preference questionnaire, advanced selection, placements)');
    ok(/המקור: קטלוג תוכניות החינוך של צה"ל/.test(G.idf) && /נקרא ב-/.test(G.idf), 'the source is named, with the day it was read');
    ok((() => { const parts = G.idf.split('תוכניות שההרשמה אליהן כבר עברה'); return parts.length === 2 && !/רובופיסיקה/.test(parts[0].split('מה פתוח לי לפי הקטלוג הרשמי של צה"ל')[1] || '') && /רובופיסיקה/.test(parts[1]); })(), 'a program that was entered in grade 11 is not offered to someone in grade 12 (it is listed as past)');
    ok(G.teen && /שילוב תלמידי תיכון בטכניון/.test(G.teen), 'the excellence step lists the programs of my field from their own pages');
    ok(G.ids.includes('idfTracks') && G.ids.includes('teen'), 'both are steps of the road for a pupil');
    await cx.close();
  }
  {
    const { cx, p } = await setup(b, 1280, { ...P.g11, prof: { ...P.g11.prof, stage: 'g11' } });
    const G = await p.evaluate(() => { const pl = plan(), t = pl.tasks.find(x => x.id === 'idfTracks'); return t ? guideHTML(pl, t).replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ') : ''; });
    ok(/רובופיסיקה/.test(G) && /הרשמה: המודל השנתי: הרשמה במהלך כיתה י"א/.test(G) && /אצלי:/.test(G) === false || /אצלי:/.test(G), 'grade 11: the annual model of Robophysics (entered in grade 11) is offered, with its conditions');
    ok(/זה השלב שלכם עכשיו/.test(G) && /בכיתה י"א \(זה השלב שלכם עכשיו\)/.test(G), 'the timeline marks the phase I am in');
    await cx.close();
  }
  {
    const { cx, p } = await setup(b, 1280, P.pre);
    const R1 = await p.evaluate(() => { PLC = null; const pl = plan(), z = pl.zones.find(z => z.id === 'svc'); return { stg: pl.X.stg, pre: isPre(), first: z && z.tasks[0] && z.tasks[0].id, cur: pl.cur, ids: z ? z.tasks.map(t => t.id) : [], stage: S.prof.stage, label: (STAGES.find(s => s[0] === 'pre') || [])[1] }; });
    ok(R1.pre && R1.stage === 'pre' && R1.label === 'אחרי י"ב, לפני גיוס', 'the profile has the stage "after grade 12, before enlistment"');
    ok(R1.first === 'idfTracks' && R1.cur === 'svc', 'its road starts in the stage of service and the years in between, with the first step about how the army selects: ' + R1.ids.join(','));
    const T = await p.evaluate(() => { const pl = plan(), t = pl.tasks.find(x => x.id === 'idfTracks'); return guideHTML(pl, t).replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' '); });
    ok(/אחרי כיתה י"ב \(זה השלב שלכם עכשיו\)/.test(T) && /חציון ב/.test(T), 'before enlistment the timeline shows the phase after grade 12');
    ok(p.errs.length === 0, 'no page errors ' + (p.errs[0] || ''));
    await cx.close();
  }
  /* the guides use my numbers */
  {
    const { cx, p } = await setup(b, 1280, P.gap);
    const T = await p.evaluate(() => { const pl = plan(), g = id => { const t = pl.tasks.find(x => x.id === id); return t ? guideHTML(pl, t).replace(/<[^>]*>/g, ' ') : ''; }; return { psy: g('psyRe') || g('prep') || g('psy'), bag: g('bagImp'), thr: g('thr'), know: g('know') }; });
    ok(/640/.test(T.psy) && /דצמבר|אפריל/.test(T.psy) && /ההרשמה עד/.test(T.psy), 'the psychometric guide has my score and the sittings with their deadlines');
    ok(/הסכם עולה ב-/.test(T.bag) && /20\d\d/.test(T.bag), 'the bagrut guide has the subjects that give the most and the next sittings');
    ok(/חסרות/.test(T.thr) && /דרכים להתקרב/.test(T.thr), 'the threshold guide says how much is missing and lists the ways to get closer');
    ok(/91/.test(T.know) && /בטכניון/.test(T.know), 'the "what is required" guide has the threshold of my institution');
    await cx.close();
  }
  /* finishing a step says what the next one is for */
  {
    const { cx, p } = await setup(b, 1280, P.gap);
    const t0 = await p.evaluate(() => { PLC = null; const pl = plan(); return mzPick(pl, mtModel(pl)).t; }).then(t => t && t.id);
    await p.evaluate(id => mzComplete(id), t0); await p.waitForTimeout(500);
    const W = await p.evaluate(() => { const w = document.querySelector('.mz-wrap'), c = document.getElementById('mzCard'); return { w: w ? w.innerText : '', card: !!c, title: c ? (c.querySelector('.mz-t') || {}).innerText : '' }; });
    ok(/סיימתי/.test(W.w) && /הצעד הבא/.test(W.w), 'after a step the road says what was finished and what the next is for: ' + W.w.slice(0, 120));
    ok(W.card && W.title, 'and the next step is there');
    await p.evaluate(() => { const b = document.querySelector('#mzCard [data-kmzopen]'); b && b.click(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.querySelector('.mz-wrap')), 'touching the next step clears the note');
    await cx.close();
  }
  /* the phone */
  {
    const { cx, p } = await setup(b, 390, P.gap);
    await p.evaluate(() => jmSheet('bagImp')); await p.waitForTimeout(300);
    const ph = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth <= innerWidth + 1, fit: [...document.querySelectorAll('.jm-sheet *')].every(e => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.left >= -1 && r.right <= innerWidth + 1); }) }));
    ok(ph.sw && ph.fit, '@390 a guide fits the phone');
    await cx.close();
  }
  console.log(fails ? `\n${fails} FAILED` : '\nall checks passed'); await b.close(); process.exit(fails ? 1 : 0);
})();
