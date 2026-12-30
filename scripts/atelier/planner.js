// Planner dates are integer calendar days. Keep generated previews separate until confirmed.
const planner15=(()=>{
const views={
 planWeek:'Weekly planner',planDay:'Daily schedule',planMonth:'Monthly calendar',planAI:'AI plan setup',
 planReview:'Generated plan',planWorkout:'Planned workout',planMeals:'Planned meals',planTime:'Reschedule',
 planMealSwap:'AI meal swap',planExerciseSwap:'AI exercise swap',planWorkoutSwap:'AI workout swap',planApply:'Review swap',
 planBuild:'Custom workout',planPick:'Exercise picker',planSaved:'My workouts',planRun:'Start planned workout',
 planMeal:'Edit meal',planMenu:'Swap daily menu',planFood:'Choose a meal',planExchange:'Exchange days',
 planFoodWeek:'Weekly meals',planGymWeek:'Weekly workouts',planPreviewDay:'Inside the plan',planProgress:'Session progress'
}
const previous=group
Object.entries(views).forEach(([id,title],i)=>{group=['Planner','AI plans','Smart swaps','Custom training','Meal & day edits','Plan details'][i>>2];register(id,title,()=>[''])})
group=previous
views.planAccount='Cloud sync';views.planHistory='Saved changes';views.planEntry='Logged meal';for(const id of ['planAccount','planHistory','planEntry'])by[id]={id,name:views[id],render:()=>['']}
const clone=x=>JSON.parse(JSON.stringify(x)),seq=n=>Array.from({length:n},(_,i)=>i),cycle=(a,i)=>a[((i%a.length)+a.length)%a.length],clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const date=n=>new Date(n*86400000),dayOf=s=>Date.parse(s+'T00:00Z')/86400000,today=dayOf(new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)),iso=n=>date(n).toISOString().slice(0,10)
const dayName=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],wd=n=>(date(n).getUTCDay()+6)%7
const fmt=(n,o={day:'numeric',month:'short'})=>date(n).toLocaleDateString('en-GB',{timeZone:'UTC',...o}),stamp=n=>dayName[wd(n)]+' · '+fmt(n)
function first(n,offset=0){return Date.UTC(date(n).getUTCFullYear(),date(n).getUTCMonth()+offset,1)/86400000}
function period(n,r){return r===0?[n]:r===1?seq(7).map(i=>n-wd(n)+i):seq(first(n,1)-first(n)).map(i=>first(n)+i)}
function heading(n,r){const a=period(n,r);return r===0?stamp(n):r===1?fmt(a[0])+' – '+fmt(a[6]):fmt(n,{month:'long',year:'numeric'})}
const ranges=['Day','Week','Month'],routes=['planDay','planWeek','planMonth'],slots=['Breakfast','Lunch','Dinner','Snack']
const foods=FOOD_LIST_16
.map(([name,k,p,min,pic,c,desc,slots,tags],id)=>({id,name,k,p,min,pic,c,f:Math.max(0,Math.round((k-4*(p+c))/9)),slots,tags:tags.split(' '),qty:1}))
const pools=[...'blds'].map(slot=>foods.filter(f=>f.slots.includes(slot)).map(f=>f.id))
const baseTimes=['08:00','13:00','19:30','16:30']
const exercises=id=>({id,sets:3,reps:[744,82,524,572].includes(id)?30:10})
const routines=[
 ['Full body A',[98,0,58,109,744]],['Upper body',[0,58,451,7,78]],['Lower body',[452,109,89,88,82]],
 ['Bodyweight circuit',[307,5,88,69,744]],['Core control',[78,82,1196,74,744]],['Cardio intervals',[572,524,307,89,5]],
 ['Legs & hips',[89,307,88,90,111]],['Push & pull',[58,5,0,69,451]],['Full body B',[109,451,452,58,78]]
].map(([name,ids])=>({name,list:ids.map(exercises),duration:30,time:'07:00'}))
const blank=()=>({name:'Rest day',list:[],duration:0,time:'07:00'})
const store=new Map(),saved=[clone(routines[3]),clone(routines[4])],logs=new Map()
let legacyMove=null
let day=today,scope=1,meal=2,idx=0,variant=0,previewDate=today,filter=0,repeat=0,swap=null,part='work',destination=day,exchange=0,mode=0,picker=-1
let cfg={level:1,trainText:'',foodText:'',avoid:[],highProtein:false,span:1,content:0,focus:0,gear:0,duration:30,time:'07:00',diet:0,prep:30,days:[0,2,4],times:[...baseTimes]}
const goals=['Strength','Endurance','Fitness','Build muscle','Manage weight'],diets=['Any','Vegetarian','Vegan','Pescatarian','Other']
const baseCache=new Map()
function get(n){
 const data=store.get(n)||{}
 if(data.work&&data.meals)return data
 const key=JSON.stringify([n,cfg,latest,budgetA(),state.macroGoals])
 if(!baseCache.has(key)){
  if(baseCache.size>80)baseCache.clear()
  baseCache.set(key,{work:cfg.days.includes(wd(n))?composeWorkout(n,cfg,wd(n)):blank(),meals:dailyMenu(n,cfg,0)})
 }
 return {...baseCache.get(key),...data}
}
const now=()=>get(day),work=()=>now().work,food=()=>now().meals[meal],put=(n,x)=>update16(n,x)
// @include engine
// @include sync
// @include cloud
// @include interface

let draft=clone(routines[0]),editMeal={...foods[3],time:baseTimes[2]},timing={time:'07:00',duration:30},query=''
const calorie=f=>Math.round(f.k*f.qty),protein=f=>Math.round(f.p*f.qty),sum=ms=>ms.reduce((t,f)=>t+calorie(f),0)
const I=(key,size=18)=>ico(key,size),D=(cls,x)=>div('p'+cls,x),B=(x,to,cls='',aria='')=>btn(x,'pt:'+to,'pBtn '+cls,aria)
const link=(x,to)=>B(x,to,'pLink'),round=(i,to,label)=>B(I(i),to,'pRound',label)
const title=(x,r='')=>D('Title','<strong>'+x+'</strong>'+r),tiny=x=>'<small>'+x+'</small>',label=x=>'<em>'+x+'</em>',detail=(t,s)=>D('Copy','<b>'+escape2(t)+'</b>'+tiny(escape2(s)))
const note=x=>D('Note',x),ai=(x,to)=>B(I('sparkle',16)+x,to,'pAI'),chips=(names,selected,key)=>D('Tabs',names.map((x,i)=>B(x,key+':'+i,selected===i?'pOn':'pFlat')).join(''))
const row=(img,t,s,to,r=I('caret-right',16))=>B(img+detail(t,s)+r,to,'pRow')
const mini=key=>D('Symbol',I(key,21)),pic=f=>mealPhotos[f.id]?artF('Food-photos/'+mealPhotos[f.id]+'.jpg',56):f.catalog!=null?plateA(f.catalog,54):f.pic?artF(f.pic,56):mini('fork-knife'),rig=id=>'<img class="pRig" src="'+idR(id)+'" alt="">'
const timeInput=(k,v,type='time')=>'<input aria-label="'+(type==='time'?'Start time':'Select date')+'" data-pt="'+k+'" type="'+type+'" value="'+v+'">'
const setting=(x,y)=>D('Setting','<span>'+x+'</span>'+y),stepper=(v,k,unit='')=>D('Step',round('minus','dec:'+k,'Decrease '+unit)+'<b>'+v+unit+'</b>'+round('plus','inc:'+k,'Increase '+unit))
const stats=f=>calorie(f)+' kcal · '+protein(f)+' g protein · '+(f.basis||f.min+' min')
const exLine=e=>e.sets+' × '+e.reps+(timed16(e.id)?' sec':' reps')
const workoutDesc=w=>w.list.length?w.duration+' min · '+w.list.length+' exercises':'No workout scheduled'
const previewTip=()=>note(storageIssue?'Storage unavailable. Keep this tab open.':'On-device AI · MiniLM ranks matches to your preferences. Sign in to sync changes.')
const periodBar=r=>D('Period',round('caret-left','shift:-1','Previous '+ranges[r])+B(heading(day,r),'today','pFlat','Return to today')+round('caret-right','shift:1','Next '+ranges[r]))
const swapBtn=to=>round('arrows-left-right',to,'Swap')
const slotRow=(f,i)=>D('Event',row(pic(f),f.name,slots[i]+' · '+f.time+' · '+calorie(f)+' kcal','meal:'+i,'')+swapBtn('foodswap:'+i))
const events=()=>now().meals.map((f,i)=>[i,f]).sort((a,b)=>a[1].time.localeCompare(b[1].time)).map(([i,f])=>slotRow(f,i)).join('')
const workPic=w=>w.list.length?rig(w.list[0].id):mini('calendar')
// Local, credited dish or ingredient photographs in the same order as foods.json.
const mealPhotos=[655869,47400851,165247367,50109961,83131345,103571600,26747894,30435287,35717120,1541726,103571600,115304699,36038530,75218498,26857,143779,102386857,40734378,6931566,100283381,137697753,15017636,91717442,6931566,4923243,4034213,41384257,17798853,1365254,3926682,35716500,122615036]
function foodPhoto(f){
 const asset=mealPhotos[f.id]
 return asset?'<img class="mealPhoto" src="Food-photos/'+asset+'.jpg" alt="">':pic(f)
}
function previewCard(n,p){
 const w=p.work,m=p.meals,eat=cfg.content!==1,train=cfg.content!==2
 const dateBadge=D('Date',tiny(dayName[wd(n)])+'<b>'+date(n).getUTCDate()+'</b>')
 const cover=eat?D('DishPair',foodPhoto(m[1])+foodPhoto(m[2])):workPic(w)
 const heading=train?w.name:m[1].name
 const desc=train?(w.list.length?w.time+' · '+workoutDesc(w):'No workout scheduled'):m[2].name
 const meta=eat?D('Intake',tiny(m.length+' meals')+tiny(sum(m).toLocaleString('en-US')+' kcal')):''
 return B(dateBadge+cover+D('Copy','<b>'+escape2(heading)+'</b>'+tiny(escape2(desc))+meta)+I('caret-right',15),'peek:'+n,'pDayCard')
}
function movementCard(e,i){
 const name=escape2(moves[e.id].name)
 return B(rig(e.id)+'<video class="rehearsal" muted loop playsinline preload="none" poster="'+idR(e.id)+'" data-exercise="'+e.id+'"></video>'+
  D('Copy',label('Exercise '+String(i+1).padStart(2,'0'))+'<b>'+name+'</b>'+tiny(exLine(e)))+
  D('Play',I('play',17)),'demo:'+i,'pMovement','Play '+name+' 3D demo')
}
function playMovement(i){
 const cards=[...document.querySelectorAll('aside.open .phone .pMovement')]
 const video=cards[i]?.querySelector('video')
 if(!video)return
 if(!video.paused){video.pause();return}
 for(const card of cards)card.querySelector('video').pause()
 const button=cards[i],id=Number(video.dataset.exercise)
 const mark=playing=>{
  button.classList.toggle('showDemo',playing)
  button.querySelector('.pPlay').innerHTML=I(playing?'pause':'play',17)
  button.setAttribute('aria-label',(playing?'Pause ':'Play ')+moves[id].name+' 3D demo')
 }
 video.onplay=()=>{
  mark(true)
  button.scrollIntoView({block:'nearest',behavior:reduced()?'instant':'smooth'})
 }
 video.onpause=()=>mark(false)
 if(!video.hasAttribute('src'))video.src='Motion/'+filesR[id]
 video.muted=true
 video.play().catch(err=>{
  if(err.name==='AbortError'||!video.isConnected)return
  mark(false);video.removeAttribute('src');video.load()
  showNote('Keep the Motion folder beside MFIT.html to play this demo.')
 })
}
function summary(n,p){
 const w=p.work,m=p.meals,saved=store.get(n)
 const heading=saved?.work?w.name:cfg.days.includes(wd(n))?'Training day':'Rest day'
 const sub=saved?.meals?m[2].name+' · '+m.length+' meals':'Plan meals'
 const when=!saved?.work&&!saved?.meals?tiny('Set up'):w.list.length?'<b>'+w.time+'</b>'+tiny(w.duration+' min'):tiny(sum(m)+' kcal')
 const text=D('Date',tiny(dayName[wd(n)])+'<b>'+date(n).getUTCDate()+'</b>')+(saved?.meals?foodPhoto(m[2]):'')+detail(heading,sub)+D('When',when)
 return B(text+I('caret-right',14),'day:'+n,'pRow'+(n===day?' pSel':''))
}
function hero(w,to){
 return B(D('Copy',label(w.list.length?w.time+'   /   '+w.duration+' MIN':'RECOVERY')+'<strong>'+escape2(w.name)+'</strong>'+tiny(w.list.length?w.list.length+' exercises   ›':'Add a workout   +'))+(w.list.length?rig(w.list[0].id):I('plus',26)),to,'pHero')
}
function render(id){
 const gated=modelGate(id);if(gated)return gated
 const w=work(),f=food(),ms=now().meals,r=routes.indexOf(id),go=(s,d,i='arrow-right')=>actionR(s,'pt:'+d,i)
 const page=(x,foot='',right='',t=views[id])=>shellR(id,headerR(t,right)+D('Body',(storageIssue?note('Storage is unavailable. Changes will only last while this page stays open.'):'')+x),foot,'','plan15')
 if(id==='planHistory'||id==='planEntry')return additionalScreen(id,page,go)
 const pair=(a,b)=>D('Pair',a+b),generate=go('Generate with AI','ai','sparkle')
 if(r>=0){
  const prefix=chips(ranges,r,'range')+periodBar(r)
  const more=pair(B(I('plus')+'Custom workout','new'),B(I('bowl-food')+'Meal plan','meals'))
  if(r===1)return page(prefix+D('Week',period(day,1).map(n=>summary(n,get(n))).join(''))+pair(B(I('barbell')+'Workouts','gymweek'),B(I('bowl-food')+'Meals','foodweek'))+D('Pair',link('Home','home')+link('Diary','diary:stay')+link('History','history')+link('Account','account')),generate,round('plus','new','Create custom workout'),'My week')
  if(r===0)return page(prefix+hero(w,'work')+pair(link('Edit workout','build'),link('Swap session','workswap'))+title('Meals',link('Swap menu','menu'))+events()+more+link('Exchange days','exchange'),generate,'','My day')
  const days=period(day,2),sessions=days.filter(n=>get(n).work.list.length).length
  return page(prefix+D('Calendar',dayName.map(x=>tiny(x)).join('')+'<i></i>'.repeat(wd(days[0]))+days.map(n=>B(date(n).getUTCDate()+'<i class="'+(get(n).work.list.length?'pDot':'')+'"></i>','select:'+n,n===day?'pOn':'pFlat',stamp(n))).join(''))+note(sessions+' workouts  ·  '+days.length*4+' meals  ·  Dots mark training days')+title(stamp(day),link('View day','range:0'))+hero(w,'work')+more,generate,'','My month')
 }
 if(id==='planFoodWeek'||id==='planGymWeek'){
  const meals=id==='planFoodWeek'
  const items=period(day,1).map(n=>{
   const p=get(n),o=p.work
   if(!meals)return D('Event',row(workPic(o),dayName[wd(n)]+' '+date(n).getUTCDate()+' · '+o.name,o.list.length?o.time+' · '+workoutDesc(o):'Tap to schedule','training:'+n,'')+swapBtn('whole:'+n))
   return D('Sheet',title(stamp(n),link('Swap menu','menuday:'+n))+D('MenuGrid',[0,1,3,2].map(i=>{
    const m=p.meals[i];return B(pic(m)+detail(m.name,m.time),'slot:'+n+':'+i,'pMini')
   }).join(''))+D('Line',tiny(sum(p.meals)+' kcal  ·  '+p.meals.reduce((a,m)=>a+protein(m),0)+' g protein')+link('Edit meals','mealsday:'+n)))
  }).join('')
  return page(periodBar(1)+items+(meals?'':B('Custom workout','new')),go(meals?'Generate weekly meals':'Generate weekly workouts',meals?'aimeals':'aitrain','sparkle'),round(meals?'barbell':'bowl-food',meals?'gymweek':'foodweek',meals?'Weekly workouts':'Weekly meals'))
 }
 if(id==='planPreviewDay'){
  const [n,p]=preview().find(([n])=>n===previewDate)||preview()[0]
  const w=p.work
  const training=cfg.content===2?'':D('SessionTitle',detail(w.name,w.list.length?w.time+' · '+workoutDesc(w):'No training scheduled'))+
   D('Deck',w.list.map(movementCard).join(''))
  const meals=cfg.content===1?'':title('Meals',tiny(sum(p.meals)+' kcal'))+
   D('Deck',p.meals.map((f,i)=>[f,i]).sort(([a],[b])=>a.time.localeCompare(b.time)).map(([m,i])=>
    D('PlateCard',foodPhoto(m)+D('Copy',label(slots[i]+' · '+m.time)+'<b>'+escape2(m.name)+'</b>'+tiny(calorie(m)+' kcal · '+protein(m)+' g protein')))).join(''))
  return page(title(stamp(n))+training+meals,go('Review plan','review'))
 }
 if(id==='planProgress'){
  const log=logs.get(day)||{},total=w.list.reduce((t,e)=>t+e.sets,0),complete=w.list.reduce((t,e,i)=>t+(log[i]||0),0)
  return page(D('Banner',label(stamp(day))+'<strong>'+complete+' of '+total+' sets</strong>'+tiny(escape2(w.name))+'<progress max="'+(total||1)+'" value="'+complete+'"></progress>')+
   w.list.map((e,i)=>D('Row',rig(e.id)+detail(moves[e.id].name,exLine(e))+tiny((log[i]||0)+' / '+e.sets))).join('')+D('Pair',link('Review sets','run')+link('My schedule','schedule')),go('Home','returnHome','house'))
 }
 if(id==='planAI'){
  const train=cfg.content!==2,eat=cfg.content!==1
  return page(chips(['Both','Workouts','Meals'],cfg.content,'content')+title(heading(day,cfg.span))+chips(ranges,cfg.span,'span')+
  preferenceUI(train,eat),go('Generate plan','preview','sparkle'))
 }
 if(id==='planReview'){
  const list=preview()
  return page(title(heading(day,cfg.span),link('Regenerate','again'))+note([cfg.content!==2?goals[cfg.focus]+' · '+list.filter(([,p])=>p.work.list.length).length+' workouts':'',cfg.content!==1?list.length*4+' meals · ≤ '+cfg.prep+' min prep':''].filter(Boolean).join('   /   '))+
   D('Deck',list.map(([n,p])=>previewCard(n,p)).join(''))+
   (cfg.content!==1?note('Open a day to check the full menu before applying.'):'')+
   note('Replaces '+['workouts and meals','workouts','meals'][cfg.content]+' for this '+ranges[cfg.span].toLowerCase()+' when you apply.')+link('Adjust preferences','adjust'),go('Apply to '+ranges[cfg.span].toLowerCase(),'generate','check'))
 }
 if(id==='planWorkout'){
  return page((store.get(day)?.work?'':note('Suggested workout · Edit or start to save it.'))+title(stamp(day),link('Reschedule','time:work'))+hero(w,'build')+pair(ai('Swap workout','workswap'),B('My workouts','saved'))+
   title('Exercise order',link('Edit','build'))+w.list.map((e,i)=>D('Event',row(rig(e.id),moves[e.id].name,exLine(e),'guide:'+e.id,'')+swapBtn('exswap:'+i))).join('')+link('Create custom workout','new')+link('Home','home'),w.list.length?go('Start workout','run','play'):go('Create workout','new','plus'))
 }
 if(id==='planMeals')return page(periodBar(0)+(store.get(day)?.meals?link('Nutrition diary','diary:stay'):link('Save suggested menu','saveMenu'))+D('Banner',label('DAILY MENU')+'<strong>'+sum(ms).toLocaleString('en-US')+' kcal</strong>'+tiny(ms.reduce((s,m)=>s+protein(m),0)+' g protein · '+ms.length+' meals'))+title('Schedule',link('Edit times','times'))+events()+pair(ai('Swap menu','menu'),B('Exchange days','exchange'))+link('View weekly plan','range:1'),go('Generate meals','aimeals','sparkle'))
 if(id==='planTime'){
  if(part==='times')return page(title('Meal times')+slots.map((s,i)=>setting(s,timeInput('slot'+i,timing.times[i]))).join('')+(timing.config?note('These times will be used for the generated plan.'):title('Update schedule')+chips(ranges,repeat,'repeat')+note(heading(day,repeat))),go('Save times','savetime','check'))
  const isWork=part==='work'
  return page(title(isWork?escape2(w.name):slots[meal])+setting('Start time',timeInput('start',timing.time))+(isWork&&w.list.length?setting('Duration',stepper(timing.duration,'length',' min')):'')+title('Update schedule')+chips(ranges,repeat,'repeat')+(repeat?note('Update '+(isWork?'every workout':slots[meal].toLowerCase())+' in '+heading(day,repeat)+'.'):setting('Date',timeInput('dest',iso(destination),'date'))+note('Choosing a different date exchanges the two '+(isWork?'workouts':'meal slots')+'.'))+link('Exchange entire days','exchange'),go('Save schedule','savetime','check'))
 }
 if(id==='planExchange')return page(title('Exchange with')+setting('From',stamp(day))+setting('To',timeInput('dest',iso(destination===day?day+1:destination),'date'))+chips(['Whole day','Workouts','Meals'],exchange,'exchangePart')+[day,destination===day?day+1:destination].map(n=>title(stamp(n))+D('Sheet',detail(get(n).work.name,get(n).meals.map(m=>m.name).join(' · ')))).join('')+note('The selected items trade places, including their times.'),go('Exchange days','trade','arrows-left-right'))
 if(id==='planMealSwap'){
  const opts=mealOptions()
  return page(title(slots[meal]+' · '+f.time)+D('Row',pic(f)+detail(f.name,stats(f)))+title('AI alternatives',link('Refresh','refresh'))+chips(['Similar kcal','Protein','Faster'],filter,'filter')+
   opts.map(m=>row(pic(m),m.name,stats(m),'chooseMeal:'+m.id)).join('')+
   note(['Closest in calories to this portion.','Highest protein per serving.','Shortest preparation time.'][filter]+' '+(cfg.diet===1?'Vegetarian only.':''))+previewTip(),go('Choose a meal myself','foods','fork-knife'))
 }
 if(id==='planExerciseSwap'){
  const e=legacyMove?.e||w.list[idx]||exercises(98)
  return page(title('Current exercise')+D('Row',rig(e.id)+detail(moves[e.id].name,exLine(e)))+title('AI alternatives',link('Refresh','refresh'))+chips(['Same target','No gear','Different kit'],filter,'filter')+
   (moveOptions(e).map(i=>row(rig(i),moves[i].name,allR[i][1].slice(0,2).join(' · ')+' / '+moves[i].equipment,'chooseEx:'+i)).join('')||note('No matches with this equipment. Try a different filter.'))+note('Ranked by shared muscle targets. Review sets and reps after swapping.')+previewTip(),legacyMove?go('Back to options','cancel','caret-left'):go('Browse all exercises','pickSwap','barbell'))
 }
 if(id==='planWorkoutSwap'){
  const opts=workOptions()
  return page(title(stamp(day))+D('Row',workPic(w)+detail(w.name,workoutDesc(w)))+title('AI alternatives',link('Refresh','refresh'))+chips(['My equipment','No gear','15 min'],filter,'filter')+
   opts.map(([j,o])=>row(workPic(o),o.name,o.duration+' min · '+o.list.slice(0,2).map(e=>moves[e.id].name).join(' + '),'chooseWork:'+j)).join('')+pair(link('Create custom','new'),link('Make rest day','rest'))+previewTip(),go('Choose a saved workout','saved','barbell'))
 }
 if(id==='planMenu')return page(title(stamp(day),link('Regenerate','refresh'))+chips(diets,cfg.diet,'diet')+setting('Max prep',chips(['10 min','20 min','30 min'],cfg.prep/10-1,'prep'))+title('Suggested menu')+menuProposal().map((m,i)=>D('Row',pic(m)+detail(m.name,slots[i]+' · '+m.time)+tiny(calorie(m)+' kcal'))).join('')+note('Replaces the four meals together and keeps your meal times.')+previewTip(),go('Review menu swap','chooseMenu'))
 if(id==='planApply'){
  const s=swap||{type:'meal',value:foods[pools[meal].find(i=>eligible(foods[i])&&i!==food().id)]},a=compare(s)
  return page(title(stamp(day))+label('CURRENT')+a[0]+label('REPLACEMENT')+a[1]+title('Apply to')+chips(ranges,repeat,'repeat')+note(heading(day,repeat)+' · '+targets(s).length+(targets(s).length===1?' date affected':' dates affected'))+
   note(repeat?({ex:'Replaces the same movement wherever it appears.',meal:'Replaces this meal slot on every date.',menu:'Uses this menu on every date.',work:'Replaces workouts on training days and the selected day.'})[s.type]:'Only this date will change.')+link('Keep current plan','cancel'),go('Confirm change','apply','check'))
 }
 if(id==='planBuild'){
  return page(setting('Date',stamp(day))+'<input aria-label="Workout name" data-pt="name" maxlength="38" value="'+escape2(draft.name)+'" placeholder="Workout name">'+
   setting(timeInput('draftTime',draft.time),stepper(draft.duration,'duration',' min'))+title('Exercises',link('Add exercise','add'))+
   draft.list.map((e,i)=>D('Sheet',D('Line',rig(e.id)+link(escape2(moves[e.id].name),'replace:'+i)+(i?round('arrow-up','up:'+i,'Move up'):'')+round('x','remove:'+i,'Remove exercise'))+
    pair(stepper(e.sets,'set:'+i,' sets'),stepper(e.reps,'rep:'+i,timed16(e.id)?' sec':' reps')))).join('')+
   B(I('plus')+'Add exercise','add')+note('Tap an exercise name to replace it. Save a copy to My workouts and schedule it.'),draft.list.length?go('Save & schedule','save','check'):go('Choose exercises','add','barbell'))
 }
 if(id==='planPick'||id==='planFood'){
  const ex=id==='planPick'
  return page('<input type="search" data-pt="query" aria-label="Search" value="'+escape2(query)+'" placeholder="'+(ex?'Search exercises or equipment':'Search meals')+'">'+D('Matches',matches(ex)),ex&&picker===-1?go('Done · '+draft.list.length+' exercises','donepick','check'):go(ex?'Back to workout':'Create custom meal',ex?'cancel':'customFood',ex?'caret-left':'plus'))
 }
 if(id==='planSaved')return page(title('My workouts',link('New workout','new'))+saved.map((o,j)=>row(workPic(o),o.name,workoutDesc(o),'savedWork:'+j)).join('')+title('Templates')+routines.map((o,j)=>row(workPic(o),o.name,workoutDesc(o),'template:'+j)).join(''),go('Build a workout','new','plus'))
 if(id==='planRun'){
  const log=logs.get(day)||{},complete=w.list.length&&w.list.every((e,i)=>log[i]===e.sets)
  return page(title(escape2(w.name),link('Change plan','work'))+note('Tap each set when complete. Tap the movement for a 3D guide.')+
   w.list.map((e,i)=>D('Sheet',D('Line',rig(e.id)+detail(moves[e.id].name,exLine(e))+round('play','guide:'+e.id,'Exercise guide'))+D('Line',seq(e.sets).map(j=>B(j<(log[i]||0)?I('check'):j+1,'log:'+i+':'+j,j<(log[i]||0)?'pOn':'')).join('')))).join(''),
   complete?go('Finish workout','finish','check'):go('Save progress','finish','check'))
 }
 if(id==='planMeal'){
  const m=editMeal
  return page(title(slots[meal],link('Reschedule','time:meal'))+D('Row',pic(m)+detail(m.name,stats(m)))+
   setting('Meal time',timeInput('mealTime',m.time))+setting('Servings',stepper(m.qty,'qty',' ×'))+
   title('Per serving')+'<input aria-label="Meal name" maxlength="42" data-pt="foodName" value="'+escape2(m.name)+'" placeholder="Meal name">'+
   [['Calories (kcal)','k'],['Protein (g)','p'],['Carbs (g)','c'],['Fat (g)','f'],['Prep (min)','min']].map(([x,k])=>setting(x,'<input type="number" aria-label="'+x+'" min="0" max="9999" data-pt="'+k+'" value="'+m[k]+'">')).join('')+
   pair(ai('AI swap','foodswap:'+meal),B('Choose meal','foods'))+note('Nutrition values are estimates.'),go('Save meal','saveMeal','check'))
 }
}

function catalogMeal(i){
 const m=market[i]
 return {c:m.carbs||0,f:m.fat||0,id:i+foods.length,catalog:i,name:m.name,basis:foodSizeA(m),k:Math.round(m.calories),p:Math.round(m.protein||0),qty:1,min:0}
}
function matches(ex){
 const items=(ex?moves:foods).map((m,i)=>[m,i]).filter(([m,i])=>(m.name+' '+(m.equipment||'')+' '+(ex?allR[i][1].join(' '):'')).toLowerCase().includes(query.toLowerCase().trim()))
 const extra=ex?[]:rankedFoodsA(query),count=items.length+extra.length
 const rows=items.slice(0,limit).map(([m,i])=>row(ex?rig(i):pic(m),m.name,ex?m.equipment:stats(m),(ex?'pick:':'chooseMeal:')+i,ex&&picker===-1?I(draft.list.some(v=>v.id===i)?'check':'plus'):I('caret-right'))).join('')
 const catalog=extra.slice(0,Math.max(0,limit-items.length)).map(i=>{
  const m=catalogMeal(i)
  return row(pic(m),m.name,stats(m),'catalog:'+i)
 }).join('')
 return title(count.toLocaleString('en-US')+(ex?' exercises':' meals & foods'))+rows+(catalog?title('Food library')+catalog:'')+(count>limit?B('Show more','more'):'')
}
let limit=24
function compare({type,value}){
 const w=work()
 if(type==='meal')return [food(),value].map(m=>D('Row',pic(m)+detail(m.name,stats(m))))
 if(type==='menu')return [now().meals,value].map(ms=>D('Sheet',detail(sum(ms)+' kcal',ms.map(f=>f.name).join(' · '))))
 if(type==='ex')return [w.list[idx]||exercises(98),value].map(e=>D('Row',rig(e.id)+detail(moves[e.id].name,exLine(e))))
 return [w,value].map(o=>D('Sheet',D('Line',workPic(o)+detail(o.name,workoutDesc(o)))+tiny(o.list.map(e=>escape2(moves[e.id].name)).join(' · '))))
}
function targets(s){return period(day,repeat).filter(n=>s.type==='ex'?get(n).work.list.some(e=>e.id===s.original):s.type!=='work'||n===day||get(n).work.list.length)}
function apply(s){
 if(s.save)saved.unshift({...clone(s.value),syncId:rid17(),created:Date.now()})
 for(const n of targets(s)){
  const {work:w,meals:m}=clone(get(n))
  if(s.type==='meal'){m[meal]={...s.value,time:m[meal].time};put(n,{meals:m})}
  if(s.type==='menu')put(n,{meals:s.value.map((f,i)=>({...f,time:m[i].time}))})
  if(s.type==='work')put(n,{work:{...s.value,time:n===day?s.value.time:w.time}})
  if(s.type==='ex'){
   w.list=w.list.map((e,i)=>e.id===s.original&&(repeat||i===idx)?{...s.value,sets:e.sets}:e)
   if(w.ai&&w.list.length){const key=allR[w.list[0].id][1][0];w.name=(/quadriceps|hamstrings|glutes|legs|calves|adductor|abductor/.test(key)?'Legs':/abdomin|core|obliques/.test(key)?'Core':/back|lats|biceps/.test(key)?'Pull':'Upper body')+' · '+goals[cfg.focus]}
   put(n,{work:w})
  }
 }
}
function setTime(){
 if(timing.config){cfg.times=[...timing.times];return dispatch('back')}
 if(part==='times'){
  period(day,repeat).forEach(n=>put(n,{meals:get(n).meals.map((f,i)=>({...f,time:timing.times[i]}))}))
  return done('planMeals')
 }
 const isWork=part==='work',src=clone(now())
 if(!repeat&&day!==destination){
  const dest=clone(get(destination))
  if(isWork){put(day,{work:dest.work});put(destination,{work:src.work})}
  else{[src.meals[meal],dest.meals[meal]]=[dest.meals[meal],src.meals[meal]];put(day,{meals:src.meals});put(destination,{meals:dest.meals})}
  day=destination
 }
 for(const n of period(day,repeat)){
  const {work:w,meals:m}=clone(get(n))
  if(isWork){if(w.list.length)put(n,{work:{...w,time:timing.time,duration:timing.duration||w.duration}})}
  else{m[meal].time=timing.time;put(n,{meals:m})}
 }
 done('planDay')
}
function done(id){
 while(trail.length&&views[trail[trail.length-1]])trail.pop()
 if(!routes.includes(id))trail.push(routes[scope])
 else if(id!=='planWeek')trail.push('planWeek')
 openView(id,false)
}
function act(raw){
 const [cmd,k,a]=raw.split(':'),i=+k,j=+a,go=openView,w=work()
 const review=(type,value)=>{repeat=0;swap={type,value,original:w.list[idx]?.id};go('planApply')}
 const choose=(n)=>{picker=n;query='';limit=24;go('planPick')}
 const change=(v,l,h,delta=1)=>clamp(v+(cmd==='inc'?delta:-delta),l,h)
 if(cmd==='auth')return accountAction17(k)
 if(cmd==='account')return go('planAccount')
 if(cmd==='returnHome'){trail=[];return go('studioDay',false)}
 if(['content','span','focus','gear','diet','duration','prep','level'].includes(cmd)){
  cfg[cmd]=cmd==='duration'?[15,20,30,45,60][i]:cmd==='prep'?(i+1)*10:i;mode=0
 }else switch(cmd){
 case 'retry':error16='';break
 case 'entry':state.entry=i;return go('planEntry')
 case 'unlog':state.mealHistory.splice(state.entry||0,1);showDate(day);return done('fuel')
 case 'history':return go('planHistory')
 case 'undo':{
  const h=history16.shift();if(!h)return
  for(const {n,before,logs:prior} of h.changes){
   if(Object.keys(before).length)store.set(n,before);else store.delete(n)
   if(Object.keys(prior).length)logs.set(n,prior);else logs.delete(n)
  }
  showDate(h.n);return done('planWeek')
 }
 case 'homeDate':showDate(i);break
 case 'home':return go('studioDay')
 case 'diary':showDate(k==='stay'?day:i?day+i:today);return go('fuel',current!=='fuel')
 case 'eat':return logPlanned(i)
 case 'targets':return go('custom')
 case 'avoid':{const t=avoids[i].toLowerCase();cfg.avoid=cfg.avoid.includes(t)?cfg.avoid.filter(x=>x!==t):[...cfg.avoid,t];break}
 case 'protein':cfg.highProtein=!cfg.highProtein;break
 case 'gymweek':scope=1;return go('planGymWeek')
 case 'foodweek':scope=1;return go('planFoodWeek')
 case 'menuday':day=i;mode=0;return go('planMenu')
 case 'training':day=i;return go('planWorkout')
 case 'whole':day=i;filter=mode=0;return go('planWorkoutSwap')
 case 'mealsday':day=i;return go('planMeals')
 case 'slot':day=i;meal=j;editMeal=clone(food());return go('planMeal')
 case 'demo':return playMovement(i)
 case 'peek':previewDate=i;return go('planPreviewDay')
 case 'review':return trail[trail.length-1]==='planReview'?dispatch('back'):go('planReview',false)
 case 'range':scope=i;return go(routes[i])
 case 'today':day=today;break
 case 'select':day=i;break
 case 'day':day=i;scope=0;return go('planDay')
 case 'shift':{
  const r=['planFoodWeek','planGymWeek'].includes(current)?1:routes.indexOf(current)
  day=r===2?Math.min(first(day,i)+date(day).getUTCDate()-1,first(day,i+1)-1):day+i*(r===1?7:1);break
 }
 case 'ai':case 'aimeals':case 'aitrain':cfg.span=['planFoodWeek','planGymWeek'].includes(current)?1:Math.max(0,routes.indexOf(current));cfg.content=cmd==='ai'?0:cmd==='aitrain'?1:2;return go('planAI')
 case 'weekday':if(cfg.days.includes(i)){if(cfg.days.length>1)cfg.days=cfg.days.filter(n=>n!==i)}else cfg.days.push(i);cfg.days.sort();break
 case 'preview':error16='';variant=0;return go('planReview')
 case 'again':variant++;break
 case 'adjust':return go('planAI',false)
 case 'generate':
  for(const [n,p] of preview())put(n,cfg.content===2?{meals:p.meals}:cfg.content===1?{work:p.work}:p)
  scope=cfg.span;return done(scope===1&&cfg.content?cfg.content===2?'planFoodWeek':'planGymWeek':routes[scope])
 case 'work':return go('planWorkout')
 case 'meals':return go('planMeals')
 case 'meal':meal=i;editMeal=clone(food());return go('planMeal')
 case 'customFood':editMeal={name:'',time:food().time,pic:0,id:-1,k:0,p:0,c:0,f:0,qty:1,min:10};return go('planMeal')
 case 'saveMenu':put(day,{meals:now().meals});return go('fuel')
 case 'saveMeal':{
  const m=clone(now().meals);m[meal]={...editMeal,name:editMeal.name.trim()||'My meal'};put(day,{meals:m});return done('planMeals')
 }
 case 'time':case 'times':
  part=k||'times';repeat=0;destination=day
  timing={time:part==='work'?w.time:food().time,duration:w.duration,config:current==='planAI',times:current==='planAI'?[...cfg.times]:now().meals.map(m=>m.time)}
  return go('planTime')
 case 'savetime':return setTime()
 case 'exchange':destination=day+1;exchange=current==='planMeals'?2:0;return go('planExchange')
 case 'exchangePart':exchange=i;break
 case 'trade':{
  if(destination===day)destination=day+1
  const p=clone(now()),q=clone(get(destination)),extract=o=>exchange===0?o:exchange===1?{work:o.work}:{meals:o.meals}
  put(day,extract(q));put(destination,extract(p));return done('planDay')
 }
 case 'repeat':repeat=i;break
 case 'foodswap':meal=i;mode=filter=0;return go('planMealSwap')
 case 'legacy':legacyMove={e:exercises(pickEx[state.swapIndex]??98),allowed:possibleSwapA(),from:state.swapFrom||'workout'};mode=filter=0;return go('planExerciseSwap')
 case 'exswap':legacyMove=null;idx=i;mode=filter=0;return go('planExerciseSwap')
 case 'workswap':mode=filter=0;return go('planWorkoutSwap')
 case 'menu':mode=0;return go('planMenu')
 case 'filter':filter=i;mode=0;break
 case 'refresh':mode++;break
 case 'foods':limit=24;query='';return go('planFood')
 case 'chooseMenu':return review('menu',menuProposal())
 case 'catalog':return review('meal',catalogMeal(i))
 case 'chooseMeal':return review('meal',foods[i])
 case 'chooseEx':
  if(legacyMove){
   state.which=i;state.swapping=true;state.swapFrom=legacyMove.from;legacyMove=null
   return changeMoveA()
  }
  return review('ex',exercises(i))
 case 'chooseWork':return review('work',workOption(i))
 case 'rest':return review('work',blank())
 case 'savedWork':return review('work',{...saved[i],time:w.time})
 case 'apply':{
  const s=swap||{type:'meal',value:foods[pools[meal].find(i=>eligible(foods[i])&&i!==food().id)]};apply(s);return done(['meal','menu'].includes(s.type)?'planMeals':'planWorkout')
 }
 case 'cancel':return dispatch('back')
 case 'saved':return go('planSaved')
 case 'new':case 'build':case 'template':
  draft=cmd==='template'?clone(routines[i]):cmd==='build'&&w.list.length?clone(w):{name:'My workout',list:[],duration:30,time:w.time}
  return go('planBuild')
 case 'add':return choose(-1)
 case 'pickSwap':return choose(-2)
 case 'replace':return choose(i)
 case 'more':limit+=24;break
 case 'pick':
  if(picker===-2)return review('ex',exercises(i))
  if(picker!==-1){draft.list[picker]=exercises(i);return dispatch('back')}
  if(draft.list.some(e=>e.id===i))draft.list=draft.list.filter(e=>e.id!==i)
  else draft.list.push(exercises(i))
  break
 case 'donepick':return trail[trail.length-1]==='planBuild'?dispatch('back'):go('planBuild',false)
 case 'remove':draft.list.splice(i,1);break
 case 'up':[draft.list[i],draft.list[i-1]]=[draft.list[i-1],draft.list[i]];break
 case 'inc':case 'dec':
  if(k==='qty')editMeal.qty=change(editMeal.qty,.25,12,.25)
  if(k==='duration')draft.duration=change(draft.duration,5,180,5)
  if(k==='length')timing.duration=change(timing.duration,5,180,5)
  if(k==='set')draft.list[j].sets=change(draft.list[j].sets,1,8)
  if(k==='rep')draft.list[j].reps=change(draft.list[j].reps,1,300)
  break
 case 'save':
  draft.name=draft.name.trim()||'My workout';review('work',clone(draft));swap.save=true;return
 case 'guide':R.selected=i;R.group=0;return go('hdGuide')
 case 'run':if(!store.get(day)?.work)put(day,{work:w});return go('planRun')
 case 'log':{
  if(!store.get(day)?.work)put(day,{work:w})
  const log=logs.get(day)||{};log[i]=log[i]===j+1?j:j+1;logs.set(day,log);break
 }
 case 'finish':trail=['studioDay'];return go('planProgress',false)
 case 'schedule':return done('planDay')
 }
 refill()
}
document.addEventListener('input',e=>{
 const el=e.target
 if(!el.matches('aside .plan15 input[data-pt]'))return
 const v=el.value,k=el.dataset.pt
 if(['trainText','foodText'].includes(k)){cfg[k]=v;save16();return}
 if(k==='query'){query=v;limit=24;inside('.pMatches').innerHTML=matches(current==='planPick');return}
 if(k==='name')draft.name=v
 if(k==='foodName'){editMeal.name=v;delete editMeal.empty;editMeal.pic=0;delete editMeal.catalog;delete editMeal.basis;editMeal.id=-1}
 if(['k','p','c','f','min'].includes(k))editMeal[k]=clamp(+v||0,0,9999)
 if(!v)return
 if(k==='time'){cfg.time=v;save16()}
 if(k==='start')timing.time=v
 if(k==='dest'&&Number.isFinite(dayOf(v)))destination=dayOf(v)
 if(k.startsWith('slot'))timing.times[+k.slice(4)]=v
 if(k==='draftTime')draft.time=v
 if(k==='mealTime')editMeal.time=v
 if(current==='planMeal'&&['foodName','k','p','min'].includes(k)){
  inside('.pRow').innerHTML=pic(editMeal)+detail(editMeal.name,stats(editMeal))
 }
})
document.addEventListener('change',e=>{
 if(e.target.matches('aside .plan15 select[data-pt]'))return dispatch('pt:'+e.target.dataset.pt+':'+e.target.value,e.target)
 if(e.target.matches('aside .plan15 [data-pt=dest]')&&current==='planExchange')refill()
})
begin16()
const old=phone
phone=function(s){
 sync16(s.id)
 if(s.id!=='planExerciseSwap')legacyMove=null
 if(accountScreens17.includes(s.id))return accountPage17(s.id)
 if(views[s.id]){
  return render(s.id)
 }
 const html=old(s)
 if(!['studioDay','home','fuel','mealplan','train','exercises','routine','workout','swap','meals','mealGenerate','mealGoals'].includes(s.id))return html
 const el=wrap('',html).firstElementChild,q=x=>el.querySelector(x)
 const entry=(x,d)=>btn(I('sparkle',16)+x,d,'plannerEntry')
 const after=(node,x)=>node?.insertAdjacentHTML('afterend',x)
 if(['studioDay','home'].includes(s.id)){
  const n=day,planned=store.get(n)?.work
  const block=q('.rtraining,.dayLiftWrapA')
  if(planned&&block){
   const heading=block.querySelector('h1,h2'),copy=block.querySelector('p'),cta=block.querySelector('[data-to=workout]'),film=block.querySelector('.filmF')
   if(heading){heading.textContent=planned.name;heading.style.cssText='font-size:23px!important;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden'}
   if(copy)copy.textContent=planned.list.length?planned.time+' · '+planned.duration+' min':'Recovery'
   if(cta){cta.dataset.to='pt:training:'+n;cta.textContent=planned.list.length?'View workout':'Plan workout'}
   if(film)film.outerHTML=planned.list.length?mediaF(planned.list[0].id):''
  }
  const avatar=q('[data-to=profile]')
  if(s.id==='home')q('[data-to=badges]')?.replaceWith(...wrap('',entry('AI plan','planWeek')).children)
  else avatar?.insertAdjacentHTML('beforebegin',entry('AI plan','planWeek'))
 }else if(s.id==='fuel'){
  const a=q('[data-to=mealGenerate]');if(a){a.dataset.to='planFoodWeek';a.textContent='AI meal plan'}
 }else if(s.id==='exercises'){
  after(q('[data-to=library]'),btn('AI plan','planWeek','pill'))
  const a=q('[data-to=routine]');if(a){a.dataset.to='pt:new';a.innerHTML=I('plus')+'Custom workout'}
 }else{
  if(s.id==='mealplan'){
   const n=day,ms=store.get(n)?.meals
   if(ms&&q('.mealplan'))q('.mealplan').innerHTML=[0,1,3,2].map(i=>{
    const m=ms[i];return btn(pic(m)+div('grow','<b>'+escape2(m.name)+'</b>'+tiny(slots[i]+' · '+m.time+' · '+calorie(m)+' kcal')),'pt:slot:'+n+':'+i,'strip')
   }).join('')
  }
  const meals=['meals','mealplan','mealGenerate','mealGoals'].includes(s.id),swap=s.id==='swap'
  const x=swap?entry('AI exercise swap','pt:legacy'):meals?entry('AI meal plan','planFoodWeek')+entry('Weekly plan','planWeek'):entry('AI plan','planWeek')+entry('Custom workout','pt:new')
  after(q('.body>.vista,.body>.coverF,.body>.rhead,.body>.barTop')||q('.body').firstElementChild,D('Links',x))
 }
 display16(el,s.id)
 return el.outerHTML
}
return {insights:()=>({today,day,store,logs,journal:journal16,shared:shared19}),act:run16,before:before16,after:after16,diaryBlock,refreshGallery16}
})()
