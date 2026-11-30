#!/usr/bin/env node
/* The practical answers work: a person from Beer Sheva and the south who says "only close to home" is shown degrees that are taught in the south first, and a degree with no institution
   in reach is marked "requires moving" (it is not removed).  Run: node tests/quiz-v2/region.js   */
require('./jrn-patch.js');
const {chromium}=require('playwright'),path=require('path');
const URL='file://'+path.join(__dirname,'..','..','index.html');
let fails=0;const ok=(c,m)=>{if(!c)fails++;console.log((c?'  ok   ':'  FAIL ')+m);return c};
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
  await p.addInitScript(()=>{try{localStorage.setItem('kivun3.jrn','{"p":1}');localStorage.setItem('kivun3.seenProf','true')}catch(e){}});
  await p.goto(URL);await p.waitForTimeout(700);
  const R=await p.evaluate(()=>{
    const out=[];
    for(const w of ['tech','health','nature','biz']){
      const st=VQE.init({profile:{reg:'s'}});let g=0;
      while(g++<40){const nx=VQE.next(st);if(nx.done)break;const q=VQE.Q[nx.id];let a;
        if(nx.id==='DAY'){const c=VQR.dayCards(st);a={q:'DAY',picks:['DAY_pick'],occ:c[0].occ,never:null}}
        else if(nx.id==='M')a={q:'M',picks:['M_'+w],shown:nx.shown};
        else if(nx.id==='P1')a={q:'P1',picks:['P1_1']};
        else if(nx.id==='G'||nx.id==='HB')a={q:nx.id,picks:[nx.id+'_1'],w:nx.w};
        else a={q:nx.id,picks:[[...q.options].sort((x,y)=>((y.aff||{})[w]||0)-((x.aff||{})[w]||0))[0].id]};
        VQE.apply(st,a)}
      const Rr=VQR.results(st),top=Rr.dirs[0];
      for(const o of top.occs.slice(0,3)){const rt=vqRoutes(o.id,st.set,{reg:'s'});
        out.push({w,reloc:st.set.reloc,occ:o.id,list:rt.degrees.map(x=>({n:x.d.n,near:x.near,move:x.tags.some(t=>t.k==='move')}))})}}
    return out});
  ok(R.every(x=>x.reloc===0),'"only close to home" is read as the home region (reloc 0)');
  ok(R.every(x=>x.list.every(d=>d.move===(d.near===0))),'a degree is marked "requires moving" exactly when no institution of it is in reach');
  ok(R.every(x=>{let seenMove=false;for(const d of x.list){if(d.move)seenMove=true;else if(seenMove)return false}return true}),'degrees that are in reach come before the ones that need a move');
  ok(R.filter(x=>x.list.length).every(x=>x.list.some(d=>d.near>0)||x.list.every(d=>d.move)),'every result with degrees offers at least one near degree, or says that all of them need a move');
  ok(R.some(x=>x.list.some(d=>d.near>0)),'at least one result shows a degree with a place in the south');
  ok(p.errs.length===0,'no page errors '+(p.errs[0]||''));
  await b.close();console.log(fails?`\n${fails} FAILED`:'\nall checks passed');process.exit(fails?1:0)})();
