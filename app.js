const $ = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa = value => String(value).replace(/\d/g, n => '۰۱۲۳۴۵۶۷۸۹'[n]);
const en = value => String(value).replace(/[۰-۹٠-٩]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.includes(c) ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(c) : '٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
const months = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const weekdays = ['ش','ی','د','س','چ','پ','ج'];
const weeknames = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const pad = n => String(n).padStart(2,'0');
const key = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
const date = k => new Date(k+'T00:00:00Z');
function localDay() { const d=new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
let today=localDay();
const add = (k,n) => key(new Date(date(k).getTime()+n*86400000));
function persian(k) {
  const p = Object.fromEntries(formatter.formatToParts(date(k)).map(x=>[x.type,x.value]));
  return [+p.year,+p.month,+p.day];
}
function fromPersian(y,m,d) {
  if (!Number.isInteger(y)||y<1300||y>1600||m<1||m>12||d<1||d>31) return null;
  const target=y*10000+m*100+d;
  let lo=Date.UTC(y+620,0,1)/86400000, hi=Date.UTC(y+623,0,1)/86400000;
  while(lo<=hi) {
    const mid=Math.floor((lo+hi)/2), k=key(new Date(mid*86400000));
    const [a,b,c]=persian(k), v=a*10000+b*100+c;
    if(v===target) return k;
    if(v<target) lo=mid+1; else hi=mid-1;
  }
  return null;
}
function ptext(k, withYear=false) {
  const [y,m,d]=persian(k);
  return `${fa(d)} ${months[m-1]}${withYear?' '+fa(y):''}`;
}
function pinput(k) { const [y,m,d]=persian(k); return fa(`${y}/${pad(m)}/${pad(d)}`); }
function weekday(k) { return (date(k).getUTCDay()+1)%7; }
const storageKey='mellow-planner-v1';
let items=[];
try { const data=JSON.parse(localStorage.getItem(storageKey)||'[]'); if(Array.isArray(data)) items=data; } catch {}
function save() { try { localStorage.setItem(storageKey,JSON.stringify(items)); } catch { toast('ذخیره‌سازی دستگاه در دسترس نیست'); } }
let view='home', selected=today, monthStart=fromPersian(...persian(today).slice(0,2),1), filter='all', editing=null, editorKind='task';
let toastHandle;
function toast(message) { $('toast').textContent=message; $('toast').classList.add('show'); clearTimeout(toastHandle); toastHandle=setTimeout(()=>$('toast').classList.remove('show'),4000); }
const labels={home:'نمای کلی',tasks:'کارها',calendar:'تقویم',tools:'ابزار زمان',alarms:'یادآورها',notes:'یادداشت'};
const categoryIcon={درس:'grid',شخصی:'spark',سلامتی:'check',سایر:'cal'};
function taskRow(t) {
  const color=t.category==='درس'?'purple':t.category==='سلامتی'?'blue':'';
  return `<div class="task ${t.done?'done':''}">
    ${t.kind==='alarm'?'':`<button class="tick" data-toggle="${esc(t.id)}" aria-label="تغییر وضعیت ${esc(t.title)}">${t.done?icon('check'):''}</button>`}
    <div class="catIcon ${color}">${icon(t.kind==='alarm'?'bell':categoryIcon[t.category]||'cal')}</div>
    <div class="taskbody"><button class="tasktitle editlink" data-edit="${esc(t.id)}">${esc(t.title)}</button>
    <div class="taskmeta">${icon('cal')}${ptext(t.date)} ${t.time? `<span dir="ltr">${fa(t.time)}</span>`:''} <span>· ${esc(t.category)}</span>${t.remind?icon('bell'):''}</div></div>
    <button class="delete" data-delete="${esc(t.id)}" aria-label="حذف ${esc(t.title)}">×</button></div>`;
}
function rows(list, message='هنوز کاری ثبت نشده است.') {
  return list.length?`<div class="tasklist">${list.map(taskRow).join('')}</div>`:`<div class="empty">${message}</div>`;
}
const tasks = () => items.filter(t=>t.kind!=='alarm');
const sorted = list => [...list].sort((a,b)=>(a.date+(a.time||'99:99')).localeCompare(b.date+(b.time||'99:99')));
function monthCalendar(full=false) {
  const [y,m]=persian(monthStart);
  let days=0; while(days<31 && persian(add(monthStart,days))[1]===m) days++;
  const blanks=weekday(monthStart);
  return `<div class="${full?'fullcal':''}"><div class="monthnav">
  <button class="square" data-month="-1" aria-label="ماه قبل">${icon('right')}</button>
  <b>${months[m-1]} ${fa(y)}</b>
  <button class="square" data-month="1" aria-label="ماه بعد">${icon('left')}</button></div>
  <div class="calgrid">${weekdays.map(d=>`<div class="weekday">${d}</div>`).join('')}
  ${'<div></div>'.repeat(blanks)}
  ${Array.from({length:days},(_,i)=>{const k=add(monthStart,i);return `<button class="day ${k===today?'today':''} ${k===selected?'selected':''} ${items.some(t=>t.date===k)?'has':''}" data-day="${k}" aria-label="${ptext(k,true)}">${fa(i+1)}</button>`}).join('')}</div></div>`;
}
function moveMonth(delta) {
  let [y,m]=persian(monthStart); m+=delta;
  if(m===0){m=12;y--} if(m===13){m=1;y++}
  const k=fromPersian(y,m,1); if(k) {monthStart=k; selected=k;}
}
function plusButton(kind='task') {return `<button class="primary" data-new="${kind}">${icon('plus')}${kind==='alarm'?'یادآور جدید':'کار جدید'}</button>`}
function legacyHome() {
  const todays=sorted(tasks().filter(t=>t.date===today));
  const done=todays.filter(t=>t.done).length;
  const upcoming=items.filter(t=>t.remind&&!t.fired&&!t.done&&new Date(t.date+'T'+t.time).getTime()>Date.now()).length;
  return `<section class="hero"><div class="heroText"><div class="eyebrow">${icon('spark')} پلنر شخصی ملو</div>
    <h1>روزت رو با ملو بچین</h1><p>کارها، زمان تمرکز و برنامه‌های روزانه‌ات یک‌جا کنار هم.</p></div>
    <div class="heroArt" aria-hidden="true"><div class="artOrbit"></div><div class="artCalendar"><div class="artBar"></div><div class="artDays">${Array.from({length:12},(_,i)=>`<i class="${i===6?'lit':''}"></i>`).join('')}</div></div><div class="artStar">✦</div></div></section>
  <div class="stats">
    <div class="stat"><div class="statIcon">${icon('check')}</div><div><strong>${fa(todays.length)}</strong><small>کار امروز</small></div></div>
    <div class="stat"><div class="statIcon purple">${icon('spark')}</div><div><strong>${fa(done)}</strong><small>انجام‌شده</small></div></div>
    <div class="stat"><div class="statIcon blue">${icon('bell')}</div><div><strong>${fa(upcoming)}</strong><small>یادآور پیش‌رو</small></div></div>
  </div>
  <div class="dashboard"><section class="card"><div class="cardhead"><h2>برنامه امروز</h2>${plusButton()}</div>
    ${rows(todays,'برای امروز کاری نداری. با دکمه کار جدید شروع کن.')}
    <div class="progressbox"><div><span>پیشرفت امروز</span><b>${fa(todays.length?Math.round(done/todays.length*100):0)}٪</b></div><div class="progressTrack"><i style="width:${todays.length?done/todays.length*100:0}%"></i></div></div>
    <div class="calfoot">${ptext(today,true)} · <button class="textbtn" data-go="tasks">همه کارها ${icon('left')}</button></div></section>
    <div class="stack"><section class="card"><div class="cardhead"><h2>تقویم شمسی</h2><button class="textbtn" data-go="calendar">نمای ماه ${icon('left')}</button></div>
    ${monthCalendar()}<div class="calfoot">روزهای دارای برنامه با نقطه مشخص می‌شوند.</div></section>
    <section class="card"><div class="cardhead"><h2>تمرکز</h2><button class="textbtn" data-go="tools">ابزار زمان ${icon('left')}</button></div>
    <div class="focusbox"><div><small>تایمر تمرکز</small><strong id="miniTimer">${formatSeconds(timerSeconds())}</strong></div><div class="ring">${icon('timer')}</div></div>
    <button class="secondary wide" data-timer="toggle">${timer.running?'مکث':'شروع تمرکز'}</button></section></div></div>`;
}
function tasksView() {
  let list=sorted(tasks());
  if(filter==='today') list=list.filter(t=>t.date===today);
  if(filter==='open') list=list.filter(t=>!t.done);
  if(filter==='done') list=list.filter(t=>t.done);
  return `<div class="sectionhead"><h1>کارها</h1>${plusButton()}</div>
    <div class="toolbar"><div class="filters">${[['all','همه'],['today','امروز'],['open','در انتظار'],['done','انجام‌شده']].map(([v,l])=>`<button class="chip ${filter===v?'active':''}" data-filter="${v}">${l}</button>`).join('')}</div></div>
    <section class="card">${rows(list)}</section>`;
}
function calendarView() {
  return `<div class="sectionhead"><h1>تقویم شمسی</h1><button class="secondary" data-today>امروز</button></div>
  <section class="card">${monthCalendar(true)}</section>
  <section class="card below"><div class="cardhead"><h2>${ptext(selected,true)}</h2>${plusButton()}</div>
  ${rows(sorted(items.filter(t=>t.date===selected)),'برای این روز برنامه‌ای ثبت نشده است.')}</section>`;
}
function alarmsView() {
  const list=sorted(items.filter(t=>t.remind));
  return `<div class="sectionhead"><h1>یادآورها</h1>${plusButton('alarm')}</div>
    <section class="card"><div class="cardhead"><h2>فهرست یادآورها</h2><button class="secondary" data-notify>فعال‌سازی اعلان</button></div>
    <p class="sub">یادآورها هنگام باز بودن نوکترا بررسی می‌شوند. برای دریافت اعلان، اجازه مرورگر را فعال کن.</p>
    <div class="below">${rows(list,'هنوز یادآوری تنظیم نشده است.')}</div></section>`;
}
const timer={duration:1500,remaining:1500,running:false,end:0};
const watch={elapsed:0,running:false,start:0};
function timerSeconds(){return timer.running?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.remaining;}
function watchMillis(){return watch.elapsed+(watch.running?Date.now()-watch.start:0);}
function formatSeconds(s){s=Math.max(0,Math.floor(s));return fa(`${pad(Math.floor(s/60))}:${pad(s%60)}`);}
function formatWatch(ms){const s=Math.floor(ms/1000);return fa(`${pad(Math.floor(s/3600))}:${pad(Math.floor(s/60)%60)}:${pad(s%60)}`);}
function toolsView() {
  return `<div class="sectionhead"><h1>ابزار زمان</h1></div><div class="toolsgrid">
    <section class="card"><div class="cardhead"><h2>تایمر تمرکز</h2>${icon('timer')}</div>
    <div class="timerface" id="timerFace">${formatSeconds(timerSeconds())}</div>
    <div class="presets">${[5,15,25,45].map(n=>`<button class="chip ${timer.duration===n*60?'active':''}" data-preset="${n}">${fa(n)} دقیقه</button>`).join('')}</div>
    <form class="duration" id="durationForm"><input aria-label="دقیقه دلخواه" type="number" min="1" max="1440" id="durationInput" placeholder="دقیقه" required><button class="textbtn">تنظیم</button></form>
    <div class="controls"><button class="primary" data-timer="toggle">${timer.running?'مکث':'شروع'}</button><button class="secondary" data-timer="reset">بازنشانی</button></div></section>
    <section class="card"><div class="cardhead"><h2>کرنومتر</h2>${icon('clock')}</div>
    <div class="timerface" id="watchFace">${formatWatch(watchMillis())}</div>
    <div class="controls"><button class="primary" data-watch="toggle">${watch.running?'مکث':'شروع'}</button><button class="secondary" data-watch="reset">بازنشانی</button></div></section></div>`;
}
function render() {
  $('crumb').textContent=labels[view];
  document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  document.body.dataset.view=view;
  $('content').innerHTML=({home,tasks:tasksView,calendar:calendarView,tools:toolsView,alarms:alarmsView,notes:notesView}[view])();
  $('sidebarName').textContent=profileName()||'فضای شخصی';
  $('topdate').textContent=ptext(today,true);
}
function go(v){view=v; if(v==='home'||v==='calendar'){selected=today;monthStart=fromPersian(...persian(today).slice(0,2),1);} render(); window.scrollTo(0,0);}
function openEditor(kind='task', id=null) {
  editorKind=kind; editing=id;
  const t=items.find(x=>x.id===id);
  $('dialogtitle').textContent=t?'ویرایش '+(kind==='alarm'?'یادآور':'کار'):(kind==='alarm'?'یادآور جدید':'کار جدید');
  $('tasktitle').value=t?.title||''; $('category').value=t?.category||'درس';
  $('taskdate').value=pinput(t?.date||(view==='calendar'?selected:today));
  $('tasktime').value=t?.time||''; $('reminder').checked=kind==='alarm'||!!t?.remind;
  $('reminder').parentElement.style.display=kind==='alarm'?'none':'flex';
  $('formerror').textContent=''; $('editor').showModal(); $('tasktitle').focus();
}
$('taskform').addEventListener('submit',e=>{
  e.preventDefault();
  const match=en($('taskdate').value).trim().match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  const k=match&&fromPersian(+match[1],+match[2],+match[3]);
  const title=$('tasktitle').value.trim(), time=$('tasktime').value, remind=$('reminder').checked;
  if(!k||!title){$('formerror').textContent='عنوان و تاریخ شمسی معتبر وارد کن.';return;}
  if(remind&&!time){$('formerror').textContent='برای یادآوری ساعت را مشخص کن.';return;}
  if(remind&&new Date(k+'T'+time).getTime()<=Date.now()){$('formerror').textContent='زمان یادآوری باید در آینده باشد.';return;}
  const old=items.find(x=>x.id===editing);
  const item={id:editing||crypto.randomUUID?.()||String(Date.now())+Math.random(),kind:editorKind,title,category:$('category').value,date:k,time,remind,done:old?.done||false,enabled:old?.enabled!==false,fired:false};
  if(old) items=items.map(x=>x.id===editing?item:x); else items.push(item);
  save(); $('editor').close(); render(); toast('ذخیره شد');
});
$('close').onclick=()=>$('editor').close();
async function enableNotifications() {
  if(!('Notification' in window)){toast('اعلان در این مرورگر پشتیبانی نمی‌شود');return;}
  try {const p=await Notification.requestPermission();toast(p==='granted'?'اعلان‌ها فعال شدند':'اجازه اعلان داده نشد');} catch {toast('اعلان در این محیط در دسترس نیست');}
}
$('notify').onclick=enableNotifications;
$('backup').onclick=()=>$('backupDialog').showModal();
$('backupClose').onclick=()=>$('backupDialog').close();
$('export').onclick=()=>{
  const blob=new Blob([JSON.stringify({version:1,items,note:readLocal('note'),profile:profileName()},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download='mellow-backup-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  try {
    if(file.size>5000000)throw Error();
    const data=JSON.parse(await file.text());
    if(data.version!==1||!Array.isArray(data.items))throw Error();
    const valid=data.items.filter(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&
      /^\d{4}-\d{2}-\d{2}$/.test(t.date)&&!Number.isNaN(date(t.date).getTime())&&key(date(t.date))===t.date&&
      ['task','alarm'].includes(t.kind)&&['درس','شخصی','سلامتی','سایر'].includes(t.category)&&
      (!t.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)));
    let count=0;
    for(const t of valid){
      if(items.some(x=>x.id===t.id))continue;
      const remind=!!t.remind&&!!t.time;
      items.push({id:t.id,title:t.title.slice(0,100),kind:t.kind,category:t.category,date:t.date,time:t.time||'',
        remind,done:!!t.done,enabled:t.enabled!==false,fired:!!t.fired||(remind&&new Date(t.date+'T'+t.time).getTime()<=Date.now())});count++;
    }
    for(const field of ['note','profile']){
      if(typeof data[field]==='string'&&data[field]&&data[field]!==readLocal(field)){
        if(!readLocal(field)||confirm(field==='note'?'یادداشت فعلی با نسخه پشتیبان جایگزین شود؟':'نام نمایشی با نسخه پشتیبان جایگزین شود؟'))
          writeLocal(field,data[field].slice(0,field==='note'?20000:40));
      }
    }
    save();render();$('backupDialog').close();toast(fa(count)+' مورد وارد شد');
  } catch {toast('فایل پشتیبان معتبر نیست');}
  finally {e.target.value='';}
};
let audio;
function prepareAudio(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch{}}
function beep(){try{if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=660;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.5);o.start();o.stop(audio.currentTime+.5);}catch{}}
document.addEventListener('pointerdown',prepareAudio,{once:true});
function alertUser(message){toast(message);beep();try{if('Notification' in window&&Notification.permission==='granted')new Notification('نوکترا',{body:message,icon:'icon-192.png'});}catch{if(navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification('نوکترا',{body:message,icon:'icon-192.png'})).catch(()=>{});}}
function tick(){
  const current=localDay();
  if(current!==today){
    const previous=today;today=current;
    if(selected===previous){selected=today;monthStart=fromPersian(...persian(today).slice(0,2),1);}
    if(!$('editor').open)render();
  }
  if(timer.running&&timerSeconds()===0){timer.running=false;timer.remaining=0;alertUser('زمان تمرکز به پایان رسید');if(view==='tools'||view==='home')render();}
  if($('timerFace'))$('timerFace').textContent=formatSeconds(timerSeconds());
  if($('miniTimer'))$('miniTimer').textContent=formatSeconds(timerSeconds());
  if($('watchFace'))$('watchFace').textContent=formatWatch(watchMillis());
  updateDashboardClock();
  let changed=false;
  for(const t of items){if(t.remind&&t.enabled!==false&&!t.fired&&!t.done&&new Date(t.date+'T'+t.time).getTime()<=Date.now()){t.fired=true;changed=true;alertUser('یادآوری: '+t.title);}}
  if(changed){save();if(!$('editor').open)render();}
}
function setTimer(n){timer.duration=n;timer.remaining=n;timer.running=false;render();}
document.addEventListener('submit',e=>{if(e.target.id==='durationForm'){e.preventDefault();const n=+$('durationInput').value;if(n>=1&&n<=1440)setTimer(n*60);}});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.view||d.go)go(d.view||d.go);
  else if(d.new)openEditor(d.new);
  else if(d.edit){const t=items.find(x=>x.id===d.edit);if(t)openEditor(t.kind,d.edit);}
  else if(d.toggle){const t=items.find(x=>x.id===d.toggle);if(t){t.done=!t.done;save();render();}}
  else if(d.delete){const t=items.find(x=>x.id===d.delete);if(t&&confirm('این مورد حذف شود؟')){items=items.filter(x=>x.id!==d.delete);save();render();toast('حذف شد');}}
  else if(d.month){moveMonth(+d.month);render();}
  else if(d.day){selected=d.day;if(view!=='calendar')view='calendar';render();}
  else if('today' in d){selected=today;monthStart=fromPersian(...persian(today).slice(0,2),1);render();}
  else if(d.filter){filter=d.filter;render();}
  else if('notify' in d)enableNotifications();
  else if(d.preset){setTimer(+d.preset*60);}
  else if(d.timer){prepareAudio();if(d.timer==='reset'){setTimer(timer.duration);return;}if(timer.running){timer.remaining=timerSeconds();timer.running=false;}else{if(!timer.remaining)timer.remaining=timer.duration;timer.end=Date.now()+timer.remaining*1000;timer.running=true;}render();}
  else if(d.watch){if(d.watch==='reset'){watch.running=false;watch.elapsed=0;}else if(watch.running){watch.elapsed=watchMillis();watch.running=false;}else{watch.start=Date.now();watch.running=true;}render();}
});
render(); tick(); setInterval(tick,200);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
