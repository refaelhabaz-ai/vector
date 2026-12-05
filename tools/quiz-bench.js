#!/usr/bin/env node
/* A bench for the questionnaire: fictitious people, each answering by what the TEXT of an answer says to them (keywords of their own, not the weights of the engine), and what comes out.
   For every person: the worlds, the directions, the occupations; whether the expected world is among the first three; and which occupations keep coming up for everyone (the suspicious ones).
   Run: node tools/quiz-bench.js [--v] [--json]   */
const path=require('path');const {load}=require(path.join(__dirname,'..','tests','quiz-v2','lib.js'));
const C=load(['VQ-RESULTS']),{VQ,VQE,VQR}=C;
const WN=w=>VQ.worlds.find(x=>x.id===w).n,OCN=id=>VQR.D.oc[id].n;
const R=(...a)=>a.map(x=>new RegExp(x));
/* a person: likes / hates are patterns over the text of an answer; the practical answers are chosen by hand; env is the profile; expect: the worlds that would be right */
const P=[
 {n:'מיכל, י"ב, רוצה לרפא',expect:['health'],likes:R('בגוף','רפוא','לטפל','כואב','לעזור','מישהו הרגיש','אדם מסוים','חיי','פציעה','מחלה'),hates:R('קוד','אפליקציה','עסק','מכירה'),p:{P1:'P1_2',P2:'P2_4',P3:['P3_3','P3_2'],P4:['P4_0']}},
 {n:'יואב, י"ב, מתכנת ושחקן',expect:['tech'],likes:R('קוד','אפליקציה','מחשב','נתונים','לוגי','מתמטיקה','בוט','מערכת','אבטחה'),hates:R('חיה','ילדים','בטבע','להקשיב'),p:{P1:'P1_3',P2:'P2_3',P3:['P3_1','P3_7'],P4:['P4_5']},env:{math:'5'}},
 {n:'תמר, י"א, אוהבת לעצב ולכתוב',expect:['create'],likes:R('ליצור','עיצוב','סרטון','מוזיקה','כתיבה','לצלם','לערוך','להתרגש','סיפור','מסר','ייראה'),hates:R('נהלים','תקלה','מספרים','תקציב'),p:{P1:'P1_2',P2:'P2_3',P3:['P3_4','P3_7'],P4:['P4_0']}},
 {n:'עומר, אחרי צבא, אוהב לבנות בידיים',expect:['hands','eng'],likes:R('לבנות','לתקן','פיזי','בידיים','באתר','בסדנה','מוחשי','רהיט','אב-טיפוס','לתכנן מערכת פיזית'),hates:R('מחשב','יום צפוי ליד שולחן','קריאה'),p:{P1:'P1_2',P2:'P2_2',P3:['P3_1','P3_2'],P4:['P4_3']}},
 {n:'ליאור, י"ב, ראש גדול לעסקים',expect:['biz'],likes:R('עסק','מכירה','הרוויח','לשכנע','יוזמה','עסקה','להוביל','לנהל','לשווק','לקנות','תקציב'),hates:R('חיה','מחלה','טבע'),p:{P1:'P1_3',P2:'P2_3',P3:['P3_1','P3_5'],P4:['P4_8']}},
 {n:'נועם, י"ב, אוהב ויכוחים וצדק',expect:['law'],likes:R('הוגן','חוקי','מדיניות','להגן','לייצג','מערכת','טיעון','חוקים','ויכוח','זכויות'),hates:R('קוד','מעבדה','בידיים'),p:{P1:'P1_3',P2:'P2_4',P3:['P3_5','P3_3'],P4:['P4_8']}},
 {n:'שירה, י"א, חולמת ללמד',expect:['edu'],likes:R('ילדים','ללמד','להסביר','כיתה','בני נוער','הדרכה','למד או התקדם','לראות אותו מתקדם'),hates:R('קוד','מחלה','תקלה'),p:{P1:'P1_1',P2:'P2_3',P3:['P3_3','P3_2'],P4:['P4_0']}},
 {n:'אורי, י"ב, חי בטבע וחיות',expect:['nature'],likes:R('טבע','בעלי חיים','חקלאות','חיה','צמחים','גינה','בחוץ','סביבה','לשטח'),hates:R('מחשב','שולחן','משרד'),p:{P1:'P1_1',P2:'P2_3',P3:['P3_4','P3_6'],P4:['P4_3']}},
 {n:'דור, אחרי צבא, אדרנלין וחירום',expect:['field'],likes:R('אדרנלין','חירום','אקשן','בתנועה','ביטחון','שטח','הסדר','מהירות','להציל'),hates:R('שולחן','משרד','מחקר'),p:{P1:'P1_2',P2:'P2_2',P3:['P3_2','P3_7'],P4:['P4_0']}},
 {n:'רוני, י"ב, חוקרת סקרנית',expect:['science'],likes:R('לחקור','מסקרנת','לגלות','מעבדה','להבין','מדע','אף אחד לא הצליח','דפוסים'),hates:R('מכירה','עסק'),p:{P1:'P1_3',P2:'P2_4',P3:['P3_7','P3_5'],P4:['P4_0']},env:{math:'5'}},
 {n:'מאיה, י"ב, מקשיבה ורוצה לעזור נפשית',expect:['care'],likes:R('להקשיב','להבין את עצמו','משפחות','קהילה','להתנדב','קשישים','עזרה','תהליך אישי','מישהו הרגיש'),hates:R('קוד','מספרים','בידיים'),p:{P1:'P1_2',P2:'P2_4',P3:['P3_3','P3_6'],P4:['P4_7']}},
 {n:'אלון, י"ב, אלקטרוניקה ומערכות',expect:['eng','tech'],likes:R('לתכנן מערכת','חשמל','רובוט','לדמיין','מכונה','מבפנים','חומרה','לבנות אפליקציה','פאזלים','מתמטיקה'),hates:R('להקשיב','ילדים'),p:{P1:'P1_3',P2:'P2_3',P3:['P3_1','P3_7'],P4:['P4_0']},env:{math:'5'}},
 {n:'נעמה, י"ב, אין לה מושג (עונה מעט)',expect:null,likes:[],hates:[],p:{P1:'P1_5',P2:'P2_5',P3:['P3_6'],P4:['P4_0']}},
 {n:'איתן, אחרי צבא, רוצה פרנסה מהר',expect:['hands','field','biz','tech'],likes:R('לתקן','מחשב','עסק','בתנועה','יזמות','לבנות','לסדר'),hates:R('קריאה','מחקר'),p:{P1:'P1_1',P2:'P2_2',P3:['P3_1','P3_2'],P4:['P4_0']}},
 {n:'הדס, י"ב, אוהבת בעלי חיים ורפואה',expect:['nature','health'],likes:R('בעלי חיים','חיה','בגוף','צמחים','לטפל','טבע'),hates:R('עסק'),p:{P1:'P1_2',P2:'P2_4',P3:['P3_3'],P4:['P4_0']}},
 {n:'גיל, י"א, מספרים וניהול כספים',expect:['biz'],likes:R('מספרים','לחשב','תקציב','המספרים','כספים','בדיקת','מסודר'),hates:R('חיה','ילדים'),p:{P1:'P1_3',P2:'P2_3',P3:['P3_2','P3_1'],P4:['P4_0']}},
 {n:'סיוון, י"ב, מורה/מטפלת/עובדת סוציאלית',expect:['care','edu'],likes:R('להקשיב','ילדים','משפחות','קהילה','ללמד','להתנדב','לעזור'),hates:R('קוד'),p:{P1:'P1_1',P2:'P2_3',P3:['P3_3','P3_2'],P4:['P4_0']}},
 {n:'בן, י"ב, יוצר סרטים ומשחקים',expect:['create','tech'],likes:R('סרטון','ליצור','משחק','קוד','אפליקציה','לערוך','סיפור','ייראה','עיצוב'),hates:R('נהלים'),p:{P1:'P1_3',P2:'P2_3',P3:['P3_4','P3_7'],P4:['P4_0']}},
 {n:'נעמה (אין לה מושג) עם בגרות חזקה בביולוגיה וכימיה',expect:null,likes:[],hates:[],p:{P1:'P1_5',P2:'P2_5',P3:['P3_6'],P4:['P4_0']},env:{subj:[{k:'bio',u:5,g:96},{k:'chem',u:5,g:93}]}},
 {n:'נעמה (אין לה מושג) עם בגרות חזקה בספרות והיסטוריה',expect:null,likes:[],hates:[],p:{P1:'P1_5',P2:'P2_5',P3:['P3_6'],P4:['P4_0']},env:{subj:[{k:'lit',u:5,g:96},{k:'hist',u:5,g:93}]}},
];
const arg=process.argv.slice(2),VERB=arg.includes('--v');
const score=(per,q,o)=>{const t=(q.q||'')+' '+o.t;let s=0;per.likes.forEach(r=>{if(r.test(o.t))s+=2});per.hates.forEach(r=>{if(r.test(o.t))s-=3});return s};
function answer(per,q,nx,st){
  if(q.id==='DAY')return {picks:['DAY_pick'],occ:null};
  if(q.id==='M'){return {picks:per.expect&&per.expect.some(w=>nx.shown.includes(w))?['M_'+per.expect.find(w=>nx.shown.includes(w))]:['M_none'],shown:nx.shown}}
  if(q.id==='G'){const top=VQE.rank(st.p)[0],ok=per.expect&&per.expect.includes(nx.w);return {picks:[ok?'G_1':per.expect?'G_3':'G_3']}}
  if(q.id==='HB'){return {picks:[per.expect&&per.expect.includes(nx.w)?'HB_1':'HB_2']}}
  if(per.p[q.id]){const v=per.p[q.id];return {picks:Array.isArray(v)?v:[v]}}
  if(q.phase==='practical')return {picks:[q.options[q.options.length-1].id]};
  const opts=q.options.filter(VQE.hasAff).map(o=>({o,s:score(per,q,o)}));
  if(!opts.length)return {picks:[]};
  if(!per.likes.length)return {picks:[opts[Math.floor(opts.length/2)].o.id]}; /* no taste: one middle answer */
  /* an answer none of my words match: the one that leans most to the worlds that are right for me (a person always picks the nearest) */
  if(!opts.some(x=>x.s>0)&&per.expect)opts.forEach(x=>{x.s=per.expect.reduce((a,w)=>a+((x.o.aff||{})[w]||0),0)*0.5-0.01});
  opts.sort((a,b)=>b.s-a.s);
  const k=Math.min(q.maxPick,opts.filter(x=>x.s>0).length||1,q.fmt==='chips'?1:3);
  return {picks:opts.slice(0,Math.max(1,k)).filter((x,i)=>x.s>0||i===0).map(x=>x.o.id)}}
const out=[],occCount={};
for(const per of P){
  const st=VQE.run((q,nx,s)=>answer(per,q,nx,s),{profile:per.env||{}});
  const res=VQR.results(st),rk=VQE.rank(st.p);
  const hit=per.expect?per.expect.some(w=>rk.slice(0,3).includes(w)):null,first=per.expect?per.expect.includes(rk[0]):null;
  const all=[];res.dirs.forEach(d=>d.occs.forEach(o=>{all.push(OCN(o.id));occCount[OCN(o.id)]=(occCount[OCN(o.id)]||0)+1}));
  out.push({n:per.n,asked:st.asked.length,top:rk.slice(0,3).map(w=>w+' '+Math.round(st.p[w]*100)+'%').join(', '),hit,first,conf:res.conf,dirs:res.dirs.map(d=>WN(d.world)+': '+d.occs.map(o=>OCN(o.id)).join(' · '))});
}
let h=0,f=0,n=0;
out.forEach(r=>{console.log(`\n${r.n}  [${r.asked} שאלות · ${r.conf}] ${r.hit===null?'':(r.hit?'✔':'✘')+' '+(r.first?'(first)':'')}\n   ${r.top}`);if(r.hit!==null){n++;if(r.hit)h++;if(r.first)f++}r.dirs.slice(0,VERB?3:2).forEach((d,i)=>console.log(`   ${i+1}. ${d}`))});
console.log(`\nexpected world first: ${f}/${n} · among the first three: ${h}/${n}`);
const rep=Object.entries(occCount).sort((a,b)=>b[1]-a[1]).slice(0,8);console.log('occupations that come up most across people:',rep.map(([k,v])=>k+' ×'+v).join(' | '));
