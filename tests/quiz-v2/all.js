#!/usr/bin/env node
/* The whole suite in one command, one test after the other (never in parallel: the browser tests are slow when the machine is busy), each with its own time limit.
   Run: node tests/quiz-v2/all.js      Exit code 0 only if every test passed.  */
const {spawnSync}=require('child_process');const path=require('path');
const T=[
  ['CSP: the policy hash matches the page script (tools/csp-hash.js)','../../tools/csp-hash.js',20],
  ['engine: personas, invariants, replay, simulation','run.js',120],
  ['results: scores and results against the document','results.js',60],
  ['gender forms: every form, three states','gx.js',30],
  ['routes and degree scores (page)','site.js',90],
  ['integration: adapters, profile, saving (page)','integration.js',240],
  ['review fixes: day screen, focus, results layout, gender (page)','fixes.js',120],
  ['gender across the site: first-person forms on every page (page)','gender-site.js',120],
  ['accounts, stage 1: sign-in against a fake Supabase (page)','../accounts/stage1.js',200],
  ['accounts, stage 2: sync between devices, merge, old accounts (page)','../accounts/stage2.js',300],
  ['accounts, stage 3: the questionnaire in the account (page)','../accounts/stage3.js',300],
  ['accounts, stage 4: download, delete, texts, live-check script (page)','../accounts/stage4.js',300],
  ['legal pages: privacy.html and terms.html are what index.html produces (tools/build-legal.js)','../../tools/build-legal.js',60,['--check']],
  ['intro texts: index.html is what docs/intro-texts.md produces (tools/build-intros.js)','../../tools/build-intros.js',60,['--check']],
  ['security: CSP in the browser, what it blocks, the frame guard','../security/csp.js',120],
  ['security: XSS fuzz (every place a person\'s text lives, every page)','../security/xss-fuzz.js',300],
  ['screens: personas through the page at 1280 and 360 (page)','ui.js',420],
  ['questionnaire phase 4: several answers on every question, the mirror step, length (engine)','multi.js',60],
  ['region: a person from Beer Sheva who wants to stay close gets degrees that exist in the south (page)','region.js',90],
  ['questionnaire length: the short run against the long run, 1,200 simulated users','shorten.js',120],
  ['journey: the rail, the profile as step 1 (page)','journey.js',120],
  ['road page phase 1: stages instead of percent, hidden future stages and closed programs, goal cards, map tab (page)','path1.js',200],
  ['road page phase 2 rules: the mission pick, the effect on the gap, nudges, milestones, progress tab (page)','path2.js',400],
  ['road page phase 3d: the mission card (open, done with undo, skipped), the skipped list, the grade lab entries, closed extras, the full map (page)','path3.js',600],
  ['road page phase 3f: the mission flow never stops (done / skip through every profile, meanwhile and finished cards, hand-off, undo, the g11 social work case) (page)','flow.js',420],
  ['road page phase 4: the companion (bagrut plan, sittings in the calendar, the calendar card) (page)','path4.js',200],
  ['road page phase 19: a light road (the step, the stages, what is next, the rest folded), the bagrut advice, fog of war (page)','light.js',200],
  ['road page phase 18: decisions, forks that change the road (page)','decide.js',200],
  ['calendar phase 21: what I add shows itself, rows and one sheet per date, plans that remember, days of my own (page)','calendar.js',240],
  ['home of my paths: continue card, questionnaire row, delete with a confirm, empty state, add, height, contrast (page)','home.js',400],
  ['coach: weekly check-in, calm mode, week away, new grades, one card at a time, goals without a computed threshold (page)','coach.js',400],
  ['road page contrast: the Now block, horizon, more bar, stage chip (page)','contrast-road.js',600],
  ['forum: my activity area (page)','forum.js',120],
  ['photos: every page has a photo that exists, is small and is credited (page)','photos.js',60],
  ['perf: scrolling stays on the browser\'s fast path (page)','perf.js',90],
  ['questionnaire design: one calm design: start screen, questions, three days, the way to the results (page)','qdesign.js',240],
  ['the bagrut planner plans together: grades entered in place, recommendations in sechem points, one tap to the plan and the calendar, an honest "even 800" (page)','planner.js',200],
  ['guides: every step explains itself in my situation, with my numbers, and finishing one says what the next is for (page)','guide.js',240],
  ['the advisor of the road: my grades and scores against the target, the ways to get closer compared, per stage (page)','advisor.js',180],
  ['questionnaire and the profile: the start from the subjects, the soft step down, what the first screen knows, hints, no repeated questions (engine + page)','profile.js',150],
  ['day screen: the card is the control, answer data unchanged, back, old saved rejection (page)','day.js',150],
  ['questionnaire contrast: WCAG AA over every screen, the colour journey, accents and states; one primary button (page)','contrast.js',420],
];
const rows=[];let bad=0;const t0=Date.now();
for(const [name,file,limit,args] of T){
  const t=Date.now();const r=spawnSync(process.execPath,[path.join(__dirname,file),...(args||[])],{encoding:'utf8',timeout:limit*1000,killSignal:'SIGKILL',maxBuffer:1<<26,cwd:path.join(__dirname,'..','..')});
  const sec=((Date.now()-t)/1000).toFixed(1),timedOut=r.error&&r.error.code==='ETIMEDOUT',out=(r.stdout||'')+(r.stderr||'');
  /* results.js reports differences from the document as a count; the others fail through their exit code */
  const pass=!timedOut&&r.status===0&&!/check\(s\) (failed|differ)/.test(out);
  if(!pass){bad++;console.log(`\n--- ${file}: ${timedOut?'TIMED OUT after '+limit+'s':'FAILED'}\n`+out.split('\n').filter(l=>/FAIL|ERROR|differ|failed|Error/.test(l)).slice(0,15).join('\n'))}
  rows.push([pass?'PASS':timedOut?'TIMEOUT':'FAIL',sec+'s',name]);console.log(`${pass?'PASS   ':timedOut?'TIMEOUT':'FAIL   '} ${sec.padStart(6)}s  ${name}`);
}
console.log(`\n${bad?bad+' of '+T.length+' failed':'all '+T.length+' passed'} in ${((Date.now()-t0)/1000).toFixed(0)}s`);
process.exit(bad?1:0);
