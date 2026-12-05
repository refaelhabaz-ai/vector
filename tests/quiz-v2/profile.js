#!/usr/bin/env node
/* The questionnaire adapts to the profile: the engine (the starting point from the subjects, the soft step down for "no route open to me now", the math question skipped)
   and the page (what the first screen says it already knows, the line under the practical questions).   Run: node tests/quiz-v2/profile.js */
const {load}=require('./lib.js');const {chromium}=require('playwright');const path=require('path');
const C=load(['VQ-RESULTS']),{VQ,VQE,VQR}=C;
const URL='file://'+path.join(__dirname,'..','..','index.html');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m);return c};
const top=st=>VQE.rank(st.p)[0];
/* ---- the engine ---- */
console.log('== engine');
const none=VQE.init({}),bio=VQE.init({profile:{subj:[{k:'bio',u:5,g:96},{k:'chem',u:5,g:92}]}}),lit=VQE.init({profile:{subj:[{k:'lit',u:5,g:96},{k:'hist',u:5,g:92}]}}),weak=VQE.init({profile:{subj:[{k:'bio',u:5,g:50}]}});
ok(['health','science','nature'].includes(top(bio)),'strong biology and chemistry lean the start to health/science/nature: '+top(bio));
ok(['create','law','edu'].includes(top(lit)),'strong literature and history lean the start to creative/law/education: '+top(lit));
ok(VQE.W.every(w=>bio.p[w]<=none.p[w]*1.36&&bio.p[w]>=none.p[w]*0.89),'the lean stays small (x0.9 to x1.35): the answers decide');
ok(VQE.W.every(w=>Math.abs(weak.p[w]-none.p[w])<1e-9),'a low grade does not lean the start');
/* the same answers, different profiles: the results differ at the margin, never absurdly */
const A=[{q:'A1',picks:['A1_1']}];
const withA=env=>{const st=VQE.init(env);try{VQE.apply(st,A[0])}catch(e){}return st};
ok(Math.abs(withA({profile:{subj:bio.env.profile.subj}}).p.health-withA({}).p.health)>1e-6,'the profile still counts after an answer');
/* a route that is not open: a small step down for that occupation only */
const st0=VQE.replay([],{}),ids=VQR.scores(st0).slice(0,5).map(x=>x.id),id0=ids[0];
const base=VQR.scores(st0),pen=VQR.scores(Object.assign(VQE.init({profile:{reach:{[id0]:0}}}),{}));
const b0=base.find(x=>x.id===id0),p0=pen.find(x=>x.id===id0);
ok(Math.abs((b0.S-p0.S)-0.05)<1e-9&&p0.rch===0.05,'an occupation with no open route steps down by 0.05 ('+b0.S.toFixed(3)+' to '+p0.S.toFixed(3)+')');
ok(pen.length===base.length&&pen.every(x=>isFinite(x.S)),'it stays in the list: nothing is removed');
ok(pen.filter(x=>x.id!==id0).every(x=>Math.abs(x.S-base.find(y=>y.id===x.id).S)<1e-9),'no other occupation moves');
ok(VQR.scores(VQE.init({profile:{reach:{[id0]:1}}})).find(x=>x.id===id0).rch===0,'an occupation with an open route is not touched');
ok(VQE.eligible(VQ.questions.find(q=>q.id==='P5').rule,Object.assign(VQE.init({profile:{math:5}}),{p:Object.assign({},none.p,{tech:.9})}))===false,'the math question is skipped when the profile has the math units');
/* ---- the page ---- */
(async()=>{
  const b=await chromium.launch();
  const mk=async(w,prof,rows)=>{const ctx=await b.newContext({viewport:{width:w,height:w<500?844:900}}),p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
    await p.addInitScript(([prof,rows])=>{try{localStorage.setItem('kivun3.seenProf','true');localStorage.setItem('kivun3.jnTip','1');localStorage.setItem('kivun3.jrn',JSON.stringify({p:1}));
      if(prof)localStorage.setItem('kivun3.prof',JSON.stringify(prof));if(rows)localStorage.setItem('kivun3.calcRows',JSON.stringify(rows))}catch(e){}},[prof,rows]);
    await p.goto(URL+'#dir');await p.waitForTimeout(900);p.ctx=ctx;return p};
  for(const w of [1280,390]){
    console.log('== page @'+w);
    /* a full profile with grades */
    let p=await mk(w,{stage:'g12',reg:'c',bag:'full',psy:'plan',heb:'he'},[{k:'math',u:5,g:92},{k:'phys',u:5,g:88},{k:'eng',u:4,g:90},{k:'heb',u:2,g:85}]);
    let T=await p.evaluate(()=>{const k=document.querySelector('.qi-k');return {k:!!k,items:k?[...k.querySelectorAll('.qi-kc li')].map(x=>x.textContent):[],text:k?k.textContent:'',goTop:document.querySelector('.qi-go').getBoundingClientRect().bottom,vh:innerHeight,sw:document.documentElement.scrollWidth<=innerWidth+1}});
    ok(T.k&&T.items.includes('כיתה י"ב')&&T.items.some(x=>/תל אביב|מרכז/.test(x))&&T.items.some(x=>/4 מקצועות בגרות/.test(x))&&T.items.some(x=>/פסיכומטרי/.test(x)),'the first screen says what it knows: '+T.items.join(' · '));
    ok(!/למלא פרופיל|להוסיף ציוני בגרות/.test(T.text),'nothing is missing, so no nudge');
    ok(w>700||T.goTop<T.vh,'the start button stays visible without scrolling ('+Math.round(T.goTop)+' of '+T.vh+')');
    ok(T.sw&&p.errs.length===0,'no sideways scroll, no page errors '+(p.errs[0]||''));
    /* the region is in the hint of P1 and P5 (math) is not asked: start, answer a few */
    await p.click('[data-vqstart]');await p.waitForTimeout(500);
    const asked=[];
    for(let g=0;g<40;g++){
      const m=await p.evaluate(()=>VQU.mode);if(m==='res')break;
      if(m==='trans'){await p.click('[data-vqcont]');await p.waitForTimeout(200);continue}
      if(m==='day'||m==='guess'&&false){}
      const id=await p.evaluate(()=>VQU.cur&&VQU.cur.id);if(!id)break;asked.push(id);
      if(id==='P1'){const h=await p.evaluate(()=>(document.querySelector('.dq-h')||{}).textContent||'');ok(/אזור המגורים שלך בפרופיל/.test(h)&&!(await p.$('.vq-reg')),'P1 says the region comes from the profile and does not ask it again: '+h)}
      if(id==='DAY'){break}
      const o=await p.$('[data-vqo]');if(!o){await p.click('[data-vqskip]').catch(()=>{});await p.waitForTimeout(150);continue}
      await o.click();await p.waitForTimeout(80);const nb=await p.$('[data-vqnext]');if(nb&&!(await nb.isDisabled()))await nb.click();await p.waitForTimeout(350)}
    ok(!asked.includes('P5'),'the math question is not asked (the profile has the units)');
    ok(asked.includes('P1'),'P1 was reached');
    await p.ctx.close();
    /* a profile without grades: one nudge, to the grades calculator */
    p=await mk(w,{stage:'g12',reg:'n',bag:'full',psy:'no',heb:'he'},null);
    const N=await p.evaluate(()=>{const k=document.querySelector('.qi-k');return {t:k?k.textContent:'',calc:!!(k&&k.querySelector('[data-go="calc"]'))}});
    ok(/ציוני בגרות/.test(N.t),'no grades yet: the screen offers to add them'+(N.calc?' (a link to the calculator)':''));
    await p.ctx.close();
    /* no profile at all */
    p=await mk(w,null,null);
    const E=await p.evaluate(()=>{const k=document.querySelector('.qi-k');return {t:k?k.textContent:'',btn:!!(k&&k.querySelector('[data-prof]'))}});
    ok(/למלא פרופיל/.test(E.t)&&E.btn,'no profile: the screen offers to fill it (a minute)');
    await p.ctx.close();
    /* no full certificate: the hint of P2 says there are other ways in */
    p=await mk(w,{stage:'after',reg:'s',bag:'partial',y12:'yes',psy:'plan',heb:'he'},null);
    const H=await p.evaluate(()=>{vqLoad();return vqHint(VQE.Q.P2)});
    ok(/דרכי כניסה/.test(H),'P2 for a partial certificate: '+H);
    await p.ctx.close();
    p=await mk(w,{stage:'g10',reg:'j',bag:'full',psy:'plan',heb:'he'},null);
    const H2=await p.evaluate(()=>vqHint(VQE.Q.P2));
    ok(/עוד יש זמן/.test(H2),'P2 for grade 10: '+H2);
    await p.ctx.close();
  }
  console.log(fails?`\n${fails} FAILED`:'\nall checks passed');await b.close();process.exit(fails?1:0)})();
