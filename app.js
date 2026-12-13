'use strict';
function ask(title,body,label,action){
  const box=$('#modal');
  box.innerHTML=`<div class="dialog-title"><h2 id="modalTitle">${esc(title)}</h2>${closeBtn()}</div>
    <p>${esc(body)}</p><div class="actions spread">${button('Отмена','close','','outline')}<button id="accept" class="btn">${esc(label)}</button></div>`;
  $('#accept').onclick=()=>{box.close();action()};
  box.showModal();
}
function go(hash){
  if(location.hash==='#'+hash)render();
  else location.hash=hash;
}
function render(){
  stopSpeech();
  if($('#modal').open)$('#modal').close();
  let [page,id]=(location.hash.slice(1)||'home').split('/');
  if(page==='lesson'&&!session)session=decodeDraft(state.draft);
  if(page==='lesson'&&!session)page='home';
  if(page!=='lesson'&&session){checkpoint();session=null}
  document.body.classList.toggle('learning',page==='lesson');
  showScore();warnStorage();
  const tab=({level:'home',story:'reading',theory:'practice',privacy:'profile'})[page]||page;
  nav(tab);
  if(page==='lesson'){renderSession()}
  else{
    if(page==='words'&&['learned','stars','errors','due'].includes(id))wordFilter={q:'',topic:'all',status:id,limit:35};
    const views={home,level,practice,reading,story,words,profile,privacy,theory};
    const view=Object.prototype.hasOwnProperty.call(views,page)?views[page]:home;
    main.innerHTML=view(id);
    hydrate();
    document.title=($('h1',main)?.innerText||'Испанский').replace(/\n/g,' ')+' · loboтряс';
    if(page==='profile'){
      refreshVoices();
      if(navigator.serviceWorker?.controller&&location.protocol!=='file:')$('#offlineInfo').textContent='Уроки и конспект сохранены на устройстве. Голосу может понадобиться интернет.';
    }
  }
  main.focus({preventScroll:true});window.scrollTo(0,0);
}
function refreshWords(){
  const list=$('#wordList');
  if(!list)return;
  list.innerHTML=wordList();hydrate(list);
}
function toggleStar(id,el){
  const c=byId.get(id);if(!c)return;
  const index=state.stars.indexOf(id);
  if(index<0)state.stars.push(id);else state.stars.splice(index,1);
  save();
  if($('#wordList')&&wordFilter.status==='stars')refreshWords();else el.outerHTML=favorite(c);
  toast(index<0?'В избранном':'Убрано из избранного');
}
const actions={
  start:startLesson,resume,topic:selectTopic,review,pause,
  say:v=>speak(v),slow:v=>speak(v,0.65),stop:stopSpeech,star:toggleStar,
  gifTest:showGifTest,backup,restore:()=>$('#importData').click(),
  reset:()=>ask('Сбросить прогресс?','Уроки, избранное, настройки и опыт в этом браузере будут удалены. Для восстановления понадобится скачанная заранее копия.','Сбросить',()=>{
    state=fresh();brokenStorage=false;save();render();toast('Прогресс сброшен.');
  }),
  close:()=>$('#modal').close(),
  install:async()=>{
    if(deferredInstall){const prompt=deferredInstall;deferredInstall=null;await prompt.prompt()}
    else if(matchMedia('(display-mode: standalone)').matches)toast('Приложение уже открыто отдельно.');
    else if(location.protocol==='file:')toast('Установка доступна через GitHub Pages или localhost.');
    else toast('В меню браузера выбери установку приложения или добавление на главный экран.');
  },
  openTheory:()=>go('theory/'+$('#topicSelect').value),
  startTopic:()=>selectTopic($('#topicSelect').value),
  wordStatus:v=>{
    wordFilter.status=v;wordFilter.limit=35;
    if(location.hash!=='#words')history.replaceState(null,'','#words');
    $$('[data-action=wordStatus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===v)));
    refreshWords();
  },
  wordPractice:()=>review('selection'),
  moreWords:()=>{wordFilter.limit+=50;refreshWords()},
  readStatus:v=>{readingFilter=v;render()},
  storyAnswer,
  translations:(v,el)=>{
    const show=$$('.story-line details').some(d=>!d.open);
    $$('.story-line details').forEach(d=>d.open=show);
    el.textContent=show?'Скрыть переводы':'Показать переводы';
  },
  gloss:(v,el)=>{
    const st=STORIES.find(x=>x.id===location.hash.split('/')[1]);
    $$('.story-text button').forEach(b=>b.classList.toggle('selected',el===b));
    $('#gloss').innerHTML=`<div><strong lang="es">${esc(v)}</strong> · ${esc(glossText(st,+el.dataset.line,v))}</div>${sound(v)}`;
  },
  check:()=>check(),skip:()=>check(true),next:advance,
  retry:()=>{const {mode,cards,title,lesson}=session;startSession(mode,cards,title,lesson)},
  choose:(v,el)=>{
    if(!session||session.answered)return;
    session.selected=v;
    $$('.choices .choice').forEach(b=>{b.classList.toggle('chosen',el===b);b.setAttribute('aria-pressed',String(el===b))});
    $('#continueBtn').disabled=false;checkpoint();
  },
  left:v=>{session.left=v;session.feedback=null;redrawStep()},
  right:matchRight,
  tile:v=>{if(!session.tiles.includes(+v))session.tiles.push(+v);redrawStep()},
  untile:v=>{session.tiles=session.tiles.filter(i=>i!==+v);redrawStep()},
  letter:v=>{
    const el=$('#answer');if(!el||el.disabled)return;
    el.setRangeText(v,el.selectionStart,el.selectionEnd,'end');el.focus();el.dispatchEvent(new Event('input',{bubbles:true}));
  },
  audioFallback:()=>{
    const s=session;
    s.items[s.index]=choice(s.items[s.index].c,'choice-ru');s.selected='';stopSpeech();redrawStep();
  }
};
document.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(link?.classList.contains('skip')){e.preventDefault();main.focus();return}
  if(link?.getAttribute('href')==='#home'){levelFilter.q=''}
  if(link?.hash===location.hash&&link?.hash&&!link.target){e.preventDefault();render();return}
  const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
  const handler=actions[el.dataset.action];if(typeof handler==='function')handler(el.dataset.value||'',el);
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='levelSearch'){levelFilter.q=el.value;$('#levels').innerHTML=levelList()}
  if(el.id==='wordSearch'){wordFilter.q=el.value;wordFilter.limit=35;refreshWords()}
  if(el.id==='answer'&&session){
    session.selected=el.value;$('#continueBtn').disabled=!el.value.trim();checkpoint();
  }
});
document.addEventListener('change',e=>{
  const el=e.target,{id,value}=el;
  if(id==='importData'){restore(el.files[0]);el.value='';return}
  if(id==='wordTopic'){wordFilter.topic=value;wordFilter.limit=35;refreshWords()}
  if(id==='gifName')previewGif(value);
  if(['voice','sound','speed','goal','motion'].includes(id)){
    state[id]=['speed','goal'].includes(id)?Number(value):id==='sound'?el.checked:value;
    save();if(id==='goal')render();
    if(id==='motion')hydrate();
  }
});
document.addEventListener('keydown',e=>{
  if(!session||session.done||e.isComposing||e.repeat||$('#modal').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){pause();return}
  if(e.target.id!=='answer'&&/^[1-4]$/.test(e.key)){
    const el=$$('.choices .choice')[Number(e.key)-1];if(el)el.click();
  }
  if(e.key==='Enter'&&(e.target.id==='answer'||!e.target.closest('button,a,summary'))){
    e.preventDefault();$('#continueBtn')?.click();
  }
});
window.addEventListener('hashchange',render);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
window.addEventListener('appinstalled',()=>{deferredInstall=null;toast('Приложение установлено.')});
window.addEventListener('pagehide',stopSpeech);
synth?.addEventListener?.('voiceschanged',refreshVoices);
getVoices();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>{
    navigator.serviceWorker.ready.then(()=>{
      if($('#offlineInfo'))$('#offlineInfo').textContent='Уроки и конспект сохранены на устройстве. Голосу может понадобиться интернет.';
    });
  }).catch(()=>{if($('#offlineInfo'))$('#offlineInfo').textContent='Офлайн-режим недоступен. Проверь подключение и перезагрузи страницу.'});
}
if(state.draft&&!decodeDraft(state.draft))state.draft=null;
updateBadges();render();
