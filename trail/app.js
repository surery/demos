const tours = [
  {
    name:'Камчатка', text:'От чёрного песка Тихого океана до кратеров действующих вулканов',
    days:8, price:148000, dates:['10–17 июля','14–21 августа'], start:'Петропавловск-Камчатский',
    season:'Лето', pace:'Активный', walk:'Походы с подъёмами, до 7 часов пешком',
    gallery:[39,34,8,2,37,35,7,9,79], cover:79,
    plan:[
      ['Океан и чёрный песок','Встречаемся в городе, едем на Халактырский пляж. Утром второго дня выходим к океану, затем смотрим на Авачинскую бухту со смотровой площадки.'],
      ['Вулкан Горелый','Рано выезжаем к подножию. Идём с гидом по полям застывшей лавы к кратерам. Следующий день проводим в термальных бассейнах Паратунки.'],
      ['Бухта Русская','На катере идём вдоль скал и птичьих базаров. Если повезёт, увидим китов. Один день оставляем в запасе на случай волнения на море.'],
      ['Авачинский перевал','Поднимаемся на гору Верблюд между двумя вулканами. В последний день заезжаем на рыбный рынок перед трансфером в аэропорт.']
    ]
  },
  {
    name:'Алтай', text:'Вдоль бирюзовой Катуни по Чуйскому тракту до просторов Курайской степи',
    days:6, price:89000, dates:['12–17 июня','21–26 июля'], start:'Горно-Алтайск',
    season:'Лето', pace:'Умеренный', walk:'Радиальные прогулки, до 4 часов пешком',
    gallery:[14,61,19,16,58,67,71], cover:16,
    plan:[
      ['По Чуйскому тракту','Стартуем из Горно-Алтайска. Первая ночёвка на берегу Катуни. На следующий день пересекаем Семинский перевал и спускаемся к слиянию Чуи и Катуни.'],
      ['Курайская степь','Едем в Акташ и идём по деревянным настилам к Гейзерному озеру. Утром встречаем первые лучи солнца с видом на Северо-Чуйский хребет.'],
      ['Рисунки на камне','На обратной дороге изучаем петроглифы Калбак-Таша с местным экскурсоводом. Останавливаемся на перевале Чике-Таман и возвращаемся в Горно-Алтайск.']
    ]
  },
  {
    name:'Байкал', text:'Ледяные гроты Малого Моря и прозрачный лёд у скал Ольхона',
    days:6, price:96000, dates:['10–15 февраля','2–7 марта'], start:'Иркутск',
    season:'Зима', pace:'Спокойный', walk:'Короткие прогулки, до 2 часов пешком',
    gallery:[56,53,23,30,31,54], cover:30,
    plan:[
      ['Из Иркутска на Ольхон','Встречаемся в Иркутске и отправляемся к Малому Морю. После переправы заселяемся в Хужире и провожаем солнце у скалы Шаманка.'],
      ['Гроты и белые трещины','На судне на воздушной подушке идём вдоль островов Малого Моря. Рассматриваем ледяные наплески на скалах и фотографируем прозрачный лёд.'],
      ['Мыс Бурхан','Встаём до рассвета и выходим на берег с термосами. После обеда возвращаемся в Иркутск. Последнее утро оставляем для прогулки по городу.']
    ]
  }
]
const paths={
  left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7',
  up:'M12 20V4m-7 7 7-7 7 7', down:'M12 4v16m-7-7 7 7 7-7',
  diagonal:'M5 19 19 5M6 5h13v13', save:'M6 4h12v17l-6-4-6 4z',
  menu:'M2 8h20M2 16h20',close:'M5 5l14 14M19 5 5 19',
  play:'M6 4v16l13-8z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  tune:'M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  calendar:'M4 5H20V21H4Z M8 3V7 M16 3V7 M4 10H20',
  group:'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 20q0-6 7-6t7 6 M16 4q6 4 0 8 M17 15q5 0 5 5',
  tag:'M3 3H13L22 12 12 22 3 13Z M8 8h.6v.6H8Z',
  zoom:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6'
}
const $ = s=>document.querySelector(s)
const all = s=>[...document.querySelectorAll(s)]
const money = n=>n.toLocaleString('ru-RU')+' ₽'
const num = n=>String(n).padStart(2,'0')
const icon = name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const photo = (n,lazy=true)=>`<img src="photos/${n}.webp" alt="${photos.get(n).alt}" ${lazy?'loading="lazy"':''}>`
const credit = n=>`<a href="${photos.get(n).url}" target="_blank" rel="noopener noreferrer">${photos.get(n).by} ↗</a>`
const modal=$('dialog'), panel=$('#panel')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let current=0, region=0
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))

function reveal(el,delay=0){
  if(reduced.matches)return
  el.getAnimations().filter(a=>a.id==='enter').forEach(a=>a.cancel())
  el.animate([{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}],
    {id:'enter',duration:760,delay,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})
}
function swipe(el,move){
  let start
  el.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true})
  el.addEventListener('touchend',e=>{
    if(!start)return
    const end=e.changedTouches[0], dx=start.clientX-end.clientX
    if(Math.abs(dx)>Math.max(55,Math.abs(start.clientY-end.clientY)*1.5))move(Math.sign(dx))
    start=null
  })
}
function show(index){
  current=(index+tours.length)%tours.length
  const t=tours[current]
  all('.scenery img').forEach((el,i)=>el.classList.toggle('active',i===current))
  all('.thumb').forEach((el,i)=>el.setAttribute('aria-pressed',i===current))
  $('h1').textContent=t.name
  $('#subtitle').textContent=t.text
  $('#facts').innerHTML=`<div>${icon('calendar')}${t.days} дней</div>
    <div>${icon('group')}до 10 человек</div><div>${icon('tag')}${money(t.price)}</div>`
  $('#number').textContent=num(current+1)
  $('.track div').style.width=(current+1)*100/tours.length+'%'
  all('#copy > *').forEach((el,i)=>reveal(el,i*75))
}
$('#thumbs').innerHTML=tours.map(t=>`<button class="thumb">${photo(t.gallery[0],false)}${t.name}</button>`).join('')
all('.thumb').forEach((el,i)=>el.onclick=()=>show(i))
$('#prev').onclick=()=>show(current-1)
$('#next').onclick=()=>show(current+1)
$('#discover').onclick=()=>openTour(current)
$('#watch').onclick=()=>film(current)
swipe($('header'),dir=>show(current+dir))
show(0)
reveal($('.actions'),270)
if(!reduced.matches)$('.scenery img').animate([{transform:'scale(1.055)'},{transform:'none'}],{duration:4200,easing:'ease-out'})
function menu(open){
  $('.links').classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',open)
  $('#menu').innerHTML=icon(open?'close':'menu')
}
$('#menu').onclick=e=>{
  e.stopPropagation()
  menu(!$('.links').classList.contains('open'))
}
document.addEventListener('click',()=>{if($('.links').classList.contains('open'))menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false)
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
  if(!dir)return
  if(modal.open){
    if(modal.classList.contains('film'))frame(dir)
  }else if($('header').getBoundingClientRect().bottom>innerHeight/2)show(current+dir)
})
$('#cards').innerHTML=tours.map(t=>`<button class="card">
  ${photo(t.cover)}<span class="tag">${t.pace} темп</span>
  <div class="info">${t.season} 2027 · ${t.days} дней<h3>${t.name}</h3>
  <div class="row">${money(t.price)}<i class="round">${icon('diagonal')}</i></div></div></button>`).join('')
all('.card').forEach((el,i)=>el.onclick=()=>openTour(i))
$('#regions').innerHTML=tours.map(t=>`<button>${t.name}</button>`).join('')
all('#regions button').forEach((el,i)=>el.onclick=()=>journal(i))
function journal(i){
  region=i
  all('#regions button').forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
  const list=tours[i].gallery
  $('#mosaic').innerHTML=list.slice(1,6).map(n=>`<button class="tile">${photo(n)}${photos.get(n).alt}${icon('zoom')}</button>`).join('')
  all('.tile').forEach((el,j)=>{
    el.onclick=()=>film(i,j+1)
    reveal(el,55*j)
  })
  $('#allphotos').innerHTML='Смотреть все кадры ('+list.length+') '+icon('right')
}
journal(0)
$('#allphotos').onclick=()=>film(region)
const observer=new IntersectionObserver(entries=>{
  entries.filter(e=>e.isIntersecting).forEach(({target},i)=>{
    reveal(target,Math.min(i*85,250))
    observer.unobserve(target)
  })
},{threshold:.08})
all('.heading,.card,.portrait,.story,#mosaic,#faq>div').forEach(el=>observer.observe(el))
let queued=false
function scrollMotion(){
  queued=false
  const hero=$('header').getBoundingClientRect(), pic=$('.portrait').getBoundingClientRect()
  $('.scenery').style.translate=reduced.matches?'':`0 ${Math.min(-hero.top,hero.height)*.2}px`
  $('.portrait img').style.translate=reduced.matches?'':`0 ${-12*Math.min(1,Math.max(0,(innerHeight-pic.top)/(innerHeight+pic.height)))}%`
}
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scrollMotion)}},{passive:true})
reduced.addEventListener('change',scrollMotion)

function dialog(mode,content){
  menu(false)
  modal.className=mode
  panel.innerHTML=content
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  $('#close').focus({preventScroll:true})
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
$('#credits').onclick=()=>dialog('compact',`<div class="sheet"><h2 id="tour">Фотографии</h2>
  <p>Авторы на <a href="https://unsplash.com/license" target="_blank" rel="noopener">Unsplash ↗</a>. Снимки иллюстрируют регионы. Люди в кадре не представляют клуб.</p>
  ${tours.map(t=>`<h3>${t.name}</h3>${t.gallery.map(n=>`<p>${photos.get(n).alt} · ${credit(n)}</p>`).join('')}`).join('')}</div>`)

// Автопоказ запускается только при открытии фотодневника.
let reel=[],slide=0,clock,paused=false,frameId=0
function film(i,start=0){
  reel=tours[i].gallery
  slide=start
  paused=reduced.matches
  dialog('film',`<div class="viewer">
    <div id="still"></div>
    <div class="filmbar"><span id="tour">${tours[i].name} / Фотодневник</span>
    <button id="pause" class="round"></button></div>
    <div class="caption"><div id="caption" aria-live="polite"></div>
    <div class="pager"><button class="round" id="back" aria-label="Предыдущий кадр">${icon('left')}</button>
    <button class="round" id="forward" aria-label="Следующий кадр">${icon('right')}</button></div></div>
    <div class="progress"><div></div></div></div>`)
  $('#back').onclick=()=>frame(-1)
  $('#forward').onclick=()=>frame(1)
  $('#pause').onclick=()=>{paused=!paused;playState()}
  swipe($('.viewer'),frame)
  frame(0)
}
function playState(){
  if(!modal.open||modal.className!=='film')return
  const btn=$('#pause')
  btn.dataset.icon=paused?'play':'pause'
  btn.innerHTML=icon(btn.dataset.icon)
  btn.setAttribute('aria-label',paused?'Продолжить':'Пауза')
  if(paused||document.hidden)clock?.pause()
  else clock?.play()
}
function frame(dir){
  clock?.cancel()
  clock=null
  const request=++frameId
  playState()
  slide=(slide+dir+reel.length)%reel.length
  const n=reel[slide]
  const stage=$('#still')
  const layer=document.createElement('div')
  layer.className='exposure'
  layer.style.backgroundImage=`url("photos/${n}.webp")`
  layer.innerHTML=photo(n,false)
  const image=layer.firstElementChild
  const showFrame=()=>{
    if(request!==frameId||!stage.isConnected||!modal.open)return
    const previous=[...stage.children]
    stage.append(layer)
    const cleanup=()=>previous.forEach(item=>item.remove())
    if(reduced.matches)cleanup()
    else layer.onanimationend=cleanup
    $('#caption').innerHTML=`<small>${num(slide+1)} / ${num(reel.length)}</small>
      <h3>${photos.get(n).alt}</h3>${credit(n)}`
    reveal($('#caption'))
    clock=$('.progress div').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:6500})
    clock.onfinish=()=>{if(request===frameId&&modal.open&&modal.className==='film')frame(1)}
    playState()
    const next=new Image()
    next.src='photos/'+reel[(slide+1)%reel.length]+'.webp'
  }
  image.decode().then(showFrame,()=>{
    if(request===frameId&&stage.isConnected)$('#caption').textContent='Кадр не загрузился. Перейдите к следующему.'
  })
}
document.addEventListener('visibilitychange',playState)
modal.onclose=()=>{clock?.cancel();panel.replaceChildren()}

$('#match').onclick=()=>{
  const filters=[
    ['Сезон',['Любой','Лето','Зима']],
    ['Темп',['Любой','Спокойный','Умеренный','Активный']],
    ['Бюджет на человека',['Любой','До 90 000 ₽','До 100 000 ₽','До 150 000 ₽']]
  ]
  dialog('compact',`<div class="sheet"><h2 id="tour">Подбор тура</h2>
    ${filters.map(([label,options])=>`<label>${label}<select>${options.map(v=>`<option>${v}</option>`).join('')}</select></label>`).join('')}
    <div id="results" aria-live="polite"></div><button class="textlink" id="reset">Сбросить фильтры</button></div>`)
  const inputs=all('.sheet select')
  function filter(){
    const [season,pace,price]=inputs
    const list=tours.filter(t=>(!season.selectedIndex||t.season===season.value)&&
      (!pace.selectedIndex||t.pace===pace.value)&&t.price<=[Infinity,90000,100000,150000][price.selectedIndex])
    $('#results').innerHTML=list.map(t=>`<button>${photo(t.cover)}${t.name}<b>${money(t.price)}</b>${icon('diagonal')}</button>`).join('')||
      '<p>Нет туров с таким сочетанием. Измените сезон, темп или бюджет.</p>'
    all('#results button').forEach((el,j)=>el.onclick=()=>openTour(tours.indexOf(list[j])))
  }
  inputs.forEach(el=>el.onchange=filter)
  $('#reset').onclick=()=>{inputs.forEach(el=>el.selectedIndex=0);filter()}
  filter()
}

let saved
try{
  const data=JSON.parse(localStorage.getItem('dal-plan'))
  if(data && [data.i,data.date,data.count].every(Number.isInteger) && tours[data.i]?.dates[data.date] && data.count>0 && data.count<=10){
    saved=data
    $('#saved').classList.add('full')
  }
}catch{}
$('#saved').onclick=()=>{
  if(saved)return openTour(saved.i,saved.date,saved.count,true)
  dialog('compact',`<div class="sheet"><h2 id="tour">Моя поездка</h2>
    <p>Здесь появится ваш план с датами и стоимостью. Выберите первый маршрут.</p>
    <button class="cta">К маршрутам ${icon('down')}</button></div>`)
  $('.sheet button').onclick=()=>{modal.close();location.hash='routes'}
}
function openTour(i,date=0,count=1,existing=false){
  const t=tours[i]
  dialog('detail',`<div class="trip">
    <div class="trip-pic">${photo(t.gallery[0],false)}<div><div class="label">${t.days} дней · ${t.season} 2027</div>
      <h2 id="tour">${t.name}</h2><p>${t.text}</p></div></div>
    <div class="sheet">
      <h3>План поездки</h3>
      <p>Старт и финиш — ${t.start}.<br>${t.walk}.</p>
      <details><summary>Программа по дням</summary>
      ${t.plan.map(([title,line],k)=>`<article><small>Дни ${2*k+1}–${2*k+2}</small><h4>${title}</h4><p>${line}</p></article>`).join('')}</details>
      <details><summary>Что входит в стоимость</summary><p>${$('#questions p').textContent}</p></details>
      <label>Даты тура<select>${t.dates.map(d=>'<option>'+d+' 2027</option>').join('')}</select></label>
      <div class="row"><strong>Участники</strong><div class="counter"><button id="minus" aria-label="Убрать участника">−</button><b id="count"></b><button id="plus" aria-label="Добавить участника">+</button></div></div>
      <div class="row total"><div>Итого <small id="formula"></small></div><output></output></div>
      <button class="cta" id="save"></button><button id="download" class="textlink">Скачать план ${icon('down')}</button>
      <p role="status"></p>
    </div></div>`)
  $('select').selectedIndex=date
  function update(done=false){
    $('#minus').disabled=count<=1
    $('#plus').disabled=count>=10
    $('#count').textContent=count
    $('#formula').textContent=money(t.price)+' × '+count
    $('output').textContent=money(t.price*count)
    $('#save').textContent=done?'Готово ✓':'Сохранить поездку'
    $('[role=status]').textContent=done?'План сохранён в «Моей поездке» на этом устройстве. Бронь не оформлена.':
      'Демо без оплаты и бронирования.'+(saved?' Новый план заменит предыдущий.':'')
    $('#save').onclick=()=>{
      if(done)return modal.close()
      saved={i,date:$('select').selectedIndex,count}
      $('#saved').classList.add('full')
      update(true)
      try{localStorage.setItem('dal-plan',JSON.stringify(saved))}
      catch{$('[role=status]').textContent='Хранилище недоступно. План сохранён до обновления страницы.'}
    }
  }
  $('#download').onclick=()=>{
    const text=[t.name+' · '+$('select').value,'Место встречи — '+t.start,
      'Участники: '+count+' · Итого: '+money(t.price*count),t.walk,
      ...t.plan.map(([title,line],k)=>`Дни ${2*k+1}–${2*k+2}. ${title}\n${line}`),
      $('#questions p').textContent,'ДАЛЬ · Демо-план, места не забронированы.'].join('\n\n')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}))
    link.download='Даль — '+t.name+'.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  }
  $('#minus').onclick=()=>{count--;update()}
  $('#plus').onclick=()=>{count++;update()}
  $('select').onchange=()=>update()
  update(existing)
}
