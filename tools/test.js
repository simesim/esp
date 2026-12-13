// Run with Node.js 18+ from the unpacked project. No external dependencies.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const els=new Map(),storage=new Map();
const el=()=>({innerHTML:'',textContent:'',disabled:false,open:false,focus(){},scrollIntoView(){},
  classList:{add(){},remove(){},toggle(){}},querySelectorAll(){return []},querySelector(){return null}});
const document={body:el(),querySelectorAll(){return []},querySelector(s){if(!els.has(s))els.set(s,el());return els.get(s)},addEventListener(){}};
const context=vm.createContext({
  console,document,assert,location:{val:'#home',get hash(){return this.val},set hash(v){this.val=v.startsWith('#')?v:'#'+v},protocol:'file:'},navigator:{},innerWidth:1000,matchMedia:()=>({matches:false}),
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout(){},clearTimeout(){},scrollTo(){},
  addEventListener(){},speechSynthesis:{cancel(){},getVoices(){return []}},SpeechSynthesisUtterance:class{}
});
context.window=context;
const run=(code,filename='check')=>vm.runInContext(code,context,{filename});
for(const f of ['data/course.js','data/stories.js','scripts/core.js','scripts/media.js','scripts/views.js','scripts/training.js','app.js'])run(read(f),f);
for(const [file,name] of [['course','COURSE'],['stories','STORIES']])assert.equal(JSON.stringify(JSON.parse(read('data/'+file+'.json'))),run('JSON.stringify('+name+')'));
const info=JSON.parse(run('JSON.stringify({topics:COURSE.length,cards:all.length,lessons:lessons.length,stories:STORIES.length,examples:all.filter(c=>c.example).length})'));
console.log(info);
const note=read('data/conspecto.html');
for(const s of context.COURSE)assert(note.includes('id="'+s.id+'"'), 'Missing chapter '+s.id);
const assetScope='https://user.github.io/sample-project/';
const cacheCtx=vm.createContext({self:{registration:{scope:assetScope},addEventListener(){}},URL});
vm.runInContext(read('sw.js'),cacheCtx);
const files=vm.runInContext('FILES',cacheCtx);
for(const url of files){
  assert(url.startsWith(assetScope),'Outside project directory '+url);
  assert(fs.existsSync(path.join(root,url.slice(assetScope.length))),url);
}
for(const url of [...read('index.html').matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(v=>v[1])){
  assert(files.includes(new URL(url,assetScope).href),'PWA cache missing '+url);
}
for(const name of run('Object.keys(moods)')){
  const f=path.join(root,'assets/gif',name+'.gif');
  if(fs.existsSync(f))assert.equal(fs.readFileSync(f).slice(0,3).toString(),'GIF');
}
run(`assert.equal(byId.size,all.length);
assert.equal(lessonById.size,lessons.length);
assert.equal(new Set(lessons.flatMap(l=>l.cards.map(c=>c.id))).size,all.length);
assert.equal(lessons.flatMap(l=>l.cards).length,all.length);
assert.equal((home().match(/href="#level\\//g)||[]).length,COURSE.length);
for(const fn of [home,practice,reading,words,profile,privacy])assert(fn().length>100);
for(const section of COURSE){
  assert(level(section.id).includes(section.title));
  assert(theory(section.id).includes(section.title));
}
for(const st of STORIES){
  assert(story(st.id).includes('storyQuiz'));
  for(const [i,row] of st.lines.entries()){
    for(const word of row[0].match(/[\\p{L}]+/gu)){
      assert(!glossText(st,i,word).includes('Смотри перевод'),word);
    }
  }
}
for(const c of all){
  assert(c.es&&c.ru);
  for(const dir of ['es','ru']){
    const opts=sampleChoices(c,dir,!!c.image);
    assert.equal(opts.length,4,c.id);
    assert.equal(new Set(opts.map(loose)).size,4,c.id);
    assert(opts.includes(c[dir]),c.id);
  }
  for(const expected of forms(c))assert(evaluateAnswer({type:'write',c},expected).ok,c.id);
}
assert(evaluateAnswer({type:'write',c:byId.get('saludos-2')},'buenos dias').accent);
assert(!evaluateAnswer({type:'write',c:byId.get('saludos-7')},'hasta manana').ok);
assert(!evaluateAnswer({type:'write',c:byId.get('saludos-7')},' ').ok);
assert(!hasVoice());
assert(!plan('lesson',lessons[0].cards,lessons[0]).some(q=>q.type==='listen'));
const old={...fresh(),version:1,xp:151,lessons:{[lessons[0].id]:true},words:{[all[0].id]:{box:2,correct:2,due:123}}};
const migrated=normalizeState(JSON.parse(JSON.stringify(old)));
assert.equal(migrated.xp,151);assert(migrated.lessons[lessons[0].id]);assert.equal(migrated.words[all[0].id].box,2);
assert.throws(()=>normalizeState({version:4}));
assert.equal(decodeDraft({items:['oops']}),null);
console.log('Assets, views, glossary, text fallback, translations, Spanish input, migration OK');
const seen=new Set(),moodSet=new Set();
function solve(miss=false){
  let steps=0;
  while(!session.done){
    if(++steps>100)throw Error('Endless session');
    const s=session,q=s.items[s.index];seen.add(q.type);moodSet.add(moodFor(s,q));
    if(q.type==='match'){
      for(const c of q.pairs){actions.left(c.id);actions.right(c.id)}
    }else if(!['theory','flash'].includes(q.type)){
      if(q.type==='build')s.tiles=q.tiles.map(t=>t.i).sort((a,b)=>a-b);
      else s.selected=q.answer||q.c[q.dir];
      check(miss);assert(s.answered);
      moodSet.add(moodFor(s,q));
    }
    const original=JSON.stringify(encodeDraft(session));
    session=decodeDraft(JSON.parse(original));assert(session);
    assert.equal(JSON.stringify(encodeDraft(session)),original,'Round-trip');
    advance();
  }
}
function begin(l){startLesson(l.id);render()}
startLesson(lessons[2].id);assert(!session);
begin(lessons[0]);
assert(state.draft);
advance();checkpoint();const beforeIndex=session.index;session=null;
resume();assert.equal(session.index,beforeIndex);
solve(true);assert(!session.passed);assert.equal(completed(),0);assert.equal(session.lives,5);
state=fresh();session=null;
speechSynthesis.getVoices=()=>[{lang:'es-ES'}];
assert(hasVoice());
for(const l of lessons){
  assert.equal(nextLesson(),l);
  begin(l);solve();assert(session.passed,l.id);assert.equal(session.right,session.total);assert(!state.draft);
  assert(state.lessons[l.id],l.id);const reward=state.xp;award(session);assert.equal(state.xp,reward);
}
assert.equal(completed(),lessons.length);assert.equal(known().length,all.length);
assert(!nextLesson());assert(home().includes('Все уроки пройдены'));
assert.equal(due().length,0);
assert.equal(mastered(),0);
for(const t of types)assert(seen.has(t),'Missing question type '+t);
console.log('Full course, draft round trips, unlocking, rewards and '+seen.size+' step types OK');
review('challenge');assert.equal(session.items.length,15);solve(true);
assert(!session.passed);assert.equal(session.lives,0);assert.equal(session.total,5);assert.equal(errors().length,5);
review('errors');solve();assert.equal(errors().length,0);assert.equal(due().length,0);
review('challenge');solve();assert.equal(state.challenges,1);
const id=all[0].id;mark(id,true);assert.equal(state.words[id].box,1);
for(const d of [3,7,14,30,60]){
  state.words[id].due=Date.now()-1;mark(id,true);
  assert(Math.abs(state.words[id].due-Date.now()-d*DAY)<1000);
}
assert.equal(mastered(),1);mark(id,false);assert.equal(errors().length,1);assert.equal(due().length,1);
console.log('Challenge, lives, separate error review and six repeat intervals OK')`);
console.log('Course tests passed.');
// Exercise the service worker lifecycle with an in-memory cache and a nested scope.
async function offlineTest(){
  const hooks={},entries=new Map(),assets=new Map();
  let connected=true;
  const get=async req=>{
    if(!connected)throw Error('offline');
    const url=req.url||req;
    if(assets.has(url))return new Response(assets.get(url));
    const file=path.join(root,url.slice(assetScope.length)||'index.html');
    if(!fs.existsSync(file))return new Response('missing',{status:404});
    return new Response(fs.readFileSync(file));
  };
  const cache={
    async addAll(reqs){for(const r of reqs){const response=await get(r);assert(response.ok);entries.set(r.url,response)}},
    async match(url){return entries.get(url)?.clone()},
    async put(url,r){entries.set(url,r)},async delete(url){entries.delete(url)}
  };
  const worker=vm.createContext({
    self:{registration:{scope:assetScope},addEventListener:(k,fn)=>{hooks[k]=fn},clients:{claim(){}},skipWaiting(){}},
    caches:{open:async()=>cache,keys:async()=>['lobotryas:/other-project/:1'],delete:async()=>assert.fail('Other site cache')},
    URL,Request,Response,fetch:get
  });
  vm.runInContext(read('sw.js'),worker);
  let result;
  for(const name of ['install','activate']){hooks[name]({waitUntil(p){result=p}});await result}
  const load=url=>{
    result=undefined;hooks.fetch({request:new Request(url),respondWith(p){result=p}});return result;
  };
  assert.equal(load('https://user.github.io/other-project/index.html'),undefined);
  const reaction=assetScope+'assets/gif/hello.gif';
  assert(!entries.has(reaction));
  assert((await load(reaction)).ok);
  assets.set(reaction,'GIF89a-new');
  assert.equal(await (await load(reaction)).text(),'GIF89a-new');
  connected=false;
  for(const file of files)assert((await load(file)).ok,file);
  assert.equal(await (await load(reaction)).text(),'GIF89a-new');
  console.log('Offline cache, subpath, site isolation and GIF replacement OK');
}
offlineTest().catch(e=>{console.error(e);process.exitCode=1});
