'use strict';
// Course index and progress. Existing versions used the same storage key and IDs.
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const two = n => String(n).padStart(2,'0');
const dateKey = (d=new Date()) => `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`;
function dateOffset(n){ const d=new Date(); d.setDate(d.getDate()+n); return d }
const plural = (n,one,few,many) => n%100>=11 && n%100<=14 ? many : n%10===1 ? one : [2,3,4].includes(n%10) ? few : many;
const cardCount = n => n+' '+plural(n,'карточка','карточки','карточек');
const lessonCount = n => n+' '+plural(n,'урок','урока','уроков');
const dayCount = n => n+' '+plural(n,'день','дня','дней');
function shuffle(list){
  const a=[...list];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
const norm = v=>String(v).normalize('NFC').toLowerCase().replace(/[¡!¿?.,;:«»„“”()…–—]/g,' ').replace(/ё/g,'е').replace(/\s+/g,' ').trim();
const loose = v=>norm(v).replace(/[áéíóúü]/g,c=>({á:'a',é:'e',í:'i',ó:'o',ú:'u',ü:'u'}[c]));
const all=COURSE.flatMap(s=>s.cards.map(c=>({...c,topic:s.id})));
const byId=new Map(all.map(c=>[c.id,c])), sections=new Map(COURSE.map(s=>[s.id,s]));
const lessons=COURSE.flatMap((s,si)=>{
  const total=Math.ceil(s.cards.length/8), size=Math.ceil(s.cards.length/total);
  return Array.from({length:total},(_,i)=>({
    id:s.id+'-'+(i+1),topic:s.id,si,part:i+1,total,name:s.lessons?.[i]||'Урок '+(i+1),
    cards:s.cards.slice(i*size,(i+1)*size).map(c=>byId.get(c.id))
  })).filter(l=>l.cards.length);
});
const lessonById=new Map(lessons.map(l=>[l.id,l]));
const STORE='lobotryas-v1', DAY=86400000;
function fresh(){return {
  version:4, xp:0, goal:50, days:[], daily:{}, words:{}, lessons:{}, read:{}, challenges:0,
  stars:[], speed:0.87, voice:'', badges:[], motion:'system', sound:true, draft:null
}}
function validDate(v){return typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v))}
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function normalizeState(src){
  if(!src || ![1,2,3,4].includes(src.version) || !Array.isArray(src.days) ||
     !src.lessons || !src.words || !src.daily || typeof src.xp!=='number')throw Error('Файл не содержит прогресса loboтряс.');
  const p=fresh();
  p.xp=integer(src.xp);p.challenges=integer(src.challenges);
  if([20,50,100,150].includes(src.goal))p.goal=src.goal;
  if([0.65,0.87,1].includes(src.speed))p.speed=src.speed;
  if(['on','system','off'].includes(src.motion))p.motion=src.motion;
  p.sound=src.sound!==false;
  if(typeof src.voice==='string')p.voice=src.voice.slice(0,256);
  p.days=[...new Set(src.days.filter(validDate))].sort();
  for(const [k,n] of Object.entries(src.daily))if(validDate(k))p.daily[k]=integer(n);
  for(const c of all){
    const w=src.words[c.id];
    if(!w||typeof w!=='object')continue;
    p.words[c.id]={box:Math.min(integer(w.box),6),due:integer(w.due),error:!!w.error,correct:integer(w.correct),wrong:integer(w.wrong)};
  }
  for(const l of lessons)if(src.lessons[l.id])p.lessons[l.id]=true;
  for(const s of STORIES)if(src.read?.[s.id])p.read[s.id]=true;
  if(Array.isArray(src.stars))p.stars=[...new Set(src.stars.filter(id=>byId.has(id)))];
  if(Array.isArray(src.badges))p.badges=src.badges.filter(n=>Number.isInteger(n)&&n>=0&&n<7);
  if(src.draft&&typeof src.draft==='object'&&Array.isArray(src.draft.items))p.draft=src.draft;
  return p;
}
let state=fresh(), storageOK=true, brokenStorage=false;
try{
  const saved=localStorage.getItem(STORE);
  if(saved)state=normalizeState(JSON.parse(saved));
}catch(e){storageOK=false;brokenStorage=e instanceof SyntaxError||e.message.includes('loboтряс')}
let toastTimer;
function toast(message){
  const el=$('#toast');el.textContent=message;el.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3700);
}
function warnStorage(){
  $('#storageWarning').textContent=storageOK?'':'Браузер не сохраняет изменения. Скачай прогресс в профиле перед закрытием страницы.';
}
function save(){
  if(!brokenStorage){
    try{localStorage.setItem(STORE,JSON.stringify(state));storageOK=true}
    catch(e){storageOK=false}
  }
  warnStorage();
}
const nextLesson=()=>lessons.find(l=>!state.lessons[l.id]);
const completed=()=>Object.keys(state.lessons).length;
const known=()=>all.filter(c=>state.words[c.id]);
const mastered=()=>all.filter(c=>(state.words[c.id]?.box||0)>=3).length;
const due=()=>known().filter(c=>state.words[c.id].due<=Date.now()).sort((a,b)=>state.words[a.id].due-state.words[b.id].due);
const errors=()=>all.filter(c=>state.words[c.id]?.error);
const stars=()=>state.stars.map(id=>byId.get(id)).filter(Boolean);
const todayXP=()=>state.daily[dateKey()]||0;
const levelXP=()=>Math.floor(state.xp/150)+1;
function streak(){
  const days=new Set(state.days);
  let count=0,offset=days.has(dateKey())?0:-1;
  while(days.has(dateKey(dateOffset(offset-count))))count++;
  return count;
}
function badges(){
  return [
    ['Первые шаги','Пройти первый урок',completed()>=1],
    ['Книжный волк','Прочитать три истории или диалога',Object.keys(state.read).length>=3],
    ['Вошли в ритм','Заниматься три дня подряд',streak()>=3],
    ['Набираю обороты','Заработать 150 XP',state.xp>=150],
    ['Память волка','Закрепить 25 карточек',mastered()>=25],
    ['Без страха','Пройти испытание',state.challenges>0],
    ['Весь курс','Пройти все уроки',completed()===lessons.length]
  ].map(([title,desc,done],i)=>({title,desc,done:done||state.badges.includes(i)}));
}
function updateBadges(){
  const earned=[];
  badges().forEach((b,i)=>{if(b.done&&!state.badges.includes(i)){state.badges.push(i);earned.push(b.title)}});
  return earned;
}
function earn(n){
  if(n>0){
    state.xp+=n;
    const d=dateKey();if(!state.days.includes(d))state.days.push(d);
    state.daily[d]=(state.daily[d]||0)+n;
  }
  const unlocked=updateBadges();save();showScore();return unlocked;
}
// A word cannot climb multiple intervals through repeated practice on the same day.
function mark(id,ok){
  const w=state.words[id]||{box:0,due:0,error:false,correct:0,wrong:0};
  if(ok){
    w.correct++;w.error=false;
    if(!w.box||w.due<=Date.now()){
      w.box=Math.min(6,w.box+1);
      w.due=Date.now()+[0,1,3,7,14,30,60][w.box]*DAY;
    }
  }else{w.wrong++;w.box=0;w.error=true;w.due=Date.now()}
  state.words[id]=w;
}
function backup(){
  const file=new Blob([JSON.stringify({app:'lobotryas',created:new Date().toISOString(),state},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);
  a.download=`lobotryas-${dateKey()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
async function restore(file){
  if(!file)return;
  try{
    if(file.size>3000000)throw Error();
    const raw=JSON.parse(await file.text());
    if(raw.app!=='lobotryas')throw Error();
    const incoming=normalizeState(raw.state);
    if(incoming.draft&&!decodeDraft(incoming.draft))throw Error();
    ask('Восстановить прогресс?',`В копии ${incoming.xp} XP и ${lessonCount(Object.keys(incoming.lessons).length)}. Она заменит данные на этом устройстве.`,'Восстановить',()=>{
      brokenStorage=false;state=incoming;save();render();toast('Копия загружена.');
    });
  }catch(e){toast('Выбери исправный JSON с прогрессом loboтряс. Данные не изменены.')}
}
