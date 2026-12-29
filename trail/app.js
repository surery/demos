const tours = [
  {name:'Камчатка', text:'Вулканы, чёрные пляжи и киты в бухтах Тихого океана', days:8, price:148000, dates:['10–17 июля','14–21 августа'], start:'Петропавловск-Камчатский',
   plan:['Знакомимся на Халактырском пляже и встречаем рассвет у океана.','Идём к кратеру Горелого и отдыхаем в термальных источниках.','Выходим на катере в бухту Русская и ищем китов у скал.','Гуляем у подножия Авачинского вулкана и возвращаемся в город.']},
  {name:'Алтай', text:'Бирюзовая Катунь, горные перевалы и звёзды над Курайской степью',days:6,price:89000,dates:['12–17 июня','21–26 июля'],start:'Горно-Алтайск',
   plan:['Едем по Чуйскому тракту до слияния Чуи и Катуни.','Встречаем рассвет в Курайской степи и идём к Гейзерному озеру.','Смотрим петроглифы Калбак-Таша и возвращаемся через Чике-Таман.']},
  {name:'Байкал',text:'Прозрачный лёд, скалы Ольхона и зимние рассветы на озере',days:6,price:96000,dates:['10–15 февраля','2–7 марта'],start:'Иркутск',
   plan:['Едем на Ольхон и встречаем закат у скалы Шаманка.','На судне на воздушной подушке добираемся до ледяных гротов Малого Моря.','Снимаем рассвет у мыса Бурхан и едем обратно в Иркутск.']}
]
const $ = s=>document.querySelector(s)
const money = n=>n.toLocaleString('ru-RU')+' ₽'
const icon = d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const modal=$('dialog')
let current=0
function show(i){
  current=(i+tours.length)%tours.length
  const t=tours[current], following=(current+1)%3
  document.querySelectorAll('.scene').forEach((img,j)=>img.classList.toggle('active',j===current))
  $('h1').textContent=t.name
  $('#subtitle').textContent=t.text
  $('#facts').innerHTML=`<div>${icon('M4 5H20V21H4Z M8 3V7 M16 3V7 M4 10H20')}${t.days} дней</div>
  <div>${icon('M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 20q0-6 7-6t7 6 M16 4q6 4 0 8 M17 15q5 0 5 5')}до 10 мест</div>
  <div>${icon('M3 3H13L22 12 12 22 3 13Z M8 8h.6v.6H8Z')}${money(t.price)}</div>`
  $('#number').textContent='0'+(current+1)
  $('.track div').style.width=(current+1)*100/3+'%'
  $('#preview').innerHTML=`<div>Далее<strong>${tours[following].name} ↗</strong></div><img src="${following}.jpg" alt="">`
}
$('#prev').onclick=()=>show(current-1)
$('#next').onclick=$('#preview').onclick=()=>show(current+1)
$('#discover').onclick=()=>openTour(current)
$('#cards').innerHTML=tours.map((t,i)=>`<button class="card"><div><img src="${i}.jpg" alt=""></div><h3>${t.name}<span>↗</span></h3>${t.days} дней · ${money(t.price)} за человека</button>`).join('')
document.querySelectorAll('.card').forEach((b,i)=>b.onclick=()=>openTour(i))
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
function menu(open){
  $('.links').classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!$('.links').classList.contains('open'))
$('.links').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{
  if(modal.open)return
  if(e.key==='Escape')menu(false)
  if(e.key==='ArrowRight')show(current+1)
  if(e.key==='ArrowLeft')show(current-1)
})
let start
$('header').ontouchstart=e=>start=e.touches[0]
$('header').ontouchend=e=>{
  const end=e.changedTouches[0], dx=start.clientX-end.clientX
  if(Math.abs(dx)>Math.max(60,Math.abs(start.clientY-end.clientY)))show(current+Math.sign(dx))
}
let saved
try{saved=JSON.parse(localStorage.getItem('dal-plan'))}catch{}
$('#saved').onclick=()=>{
  if(saved && tours[saved.i]?.dates?.[saved.date] && Number.isInteger(saved.count) && saved.count>=1 && saved.count<=10)
    openTour(saved.i,saved.date,saved.count,true)
  else {
    $('#panel').innerHTML='<div class="sheet"><h2 id="tour">Моя поездка</h2><p>Здесь появится ваш план с датами и стоимостью. Выберите первый маршрут.</p><button class="cta">К маршрутам ↓</button></div>'
    $('.sheet button').onclick=()=>{modal.close();location.hash='routes'}
    modal.showModal()
  }
}
function openTour(i,date=0,count=1,existing=false){
  menu(false)
  const t=tours[i]
  $('#panel').innerHTML=`<img src="${i}.jpg" alt=""><div class="sheet">
  <h2 id="tour">${t.name}</h2><p>${t.days} дней · Сбор группы — ${t.start}</p>
  <details><summary>Программа по дням</summary>${t.plan.map((line,k)=>`<p><b>Дни ${2*k+1}–${2*k+2}.</b> ${line}</p>`).join('')}
  <p>Включены проживание, завтраки, ужины, гид и переезды. Дорога до места сбора отдельно.</p></details>
  <label class="row">Даты<select>${t.dates.map(d=>'<option>'+d+' 2027</option>').join('')}</select></label>
  <div class="row">Участники<button id="minus" aria-label="Убрать участника">−</button><b id="count"></b><button id="plus" aria-label="Добавить участника">+</button></div>
  <div class="row">Итого<output></output></div><button class="cta" id="save"></button>
  <p role="status"></p></div>`
  $('select').selectedIndex=date
  function update(done=false){
    $('#minus').disabled=count<=1
    $('#plus').disabled=count>=10
    $('#count').textContent=count
    $('output').textContent=money(t.price*count)
    $('#save').textContent=done?'Готово ✓':'Сохранить поездку'
    $('[role=status]').textContent=done?'План сохранён в разделе «Моя поездка» на этом устройстве. Бронь не оформлена.':'Демо без оплаты и бронирования. Новый план заменит предыдущий.'
    $('#save').onclick=()=>{
      if(done)return modal.close()
      saved={i,date:$('select').selectedIndex,count}
      try{localStorage.setItem('dal-plan',JSON.stringify(saved));update(true)}
      catch{$('[role=status]').textContent='Хранилище недоступно. План сохранён до обновления страницы.'}
    }
  }
  $('#minus').onclick=()=>{count--;update()}
  $('#plus').onclick=()=>{count++;update()}
  $('select').onchange=()=>update()
  update(existing)
  modal.showModal()
  modal.scrollTop=0
}
show(0)
