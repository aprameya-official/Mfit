// The gallery and interactive phone use the same rendering pass.
const finish18=(()=>{
 const nativeSessions=info=>Object.entries(info.shared||{}).filter(([k])=>k.startsWith('pref_session_')).map(([,v])=>v)
 const overview=['progress','stats','foodprogress','weight','steps','exhistory']
 const detail=['physique','comparison','distribution','journal','recovery','manualactivity','badges','record','overview','coach','empty','measurements','stepsEntry','reading']
 const training=['exercise','train','exercises','workout','library','program','fast','rotation','routine','filters','favorites','settings','note','swap','session','set2','setoptions','partial','review','rest','resume','detail','plates','phases','watch','readiness','strengthTools','progression','restSetup','createEx','movePick','exchangeR','regionRecovery']
 const receipt=['addedFood','logged','success','logDone']
 const tabs=['home','studioDay','progress','exercises','fuel','profile']
 const base=phone
 const setUnit18=n=>n===1?'set':'sets'
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})
 const dateLabel=n=>new Date(n*86400000).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
 let period=0,selected=null
 function navigate(id,from){
  if(id!==from){selected=null;period=0}
  if(receipt.includes(id))trail=from?['home']:[]
  if(receipt.includes(from)&&tabs.includes(id))trail=id==='home'?[]:['home']
  if(tabs.includes(id)&&tabs.includes(from)&&id!==from)trail=id==='home'?[]:['home']
 }
 function action(raw){
  if(raw==='clearMoves18'){
   state.query='';state.onlyGuides=state.onlyVideos=false;state.filters={};state.moreEx=5;refill();return true
  }
  if(raw.startsWith('bucket18:')){
   selected=Number(raw.split(':')[1]);refill();return true
  }
  if(current==='stats'&&raw.startsWith('segment:')){
   period=Number(raw.split(':')[1]);selected=null;refill();return true
  }
  if(current==='addedFood'&&raw==='editBroc18'){
   state.entry=0;openView('entry');return true
  }
 }
 function emptyMoves(){
  const saved=current==='favorites'
  return div('zero18',icon(saved?'star':'magnifying-glass',26)+b(saved?'No saved exercises yet':'No matching exercises')+p(saved?'Tap the star on a movement to save it here.':'Try a different name or equipment.')+(saved?'':btn('Clear search & filters','clearMoves18','pill')))
 }
 function header(el,last){
  if(!last)return
  const body=el.querySelector('.body'),head=document.createElement('div')
  head.className='top18'
  while(body.firstElementChild){
   const x=body.firstElementChild;head.appendChild(x);if(x===last)break
  }
  body.prepend(head)
 }
 function renderChart(el,id){
  let trend=el.querySelector('.trend')
  if(!trend)return
  const info=planner15.insights?.()
  const sessions=info?[...info.logs].map(([day,sets])=>[day,Object.values(sets).reduce((n,v)=>n+Number(v||0),0)]).filter(x=>x[1]>0):[]
  const isStats=id==='stats',isTraining=isStats||id==='progress'
  if(info)for(const v of nativeSessions(info))sessions.push([Date.parse(v.date+'T00:00Z')/86400000,Number(v.totalSets)||0])
  let values,labels,unit,subtitle,timeframe,heading
  if(id==='foodprogress'&&info){
   const days=Array.from({length:7},(_,i)=>info.day+i-6)
   values=days.map(n=>(info.journal.get(n)||[]).reduce((s,m)=>s+Number(m.energy||0),0))
   labels=days.map(n=>new Date(n*86400000).toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}))
   heading='Calories logged';unit='kcal';timeframe=days.map(dateLabel)
   subtitle=values.every(n=>!n)?'No meals logged this week':dateLabel(days[0])+' – '+dateLabel(days[6])
   const macro=el.querySelector('.macroRailA')?.previousElementSibling?.querySelector('h3')
   if(macro&&info.day!==info.today)macro.textContent=dateLabel(info.day)+' macros'
   const a=trend.querySelector('[data-to=journal]');if(a){a.dataset.to='fuel';a.textContent='Diary'}
  }else if(isTraining){
   const span=isStats?period:0
   if(isStats)el.querySelectorAll('.rail button').forEach((x,i)=>{x.classList.toggle('active',i===span);x.setAttribute('aria-pressed',String(i===span))})
   const live=sessions.length>0
   const recent=[4150,5260,6370,5480,7510,8420]
   const day=info?.today??Math.floor(Date.now()/86400000)
   const start=day-(new Date(day*86400000).getUTCDay()+6)%7-35
   let buckets=Array.from({length:6},(_,i)=>[start+i*7,start+i*7+7])
   if(span){
    const d=new Date(day*86400000),size=span===1?1:3
    const date=i=>Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+i,1)/86400000
    buckets=Array.from({length:span===1?3:4},(_,i)=>[date(i*size-(span===1?2:11)),date(i*size-(span===1?2:11)+size)])
   }
   const month=n=>new Date(n*86400000).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})
   labels=buckets.map(([a,b],i)=>span===2?month(a)+'–'+month(b-1):span?month(a):'W'+(i+1))
   timeframe=buckets.map(([a,b])=>dateLabel(a)+' – '+dateLabel(Math.min(b-1,day)))
   if(live){
    heading='Completed sets';unit='sets';values=buckets.map(([a,b])=>sessions.reduce((t,[n,v])=>t+(n>=a&&n<b?v:0),0))
    subtitle=['Last 6 weeks','Last 3 months','Last 12 months'][span]
    const metrics=el.querySelector('.metrics')
    if(metrics){
     const logs=sessions.filter(([n])=>n>=buckets[0][0]&&n<=day)
     metrics.innerHTML=[['Sessions',logs.length],['Sets',values.reduce((a,b)=>a+b,0)],['Best day',Math.max(0,...logs.map(x=>x[1]))]].map(([l,n])=>div('grow',b(n)+sm(l))).join('')
    }
    const flag=el.querySelector('.row.flag')
    if(flag){
     const [n,count]=sessions.reduce((a,b)=>a[1]>=b[1]?a:b)
     flag.dataset.to='stats'
     flag.querySelector('.grow').innerHTML=b('Most sets · '+fmt(count))+p('Your busiest session on '+dateLabel(n))
    }
    const records=el.querySelector('.card.list:has(.filmF)')
    if(records){records.previousElementSibling?.remove();records.remove()}
   }else{
    heading='Training volume';unit='kg'
    // The preview has six example weeks. Aggregate those same weeks for longer ranges.
    values=buckets.map(([a,b])=>recent.reduce((t,v,i)=>t+(start+i*7>=a&&start+i*7<b?v:0),0))
    subtitle='Sample · 6 weeks'
   }
   if(isStats)trend.querySelector('[data-to=stats]')?.remove()
  }
  if(values){
   const index=Math.min(selected??values.length-1,values.length-1),max=Math.max(1,...values)
   trend.querySelector('h3').textContent=heading
   trend.querySelector('.number').innerHTML=fmt(values[index])+' '+sm(unit==='sets'?setUnit18(values[index]):unit)
   trend.querySelector('.levelBadge').textContent=timeframe[index]
   trend.querySelector('.chart').classList.toggle('blank18',values.every(v=>!v))
   trend.querySelector('.chart').innerHTML=values.map((v,i)=>btn('<span><i style="height:'+v/max*100+'%"></i></span>'+sm(labels[i]),'bucket18:'+i,i===index?'active':'',timeframe[i]+' · '+fmt(v)+' '+(unit==='sets'?setUnit18(v):unit))).join('')
   trend.querySelectorAll('.chart button').forEach((x,i)=>x.setAttribute('aria-pressed',String(i===index)))
   if(subtitle)trend.querySelector('.bt').insertAdjacentHTML('afterend',div('caption18',subtitle))
  }
  header(el,trend)
 }
 function calendar18(el){
  const info=planner15.insights?.()
  if(!info)return
  const {day,today,store,logs,journal}=info
  const d=new Date(day*86400000), month=d.getUTCMonth(), year=d.getUTCFullYear()
  const start=i=>Date.UTC(year,month+i,1)/86400000,first=start(0),n=start(1)-first
  const sessions=nativeSessions(info),iso=n=>new Date(n*86400000).toISOString().slice(0,10)
  const calendar=el.querySelector('.card'),list=el.querySelector('.card.list')
  const jump=(i,side)=>btn(ico('caret-'+side,16),'pt:homeDate:'+start(i),'round',i<0?'Previous month':'Next month')
  calendar.querySelector('.bt').innerHTML=jump(-1,'left')+t(d.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}))+jump(1,'right')
  calendar.querySelector('.month').innerHTML=Array.from('MTWTFSS',c=>sm(c)).join('')+'<i></i>'.repeat((new Date(first*86400000).getUTCDay()+6)%7)+Array.from({length:n},(_,i)=>{
   const key=first+i,hasData=sessions.some(x=>x.date===iso(key))||logs.has(key)||journal.get(key)?.length||store.has(key)
   return btn(i+1,'pt:homeDate:'+key,key===day?'current':hasData?'logged':'',dateLabel(key)+(hasData?' · Activity':''))
  }).join('')
  const w=store.get(day)?.work,entries=journal.get(day)||[],sets=Object.values(logs.get(day)||{}).reduce((a,v)=>a+v,0)
  list.previousElementSibling.querySelector('h3').textContent=day===today?'Today · '+dateLabel(day):dateLabel(day)
  const row=(name,desc,to,i)=>btn(ico(i,22)+div('grow',b(name)+sm(escape2(desc)))+ico('caret-right',16),to,'strip')
  list.innerHTML=row('Training',sets?fmt(sets)+' '+setUnit18(sets)+' logged':w?.name||'Plan a workout','pt:training:'+day,'barbell')+row('Nutrition',entries.length?entries.length+(entries.length===1?' meal':' meals')+' · '+fmt(entries.reduce((s,m)=>s+m.energy,0))+' kcal':'View diary','fuel','bowl-food')
  for(const v of sessions.filter(x=>x.date===iso(day)))list.innerHTML+=row('Workout',v.workoutName+' · '+Number(v.totalSets||0)+' sets','stats','barbell')
  for(const [k,t,u,path] of [['weight','Weight',' kg','weight'],['water','Water',' L','water']]){
   const v=info.shared?.['pref_'+k+'_'+day]
   if(v!=null)list.innerHTML+=row(t,Number(v)+u,path,k==='water'?'drop':'scales')
  }
 }
 function train(el){
  const body=el.querySelector('.body'),filters=body.querySelector('.field+.row'),field=body.querySelector('.field')
  filters.querySelector('[data-to=planWeek]')?.remove()
  const custom=body.querySelector('[data-to="pt:new"]')
  const quick=div('quick18',[['AI plan','planWeek','sparkle'],['Custom workout','pt:new','plus'],['Quick start','fast','lightning']].map(([name,to,i])=>btn(ico(i,23)+name,to)).join(''))
  field.insertAdjacentHTML('beforebegin',quick)
  custom?.remove()
  header(el,field)
 }
 function confirmation(el,id){
  const meal=id==='addedFood'||id==='logged'
  const footer=el.querySelector('footer')
  const share=footer.querySelector('[data-to=share]')
  if(share)el.querySelector('.body').append(share)
  footer.innerHTML=div('done18',btn(ico('house',19)+'Home','home','secondary')+btn(ico(meal?'bowl-food':'barbell',20)+(meal?'View diary':'Train'),meal?'fuel':'exercises','primary'))
  if(meal&&id==='addedFood'){
   const edit=el.querySelector('[data-to=reviewFood]')
   if(edit&&state.mealHistory[0]?.broc){
    edit.dataset.to='editBroc18'
    const title=edit.querySelector('.rname')
    if(title)title.innerHTML='View entry'+sm('Check details or remove')
   }
  }
 }
 phone=function(s){
  const html=base(s),id=s.id
  if(![...training,...overview,...detail,...receipt].includes(id))return html
  const el=wrap('',html).firstElementChild
  el.classList.add('focus18')
  const q=sel=>el.querySelector(sel)
  if(overview.includes(id))renderChart(el,id)
  if(id==='journal')calendar18(el)
  if(id==='exercises')train(el)
  if(id==='foodprogress'){
   const history=q('.strip[data-to=journal] small')
   if(history)history.textContent='Browse by date'
  }
  if(receipt.includes(id))confirmation(el,id)
  if(id==='exercises'&&Object.keys(state.filters||{}).length)q('[data-to=filters]')?.classList.add('active')
  if(id==='favorites'&&!state.fav.length&&q('.plainList'))q('.plainList').innerHTML=div('zero18',icon('star',26)+b('No saved exercises yet')+p('Tap the star on a movement to save it here.'))
  const links=q('.body>.pLinks'),art=q('.body>.vista')
  if(links&&art)art.after(links)
  if(links&&q('.pLinks [data-to="pt:new"]'))q('.pLinks [data-to="pt:new"]').innerHTML=ico('plus',16)+'Custom workout'
  if(['library','favorites','routine','filters','recovery','distribution','journal','physique','comparison','manualactivity','swap','rotation','phases','strengthTools','readiness'].includes(id)){
   const stop={library:'.rail',favorites:'.barTop',routine:'.field',filters:'.barTop',recovery:'.recoveryHeadA',distribution:'.card',journal:'.card',physique:'.rail',comparison:'.bodyAtlas',manualactivity:'.barTop',swap:'.pLinks',rotation:'.week12',phases:'.body>p',strengthTools:'.photoHero',readiness:'.body>p'}[id]
   const last=q('.body>'+stop.replace(/^\.body>/,''))
   if(last)header(el,last)
  }
  return el.outerHTML
 }
 return {navigate,action,emptyMoves}
})()
