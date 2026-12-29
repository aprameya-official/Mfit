// The worker encodes the current user's requests. Precomputed vectors only cover catalog items.
const vectors=new Int8Array(Uint8Array.from(atob('VECTORS_16'),c=>c.charCodeAt(0)).buffer)
const kits=['Full gym','No equipment','Dumbbells','Bands','Dumbbells + bands','Kettlebell','Free weights','Machines']
const avoids=['Dairy','Eggs','Peanuts','Shellfish']
const levels16=['Beginner','Intermediate','Regular','Advanced']
const modelViews=['planReview','planPreviewDay','planMealSwap','planExerciseSwap','planWorkoutSwap','planMenu']
let encoder,workerSeq=0,embeddings=null,latest='',error16='',request16=''
const signature=()=>JSON.stringify([cfg.focus,cfg.gear,cfg.diet,cfg.level,cfg.trainText,cfg.foodText,cfg.highProtein,cfg.duration,cfg.avoid])
function getEncoder(){
 if(encoder)return encoder
 encoder=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='Intelligence/encoder.js'
  s.onerror=()=>reject(Error('Keep the Intelligence folder beside MFIT.html.'))
  s.onload=()=>{
   try{
    const url=URL.createObjectURL(new Blob([window.mfitEncoderSource],{type:'text/javascript'}))
    const worker=new Worker(url),waiting=new Map()
    URL.revokeObjectURL(url);delete window.mfitEncoderSource
    worker.onerror=()=>{for(const entry of waiting.values())entry.reject(Error('Could not start the on-device model.'));waiting.clear();encoder=null}
    worker.onmessage=({data})=>{
     const item=waiting.get(data.id);if(!item)return
     waiting.delete(data.id)
     if(data.error||!data.vectors?.every(v=>v.length===384&&v.every(Number.isFinite)))item.reject(Error('Unable to encode preferences.'))
     else item.resolve(data.vectors)
    }
    resolve(texts=>new Promise((resolve,reject)=>{
     const id=++workerSeq;waiting.set(id,{resolve,reject});worker.postMessage({id,texts})
     setTimeout(()=>{if(waiting.delete(id))reject(Error('The model timed out.'))},45000)
    }))
   }catch(e){reject(e)}
  }
  document.head.appendChild(s)
 })
 return encoder
}
async function rank16(){
 const key=signature()
 if(request16===key||key===latest)return
 request16=key;error16=''
 const training=cfg.trainText.trim(),food=cfg.foodText.trim()
 const instructions=[
  ['strength compound resistance squats press rows','endurance aerobic conditioning intervals cardio','full body fitness balance stability','build muscle hypertrophy resistance','weight management functional cardio movement'][cfg.focus]+' '+kits[cfg.gear]+' '+levels16[cfg.level]+' '+training,
  diets[cfg.diet]+' '+(cfg.highProtein?'high protein meals ':'balanced meals ')+food,training||goals[cfg.focus],food||diets[cfg.diet]
 ]
 try{
  const encode=await getEncoder(),v=await encode(instructions)
  if(request16!==key)return
  if(vectors.length!==(moves.length+foods.length)*384)throw Error('Catalog version mismatch')
  const score=(j,vec)=>{
   let dot=0,norm=0
   for(let k=0;k<384;k++){const x=vectors[j*384+k];dot+=vec[k]*x;norm+=x*x}
   return dot/Math.sqrt(norm||1)
  }
  embeddings=seq(moves.length+foods.length).map(j=>{
   const i=+(j>=moves.length),a=score(j,v[i])
   return (i?food:training)?a*.35+score(j,v[i+2])*.65:a
  })
  latest=key
 }catch(e){
  if(request16!==key)return
  error16=e.message;encoder=null
 }
 if(request16===key){request16='';if(modelViews.includes(current)&&signature()===key)refill()}
}
function modelGate(id){
 if(!modelViews.includes(id)||current!==id||latest===signature())return
 if(!error16)rank16()
 const t=error16?'Model unavailable':'Matching your preferences'
 return shellR(id,headerR(views[id])+D('Body',D('Banner',label('ON-DEVICE AI')+'<strong>'+t+'</strong>'+tiny(error16?escape2(error16):'Comparing your goals with exercises and meals on this device.'))+(error16?B('Try again','retry'):D('Loading',''))),'','','plan15')
}
const sim=(i,meal=false)=>embeddings?.[i+(meal?moves.length:0)]||0
function compatible(i,gear=cfg.gear){
 const {equipment:e,name}=moves[i]
 if(/^body/.test(e))return !/bench|chair|ball|band|bar |pull.up|chin.up|box |TRX|hanging|dip |ring |assisted|step.up|cable|machine|partner|rope|wall|incline|decline|roller|plate|smith|barbell|dumbbell|push.up handles/i.test(name)
 if(!gear)return true
 if(gear===1)return false
 if(gear===6)return /^(barbell|dumbbell|kettlebells?|bench|plate)(, (bench|dumbbell))?$/.test(e)
 if(gear===7)return /^(machine|cable|cable machine)$/.test(e)
 return [[],[],['dumbbell'],['bands','band'],['dumbbell','bands','band'],['kettlebells','kettlebell']][gear].includes(e)&&!/bench|seated|incline|decline|ball|floor.*bench/i.test(name)
}
const eligible=(f,c=cfg)=>{
 const blocked=[[],['meat','fish','eggs'],['meat','fish','eggs','dairy'],['meat'],[]][c.diet]
 return f.min<=c.prep&&!f.tags.some(t=>blocked.includes(t)||c.avoid.includes(t))
}
const fitMoves=(i,gear)=>compatible(i,gear)&&!/(stretch|mobility|warm.up|release|roller|assisted|partner|neck|isometric hold)/i.test(moves[i].name)&&
 (cfg.level>=2||!/snatch|clean and|jerk|pistol|dragon flag|muscle.up|handstand|one.arm push|plyo|clap|jumping lunge|backflip|depth jump|behind.*neck/i.test(moves[i].name))
function byRank(ids,score){return ids.map(id=>[id,score(id)]).sort((a,b)=>b[1]-a[1]).map(v=>v[0])}
const jitter=(i,s)=>Math.sin(163.83*(i+1)+s*52.91)*.045
const timed16=i=>/plank$|high knees|jumping jacks|wall sit|mountain climber|bear crawl|fast feet/i.test(moves[i].name)
function composeWorkout(n,c,seed,used=new Map(),exclude=[]){
 const groups=[/quadriceps|hamstrings|glutes/,/chest|delts|shoulders|triceps/,/back|lats|biceps/,/abdomin|obliques|core/]
 const focus=seed%4,steps=[[0,1,2,3],[1,2,3,0],[0,3,2,1],[2,1,0,3]][focus]
 const allowed=seq(moves.length).filter(i=>fitMoves(i,c.gear))
 const score=i=>sim(i)+jitter(i,seed+n)+(c.focus===0&&/press|squat|deadlift|row|push.up|lunge/.test(moves[i].name.toLowerCase())?.13:0)+(c.gear>1&&!/^body/.test(moves[i].equipment)?.12:0)
   -(used.get(i)||0)*.09-(exclude.includes(i)?.35:0)+(c.focus===1&&timed16(i)?.12:0)
 const ordered=byRank(allowed,score),list=[],count=Math.min(7,Math.ceil(c.duration/6))
 for(let j=0;j<count;j++){
  const ids=ordered.filter(i=>!list.some(e=>e.id===i))
  const i=(j===0?ids[0]:ids.find(i=>groups[steps[(j-1)%4]].test(allR[i][1].join(' '))))??ids[0]
  if(i==null)break
  used.set(i,1+(used.get(i)||0))
  list.push({id:i,sets:clamp(Math.round(c.duration/count/2)+(c.level===0?-1:0),2,4),reps:timed16(i)?20+5*c.level:[6,12,9,8,10][c.focus]+2*c.level})
 }
 const target=allR[list[0].id][1][0]
 const label=/quadriceps|hamstrings|glutes|legs|calves|adductor|abductor/.test(target)?'Legs':/abdomin|core|obliques/.test(target)?'Core':/back|lats|biceps/.test(target)?'Pull':'Upper body'
 return {name:label+' · '+['Strength','Endurance','Fitness','Muscle','Conditioning'][c.focus],list,time:c.time,duration:c.duration,ai:true}
}
function dailyMenu(n,c,seed,used=new Map(),avoid=[]){
 const seen=new Set(),total=budgetA(),target=Math.max(1,state.macroGoals[0])
 const ms=slots.map((slot,i)=>{
  const share=[.24,.32,.32,.12][i],k=share*total
  const ids=pools[i].filter(id=>eligible(foods[id],c)&&!seen.has(id))
  const sorted=byRank(ids,id=>{
   const f=foods[id]
   return sim(id,true)+jitter(id,n+seed*17)-(used.get(id)||0)*.105-(avoid.includes(id)?.5:0)
     +Math.min(1,f.p/f.k*total/target)*(c.highProtein?.42:.13)-Math.abs(1-f.k/k)*.1
  })
  if(!sorted.length)throw Error('No matching '+slot.toLowerCase())
  const id=sorted[0],f=foods[id];seen.add(id);used.set(id,1+(used.get(id)||0))
  return {...f,qty:clamp(Math.round(k/f.k*4)/4,.5,2),time:c.times[i]}
 })
 // Tune quarter portions against both the daily calorie and protein targets.
 const cost=()=>{
  const deviation=(macro,g)=>Math.abs(ms.reduce((s,m)=>s+m[macro]*m.qty,0)-g)/Math.max(1,g)
  return Math.abs(sum(ms)-total)/total+Math.max(0,target-ms.reduce((s,m)=>s+protein(m),0))/target*(c.highProtein?.55:.18)
    +.045*(deviation('c',state.macroGoals[1])+deviation('f',state.macroGoals[2]))
 }
 for(let t=0;t<10;t++){
  let best=cost(),change
  for(const f of ms)for(const shift of [-.25,.25]){
   if(f.qty+shift<.5||f.qty+shift>2.5)continue
   f.qty+=shift;const value=cost();f.qty-=shift
   if(value<best){best=value;change=[f,shift]}
  }
  if(!change)break
  change[0].qty+=change[1]
 }
 return ms
}
function preview(){
 const exUsed=new Map(),foodUsed=new Map()
 let j=0
 return period(day,cfg.span).map(n=>{
  const p=clone(get(n))
  if(cfg.content!==2)p.work=cfg.span&&!cfg.days.includes(wd(n))?blank():composeWorkout(n,cfg,variant+j++,exUsed)
  if(cfg.content!==1)p.meals=dailyMenu(n,cfg,variant,foodUsed)
  return [n,p]
 })
}
function mealOptions(){
 const f=food(),items=pools[meal].filter(i=>i!==f.id&&eligible(foods[i]))
 const score=i=>{
  const m=foods[i]
  return sim(i,true)+jitter(i,mode*31)+[-Math.abs(m.k-calorie(f))/600,m.p/60,-m.min/25][filter]
 }
 const ids=byRank(items,score)
 return seq(Math.min(4,ids.length)).map(i=>foods[cycle(ids,i+mode)])
}
function moveOptions(e){
 const target=allR[e.id][1],count=i=>allR[i][1].filter(v=>target.includes(v)).length
 const ids=(legacyMove?legacyMove.allowed:seq(moves.length)).filter(i=>fitMoves(i,filter===1?1:cfg.gear)&&i!==e.id&&!work().list.some(v=>v.id===i)&&(filter!==2||moves[i].equipment!==moves[e.id].equipment)&&(filter||count(i)))
 const order=byRank(ids,i=>count(i)*.25+sim(i)+jitter(i,mode))
 return seq(Math.min(4,order.length)).map(i=>cycle(order,i+mode*3))
}
function workOption(j){
 const w=work(),c={...cfg,time:w.time,gear:filter===1?1:cfg.gear,duration:filter===2?15:w.duration||cfg.duration}
 return composeWorkout(day,c,j+mode*4,new Map(),w.list.map(e=>e.id))
}
function workOptions(){return seq(4).map(i=>[i,workOption(i)])}
function menuProposal(){return dailyMenu(day,{...cfg,times:now().meals.map(m=>m.time)},mode+1,new Map(),now().meals.map(m=>m.id))}
