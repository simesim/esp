'use strict';
const icons={
  home:'M2 5 9 2l7 3 6-3v17l-6 3-7-3-7 3ZM9 2v17M16 5v17',
  practice:'M3 9v6m3-9v12m12-12v12m3-9v6M1 12h2m3 0h12m3 0h2',
  words:'M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18m3-13h5m-5 4h3',
  reading:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9l4 1m6 0 4-1',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q0-8 8-8t8 8Z',
  flame:'M13 1C13 8 5 9 7 15c-2-1-2.8-3.5-2.3-5.3C-1 22 17 27 20 16c1-5-2-11-7-15Z',
  sound:'M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8m3-11q7 7 0 14',
  star:'m12 2 3.2 6.4 7 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7-1Z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  close:'m5 5 14 14m0-14L5 19',
  cards:'M6 4h15v12H6zM2 8v12h15m-7-12h7m-7 4h4',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  medal:'M6 11a6 6 0 1 0 12 0 6 6 0 1 0-12 0ZM8 16l-2 6 6-2 6 2-2-6M9 5 6 1m9 4 3-4',
  play:'M6 3 20 12 6 21Z',
  pause:'M7 4v16m10-16v16',
  check:'m3 12 6 6L21 5',
  save:'M5 3h14v19l-7-5-7 5Z',
  target:'M22 12A10 10 0 1 1 12 2m4 10a4 4 0 1 1-4-4m0 4L22 2m-5 5V3m0 4h4'
};
const ico=(name,size=20,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const moods={
  hello:['Приветствует','Главная страница','idle'],idle:['Спокоен','Профиль и ожидание'],
  happy:['Радуется','Верный ответ','idle'],confused:['Растерялся','Ошибка в упражнении','thinking'],
  thinking:['Задумался','Выбор ответа и пары','idle'],celebrate:['Танцует','Урок пройден','happy'],
  sad:['Грустит','Урок пока не пройден','confused'],cool:['В очках','Серия из пяти верных ответов','happy'],
  sleepy:['Зевает','Все повторения на сегодня закончены','idle'],love:['Обнимает сердце','Избранное в словаре','happy'],
  motivated:['Настроен на победу','Начало испытания','thinking'],shocked:['Удивлён','Последняя жизнь в испытании','confused'],
  silly:['Дурачится','Кнопка «Не знаю»','confused'],reading:['Читает','Истории и диалоги','idle'],
  listening:['Слушает','Аудирование','thinking'],writing:['Пишет','Письмо, пропуски и сборка фраз','thinking'],
  flashcards:['Перебирает карточки','Знакомство со словом','idle'],training:['Тренируется','Раздел практики','idle'],
  trophy:['Поднимает кубок','Победа в испытании или весь курс','celebrate'],map:['Смотрит карту','Страница уровня','idle'],
  grammar:['Объясняет правило','Теория и памятка перед уроком','thinking']
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const gifCache=new Map();
function readGif(name){
  if(!gifCache.has(name)){
    const request=new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve(img.naturalWidth>1 && img.naturalHeight>1 ? img.src : null);
      img.onerror=()=>resolve(null);
      img.src=`./assets/gif/${name}.gif`;
    });
    gifCache.set(name,request);
  }
  return gifCache.get(name);
}
const wolf=(mood='idle',cls='')=>`<span class="wolf ${cls}" data-mood="${mood}"><img width="512" height="512" src="./assets/cover.webp" alt="Шакал Балбесик"></span>`;
async function setMood(box,name,preview=false){
  if(!box||!moods[name])return;
  box.dataset.mood=name;
  const image=$('img',box);
  const allow=preview||state.motion==='on'||(state.motion==='system'&&!reduced.matches);
  if(allow){
    const chain=preview?[name]:[...new Set([name,moods[name][2],'idle'].filter(Boolean))];
    for(const n of chain){
      const path=await readGif(n);
      if(!box.isConnected||box.dataset.mood!==name)return;
      if(path){
        if(image.src!==path)image.src=path;
        image.alt='Балбесик. '+moods[n][0];box.classList.add('animated');return;
      }
    }
  }
  if(!image.src.endsWith('cover.webp'))image.src='./assets/cover.webp';
  image.alt='Шакал Балбесик';box.classList.remove('animated');
}
function hydrate(root=main){$$('[data-mood]',root).forEach(el=>setMood(el,el.dataset.mood))}
function showGifTest(){
  const m=$('#modal');
  m.innerHTML=`<div class="dialog-title"><h2 id="modalTitle">Реакции Балбесика</h2>${closeBtn()}</div>
    <div class="gallery">${wolf('hello')}<div><label for="gifName">Выбери эмоцию</label>
    <select id="gifName">${Object.keys(moods).map(n=>`<option value="${n}">${moods[n][0]} · ${n}.gif</option>`).join('')}</select>
    <p id="gifPlace"></p><p id="gifStatus" class="muted" role="status"></p></div></div>
    <p class="muted">Папка для анимаций <code>assets/gif/</code>. Здесь GIF воспроизводятся даже при отключённой анимации.</p>`;
  m.showModal();previewGif('hello');
}
async function previewGif(name){
  const box=$('#modal .wolf');$('#gifPlace').textContent=moods[name][1];
  $('#gifStatus').textContent='Загружаем…';
  await setMood(box,name,true);
  if(box.isConnected&&box.dataset.mood===name)$('#gifStatus').textContent=box.classList.contains('animated')?'GIF подключена.':'Пока стоит статичная иллюстрация.';
}
function refreshVoices(){
  const el=$('#voice');
  if(!el)return;
  const voices=getVoices();
  el.innerHTML='<option value="">Автоматически</option>'+voices.map(v=>`<option value="${esc(v.voiceURI)}" ${state.voice===v.voiceURI?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  $('#voiceInfo').textContent=voices.length?'Для аудирования выбран испанский голос.':'Испанский голос пока не найден. Доступны текстовые задания.';
}
const synth=window.speechSynthesis;
function getVoices(){return (synth?.getVoices()||[]).filter(v=>/^es(?:[-_]|$)/i.test(v.lang))}
function hasVoice(){return state.sound && !!window.SpeechSynthesisUtterance && getVoices().length>0}
function stopSpeech(){if(synth)synth.cancel()}
function speak(text,rate=state.speed){
  const vs=getVoices(), voice=vs.find(v=>v.voiceURI===state.voice)||vs.find(v=>v.lang.toLowerCase()==='es-es')||vs[0];
  if(!voice||!window.SpeechSynthesisUtterance){
    toast('Установи испанский голос на устройстве или выбери другой браузер.');return;
  }
  stopSpeech();
  const u=new SpeechSynthesisUtterance(text.replace(/\s+[·/–]\s+/g,'. ').replace(/\.\./g,'.'));
  u.lang=voice.lang;u.voice=voice;u.rate=rate;
  u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))toast('Не получилось воспроизвести звук. Проверь испанский голос в профиле.')};
  synth.speak(u);
}
function sound(text,full=false,slow=false){
  return `<button type="button" class="sound ${full?'full':''}" data-action="${slow?'slow':'say'}" data-value="${esc(text)}" aria-label="${slow?'Слушать медленно':'Прослушать по-испански'}">${ico('sound',20)}${full?(slow?'Медленно':'Слушать'):''}</button>`;
}
function visual(c){
  if(c.color)return `<span class="swatch" role="img" aria-label="Образец цвета" style="background-color:${esc(c.color)}"></span>`;
  if(!c.image)return '';
  return `<span class="picture" role="img" aria-label="Иллюстрация к заданию">${c.image==='england'?'<span class="england"></span>':esc(c.image)}</span>`;
}
