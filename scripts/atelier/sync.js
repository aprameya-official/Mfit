const guestKey='mfit.planner.local.v2'
const journal16=new Map(),history16=[]
let activeDate=day,lastSnapshot='',storageIssue=false,recording=false,batch=null
const dietFlags=()=>state.allergies.filter(i=>i<4).map(i=>avoids[i].toLowerCase())
function readProfile(){
 cfg.focus=[0,3,2,4][state.goal]??0
 cfg.gear=({gym:0,body:1,dumb:2,band:3,both:4,bell:5,free:6,machine:7})[kitKeyA()]??0
 cfg.level=state.level
 cfg.duration=state.minutes
 cfg.diet=state.picked.diet||0
 cfg.avoid=dietFlags()
 cfg.days=state.days.length?[...state.days]:[0,2,4]
}
function writeProfile(){
 state.goal=[0,2,2,1,3][cfg.focus];state.level=cfg.level
 state.gear=cfg.gear===1?2:cfg.gear>=2&&cfg.gear<=5?1:0
 state.picked.gymKit=cfg.gear>=6?cfg.gear-5:0
 state.picked.homeKit=state.gear===1?cfg.gear-2:0
 state.minutes=cfg.duration;state.days=[...cfg.days];state.picked.diet=cfg.diet
 state.allergies=cfg.avoid.map(t=>avoids.findIndex(k=>k.toLowerCase()===t))
 if(!state.allergies.length)state.allergies=[4]
}
function showDate(n){
 day=activeDate=n;state.day=R.day=wd(n)
 if(!journal16.has(n))journal16.set(n,[])
 state.mealHistory=journal16.get(n)
 state.eaten=state.mealHistory.reduce((s,m)=>s+m.energy,0)
}
function snapshot(){
 identities17()
 return JSON.stringify({v:2,shared19,profile:profile17(),days:[...store],saved,logs:[...logs],journal:[...journal16].filter(([,entries])=>entries.length),
  cfg,calories:state.calorieGoal,macros:state.macroGoals,activity:!!state.checks['Include activity calories'],carry:!!state.checks['Carry over unused calories'],history:history16,day,recordedOn:today})
}
function restore(str,keepDay=false){
 const b=JSON.parse(str)
 if(b.v!==2||!Array.isArray(b.days)||!Array.isArray(b.journal))throw Error('Incompatible planner file')
 for(const [map,arr] of [[store,b.days],[logs,b.logs],[journal16,b.journal]]){
  map.clear();for(const [n,v] of arr)map.set(n,v)
 }
 saved.splice(0,saved.length,...b.saved);history16.splice(0,history16.length,...b.history)
 shared19=b.shared19||{}
 applyProfile17(b.profile||JSON.parse(default17).profile)
 cfg={...cfg,...b.cfg};state.calorieGoal=b.calories;state.macroGoals=b.macros
 state.checks['Include activity calories']=b.activity;state.checks['Carry over unused calories']=b.carry
 writeProfile();showDate(keepDay||b.recordedOn!==today?day:b.day);lastSnapshot=snapshot()
}
function save16(){
 if(!recording)return
 try{
  if(session17&&lastSnapshot){
   const before=JSON.parse(lastSnapshot).profile
   if(before?.water!==state.water)shared19['pref_water_'+today]=state.water
   if(before?.current!==state.current)shared19['pref_weight_'+today]=state.current
  }
  const value=snapshot()
  if(value===lastSnapshot)return
  const old=lastSnapshot
  if(session17){lastSnapshot=value;stage17(session17,old,value)}
  else{localStorage.setItem(guestKey,value);lastSnapshot=value;storageIssue=false}
 }catch{storageIssue=true;if(current)showNote('Storage unavailable. Keep this tab open.')}
}
function begin16(){
 readProfile()
 showDate(today)
 saved.forEach((m,i)=>m.syncId='seed-'+i)
 default17=snapshot()
 if(cloud17)cloud17.observe(accountChanged17)
 try{const raw=localStorage.getItem(guestKey);if(raw)restore(raw);else showDate(today)}
 catch{storageIssue=true;showDate(today)}
 recording=true
}
function refreshGallery16(){
 if(current)return
 for(const id of [...watched16,'planSaved']){
  const slot=document.querySelector('.tile[data-to="'+id+'"] .slot')
  if(slot)slot.innerHTML=phone(by[id])
 }
}
function sync16(id){
 if(!current)return
 if(day!==activeDate)showDate(day)
}
const watched16=['progress','stats','journal','foodprogress','overview','weight','steps','home','studioDay','fuel','mealplan','planWeek','planDay','planMonth','planGymWeek','planFoodWeek','planWorkout','planMeals','planProgress']
window.addEventListener('storage',e=>{
 if(session17&&e.key===session17.key&&e.newValue){
  // Another tab can stage edits before either tab has a network connection.
  const s=session17
  try{
   const other=JSON.parse(e.newValue)
   if(!other.queue.length||other.data===lastSnapshot)return
   const rows=parts17(JSON.parse(lastSnapshot))
   for(const [k,change] of other.queue){
    if(s.pending.has(k))continue
    change.value==null?rows.delete(k):rows.set(k,change.value)
    if(!navigator.onLine)s.pending.set(k,change)
   }
   restore(fromParts17(rows),true);repaint17()
  }catch{storageIssue=true}
  return
 }
 if(session17||!e.newValue||e.key!==guestKey||e.newValue===lastSnapshot)return
 if(e.oldValue&&e.oldValue.split(',"recordedOn"')[0].replace(/,"day":-?\d+$/,'')===e.newValue.split(',"recordedOn"')[0].replace(/,"day":-?\d+$/,''))return
 try{
  restore(e.newValue,true)
  if(!current)refreshGallery16()
  else if(watched16.includes(current))refill()
  else if(current&&views[current]){swap=null;openView('planDay',false);showNote('Updated in another tab. Review before editing.')}
 }catch{storageIssue=true}
})
window.addEventListener('pagehide',save16)
function before16(raw){
 if(raw.startsWith('pt:'))return
 if(['home','studioDay','mealplan'].includes(current)&&/^(day:|rv:day)\d$/.test(raw))showDate(day-wd(day)+Number(raw.slice(-1)))
}
function after16(raw){
 if(!recording)return
 if(/^pt:(focus|gear|diet|level|duration|weekday|avoid):/.test(raw))writeProfile()
 if(!raw.startsWith('pt:')&&/^(pick:(goal|level|diet|allergies|frequency|gear|homeKit|gymKit)|day:|duration:|choose:|minutes:|switchDay|dayToggle)/.test(raw)){
  const focus=cfg.focus
  readProfile()
  if(focus===1&&state.goal===2)cfg.focus=1
 }
 if(day!==activeDate)showDate(day)
 if(state.mealHistory!==journal16.get(day))journal16.set(day,state.mealHistory)
 save16()
}
function update16(n,changes){
 const old=get(n)
 if(batch&&!batch.some(s=>s.n===n))batch.push({n,before:clone(store.get(n)||{}),logs:clone(logs.get(n)||{})})
 if(changes.work&&JSON.stringify(old.work.list)!==JSON.stringify(changes.work.list))logs.delete(n)
 store.set(n,{...store.get(n),...clone(changes)})
}
function run16(raw){
 const action=raw.split(':')[0]
 if(['generate','apply','saveMeal','savetime','trade'].includes(action))batch=[]
 try{return act(raw)}
 finally{
  if(batch?.length){
   history16.unshift({time:Date.now(),action,n:day,changes:batch})
   if(history16.length>15)history16.pop()
  }
  batch=null
  if(day!==activeDate)showDate(day)
  save16()
  if(storageIssue&&current)showNote('Changes could not be saved. Keep this tab open.')
  else if(current&&['generate','apply','saveMeal','savetime','trade','finish'].includes(action))showNote(session17?status17():'Saved on this device')
 }
}
function logPlanned(i){
 const f=get(day).meals[i]
 if(f.empty)return openView('planMeal')
 if(!state.mealHistory.some(m=>m.planSlot===i)){
  const mac=[f.p,f.c||0,f.f||0].map(x=>Math.round(x*f.qty*10)/10)
  state.mealHistory.unshift({loggedAt:Date.now(),title:f.name,energy:calorie(f),mealType:slots[i],amount:{label:slots[i]+' · '+f.time+' · '+f.qty+' ×'},mac,planSlot:i,planned:clone(f)})
  showDate(day)
 }
 save16();trail=[];openView('fuel',false);showNote('Meal logged')
}
function diaryBlock(){
 const list=store.get(day)?.meals,entries=state.mealHistory
 const scheduled=list?.map((f,i)=>[i,f]).filter(([,f])=>!f.empty).sort((a,b)=>a[1].time.localeCompare(b[1].time))||[]
 const planned=scheduled.map(([i,f])=>{
  const logged=entries.find(m=>m.planSlot===i)
  return D('Event',row(pic(f),f.name,slots[i]+' · '+f.time+' · '+calorie(f)+' kcal','meal:'+i,'')+
   (logged?round('check','entry:'+entries.indexOf(logged),'See logged meal'):round('plus','eat:'+i,'Log '+slots[i]))+swapBtn('foodswap:'+i))
 }).join('')
 const logged=entries.map((m,j)=>rowR(escape2(m.title),escape2(m.amount?.label||m.mealType),m.planned?'pt:entry:'+j:'rv:history'+j,m.planned?pic(m.planned):m.broc?picR(brocR,49):ico('fork-knife'),'<b>'+m.energy+' kcal</b>')).join('')
 return sectionR('Planned',list?'Edit menu':'Plan meals',list?'planMeals':'planFoodWeek')+
  (list?D('Body',planned+note('Tap + to log a meal. Only logged food counts toward your totals.')):B(I('sparkle')+'Generate a meal plan','aimeals','pAI'))+
  sectionR('Logged',entries.length+' meals','log')+(logged||note('No meals logged for this date.'))
}
function display16(el,id){
 const q=s=>el.querySelector(s)
 if(id==='mealplan'){
  const d=q('.mealplan')?.previousElementSibling
  if(d&&dayName.some(name=>d.textContent.trim().startsWith(name)))d.textContent=stamp(day)
 }
 if(id==='fuel'){
  const nav=q('.fuelF .rflex:nth-child(2)')
  if(nav)nav.innerHTML=round('caret-left','diary:-1','Previous day')+B(day===today?'Today · '+fmt(day):stamp(day),'diary:0','pFlat','Return to today')+round('caret-right','diary:1','Next day')
  const target=q('.renergy .rname')
  if(target)target.insertAdjacentHTML('beforeend',link('My week','range:1'))
  el.classList.add('plan15','diary16')
 }
 if(['studioDay','home','mealplan'].includes(id)){
  const days16=period(day,1)
  const sessions=Object.entries(shared19).filter(([key])=>key.startsWith('pref_session_')).map(([,record])=>record)
  const sessionOn=(n,name)=>sessions.find(v=>v.date===date(n).toISOString().slice(0,10)&&(!name||v.workoutName===name))
  const strip=q('.week12')
  if(strip)[...strip.children].forEach((b,i)=>{
   const n=days16[i],o=store.get(n)?.work
   const finished=sessionOn(n)||o?.list.length&&o.list.every((e,j)=>(logs.get(n)?.[j]||0)>=e.sets)
   b.innerHTML=tiny(dayName[i])+'<b>'+date(n).getUTCDate()+'</b>'+(finished?I('check',11):'<i></i>')
   b.setAttribute('aria-pressed',String(n===day));b.setAttribute('aria-label',stamp(n))
   b.classList.remove('done');b.classList.toggle(id==='studioDay'?'activeR':'today',n===day)
   b.dataset.to='pt:homeDate:'+n
  })
  const heading=q('.dayF>.rflex .rsmall,.todayHeroA .caps')
  if(heading)heading.textContent=fmt(day,{weekday:'long',month:'short',day:'numeric'})
  const meals=store.get(day)?.meals
  const scheduled=store.get(day)?.work
  if(scheduled&&id!=='mealplan'){
   const block=q('.rtraining,.dayLiftWrapA'),progress=logs.get(day)||{}
   const count=scheduled.list.reduce((a,e,i)=>a+Math.min(progress[i]||0,e.sets),0),total=scheduled.list.reduce((a,e)=>a+e.sets,0)
   if(block){
    const action=block.querySelector('button.primary,.rsml'),figure=block.querySelector('.dayFigureA')
    const badge=block.querySelector('.caps,.rsmall'),body=block.querySelector('p')
    if(action){action.textContent=!total?'Plan workout':count===total?'See recap':count?'Resume':'View workout';action.dataset.to=count===total&&total?'planProgress':count?'planRun':'pt:training:'+day}
    if(badge)badge.textContent=!total?'Recovery':count===total?'Completed':count?'In progress':day===today?'Today’s workout':stamp(day)
    if(count&&body)body.textContent=count+' of '+total+' sets · '+scheduled.duration+' min'
    if(figure){
     figure.dataset.to='pt:training:'+day
     figure.innerHTML=total?'<img class="dayLiftA" src="'+idR(scheduled.list[0].id)+'" alt="">':I('calendar',34)
    }
   }
  }
  const completed=sessionOn(day,scheduled?.name)
  const block=q('.rtraining,.dayLiftWrapA')
  if(completed&&block&&id!=='mealplan'){
   const status=block.querySelector('.caps,.rsmall'),copy=block.querySelector('p'),action=block.querySelector('button.primary,.rsml,[data-to=workout]')
   if(status)status.textContent='Completed'
   const title=block.querySelector('h1,h2')
   if(title)title.textContent=completed.workoutName
   if(copy)copy.textContent=Number(completed.totalSets||0)+' sets · '+Number(completed.durationMin||0)+' min'
   if(action){action.textContent='View progress';action.dataset.to='stats'}
   if(!scheduled)block.querySelector('.dayFigureA,.filmF')?.remove()
  }
  const card=q('.rbalance,.diaryA,.dailyMeasures,.recoveryStripA')
  if(meals&&card&&id!=='mealplan'){
   const next=meals.map((f,i)=>[f,i]).sort((a,b)=>a[0].time.localeCompare(b[0].time)).find(([f,i])=>!f.empty&&!state.mealHistory.some(m=>m.planSlot===i))
   card.insertAdjacentHTML('afterend',rowR(next?escape2(next[0].name):'Meals logged',next?slots[next[1]]+' · '+next[0].time+' · '+calorie(next[0])+' kcal':'View diary','fuel',next?pic(next[0]):I('check')))
  }
 }
}
