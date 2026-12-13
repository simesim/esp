'use strict';
const navItems=[['home','Уровни'],['practice','Практика'],['words','Словарь'],['reading','Чтение'],['profile','Профиль']];
let wordFilter={q:'',topic:'all',status:'all',limit:35},levelFilter={q:'',status:'all'},readingFilter='all',deferredInstall;
function button(label,action,v='',cls='',disabled=false){
  return `<button type="button" class="btn ${cls}" data-action="${action}" data-value="${esc(v)}"${disabled?' disabled':''}>${esc(label)}</button>`;
}
function closeBtn(){return `<button class="plain" data-action="close" aria-label="Закрыть">${ico('close',23)}</button>`}
function bar(n,total,label='Прогресс'){
  const value=Math.min(n,total);
  return `<div class="bar" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${total}"><span style="width:${value/total*100}%"></span></div>`;
}
function showScore(){
  $('#score').innerHTML=`<span title="Серия дней">${ico('flame',21,true)}${dayCount(streak())}</span><span title="Уровень ${levelXP()}">${ico('star',21,true)}${state.xp} XP</span>`;
}
function nav(page){
  $('#nav').innerHTML=navItems.map(([id,text])=>`<a href="#${id}" ${id===page?'aria-current="page"':''}>${ico(id,21)}${text}</a>`).join('');
}
function draftName(d=state.draft){
  if(!d)return '';
  if(d.lesson)return lessonById.get(d.lesson)?.name||'Урок';
  return d.title||'Практика';
}
function banner(eyebrow,title,body,mood,back=''){
  const compact=/[а-яё]{13,}/i.test(title)?' class="long-title"':'';
  return `<section class="banner"><div>${back}<span class="overline">${eyebrow}</span><h1${compact}>${title}</h1><p>${body}</p></div>${wolf(mood)}</section>`;
}
function chips(field,value,entries){
  return `<div class="chips">${entries.map(([key,label])=>`<button data-action="${field}" data-value="${key}" aria-pressed="${value===key}">${esc(label)}</button>`).join('')}</div>`;
}
function search(id,value,placeholder){
  return `<label class="search">${ico('search',19)}<input type="search" autocomplete="off" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" id="${id}" value="${esc(value)}"></label>`;
}
const feedbackLine=(text,mood)=>`<aside class="notice">${wolf(mood)}<p>${text}</p></aside>`;
function home(){
  const next=nextLesson(), draft=state.draft, done=completed();
  const cta=draft?'Продолжить':next?(done?'Начать урок':'Начать первый урок'):'Повторить слова';
  const detail=draft?esc(draftName())+' · шаг '+(draft.index+1):next?esc(sections.get(next.topic).title)+' · Урок '+next.part+' из '+next.total:'Все уроки пройдены';
  const isDue=due().length;
  return `<section class="cover">
    <div class="cover-copy">
      <div class="overline"><span>Español A1</span><i></i>10–15 минут в день</div>
      <h1>Испанский<br>с <em>Балбесиком</em></h1>
      <p>${detail}</p>
      ${button(cta,draft?'resume':next?'start':'review',next?.id|| (isDue?'due':'mix'),'rose main-cta')}
    </div>
    <div class="hero-art">
      <span class="hola" lang="es">¡Hola!<svg aria-hidden="true" viewBox="0 0 120 18"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M4 13Q51 2 113 6M34 14Q76 8 94 11"/></svg></span>
      ${wolf(!next?'trophy':'hello')}
      <svg class="marks" viewBox="0 0 64 63" aria-hidden="true"><path fill="currentColor" d="m4 30 10-28 4 2-10 27Zm11 8 27-26 4 6-29 23Zm9 11 34-7-1 6-33 4Z"/></svg>
    </div></section>
    <section class="stats" aria-label="Твой прогресс">
      <a href="#profile"><div class="line"><span>Цель<span class="stat-detail">&nbsp;на сегодня</span></span><strong>${todayXP()} <small>/ ${state.goal} XP</small></strong></div>${bar(todayXP(),state.goal,'Дневная цель')}</a>
      <a href="#profile"><div class="line"><span><span class="stat-detail">Пройдено&nbsp;уроков</span><span class="short-stat">Уроки</span></span><strong>${done} <small>/ ${lessons.length}</small></strong></div>${bar(done,lessons.length,'Пройденные уроки')}</a>
      <a href="#words/learned"><div class="line"><span>Закреплено</span><strong>${mastered()} <small>/ ${all.length}</small></strong></div>${bar(mastered(),all.length,'Закреплённые карточки')}</a>
    </section>
    ${isDue?`<section class="callout"><p>На повторение · ${cardCount(isDue)}. ${errors().length?'Сначала разберём ошибки.':''}</p>${button('Повторить','review','due')}</section>`:''}
    <section class="catalog" id="catalog">
      <div class="title-row"><h2>Уровни <em>курса</em></h2>${search('levelSearch',levelFilter.q,'Поиск по темам')}</div>
      <div id="levels">${levelList()}</div>
    </section>`;
}
function levelList(){
  const next=nextLesson(),query=loose(levelFilter.q);
  const items=COURSE.map((s,i)=>{
    const ls=lessons.filter(l=>l.topic===s.id),n=ls.filter(l=>state.lessons[l.id]).length,active=next?.topic===s.id;
    if(query&&!loose([s.title,s.es,two(i+1),...(s.lessons||[])].join(' ')).includes(query))return '';
    return `<a class="topic-row ${active?'current':''}" href="#level/${s.id}">
      <span class="idx">${two(i+1)}</span><div class="row-title"><h3>${esc(s.title)}</h3><span lang="es">${esc(s.es)}</span></div>
      <span class="row-count">${lessonCount(ls.length)}</span>
      <div class="segments" aria-label="${n} из ${ls.length} уроков">${ls.map(l=>`<span class="${state.lessons[l.id]?'full':''}"></span>`).join('')}</div>
      <span class="row-action">${n===ls.length?'Пройдено':active?(n||state.draft?.lesson===next.id?'Продолжить':'Начать'):n?'Продолжить':'Открыть'}</span>
    </a>`;
  }).join('');
  return items||'<p class="empty">Тем с таким названием нет. Попробуй «еда» или «comida».</p>';
}
function level(id){
  const s=sections.get(id);if(!s)return home();
  const ls=lessons.filter(l=>l.topic===id), n=ls.filter(l=>state.lessons[l.id]).length, next=nextLesson();
  const ready=ls.some(l=>l===next||state.lessons[l.id]);
  return `<a href="#home" class="back">Все уровни</a>`+
    banner(`Уровень ${two(ls[0].si+1)} / A1`,esc(s.title),`${esc(s.es)} · ${cardCount(s.cards.length)}`,'map')+
    `<div class="title-row"><h2>Уроки <em>уровня</em></h2><span class="muted">${n} из ${ls.length} пройдено</span></div>
    ${!ready?`<p class="hint">Для прохождения по порядку сначала открой <a class="link" href="#level/${next.topic}">${esc(next.name)}</a>. Теория и свободная практика уже доступны.</p>`:''}
    <section class="list">${ls.map(l=>{
      const done=state.lessons[l.id],locked=!done&&l!==next,inProgress=state.draft?.lesson===l.id;
      return `<article class="row"><span class="idx">${two(l.part)}</span><div class="grow"><h3>${esc(l.name)}</h3>
      <p class="muted">${cardCount(l.cards.length)} · ${done?'Пройдено':inProgress?'На паузе':'10–15 мин'}</p></div>
      ${locked?`<span class="locked">${ico('lock',17)}Закрыт</span>`:button(inProgress?'Продолжить':done?'Повторить':'Начать',inProgress?'resume':'start',l.id,done?'outline':'')}</article>`;
    }).join('')}</section>
    <div class="callout"><div class="grow"><h3>В своём темпе</h3><p>Практика не требует прохождения предыдущих уровней.</p></div><div class="actions"><a class="btn outline" href="#theory/${id}">Теория</a>${button('Тренироваться','topic',id)}</div></div>
    ${STORIES.filter(st=>st.topic===id).map(st=>`<a class="row story-row" href="#story/${st.id}">${ico('reading',26)}<span class="grow">${esc(st.title)} · <em lang="es">${esc(st.es)}</em></span><b>Читать</b></a>`).join('')}`;
}
function practice(){
  const n=known().length;
  const modes=[
    ['Повторение',due().length?'На очереди '+cardCount(due().length):n?'На сегодня всё. Следующее повторение '+new Date(Math.min(...known().map(c=>state.words[c.id].due))).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+'.':'Сначала пройди урок или свободную практику.','due',due().length],
    ['Работа над ошибками',errors().length?cardCount(errors().length)+' для разбора':'Пока нет ошибок.','errors',errors().length],
    ['Избранное',stars().length?cardCount(stars().length):'Добавляй слова закладкой в словаре или уроке.','stars',stars().length],
    ['Смешанная практика','Восемнадцать заданий по всему курсу. Могут встретиться новые слова.','mix',true],
    ['Испытание Балбесика','15 заданий по знакомым карточкам. Только здесь есть пять жизней.','challenge',n]
  ];
  return banner('Práctica','Практика','Выбирай любую тему или повтори знакомые слова.','training')+
    (state.draft?`<div class="callout"><h3>${esc(draftName())}</h3>${button('Продолжить','resume')}</div>`:'')+
    `<section class="list">${modes.map(([title,text,v,ok])=>`<article class="row practice-mode"><div class="grow"><h3>${title}</h3><p class="muted">${text}</p></div>
      ${v==='due'&&!ok?(n?wolf('sleepy'):''):button('Начать','review',v,'outline',!ok)}</article>`).join('')}</section>
    <div class="title-row"><h2>Любая <em>тема</em></h2></div>
    <div class="panel choose-topic"><label for="topicSelect">Выбери уровень</label>
      <select id="topicSelect">${COURSE.map((s,i)=>`<option value="${s.id}">${two(i+1)} · ${esc(s.title)}</option>`).join('')}</select>
      <div class="actions">${button('Теория','openTheory','','outline')}${button('Тренироваться','startTopic')}</div>
    </div>`;
}
function favorite(c){
  const active=state.stars.includes(c.id);
  return `<button type="button" class="fav" data-action="star" data-value="${c.id}" aria-pressed="${active}" aria-label="${active?'Убрать из избранного':'В избранное'}" title="${active?'Убрать из избранного':'В избранное'}">${ico('save',20,active)}</button>`;
}
function words(){
  return `<div class="title-row page"><h1>Мой <em>словарь</em></h1><a class="link" href="./data/conspecto.html" target="_blank" rel="noopener">Открыть конспект</a></div>
    <section class="filters">${search('wordSearch',wordFilter.q,'Слово или перевод')}
      <select id="wordTopic" aria-label="Тема"><option value="all">Все темы</option>${COURSE.map(s=>`<option value="${s.id}" ${wordFilter.topic===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select>
    </section>
    ${chips('wordStatus',wordFilter.status,[['all','Все'],['stars','Избранное'],['errors','Ошибки'],['due','Повторить'],['learned','Закреплено']])}
    <section id="wordList">${wordList()}</section>`;
}
function wordList(){
  const {q,topic,status,limit}=wordFilter;
  const pool=({stars,errors,due,learned:()=>known().filter(c=>state.words[c.id].box>=3)})[status]?.()||all;
  const found=pool.filter(c=>(topic==='all'||topic===c.topic)&&(!q||loose(c.es+' '+c.ru+' '+(c.letter||'')).includes(loose(q))));
  const header=`<div class="between results"><span>${cardCount(found.length)}</span>${status==='stars'?wolf('love'):''}
    ${found.length?button('Повторить слова','wordPractice','','text'):''}</div>`;
  wordList.selection=found;
  return header+(found.length?
    `<div class="list">${found.slice(0,limit).map(c=>{
      const w=state.words[c.id];
      const tag=w?.error?'Есть ошибка':w?.box>=3?'Закреплено':w?'Изучается':'Новое';
      return `<div class="word-item"><div class="word-row">
        <div><h3 lang="es">${esc(c.es)}</h3><small>${esc(sections.get(c.topic).title)} · ${tag}</small></div>
        <span>${esc(c.ru)}</span><div class="actions">${sound(c.es)}${favorite(c)}</div></div>
        ${c.example||c.hint||c.pron?`<details><summary>Пример и подсказки</summary>${wordNotes(c)}</details>`:''}
      </div>`;
    }).join('')}</div>`+(limit<found.length?button('Показать ещё','moreWords','','outline'):'')
    :`<p class="empty">${q||topic!=='all'?'Поменяй запрос или выбери другую тему.':status==='stars'?'Нажми на закладку рядом со словом. Оно появится здесь.':status==='learned'?'Здесь появятся карточки, которые ты вспомнишь на трёх занятиях с интервалами.':'Здесь пока нет карточек.'}</p>`);
}
function wordNotes(c){
  return `${c.pron?`<p class="pron">Примерно [${esc(c.pron)}]</p>`:''}${c.hint?`<p class="tip">${esc(c.hint)}</p>`:''}
    ${c.example?`<div class="example"><div><strong lang="es">${esc(c.example.es)}</strong><p>${esc(c.example.ru)}</p></div>${sound(c.example.es)}</div>`:''}`;
}
function theory(id){
  const s=sections.get(id);if(!s)return practice();
  const examples=s.examples.length?s.examples:s.cards.slice(0,8).map(c=>c.example||c);
  return `<a class="back" href="#level/${s.id}">К урокам уровня</a>`+banner('Teoría · Памятка',esc(s.title),esc(s.es),'grammar')+
    `<div class="column"><section class="note-text">${s.notes.map(p=>`<p>${esc(p)}</p>`).join('')}</section>
    <div class="title-row"><h2>Примеры</h2></div><section class="list">${examples.map(c=>`<div class="row"><div class="grow"><h3 lang="es">${esc(c.es)}</h3><p class="muted">${esc(c.ru)}</p></div>${sound(c.es)}</div>`).join('')}</section>
    <div class="actions spread"><a class="link" href="./data/conspecto.html#${id}" target="_blank" rel="noopener">Открыть раздел конспекта</a>${button('Тренироваться','topic',s.id)}</div></div>`;
}
function reading(){
  const titles=STORIES.filter(st=>readingFilter==='all'||st.type===readingFilter);
  return banner('Lectura','Чтение',`Короткие истории и диалоги A1. Прочитано ${Object.keys(state.read).length} из ${STORIES.length}.`,'reading')+
   chips('readStatus',readingFilter,[['all','Все тексты'],['Диалог','Диалоги'],['История','Истории']])+
   `<section class="list">${titles.map(st=>`<a href="#story/${st.id}" class="row story-row">
   <span class="idx">${two(STORIES.indexOf(st)+1)}</span><div class="grow"><h3>${esc(st.title)}</h3><span lang="es">${esc(st.es)}</span></div>
   <span class="muted">${esc(st.type)}</span><span class="row-action">${state.read[st.id]?'Перечитать':'Читать'}</span></a>`).join('')}</section>`;
}
const basic={el:'определённый артикль мужского рода',la:'определённый артикль женского рода',los:'артикль мужского рода во мн. числе',las:'артикль женского рода во мн. числе',un:'один / артикль',una:'одна / артикль',y:'и',de:'из / принадлежность',en:'в / на',a:'в / к',es:'является',mi:'мой / моя',por:'за / по',favor:'одолжение'};
function glossText(st,index,t){
  const k=t.toLowerCase();
  return st.lines[index][2][k]||basic[k]||st.lines.map(row=>row[2][k]).find(Boolean)||'Смотри перевод фразы.';
}
function story(id){
  const st=STORIES.find(x=>x.id===id);if(!st)return reading();
  return `<section class="column reader">
    <a class="back" href="#reading">Все тексты</a>
    <div class="between"><div><div class="overline">${esc(st.type)} / A1</div><h1 lang="es">${esc(st.es)}</h1><p>${esc(st.title)}</p></div>${wolf('reading')}</div>
    <div class="actions spread">${button('Слушать текст','say',st.lines.map(l=>l[0]).join(' '),'outline')}${button('Остановить','stop','','text')}${button('Показать переводы','translations','','text')}</div>
    <div class="gloss" id="gloss" role="status">Нажми на испанское слово, чтобы узнать его значение.</div>
    ${st.lines.map(([es,ru],i)=>`<article class="story-line">
      <div class="between"><div class="story-text" lang="es">${es.split(/([\p{L}]+)/u).map(t=>/^[\p{L}]+$/u.test(t)?`<button data-action="gloss" data-line="${i}" data-value="${esc(t)}">${esc(t)}</button>`:esc(t)).join('')}</div>${sound(es)}</div>
      <details><summary>Перевод</summary><p>${esc(ru)}</p></details>
    </article>`).join('')}
    <div class="quiz"><div class="overline">Проверка понимания</div><h2>${esc(st.quiz[0])}</h2>
      <div id="storyQuiz" class="actions">${shuffle(st.quiz.slice(1)).map(x=>button(x,'storyAnswer',x,'outline')).join('')}</div>
      <div id="storyFeedback" role="status"></div>
    </div></section>`;
}
function storyAnswer(answer,el){
  const st=STORIES.find(x=>x.id===location.hash.split('/')[1]),ok=answer===st.quiz[1];
  const box=$('#storyFeedback'),reward=state.read[st.id]?0:10;
  el.classList.add(ok?'good':'wrong');el.disabled=true;
  if(ok){
    $$('#storyQuiz button').forEach(b=>b.disabled=true);
    state.read[st.id]=true;earn(reward);
    const next=STORIES.find(s=>!state.read[s.id]);
    box.innerHTML=feedbackLine(`Верно! ${reward?'+10 XP. ':''}<a class="link" href="${next?'#story/'+next.id:'#reading'}">${next?'Следующий текст':'Все тексты'}</a>`,'happy')+personalTurn(st);
  }else box.innerHTML=feedbackLine('Попробуй ещё раз. Можно открыть перевод фразы.','confused');
  hydrate(box);
}
function profile(){
  const days=Array.from({length:7},(_,i)=>dateOffset(i-6));
  const amounts=days.map(d=>state.daily[dateKey(d)]||0),max=Math.max(...amounts,state.goal);
  const opts=(pairs,value)=>pairs.map(([x,v])=>`<option value="${x}" ${x===value?'selected':''}>${v}</option>`).join('');
  return banner('Mi perfil',`Уровень <em>${levelXP()}</em>`,`${state.xp} XP · ${150-state.xp%150} XP до следующего уровня`,'idle')+
    `<div class="profile-layout"><div>
    <section class="block"><h2>За <em>неделю</em></h2>
      <div class="week">${days.map((d,i)=>`<div><strong>${amounts[i]}</strong><i style="height:${Math.max(3,amounts[i]/max*80)}px"></i><span>${d.toLocaleDateString('ru-RU',{weekday:'short'})}</span><small>${d.getDate()}</small></div>`).join('')}</div>
      <p class="muted">${amounts.reduce((x,y)=>x+y,0)} XP за 7 дней · Серия ${dayCount(streak())}</p>
      <dl class="facts">${[['Пройдено уроков',completed()+' / '+lessons.length],['Закреплено карточек',mastered()+' / '+all.length],['Прочитано текстов',Object.keys(state.read).length+' / '+STORIES.length],['Выиграно испытаний',state.challenges]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
    <section class="block"><h2>Достижения</h2>
      ${badges().map(({title,desc,done})=>`<div class="badge ${done?'earned':''}">${ico(done?'medal':'lock',23)}<div><strong>${title}</strong><p class="muted">${desc}</p></div><span class="sr">${done?'Получено':'Не получено'}</span></div>`).join('')}
    </section></div><div>
    <section class="block settings"><h2>Настройки</h2>
      <label>Дневная цель<select id="goal">${opts([20,50,100,150].map(n=>[n,n+' XP']),state.goal)}</select></label>
      <label>Испанский голос<select id="voice"></select></label>
      <p class="muted" id="voiceInfo"></p>
      <label>Скорость речи<select id="speed">${opts([[0.65,'Медленно'],[0.87,'Чуть медленнее'],[1,'Обычная']],state.speed)}</select></label>
      <div class="actions">${button('Проверить голос','say','¡Hola! Me llamo Balbesik.','outline')}
        <label class="inline"><input type="checkbox" id="sound" ${state.sound?'checked':''}>Аудирование</label></div>
      <label>Анимации Балбесика<select id="motion">${opts([['system','Как на устройстве'],['on','Включены'],['off','Выключены']],state.motion)}</select></label>
      ${button('Посмотреть реакции','gifTest','','text')}
    </section>
    <section class="block stack"><h2>Твой прогресс</h2>
      <p>Результаты и незаконченный урок хранятся в этом браузере. Скачай копию перед сменой устройства или адреса сайта.</p>
      <div class="actions">${button('Скачать прогресс','backup')}${button('Загрузить копию','restore','','outline')}</div>
      <input id="importData" type="file" accept=".json,application/json" hidden>
      ${button('Сбросить прогресс','reset','','text danger')}
    </section>
    <section class="block stack"><h2>Установка</h2><p id="offlineInfo">${location.protocol==='file:'?'Для установки открой страницу через GitHub Pages.':'Открой сайт с интернетом и дождись сохранения уроков. Озвучка зависит от устройства.'}</p>
      <p class="muted">На iPhone открой сайт в Safari и выбери «Поделиться», затем «На экран Домой».</p>
      ${button('Установить приложение','install','','outline')}</section>
    </div></div>`;
}
function privacy(){
  return `<article class="column longtext"><h1>Данные и конфиденциальность</h1>
   <h2>Прогресс</h2><p>Уроки, ответы незаконченной тренировки, ошибки, избранное, XP, даты и настройки сохраняются в локальном хранилище браузера. Все пользователи одного профиля браузера на этом сайте видят один и тот же прогресс.</p>
   <p>Сайт работает без регистрации. В нём нет рекламных трекеров и аналитики. Прогресс не отправляется разработчику. Другие страницы на том же домене могут иметь доступ к локальному хранилищу.</p>
   <h2>Озвучка</h2><p>За звук отвечает испанский голос браузера или системы. Некоторые голоса передают произносимый текст в онлайн-сервис поставщика. Доступ к микрофону не нужен.</p>
   <h2>Сеть и хранение</h2><p>Хостинг может вести технические журналы запросов. Приложение кеширует учебные материалы для работы без сети. Сброс прогресса в профиле удаляет данные обучения, а кеш сайта можно очистить в браузере.</p>
   <h2>Перенос между устройствами</h2><p>Файл с прогрессом содержит историю обучения. Передавай его только тем, кому хочешь открыть доступ. При восстановлении он заменит текущий прогресс после подтверждения.</p>
   <a class="link" href="#profile">Настройки профиля</a></article>`;
}
// One short speaking prompt per story. No microphone or scoring for open replies.
function personalTurn(st){
  if(!st.turn)return '';
  const [question,translation,task,sample,ru]=st.turn;
  return `<section class="turn"><div class="overline">Твоя реплика</div>
    <div class="between"><div><h3 lang="es">${esc(question)}</h3><span class="muted">${esc(translation)}</span></div>${sound(question)}</div>
    <p>${esc(task)}</p>
    <details><summary>Посмотреть пример ответа</summary>
      <div class="example"><div><strong lang="es">${esc(sample)}</strong><p>${esc(ru)}</p></div>${sound(sample)}</div>
    </details></section>`;
}
