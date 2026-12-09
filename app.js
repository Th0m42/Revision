'use strict';
const CATS={cours:{n:'Cours',c:'#5b9cff'},sport:{n:'Sport',c:'#ff8a4c'},autre:{n:'Autre',c:'#b48cff'}};
const DJ=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const KEY='constance.v1',REM=[30,14,8,4,3,2,1];
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return fmt(d)};
const dow=s=>(parse(s).getDay()+6)%7;
const monday=s=>addD(s,-dow(s));
const todayS=()=>fmt(new Date());
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const uid=()=>Math.random().toString(36).slice(2,9);
const $=q=>document.querySelector(q);

function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in props||{}){const v=props[k];
    if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;
    else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e[k]=v}
  kids.flat(9).forEach(c=>{if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c))});
  return e;
}

/* ---------- données ---------- */
function defaults(){
  const T=(text,cat)=>({id:uid(),text,cat});
  const study=['Relire les cours d’aujourd’hui','Finir les TP/TD','Faire des exercices','Préparer les cours suivants'];
  const tpl=[[],[],[],[],[],[],[]];
  tpl[0].push(T('Renforcement musculaire','sport'),T('Exercice de souplesse','sport'));
  tpl[2].push(T('Renforcement musculaire léger','sport'));
  tpl[3].push(T('Cardio léger','sport'),T('Technique','sport'));
  tpl[5].push(T('Cardio','sport'));
  for(let i=0;i<5;i++)study.forEach(x=>tpl[i].push(T(x,'cours')));
  return{tpl,tasks:[],exams:[],gen:{},start:todayS()};
}
function load(){
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.tpl&&s.tasks)return s}catch(e){}
  return defaults();
}
let S=load();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const V={page:'week',sel:null,cm:todayS().slice(0,7),cs:todayS(),td:0,modal:false,day:todayS()};

/* Génération des cases de la semaine, report des cases non faites */
function tick(){
  const today=todayS(),wk=monday(today);
  for(let i=0;i<7;i++){
    const d=addD(wk,i);
    if(d>=S.start)S.tpl[i].forEach(x=>{
      const k=`t:${x.id}:${d}`;
      if(!S.gen[k]){S.gen[k]=1;S.tasks.push({id:uid(),text:x.text,cat:x.cat,date:d,orig:d,done:false,tpl:x.id})}
    });
    S.exams.forEach(e=>{
      const n=diff(d,e.date);
      if(n<=0||d<e.created)return;
      if(REM.includes(n)){const k=`x:${e.id}:J${n}`;
        if(!S.gen[k]){S.gen[k]=1;S.tasks.push({id:uid(),text:`J-${n} · ${e.title}`,cat:'cours',date:d,orig:d,done:false,ex:e.id})}}
      if(i===5){const k=`x:${e.id}:w:${d}`;
        if(!S.gen[k]){S.gen[k]=1;S.tasks.push({id:uid(),text:`Week-end · réviser ${e.title}`,cat:'cours',date:d,orig:d,done:false,ex:e.id})}}
    });
  }
  S.tasks.forEach(t=>{if(!t.done&&t.date<today&&monday(t.date)===wk){t.date=today;t.carried=1}});
  save();
}

/* ---------- composants ---------- */
function row(t){
  return h('div',{class:'task'+(t.done?' done':'')},
    h('button',{class:'chk',style:`--c:${CATS[t.cat].c}`,'aria-label':'Cocher',onclick:()=>{t.done=!t.done;save();render()}},t.done?'✓':''),
    h('span',{class:'txt'},t.text,t.carried&&!t.done?h('em',{},'  ↪ reporté'):null),
    h('button',{class:'x','aria-label':'Supprimer',onclick:()=>{S.tasks=S.tasks.filter(x=>x!==t);save();render()}},'×'));
}
function grouped(list){
  const out=[];
  Object.keys(CATS).forEach(k=>{const ts=list.filter(t=>t.cat===k);
    if(ts.length)out.push(h('div',{class:'cat'},h('span',{class:'dot',style:`background:${CATS[k].c}`}),CATS[k].n),ts.map(row))});
  return out.length?out:h('div',{class:'empty'},'Rien de prévu 🙂');
}
function catSelect(extra){
  return h('select',{},Object.entries(CATS).map(([k,v])=>h('option',{value:k},v.n)),extra?h('option',{value:'exam'},'🗓 Contrôle'):null);
}
function addForm(date,withExam){
  const inp=h('input',{placeholder:withExam?'Case ou contrôle…':'Nouvelle case…',maxLength:80,enterKeyHint:'done'});
  const sel=catSelect(withExam);
  const go=()=>{const v=inp.value.trim();if(!v)return;
    if(sel.value==='exam')S.exams.push({id:uid(),title:v,date,created:todayS()});
    else S.tasks.push({id:uid(),text:v,cat:sel.value,date,orig:date,done:false});
    tick();render()};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  return h('div',{class:'add'},inp,sel,h('button',{class:'btn',onclick:go},'+'));
}
const pct=(d,t)=>t?Math.round(100*d/t):0;
const bar=(p,c)=>h('div',{class:'bar',style:c?`--c:${c}`:''},h('i',{style:`width:${p}%`}));

/* ---------- page semaine ---------- */
function weekPage(){
  const today=todayS(),wk=monday(today);
  if(!V.sel||monday(V.sel)!==wk)V.sel=today;
  const days=[...Array(7)].map((_,i)=>addD(wk,i));
  const wt=S.tasks.filter(t=>days.includes(t.date));
  const p=pct(wt.filter(t=>t.done).length,wt.length);
  const d=parse(V.sel);
  return h('div',{},
    h('h2',{},`${DJ[dow(V.sel)]} ${d.getDate()} ${MOIS[d.getMonth()]}`),
    h('p',{class:'sub'},`Semaine : ${p}% fait · remise à zéro lundi à minuit`),bar(p),
    h('div',{class:'chips'},days.map((x,i)=>{
      const ts=S.tasks.filter(t=>t.date===x);
      return h('button',{class:'chip'+(x===V.sel?' sel':'')+(x===today?' today':''),onclick:()=>{V.sel=x;render()}},
        h('small',{},DJ[i].slice(0,3)),h('b',{},parse(x).getDate()),h('i',{},ts.length?`${ts.filter(t=>t.done).length}/${ts.length}`:'–'))})),
    grouped(S.tasks.filter(t=>t.date===V.sel)),
    addForm(V.sel,false),
    h('button',{class:'link',onclick:()=>{V.td=dow(V.sel);V.modal=true;render()}},'⚙ Modifier les cases par défaut'));
}

/* ---------- page calendrier ---------- */
function calPage(){
  const today=todayS(),[y,m]=V.cm.split('-').map(Number);
  const off=(new Date(y,m-1,1).getDay()+6)%7,n=new Date(y,m,0).getDate();
  const shift=k=>{const d=new Date(y,m-1+k,1);V.cm=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;render()};
  const cells=[...Array(off)].map(()=>h('div',{class:'cell blank'}));
  for(let i=1;i<=n;i++){
    const s=`${y}-${pad(m)}-${pad(i)}`;
    const ex=S.exams.some(e=>e.date===s),tk=S.tasks.some(t=>t.date===s);
    cells.push(h('button',{class:'cell'+(s===today?' today':'')+(s===V.cs?' sel':''),onclick:()=>{V.cs=s;render()}},
      i,h('i',{},ex?h('s',{class:'e'}):null,tk?h('s'):null)));
  }
  const up=S.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
  const cd=parse(V.cs);
  return h('div',{},
    h('div',{class:'mh'},h('button',{onclick:()=>shift(-1)},'‹'),h('h2',{},`${MOIS[m-1]} ${y}`),h('button',{onclick:()=>shift(1)},'›')),
    h('div',{class:'grid'},DJ.map(d=>h('small',{},d[0])),cells),
    h('h2',{},`${cd.getDate()} ${MOIS[cd.getMonth()]}`),
    S.exams.filter(e=>e.date===V.cs).map(e=>h('div',{class:'ex'},h('b',{},'Contrôle'),h('span',{},e.title))),
    grouped(S.tasks.filter(t=>t.date===V.cs)),
    addForm(V.cs,true),
    h('div',{class:'cat'},'Prochains contrôles'),
    up.length?up.map(e=>{const n=diff(today,e.date);
      return h('div',{class:'ex'},h('b',{},n?`J-${n}`:'Auj.'),h('span',{},e.title,h('em',{style:'color:var(--mu);font-style:normal'},`  ${parse(e.date).getDate()} ${MOIS[parse(e.date).getMonth()]}`)),
        h('button',{class:'x',onclick:()=>{if(!confirm(`Supprimer « ${e.title} » ?`))return;
          S.exams=S.exams.filter(x=>x!==e);S.tasks=S.tasks.filter(t=>!(t.ex===e.id&&!t.done&&t.date>=today));save();render()}},'×'))})
    :h('div',{class:'empty'},'Aucun contrôle. Choisis un jour puis « 🗓 Contrôle ».'));
}

/* ---------- page scores ---------- */
function stats(filter){
  const today=todayS(),r={};
  [...Object.keys(CATS),'all'].forEach(k=>{
    const ts=S.tasks.filter(t=>t.orig<=today&&filter(t)&&(k==='all'||t.cat===k));
    r[k]={d:ts.filter(t=>t.done).length,t:ts.length};
  });
  return r;
}
function scorePage(){
  const wk=monday(todayS());
  const W=stats(t=>monday(t.orig)===wk),A=stats(()=>true);
  const hist=[5,4,3,2,1,0].map(k=>{const w=addD(wk,-7*k),s=stats(t=>monday(t.orig)===w).all;return{w,p:pct(s.d,s.t),n:s.t}});
  const card=(k,name,c)=>h('div',{class:'score'},
    h('div',{class:'top'},h('div',{},h('div',{class:'cat',style:'margin:0 0 4px'},c?h('span',{class:'dot',style:`background:${c}`}):null,name),h('div',{class:'pc'},`${pct(W[k].d,W[k].t)}%`)),
      h('span',{},`${W[k].d}/${W[k].t} cette semaine`)),
    bar(pct(W[k].d,W[k].t),c),h('p',{class:'sub',style:'margin:8px 0 0'},`Total : ${pct(A[k].d,A[k].t)}% (${A[k].d}/${A[k].t})`));
  const file=h('input',{type:'file',accept:'application/json',style:'display:none',onchange:e=>{
    const f=e.target.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{try{const o=JSON.parse(r.result);if(!o.tpl||!o.tasks)throw 0;S=o;tick();render()}catch(x){alert('Fichier invalide')}};r.readAsText(f)}});
  return h('div',{},h('h2',{},'Scores'),h('p',{class:'sub'},'Part des cases cochées, par catégorie'),
    card('all','Global'),Object.entries(CATS).map(([k,v])=>card(k,v.n,v.c)),
    h('div',{class:'cat'},'6 dernières semaines'),
    h('div',{class:'hist'},hist.map(x=>h('div',{},x.n?`${x.p}%`:'',h('i',{style:`height:${x.p*.6}px`})))),
    h('div',{class:'cat'},'Sauvegarde'),
    h('div',{class:'row'},
      h('button',{class:'btn ghost',onclick:()=>{const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})),download:`constance-${todayS()}.json`});a.click()}},'Exporter'),
      h('button',{class:'btn ghost',onclick:()=>file.click()},'Importer'),file));
}

/* ---------- cases par défaut ---------- */
function modal(){
  const i=V.td,close=()=>{V.modal=false;render()};
  const inp=h('input',{placeholder:'Nouvelle case par défaut…',maxLength:80,style:'flex:1'}),sel=catSelect(false);
  const add=()=>{const v=inp.value.trim();if(!v)return;
    const x={id:uid(),text:v,cat:sel.value};S.tpl[i].push(x);
    const d=addD(monday(todayS()),i);
    if(d>=todayS()){S.gen[`t:${x.id}:${d}`]=1;S.tasks.push({id:uid(),text:v,cat:x.cat,date:d,orig:d,done:false,tpl:x.id})}
    save();render()};
  const bg=h('div',{id:'modal',class:'modal',onclick:e=>{if(e.target===bg)close()}},
    h('div',{class:'sheet'},h('h2',{},'Cases par défaut'),h('p',{class:'sub'},'Recréées chaque semaine pour ce jour.'),
      h('div',{class:'tabs'},DJ.map((d,k)=>h('button',{class:'tab'+(k===i?' on':''),onclick:()=>{V.td=k;render()}},d.slice(0,3)))),
      S.tpl[i].length?S.tpl[i].map(x=>h('div',{class:'task'},h('span',{class:'dot',style:`background:${CATS[x.cat].c}`}),h('span',{class:'txt'},x.text),
        h('button',{class:'x',onclick:()=>{S.tpl[i]=S.tpl[i].filter(y=>y!==x);
          S.tasks=S.tasks.filter(t=>!(t.tpl===x.id&&!t.done&&t.date>=todayS()));save();render()}},'×'))):h('div',{class:'empty'},'Aucune case ce jour-là'),
      h('div',{class:'add'},inp,sel,h('button',{class:'btn',onclick:add},'+')),
      h('button',{class:'btn ghost full',onclick:close},'Fermer')));
  return bg;
}

/* ---------- rendu ---------- */
function render(){
  const pages={week:weekPage,cal:calPage,score:scorePage};
  $('#app').replaceChildren(pages[V.page]());
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===V.page));
  const old=$('#modal');if(old)old.remove();
  if(V.modal)document.body.append(modal());
}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{V.page=b.dataset.p;window.scrollTo(0,0);render()}));
const refresh=()=>{V.day=todayS();tick();render()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(todayS()!==V.day)refresh()},30000);

/* ---------- installation PWA ---------- */
let prompt_;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('#install').style.display='block'});
$('#install').addEventListener('click',async()=>{if(!prompt_)return;prompt_.prompt();await prompt_.userChoice;prompt_=null;$('#install').style.display='none'});
window.addEventListener('appinstalled',()=>{$('#install').style.display='none'});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

tick();render();
