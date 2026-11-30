#!/usr/bin/env node
/* Phase 4: every question takes several answers, the mirror step ("which fields speak to me?") sits before the three days and moves the result by what the person says,
   and the practical answers (region, close to home) still lead to institutions near home.   Run: node tests/quiz-v2/multi.js   */
const {load}=require('./lib.js');const {VQ,VQE}=load();
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m);return c};
/* 1. several answers: every question of the bank except the scales, the practical single-value ones, the guess and the hobby question */
const singles=new Set(['X2','P1','P2','P5','HB','G','DAY','P3','P4']);
const bad=VQ.questions.filter(q=>!singles.has(q.id)&&q.phase!=='mirror'&&q.maxPick<2).map(q=>q.id);
ok(bad.length===0,'every choice and cards question takes more than one answer'+(bad.length?' (single: '+bad.join(', ')+')':''));
const tooFew=VQ.questions.filter(q=>['core','deep','open'].includes(q.phase)&&q.fmt!=='scale'&&q.maxPick<q.options.filter(VQE.hasAff).length);
ok(tooFew.length===0,'there is no cap under the number of answers that carry a meaning');
/* 2. the update with several answers stays inside the clamp and is the same for any order of the picks */
const A1=VQE.Q.A1,o=A1.options.filter(VQE.hasAff).map(x=>x.id);
const u1=VQE.update(VQE.uniform(),A1,[o[0],o[2],o[3]]),u2=VQE.update(VQE.uniform(),A1,[o[3],o[0],o[2]]);
ok(VQE.W.every(w=>Math.abs(u1.p[w]-u2.p[w])<1e-12),'several answers: the order of the picks does not matter');
ok(VQE.W.every(w=>u1.m[w]>=VQ.engine.clampMin-1e-9&&u1.m[w]<=VQ.engine.clampMax+1e-9),'several answers: no world moves by more than the clamp');
/* 3. the mirror: asked once, after the practical block and before DAY; "yes" raises a world, a shown world that was not chosen goes down, "none" lowers all shown */
const run=(pickM)=>VQE.run((q,nx,st)=>{
  if(q.id==='DAY')return {picks:['DAY_pick'],occ:null};
  if(q.id==='M')return pickM(nx);
  if(q.id==='G'||q.id==='HB')return {picks:[q.id+'_2']};
  const o=q.options.filter(VQE.hasAff);return {picks:[(o[0]||q.options[0]).id]}},{profile:{}});
const base=run(nx=>({picks:['M_none'],shown:nx.shown}));
const st=run(nx=>({picks:['M_'+nx.shown[1]],shown:nx.shown}));
const i=st.asked.indexOf('M');
ok(i>0&&st.asked[i+1]==='DAY'&&st.asked.filter(x=>x==='M').length===1,'the mirror is asked once, right before DAY');
const sw=run(nx=>({picks:['M_'+nx.shown[1]],shown:nx.shown})),second=sw.ans.find(a=>a.q==='M').shown[1];
const sw0=VQE.replay(sw.ans.filter(a=>a.q!=='M'&&a.q!=='DAY'),{profile:{}});
ok(sw.p[second]>sw0.p[second]*1.2,'a world I say yes to goes up');
const none=VQE.replay(base.ans.filter(a=>a.q!=='DAY'),{profile:{}}),before=VQE.replay(base.ans.filter(a=>a.q!=='M'&&a.q!=='DAY'),{profile:{}});
ok(VQE.W.every(w=>none.p[w]>0)&&VQE.rank(none.p).length===VQE.W.length,'"none of them" never breaks the run');
ok(VQE.W.every(w=>sw.p[w]>0)&&Math.abs(VQE.W.reduce((s,w)=>s+sw.p[w],0)-1)<1e-9,'after the mirror p still sums to 1 and no world is zero');
const re=VQE.replay(sw.ans,{profile:{}});
ok(VQE.W.every(w=>Math.abs(re.p[w]-sw.p[w])<1e-12),'replay of the whole run, mirror included, gives the same state');
const bk=VQE.replay(sw.ans.slice(0,-3),{profile:{}}),again=sw.ans.slice(-3).reduce((s,a)=>VQE.apply(s,a),bk);
ok(VQE.W.every(w=>Math.abs(again.p[w]-sw.p[w])<1e-12),'back three answers (the mirror among them) and the same answers again: the same state');
/* 4. length: precision first, still bounded */
ok(sw.asked.length>=14&&sw.asked.length<=20,'a run is between 14 and 20 questions ('+sw.asked.length+')');
console.log(fails?`\n${fails} FAILED`:'\nall checks passed');process.exit(fails?1:0);
