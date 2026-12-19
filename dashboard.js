function readLocal(name, fallback='') {
  try {return localStorage.getItem('mellow-'+name) ?? fallback;} catch {return fallback;}
}
function writeLocal(name,value) {
  try {localStorage.setItem('mellow-'+name,value);return true;} catch {toast('ذخیره محلی در دسترس نیست');return false;}
}
function profileName(){return readLocal('profile','');}
let clockTab='timer';
function greeting(){const h=new Date().getHours();return h<5?'شب بخیر':h<12?'صبح بخیر':h<17?'ظهر بخیر':h<21?'عصر بخیر':'شب بخیر';}
function clockText(){return fa(new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}));}
function updateDashboardClock(){
  if($('liveClock'))$('liveClock').textContent=clockText();
  if($('homeTimerRing')){
    const ratio=timer.duration?timerSeconds()/timer.duration:0;
    $('homeTimerRing').style.strokeDashoffset=String(477*(1-ratio));
  }
}
function noteEditor(){
  return `<div class="noteEditor"><textarea id="quickNote" maxlength="20000" placeholder="اینجا یادداشتت را بنویس…">${esc(readLocal('note'))}</textarea>
    <div class="saveHint" id="noteStatus"><i class="statusdot"></i> ذخیره خودکار روی دستگاه</div></div>`;
}
function notesView(){
  return `<div class="sectionhead"><h1>یادداشت شخصی</h1></div><section class="card">${noteEditor()}</section>`;
}
function clockPanel(){
  const timerMode=clockTab==='timer', watchMode=clockTab==='watch';
  return `<section class="glass dashTime"><div class="clockTabs">
    ${[['timer','timer','تایمر'],['watch','clock','کرنومتر'],['alarm','bell','آلارم']].map(([v,i,l])=>`<button data-clocktab="${v}" class="${clockTab===v?'chosen':''}">${icon(i)}<span>${l}</span></button>`).join('')}</div>
    ${timerMode||watchMode?`<div class="dial">
      <svg class="dialSvg" viewBox="0 0 180 180" aria-hidden="true"><defs><linearGradient id="dialGradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#40d9ea"/><stop offset=".55" stop-color="#7edbea"/><stop offset="1" stop-color="#ffb36b"/></linearGradient></defs>
      <circle cx="90" cy="90" r="76" class="dialTrack"/><circle cx="90" cy="90" r="76" class="dialFill" ${timerMode?'id="homeTimerRing"':''} stroke-dasharray="477" stroke-dashoffset="0"/></svg>
      <div class="dialCenter"><strong id="${timerMode?'miniTimer':'watchFace'}">${timerMode?formatSeconds(timerSeconds()):formatWatch(watchMillis())}</strong>
      <small>${timerMode?'تمرکز':'زمان سپری‌شده'}</small>
      <button class="dialPlay" data-${timerMode?'timer':'watch'}="toggle" aria-label="شروع یا مکث">${(timerMode?timer.running:watch.running)?'Ⅱ':icon('play')}</button></div></div>
      <div class="dialActions"><button class="subtleBtn" data-${timerMode?'timer':'watch'}="reset">بازنشانی</button><button class="subtleBtn" data-go="tools">تنظیم زمان</button></div>`:
      `<div class="alarmTabContent">${icon('bell')}<p>یادآورهای خودت را مدیریت کن.</p>${plusButton('alarm')}<button class="textbtn" data-go="alarms">همه یادآورها</button></div>`}</section>`;
}
function progressPanel(){
  const all=tasks(), done=all.filter(t=>t.done).length, percent=all.length?Math.round(done/all.length*100):0;
  const colors=['#c65cff','#70d7b6','#84a8ff','#ff9c9b'];
  return `<section class="glass dashProgress"><div class="glassHead"><h2>${icon('grid')} پیشرفت</h2><button class="subtleBtn" data-go="tasks">کارها ←</button></div>
    <div class="progressContent"><div class="categoryBars">${['درس','شخصی','سلامتی','سایر'].map((c,i)=>{
      const subset=all.filter(t=>t.category===c), n=subset.length?Math.round(subset.filter(t=>t.done).length/subset.length*100):0;
      return `<div class="barRow"><span>${c}</span><div class="barTrack"><i style="width:${n}%;background:${colors[i]}"></i></div><b>${fa(n)}٪</b></div>`;
    }).join('')}</div><div class="percentRing" style="--pct:${percent}%"><div><b>${fa(percent)}٪</b><small>کل</small></div></div></div></section>`;
}
function alarmPanel(){
  const list=sorted(items.filter(t=>t.remind)).sort((a,b)=>{
    const active=t=>t.enabled!==false&&!t.fired&&new Date(t.date+'T'+t.time).getTime()>Date.now()?0:1;
    return active(a)-active(b);
  }).slice(0,4);
  return `<section class="glass dashAlarms"><div class="glassHead"><h2>${icon('bell')} یادآورها</h2><button class="miniAdd" data-new="alarm" aria-label="یادآور جدید">${icon('plus')}</button></div>
    ${list.length?list.map(t=>`<div class="alarmLine"><button class="editlink" data-edit="${esc(t.id)}"><b dir="ltr">${fa(t.time)}</b><small>${esc(t.title)} · ${ptext(t.date)}</small></button>
    <button class="switch ${t.enabled!==false?'on':''}" data-alarm-toggle="${esc(t.id)}" aria-label="تغییر وضعیت یادآور" aria-pressed="${t.enabled!==false}"></button></div>`).join(''):
    `<div class="quietEmpty">هنوز یادآوری تنظیم نشده.</div><button class="textbtn" data-new="alarm">${icon('plus')} افزودن یادآور</button>`}</section>`;
}
function home(){
  const todays=sorted(tasks().filter(t=>t.date===today));
  return `<div class="welcomeRow"><div class="welcomeIdentity"><div class="heroCopy"><div class="heroEyebrow"><i></i> فضای کار شخصی <span> / NOCTRA</span></div>
    <h1>${esc(profileName()||'داشبورد نوکترا')}</h1><small>${greeting()}، برنامه امروزت را از اینجا مدیریت کن.</small></div></div>
    <div class="welcomeRight"><div class="liveTile"><strong id="liveClock" dir="ltr">${clockText()}</strong><small>${ptext(today,true)}</small></div>
    <button class="iconbtn" data-open-backup aria-label="پشتیبان و انتقال">${icon('backup')}</button>
    <button class="iconbtn" data-notify aria-label="فعال‌سازی اعلان">${icon('bell')}</button>
    <button class="iconbtn" data-install aria-label="نصب روی صفحه اصلی">${icon('phone')}</button>
    <button class="iconbtn" data-profile aria-label="پروفایل و پس‌زمینه">${icon('user')}</button></div></div>
    <div class="glassDashboard">
      <section class="glass dashPlan"><div class="glassHead"><h2>${icon('check')} برنامه امروز</h2><button class="subtleBtn" data-go="tasks">همه کارها ←</button></div>
      ${todays.length?rows(todays.slice(0,6)):`<div class="planEmpty">${icon('check')}<b>برنامه امروزت را شروع کن</b><small>یک کار اضافه کن تا اینجا نمایش داده شود.</small></div>`}
      <form class="quickTask" id="quickTaskForm"><input id="quickTaskInput" maxlength="100" required placeholder="افزودن سریع کار امروز…"><button class="miniAdd" aria-label="افزودن کار">${icon('plus')}</button></form>
      <div class="planFooter">${plusButton()}</div></section>
      <section class="glass dashCalendar"><div class="glassHead"><h2>${icon('cal')} تقویم شمسی</h2><button class="subtleBtn" data-go="calendar">نمای ماه ←</button></div>${monthCalendar()}</section>
      ${clockPanel()}
      ${progressPanel()}
      <section class="glass dashQuick"><div class="glassHead"><h2>${icon('spark')} دسترسی سریع</h2></div><div class="quickGrid">
      ${[['tasks','check','کارها'],['calendar','cal','تقویم'],['tools','timer','ابزار زمان'],['notes','note','یادداشت']].map(([v,i,l])=>`<button data-go="${v}">${icon(i)}<span>${l}</span></button>`).join('')}</div></section>
      ${alarmPanel()}
      <section class="glass dashNote"><div class="glassHead"><h2>${icon('note')} یادداشت سریع</h2><button class="subtleBtn" data-go="notes">باز کردن ←</button></div>${noteEditor()}</section>
    </div>`;
}
document.addEventListener('input',e=>{
  if(e.target.id==='quickNote'){
    const ok=writeLocal('note',e.target.value);
    if($('noteStatus'))$('noteStatus').innerHTML=ok?'<i class="statusdot"></i> ذخیره شد':'ذخیره ناموفق';
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='quickTaskForm')return;
  e.preventDefault();
  const title=$('quickTaskInput').value.trim();if(!title)return;
  items.push({id:crypto.randomUUID?.()||String(Date.now())+Math.random(),kind:'task',title,category:'شخصی',date:today,time:'',remind:false,done:false,fired:false});
  save();render();toast('کار امروز ذخیره شد');
});
window.addEventListener('storage',e=>{
  if(e.key==='mellow-planner-v1'){
    try {const incoming=JSON.parse(e.newValue||'[]');if(Array.isArray(incoming))items=incoming;}catch{}
  }
  if(['mellow-planner-v1','mellow-note','mellow-profile'].includes(e.key)&&!document.querySelector('dialog[open]')&&
     !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))render();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('profile' in d){$('profileName').value=profileName();$('profileDialog').showModal();}
  else if('install' in d){
    $('installStatus').textContent=location.protocol==='file:'?'برای نصب، نوکترا را از یک نشانی HTTPS باز کن.':
      ['localhost','127.0.0.1'].includes(location.hostname)?'این نشانی فقط روی همین رایانه باز می‌شود. برای گوشی به نشانی HTTPS نوکترا نیاز داری.':
      location.protocol!=='https:'?'برای نصب کامل، نشانی HTTPS لازم است.':'برای افزودن نوکترا به صفحه اصلی از راهنمای زیر استفاده کن.';
    $('installNow').hidden=!installPrompt;$('installDialog').showModal();
  }
  else if('openBackup' in d)$('backupDialog').showModal();
  else if(d.clocktab){clockTab=d.clocktab;render();updateDashboardClock();}
  else if(d.alarmToggle){const t=items.find(x=>x.id===d.alarmToggle);if(t){t.enabled=t.enabled===false;save();render();}}
});
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;toast('نوکترا نصب شد');});
document.getElementById('installClose').onclick=()=>$('installDialog').close();
document.getElementById('installNow').onclick=async()=>{
  if(!installPrompt)return;
  const prompt=installPrompt;installPrompt=null;$('installNow').hidden=true;
  try {await prompt.prompt();await prompt.userChoice;} catch {toast('از منوی مرورگر برای نصب استفاده کن');}
};
let sceneUrl;
function sceneDatabase(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(Error());return;}
    const request=indexedDB.open('noctra-local-assets',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('assets');
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function sceneStore(action,file){
  const db=await sceneDatabase();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('assets',action==='read'?'readonly':'readwrite'), store=tx.objectStore('assets');
    const req=action==='read'?store.get('scene'):action==='delete'?store.delete('scene'):store.put(file,'scene');
    tx.oncomplete=()=>{db.close();resolve(req.result);};
    tx.onerror=()=>{db.close();reject(tx.error);};
  });
}
function applyScene(file){
  if(sceneUrl)URL.revokeObjectURL(sceneUrl);
  sceneUrl=null;
  if(file){sceneUrl=URL.createObjectURL(file);document.body.style.setProperty('--custom-scene',`url("${sceneUrl}")`);}
  else document.body.style.removeProperty('--custom-scene');
}
sceneStore('read').then(applyScene).catch(()=>{});
document.getElementById('profileClose').onclick=()=>$('profileDialog').close();
document.getElementById('profileForm').onsubmit=async e=>{
  e.preventDefault();
  const file=$('sceneFile').files[0];
  if(file){
    if(!file.type.startsWith('image/')||file.size>12*1024*1024){toast('تصویر معتبر تا ۱۲ مگابایت انتخاب کن');return;}
    try {await sceneStore('write',file);applyScene(file);} catch {toast('ذخیره تصویر ناموفق بود');return;}
  }
  writeLocal('profile',$('profileName').value.trim());$('sceneFile').value='';$('profileDialog').close();render();toast('پروفایل ذخیره شد');
};
document.getElementById('resetScene').onclick=async()=>{
  try {await sceneStore('delete');applyScene(null);$('sceneFile').value='';toast('پس‌زمینه اصلی فعال شد');}
  catch {toast('تغییر پس‌زمینه ناموفق بود');}
};
