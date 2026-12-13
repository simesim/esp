'use strict';
let session=null;
const practiceNames={due:'Повторение',errors:'Работа над ошибками',mix:'Смешанная практика',stars:'Избранное',challenge:'Испытание Балбесика',selection:'Моя подборка',fix:'Разбор ошибок'};
const types=['theory','flash','choice-ru','choice-es','image','listen','build','gap','write','match'];
const families=[['saludos-5','saludos-10','saludos-9','saludos-6','saludos-8'],['saludos-15','saludos-16'],['saludos-2','saludos-3'],['saludos-20','saludos-21'],['animales-1','animales-2','alfabeto-30'],['animales-3','animales-4'],['animales-5','animales-6','comida-5'],['adjetivos-9','adjetivos-10'],['direcciones-2','direcciones-3'],['preguntas-1','preguntas-12'],['lugares-1','lugares-2','lugares-3'],['personas-6','personas-8'],['preposicion-5','preposicion-9']];
const forms=c=>[...new Set([c.es,...(c.alts||[])])];
const equivalents=new Map(all.map(c=>[c.id,new Set(forms(c).map(loose))]));
const russ=new Map(all.map(c=>[c.id,loose(c.ru)]));
function conflict(c,x){
  return c===x || russ.get(x.id)===russ.get(c.id)||
    [...equivalents.get(x.id)].some(v=>equivalents.get(c.id).has(v))||
    families.some(group=>group.includes(c.id)&&group.includes(x.id));
}
function sampleChoices(c,dir,visual=false){
  const pool=shuffle(all.filter(x=>x.topic===c.topic&&x.kind===c.kind)).concat(shuffle(all.filter(x=>x.kind===c.kind)));
  const selected=[c];
  for(const x of pool){
    if(visual&&((c.image&&x.image===c.image)||(c.color&&x.color===c.color)))continue;
    if(selected.some(a=>conflict(a,x)))continue;
    selected.push(x);if(selected.length===4)break;
  }
  return shuffle(selected.map(x=>x[dir]));
}
function choice(c,type){
  const dir=type==='choice-ru'?'ru':'es';
  return {type,c,dir,options:sampleChoices(c,dir,type==='image')};
}
function question(c,i,advanced=false){
  const words=c.es.split(/\s+/);
  if(c.kind==='letter')return choice(c,i%2?'choice-es':'choice-ru');
  if(!advanced&&hasVoice()&&!c.alts&&i%4===0)return choice(c,'listen');
  if(!advanced&&(c.image||c.color))return choice(c,'image');
  if(c.kind==='phrase'&&!c.alts&&words.length>=2&&words.length<=13){
    if((i%2===0)!==advanced){
      const tiles=shuffle(words.map((t,i)=>({t,i})));
      if(tiles.every((t,i)=>t.i===i))tiles.push(tiles.shift());
      return {type:'build',c,tiles,answer:c.es};
    }
    const idx=Math.floor(words.length/2);
    return {type:'gap',c,answer:words[idx],blank:words.map((w,j)=>j===idx?'____':w).join(' ')};
  }
  if(advanced||i%3===0)return {type:'write',c,answer:c.es};
  return choice(c,i%2?'choice-es':'choice-ru');
}
function makeMatch(cards){
  const pairs=[];
  for(const c of shuffle(cards)){
    if(!pairs.some(x=>conflict(c,x)))pairs.push(c);
    if(pairs.length===4)break;
  }
  if(pairs.length<2)return null;
  const right=shuffle(pairs);if(right.every((c,i)=>c===pairs[i]))right.unshift(right.pop());
  return {type:'match',pairs,right};
}
function plan(mode,cards,lesson){
  const items=[];
  if(mode==='lesson'||mode==='topic'){
    if(lesson?.part===1&&sections.get(lesson.topic).notes.length)items.push({type:'theory',section:lesson.topic});
    // Short clusters let a learner recall a phrase before seeing another seven.
    for(let i=0;i<cards.length;i+=4){
      const batch=cards.slice(i,i+4);
      batch.forEach(c=>items.push({type:'flash',c}));
      shuffle(batch).forEach(c=>items.push(choice(c,'choice-ru')));
    }
    const match=makeMatch(cards);if(match)items.push(match);
    const recall=shuffle(cards);
    recall.forEach((c,i)=>items.push(question(c,i)));
    shuffle(cards).forEach(c=>items.push(question(c,recall.indexOf(c),true)));
  }else{
    const count=mode==='challenge'?15:cards.length;
    for(let i=0;i<count;i++){
      const c=cards[i%cards.length];items.push(question(c,i,i>=cards.length&&Math.floor(i/cards.length)%2===1));
    }
  }
  return items;
}
// Store the actual order and choices. Opening a draft must not reshuffle an exercise.
function encodeDraft(s){
  const ids=a=>a.map(c=>c.id);
  return {...s,lesson:s.lesson?.id||null,cards:ids(s.cards),items:s.items.map(q=>{
    if(q.type==='match')return {type:'match',pairs:ids(q.pairs),right:ids(q.right)};
    return {...q,c:q.c?.id};
  })};
}
function decodeDraft(d){
  if(!d)return null;
  try{
    if(![...Object.keys(practiceNames),'lesson','topic'].includes(d.mode)||!Array.isArray(d.items)||
       d.items.length>100||!Number.isInteger(d.index)||!d.items[d.index]||d.done||d.awarded||
       typeof d.title!=='string'||d.title.length>200)return null;
    const ids=list=>list.map(id=>{if(!byId.has(id))throw Error();return byId.get(id)});
    if(![d.lives,d.total,d.right,d.run].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=130)||d.lives>5||d.right>d.total)return null;
    if(![d.matched,d.mistakes,d.correct,d.pairErrors,d.cards].every(a=>Array.isArray(a)&&a.every(v=>byId.has(v)))||!d.cards.length)return null;
    if(!Array.isArray(d.tiles)||d.tiles.some(i=>!Number.isInteger(i)||i<0||i>20))return null;
    if(d.lesson&&!lessonById.has(d.lesson)||d.mode==='lesson'&&!d.lesson)return null;
    const items=d.items.map(q=>{
      if(!types.includes(q.type))throw Error();
      if(q.type==='match')return {type:'match',pairs:ids(q.pairs),right:ids(q.right)};
      if(q.type==='theory'){if(!sections.has(q.section))throw Error();return {type:'theory',section:q.section}}
      if(!byId.has(q.c))throw Error();
      if(q.type==='build'&&(!Array.isArray(q.tiles)||!q.tiles.every(t=>Number.isInteger(t.i)&&typeof t.t==='string')))throw Error();
      if(['listen','image','choice-es','choice-ru'].includes(q.type)&&(!['ru','es'].includes(q.dir)||!Array.isArray(q.options)||!q.options.every(t=>typeof t==='string')))throw Error();
      return {...q,c:byId.get(q.c)};
    });
    return {...d,items,lesson:lessonById.get(d.lesson)||null,cards:ids(d.cards),done:false,awarded:false};
  }catch(e){return null}
}
function checkpoint(){
  if(!session||session.done)return;
  state.draft=encodeDraft(session);save();
}
function resume(){
  const s=decodeDraft(state.draft);
  if(!s){toast('Урок недоступен. Начни новый.');return}
  session=s;go('lesson');
}
function startSession(mode,cards,title,lesson=null){
  if(!cards.length){toast('Пока нет карточек для тренировки.');return}
  const create=()=>{
    stopSpeech();
    session={mode,cards,title,lesson,items:plan(mode,cards,lesson),index:0,total:0,right:0,lives:5,run:0,
      mistakes:[],correct:[],selected:'',matched:[],left:null,pairErrors:[],tiles:[],answered:false,done:false,awarded:false};
    checkpoint();go('lesson');
  };
  if(state.draft){
    if(lesson&&state.draft.lesson===lesson.id){resume();return}
    ask('Начать новую тренировку?',`Незаконченная тренировка «${draftName()}» будет заменена. Завершённые уроки и опыт сохранятся.`,'Начать новую',create);
  }else create();
}
function startLesson(id){
  const l=lessonById.get(id);if(!l)return;
  if(!state.lessons[id]&&l!==nextLesson()){toast('Сначала пройди предыдущий урок.');return}
  startSession('lesson',l.cards,l.name,l);
}
function review(mode){
  const arr={due:()=>due().sort((a,b)=>Number(state.words[b.id].error)-Number(state.words[a.id].error)),errors:()=>shuffle(errors()),
    mix:()=>shuffle(all),challenge:()=>shuffle(known()),selection:()=>shuffle(wordList.selection),stars:()=>shuffle(stars()),
    fix:()=>session.mistakes.map(id=>byId.get(id))}[mode]();
  startSession(mode,arr.slice(0,mode==='challenge'?15:mode==='mix'?18:20),practiceNames[mode]);
}
function selectTopic(id){
  const s=sections.get(id);if(!s)return;
  const cards=shuffle(s.cards.map(c=>byId.get(c.id))).sort((a,b)=>Number(!!state.words[a.id])-Number(!!state.words[b.id]));
  startSession('topic',cards.slice(0,8),s.title);
}
function ready(s,q){
  if(s.answered||['flash','theory'].includes(q.type))return true;
  if(q.type==='match')return s.matched.length===q.pairs.length;
  if(q.type==='build')return s.tiles.length===q.tiles.length;
  return !!String(s.selected||'').trim();
}
function moodFor(s,q){
  if(s.mode==='challenge'&&s.lives===1&&(!s.answered||s.feedback?.bad))return 'shocked';
  if(s.feedback)return s.skip?'silly':s.feedback.bad?'confused':s.run===5?'cool':'happy';
  if(s.mode==='challenge'&&!s.index)return 'motivated';
  return {theory:'grammar',flash:'flashcards',build:'writing',gap:'writing',write:'writing',listen:'listening'}[q.type]||'thinking';
}
function contentFor(s,q){
  const c=q.c;
  if(q.type==='theory'){
    const section=sections.get(q.section);
    return ['Перед уроком',`<div class="note-text">${section.notes.map(n=>`<p>${esc(n)}</p>`).join('')}<a class="link" href="./data/conspecto.html#${section.id}" target="_blank" rel="noopener">Подробнее в конспекте</a></div>`];
  }
  if(q.type==='flash'){
    return ['Запомни фразу',`<div class="flash">
      ${visual(c)}<h2 lang="es">${esc(c.es)}</h2><p class="translation">${esc(c.ru)}</p>
      <div class="actions centered">${sound(c.es,true)}${sound(c.es,true,true)}${favorite(c)}</div>
      ${wordNotes(c)}</div>`];
  }
  if(q.type==='match'){
    return ['Соедини пары',`<p class="muted">Выбери слово слева и его перевод справа.</p><div class="match" style="--pairs:${q.pairs.length}">
      ${[q.pairs,q.right].map((list,i)=>`<div>${list.map(x=>`<button class="choice ${s.left===x.id&&!i?'chosen':''} ${s.matched.includes(x.id)?'paired':''}" data-action="${i?'right':'left'}" data-value="${x.id}" ${s.matched.includes(x.id)?'disabled':''}>${esc(i?x.ru:x.es)}</button>`).join('')}</div>`).join('')}</div>`];
  }
  if(q.type==='build'){
    const tile=(t,active)=>`<button class="tile ${active?'chosen':''}" data-action="${active?'untile':'tile'}" data-value="${t.i}" ${s.answered?'disabled':''}>${esc(t.t)}</button>`;
    return ['Собери предложение',`<p class="prompt">${esc(c.ru)}</p>
      <div class="tiles selected" aria-label="Твой ответ">${s.tiles.map(i=>q.tiles.find(t=>t.i===i)).filter(Boolean).map(t=>tile(t,true)).join('')||'<span>Выбирай слова по порядку</span>'}</div>
      <div class="tiles">${q.tiles.filter(t=>!s.tiles.includes(t.i)).map(t=>tile(t,false)).join('')}</div>`];
  }
  if(q.type==='write'||q.type==='gap'){
    return [q.type==='gap'?'Вставь пропущенное слово':'Напиши по-испански',`<p class="prompt">${esc(c.ru)}</p>${q.type==='gap'?`<p class="blank" lang="es">${esc(q.blank)}</p>`:''}
      <input id="answer" class="answer" type="text" aria-label="Ответ на испанском" lang="es" maxlength="260" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Твой ответ" value="${esc(s.selected)}" ${s.answered?'disabled':''}>
      <div class="letter-keys">${[...'áéíóúüñ¿¡'].map(k=>button(k,'letter',k,'key',s.answered)).join('')}</div>
      ${!s.answered&&q.type==='write'&&c.alts?'<p class="muted">Достаточно одного варианта.</p>':''}`];
  }
  let title=q.dir==='es'?'Выбери перевод на испанский':'Выбери перевод на русский';
  let prompt=`<div class="prompt">${esc(q.dir==='es'?c.ru:c.es)}${q.dir==='ru'?sound(c.es):''}</div>`;
  if(c.kind==='letter')title=q.dir==='es'?'Как называется эта буква?':'Какая это буква?';
  if(q.type==='listen'){
    title='Что ты слышишь?';
    prompt=`<div class="actions centered">${sound(c.es,true)}${sound(c.es,true,true)}${button('Заменить на текст','audioFallback','','text',s.answered)}</div>`;
  }
  if(q.type==='image'){title=c.color?'Какой это цвет?':'Что на картинке?';prompt=visual(c)}
  const opts=q.options.map((v,i)=>`<button class="choice ${v===s.selected?'chosen':''} ${s.answered?(v===c[q.dir]?'good':v===s.selected?'wrong':''):''}" data-action="choose" data-value="${esc(v)}" aria-pressed="${v===s.selected}" ${s.answered?'disabled':''}><small>${i+1}</small><span>${esc(v)}</span></button>`).join('');
  return [title,prompt+`<div class="choices">${opts}</div>`];
}
function renderSession(){
  const s=session;
  if(s.done){finishScreen();return}
  let q=s.items[s.index];
  if(q.type==='listen'&&!s.answered&&!hasVoice()){q=choice(q.c,'choice-ru');s.items[s.index]=q;s.selected='';checkpoint()}
  let [title,content]=contentFor(s,q);
  if(q.type==='flash')title={letter:'Знакомство с буквой',word:'Новое слово',grammar:'Запомни форму',phrase:'Запомни фразу'}[q.c.kind]||'Карточка';
  const checkNeeded=!s.answered&&!['theory','flash','match'].includes(q.type);
  const last=s.index===s.items.length-1||s.lives===0;
  const fallback=q.type==='flash'?'Произнеси вслух.':q.type==='theory'?'Начнём с примера.':q.type==='listen'?'Можешь слушать несколько раз.':q.type==='match'?'Найди все пары.':'Не спеши, я подожду.';
  main.innerHTML=`<section class="exercise">
    <div class="lesson-nav"><button class="plain" data-action="pause" aria-label="Поставить на паузу">${ico('close',25)}</button>
    ${bar(s.index+Number(s.answered),s.items.length,'Прогресс упражнения')}
    <strong>${s.index+1} / ${s.items.length}</strong>${s.mode==='challenge'?`<span class="lives">${s.lives} ${plural(s.lives,'жизнь','жизни','жизней')}</span>`:''}</div>
    <div class="sheet ${q.type}">
      <div class="overline">${esc(s.title)}${s.lesson?` · Урок ${s.lesson.part}`:''}</div>
      <h1>${title}</h1>${content}
    </div>
    <div class="check-area ${s.feedback?(s.feedback.bad?'negative':'positive'):''}">
      <div class="coach">${wolf(moodFor(s,q))}<div role="status">${s.feedback?`<strong>${esc(s.feedback.title)}</strong><p>${esc(s.feedback.text)} ${q.c?sound(q.c.es):''}</p>`:fallback}</div></div>
      <div class="actions">${checkNeeded?button('Не знаю','skip','','text'):''}
      <button class="btn" id="continueBtn" data-action="${checkNeeded?'check':'next'}" ${!ready(s,q)?'disabled':''}>${checkNeeded?'Проверить':last?'Завершить':'Дальше'}</button></div>
    </div>
    <button class="link pause" data-action="pause">Сохранить и выйти</button>
    </section>`;
  hydrate();document.title=s.title+' · loboтряс';
}
function evaluateAnswer(q,answer){
  const accepted=q.type==='write'?forms(q.c):['gap','build'].includes(q.type)?[q.answer]:[q.c[q.dir]];
  const strict=accepted.find(a=>norm(a)===norm(answer));
  const accent=!strict&&['gap','write'].includes(q.type)?accepted.find(a=>loose(a)===loose(answer)):null;
  return {ok:!!strict||!!accent,accent,solution:accent||strict||accepted[0]};
}
function record(id,ok){
  const s=session;
  s.total++;
  if(ok){s.right++;s.run++;if(!s.correct.includes(id))s.correct.push(id)}
  else{if(s.mode==='challenge')s.lives--;s.run=0;if(!s.mistakes.includes(id))s.mistakes.push(id)}
}
function check(skip=false){
  const s=session;if(!s||s.answered||s.done)return;
  const q=s.items[s.index],c=q.c;
  if(!c||q.type==='flash'||(!skip&&!ready(s,q)))return;
  const answer=q.type==='build'?s.tiles.map(i=>q.tiles.find(t=>t.i===i)?.t).join(' '):s.selected;
  const r=evaluateAnswer(q,answer),ok=!skip&&r.ok;
  record(c.id,ok);s.answered=true;s.skip=skip;
  s.feedback={bad:!ok,title:ok?(r.accent?'Засчитано. Проверь ударение':s.run===5?'Пять подряд!':'¡Muy bien! Верно'):(skip?'Запомним вместе':'Правильный ответ'),
    text:(q.type==='gap'?r.solution+' · '+c.es:ok&&['write','build'].includes(q.type)?r.solution:c.es)+' · '+c.ru};
  redrawStep();
  if(innerWidth<720)$('#continueBtn').scrollIntoView({block:'nearest'});
}
function matchRight(id){
  const s=session,q=s.items[s.index];
  if(!s.left){toast('Выбери слово в левом столбце.');return}
  if(s.left===id){
    s.matched.push(id);record(id,!s.pairErrors.includes(id));
    s.feedback={bad:false,title:'¡Bien!',text:'Пара найдена.'};s.left=null;
    s.answered=s.matched.length===q.pairs.length;
  }else{
    if(!s.pairErrors.includes(s.left))s.pairErrors.push(s.left);
    s.feedback={bad:true,title:'Пока не совпало',text:'Попробуй другой перевод.'};
  }
  redrawStep();
}
function redrawStep(){checkpoint();renderSession()}
function advance(){
  const s=session;if(!s||s.done)return;
  const q=s.items[s.index];if(!ready(s,q)||(!s.answered&&!['flash','theory','match'].includes(q.type)))return;
  stopSpeech();
  if(!s.lives||s.index===s.items.length-1){
    s.done=true;award(s);finishScreen();
  }else{
    s.index++;Object.assign(s,{answered:false,skip:false,feedback:null,selected:'',matched:[],left:null,pairErrors:[],tiles:[]});
    redrawStep();
  }
  window.scrollTo(0,0);
  if($('#answer')&&innerWidth>760)$('#answer').focus({preventScroll:true});
}
function award(s){
  if(s.awarded)return;
  s.awarded=true;
  for(const id of new Set([...s.correct,...s.mistakes]))mark(id,!s.mistakes.includes(id));
  s.passed=s.mode==='challenge'?s.lives>0:s.total>0&&s.right/s.total>=.65;
  if(s.mode==='lesson'&&s.passed)state.lessons[s.lesson.id]=true;
  if(s.mode==='challenge'&&s.passed)state.challenges++;
  s.reward=s.right*2+(s.passed?10:0);
  state.draft=null;
  s.newBadges=earn(s.reward);
}
function finishScreen(){
  const s=session,next=nextLesson(),miss=s.mistakes.map(id=>byId.get(id)),win=s.mode==='challenge'&&s.passed;
  const title=win?'Испытание пройдено':!s.lives?'Жизни закончились':!s.passed?'Попробуем ещё раз?':s.mode==='lesson'?(!next?'Курс пройден!':'Урок пройден!'):'Готово!';
  const desc=s.mode==='lesson'?(s.passed?next?'Следующий урок · '+esc(next.name):'Все уровни пройдены. Возвращайся к повторению.':'Чтобы открыть следующий урок, нужно 65% правильных ответов.'):'Тренировка завершена.';
  const mood=win||!next&&s.passed?'trophy':s.passed?'celebrate':'sad';
  main.innerHTML=`<section class="column finale">${wolf(mood)}<div class="overline">${esc(s.title)}</div><h1>${title}</h1>
    <p class="result">${s.right} из ${s.total} верно · +${s.reward} XP</p><p>${desc}</p>
    ${s.newBadges.length?`<p class="award">${ico('medal',24)}${s.newBadges.map(esc).join(' · ')}</p>`:''}
    <div class="actions centered">${s.lesson&&s.passed&&next?button('Следующий урок','start',next.id):''}${button('Повторить','retry','','outline')}<a class="link" href="#home">На главную</a></div>
    ${miss.length?`<div class="mistakes"><div class="between"><h2>Разбор ошибок</h2>${button('Исправить','review','fix')}</div>
    <p class="muted">Эти карточки уже в повторении.</p>
    ${miss.map(c=>`<div class="row"><div class="grow"><h3 lang="es">${esc(c.es)}</h3><span>${esc(c.ru)}</span></div>${sound(c.es)}${favorite(c)}</div>`).join('')}</div>`:''}</section>`;
  hydrate();
}
function pause(){
  checkpoint();session=null;go('home');toast(storageOK?'Прогресс сохранён. Можно продолжить с этого шага.':'Можно продолжить в этой вкладке.');
}
