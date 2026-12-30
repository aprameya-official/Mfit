// Each writable unit has its own document. UI selection and generated previews stay local.
const cloud17=window.MfitCloud
let shared19={}
const fields17=['age','height','current','goalweight','focus','frequency','waterGoal','stepGoal','coach','metric','minutesLogged','stepCount','water','trainLog','doneDays','completed','weight','reps','savedDay']
function profile17(){
 const basic=Object.fromEntries(fields17.filter(k=>state[k]!==undefined).map(k=>[k,state[k]]))
 const picked={...state.picked},checks={...state.checks}
 for(const k of ['diet','gymKit','homeKit'])delete picked[k]
 for(const k of ['Include activity calories','Carry over unused calories'])delete checks[k]
 return {...basic,country:R.country,picked,checks}
}
function applyProfile17(p){
 for(const k of fields17)state[k]=p[k]
 if(p.country!=null)R.country=p.country
 state.picked={...p.picked};state.checks={...p.checks}
}
const rid17=()=>crypto.randomUUID()
function identities17(){
 for(const entries of journal16.values())for(const m of entries)if(!m.syncId){m.loggedAt??=Date.now();m.syncId=m.planSlot!=null?'slot'+m.planSlot:rid17()}
 for(const m of saved)m.syncId??=rid17()
 for(const h of history16)h.syncId??=rid17()
}
function parts17(data){
 const p=new Map(),put=(k,v)=>p.set(k,JSON.stringify(v))
 for(const [k,v] of Object.entries(data.shared19||{}))put(k,v)
 for(const k of ['calories','macros','activity','carry'])put('pref_'+k,data[k])
 for(const [k,v] of Object.entries(data.profile||{}))put('pref_user_'+k,v)
 for(const [k,v] of Object.entries(data.cfg))if(!['content','span'].includes(k))put('cfg_'+k,v)
 for(const [n,d] of data.days){
  if(d.work)put('work_'+n,d.work)
  d.meals?.forEach((m,i)=>!m.empty&&put('meal_'+n+'_'+i,m))
 }
 for(const [n,log] of data.logs)put('log_'+n,log)
 for(const [n,entries] of data.journal)for(const m of entries)put('entry_'+n+'_'+m.syncId,m)
 for(const s of data.saved)if(!s.syncId.startsWith('seed-'))put('routine_'+s.syncId,s)
 for(const h of data.history)put('edit_'+h.syncId,h)
 return p
}
// Only rendered fields are interpreted here. Preserve Expo metadata verbatim.
function checkFields19(v,k=''){
 if(['__proto__','prototype','constructor'].includes(k))throw Error('format')
 if(k==='native')return
 if(typeof v==='string'&&/[<>"]/.test(v)&&!['name','title','trainText','foodText','label','notes'].includes(k))throw Error('format')
 if(v&&typeof v==='object')for(const [name,child] of Object.entries(v))checkFields19(child,name)
}
function fromParts17(rows){
 const data=JSON.parse(default17),days=new Map(),diary=new Map()
 data.cfg.content=cfg.content;data.cfg.span=cfg.span
 for(const [key,text] of rows){
  const [type,id,slot]=key.split('_')
  if(type==='pref'&&['native','option','custom','import'].includes(id))continue
  if(type==='pref'&&['water','weight','session'].includes(id)){
   const v=JSON.parse(text)
   ;(data.shared19??={})[key]=v
   if(id==='water'&&Number(slot)===today)data.profile.water=v
   continue
  }
  const value=JSON.parse(text)
  checkFields19(value)
  if(type==='cfg'&&Object.hasOwn(data.cfg,id))data.cfg[id]=value
  if(type==='pref'){
   if(key==='pref_user_water'&&rows.has('pref_water_'+today))continue
   if(id==='user'&&[...fields17,'country','picked','checks'].includes(slot))data.profile[slot]=value
   if(['calories','macros','activity','carry'].includes(id))data[id]=value
  }
  if(type==='edit')data.history.push(value)
  if(type==='routine')data.saved.unshift(value)
  if(!['work','meal','log','entry'].includes(type))continue
  const n=Number(id)
  if(!Number.isSafeInteger(n)||Math.abs(n)>1e6)throw Error('format')
  if(type==='log')data.logs.push([n,value])
  if(type==='entry'){
   if(!diary.has(n))diary.set(n,[])
   diary.get(n).push(value)
  }
  if(type==='work'||type==='meal'){
   if(!days.has(n))days.set(n,{})
   const d=days.get(n)
   if(type==='work')d.work=value
   else {
    if(!/^[0-3]$/.test(slot)||typeof value?.time!=='string')throw Error('format')
    ;(d.meals??=[])[slot]=value
   }
  }
 }
 for(const d of days.values())if(d.meals)for(let i=0;i<4;i++){
  if(!d.meals[i])d.meals[i]={empty:true,name:'Choose '+slots[i].toLowerCase(),id:-1,k:0,p:0,c:0,f:0,qty:1,min:0,time:baseTimes[i],tags:[]}
 }
 for(const entries of diary.values())entries.sort((a,b)=>(b.loggedAt||0)-(a.loggedAt||0))
 data.days=[...days];data.journal=[...diary]
 data.saved.sort((a,b)=>(b.created||0)-(a.created||0))
 data.history.sort((a,b)=>b.time-a.time);data.history.length=Math.min(data.history.length,15)
 return JSON.stringify(data)
}
let default17,session17=null,account17=null,authBusy17=false,authNote17='',waiting17=true
const accountScreens17=['login','signup','reset','sync','conflict','planAccount']
function status17(){
 const s=session17
 if(!cloud17)return 'Cloud unavailable'
 if(!s)return waiting17?'Connecting…':account17?'Verify email':'Sign in'
 if(s.issue)return 'Sync paused'
 if(!navigator.onLine)return 'Offline'
 if(!s.ready)return 'Connecting…'
 if(s.pending.size||s.sending)return 'Saving…'
 return 'Synced'
}
function paint17(refresh=false){
 document.querySelectorAll('[data-status17]').forEach(el=>el.textContent=status17())
 if(refresh&&current&&accountScreens17.includes(current)&&!inside('.body input:focus'))refill()
}
function repaint17(changed=false){
 if(!current){refreshGallery16();return}
 if(current==='planAI'&&inside('.body input:focus'))return
 if(changed||accountScreens17.includes(current)||current==='devices'||current==='profile'||watched16.includes(current)||current==='planHistory'||current==='planSaved')refill()
 else if(views[current]){
  swap=null;openView('planDay',false);showNote('Changes synced. Review before editing.')
 }
}
function remember17(s){
 try{
  localStorage.setItem(s.key,JSON.stringify({data:lastSnapshot,queue:[...s.pending]}))
  storageIssue=false
 }catch{storageIssue=true}
}
function stage17(s,oldValue,newValue,full=false){
 const updated=JSON.parse(newValue),prior=JSON.parse(oldValue),old=parts17(prior),next=parts17(updated)
 const firstPlan=updated.days.length&&!prior.days.length
 for(const k of new Set([...old.keys(),...next.keys()])){
  if(!full&&next.get(k)===old.get(k)&&!((k.startsWith('cfg_')||['pref_macros','pref_calories'].includes(k))&&firstPlan&&!s.known?.has(k)))continue
  s.pending.set(k,{value:next.get(k)??null,id:rid17()})
 }
 remember17(s);paint17()
 clearTimeout(s.timer);s.timer=setTimeout(()=>flush17(s),230)
}
async function flush17(s){
 if(s!==session17||s.sending||s.issue||!s.ready||!s.pending.size||!navigator.onLine)return
 s.sending=true;paint17()
 try{
  while(s===session17&&s.pending.size){
   const batch=[...s.pending].slice(0,350)
   await cloud17.commit(s.uid,batch)
   if(s!==session17)return
   for(const [key,change] of batch)if(s.pending.get(key)?.id===change.id)s.pending.delete(key)
   remember17(s)
  }
  if(s.importing&&s===session17){
   if(localStorage.getItem(guestKey)===s.importing)localStorage.removeItem(guestKey)
   s.importing=null
  }
 }catch(e){s.issue=e.code==='permission-denied'?'Access denied. Check your verified account.':'Upload paused. Your changes are queued. Retry when connected.'}
 finally{s.sending=false;if(s===session17)paint17(true)}
}
function watch17(s){
 s.stop?.();s.issue='';s.ready=false;paint17(true)
 s.stop=cloud17.watch(s.uid,rows=>{
  if(s!==session17)return
  try{
   const first=!s.ready,wasEmpty=s.empty
   s.empty=!rows.size;s.known=new Set(rows.keys())
   for(const [k,{value}] of s.pending)value==null?rows.delete(k):rows.set(k,value)
   const previous=parts17(JSON.parse(lastSnapshot)),merged=fromParts17(rows)
   const next=parts17(JSON.parse(merged))
   const changed=previous.size!==next.size||[...previous].some(([k,v])=>next.get(k)!==v)
   if(changed)restore(merged,true)
   s.ready=true;s.issue=''
   remember17(s)
   if(changed)repaint17()
   if(first||wasEmpty!==s.empty)paint17(true)
   flush17(s);paint17()
  }catch{s.issue='Could not read the saved planner. Sync paused to protect your changes.';paint17(true)}
 },()=>{if(s===session17){s.issue='Could not reach your account. Check your connection and retry.';paint17(true)}})
}
function accountChanged17(user){
 const initial=waiting17
 waiting17=false;account17=user;authNote17=''
 const uid=user?.emailVerified?user.uid:null
 if(uid===(session17?.uid||null)){paint17(true);return}
 if(session17){
  session17.stop?.();clearTimeout(session17.timer)
  if(!session17.pending.size)try{localStorage.removeItem(session17.key)}catch{}
 }
 session17=null
 day=today;swap=legacyMove=null;draft=clone(routines[0]);editMeal={...foods[3],time:baseTimes[2]}
 timing={time:'07:00',duration:30};query='';embeddings=null;latest=request16=error16='';baseCache.clear()
 restore(default17);storageIssue=false
 if(uid){
  const s=session17={uid,key:'mfit.planner.account.v1.'+uid,pending:new Map(),ready:false}
  try{
   const cached=JSON.parse(localStorage.getItem(s.key))
   if(cached){restore(cached.data);s.pending=new Map(cached.queue)}
  }catch{s.issue='Could not read the account cache.'}
  if(!s.issue)watch17(s)
 }else{
  try{const raw=localStorage.getItem(guestKey);if(raw)restore(raw)}catch{storageIssue=true}
 }
 trail=[]
 // Recreate inactive tiles too, so the previous account cannot appear after logout.
 for(const id of [...Object.keys(views),...accountScreens17,'devices','edit','profile','confirm','goalweight','custom','current','home','studioDay','fuel','mealplan','progress','stats','overview','weight','steps','foodprogress']){
  const tile=document.querySelector('.tile[data-to="'+id+'"] .slot')
  if(tile)tile.innerHTML=phone(by[id])
 }
 if(current&&!initial)openView('planAccount',false)
 else repaint17(true)
 paint17()
}
window.addEventListener('online',()=>{if(session17){if(session17.issue)watch17(session17);else flush17(session17)}paint17(true)})
window.addEventListener('offline',()=>paint17(true))
window.addEventListener('pagehide',()=>{if(session17)flush17(session17)})
function guest17(){
 try{
  const raw=localStorage.getItem(guestKey)
  if(!raw)return null
  const guest=JSON.parse(raw),initial=JSON.parse(default17)
  if(guest.days.length||guest.journal.length||guest.logs.length||guest.saved.length>2||guest.history.length)return raw
  return ['cfg','calories','macros','activity','carry','profile'].some(k=>guest[k]&&JSON.stringify(guest[k])!==JSON.stringify(initial[k]))?raw:null
 }catch{return null}
}
function accountPage17(id){
 const signed=account17,s=session17,reset=id==='reset',signup=id==='signup'
 const heading=reset?'Reset password':signed?'Cloud sync':signup?'Create account':'Sign in'
 const page=(x,foot)=>shellR(id,headerR(heading)+D('Body',x+'<div class="authNote17" role="status">'+escape2(authNote17)+'</div>'),foot,'','plan15 account17')
 const act=(t,c,icon='arrow-right')=>actionR(t,'pt:auth:'+c,icon)
 const status='<span data-status17>'+status17()+'</span>'
 const banner=(t,x)=>D('Banner',label('MFIT ACCOUNT')+'<strong>'+t+'</strong>'+tiny(x))
 if(!cloud17)return page(note('Keep the Cloud folder beside MFIT.html to connect your account.'),act('My week','week'))
 if(signed&&!reset){
  const email=escape2(signed.email||'')
  if(!s)return page(banner('Verify your email',email)+note('Verify your address to protect your private diary. Open the email link, then return here to continue.')+B('Send verification email','auth:verify')+link('Sign out','auth:logout'),act('I verified my email','reload','check'))
  const warn=s.issue||(!navigator.onLine?'Edits on this device will sync when you reconnect.':s.pending.size?'Saving changes to your account…':s.ready?'Updates appear on your other signed-in devices automatically.':'Checking your saved plan…')
  return page(banner(status,email)+note(warn)+
   (s.issue?B('Retry sync','auth:retry'):'')+
   (s.ready&&s.empty&&!s.pending.size&&guest17()?D('Sheet',title('Bring your plan with you')+note('Move this browser’s guest plan, goals and diary to this empty account. Only import your own data.')+B('Import guest data','auth:import','pAI')):'')+
   title('On your account')+D('Sheet',row(mini('target'),'Goals & preferences','Training and nutrition','ai')+row(mini('calendar'),'Plans & swaps','Meals, workouts and saved edits','range:1')+row(mini('fork-knife'),'Nutrition diary','Logged meals and portions','diary:stay'))+
   link('Sign out','auth:logout'),act('My week','week','calendar'))
 }
 const field=(t,type,ac)=>'<label class="personal16">'+t+'<input type="'+type+'" autocomplete="'+ac+'" required data-auth17="'+type+'" '+(type==='password'?'minlength="6"':'autocapitalize="off"')+'></label>'
 return page((reset?note('Enter your account email to receive a password reset link.'):banner('Your plan, everywhere','Save your goals, workouts, meal swaps and nutrition diary to your MFIT account.'))+
  D('Sheet',field('Email address','email','email')+(reset?'':field('Password','password',signup?'new-password':'current-password')))+
  (reset?'':signup?link('Already have an account? Sign in','auth:toLogin'):D('Pair',link('Create account','auth:toSignup')+link('Forgot password?','auth:toReset')))+
  (reset?'':note('Use a private browser profile. This device keeps a local copy while you’re signed in.'))+
  link(reset?'Back to sign in':'Continue without syncing',reset?'auth:toLogin':'auth:week'),act(reset?'Send reset email':signup?'Create account':'Sign in',reset?'reset':signup?'signup':'login'))
}
async function accountAction17(cmd){
 if(authBusy17)return
 authNote17=''
 if(cmd.startsWith('to'))return openView(cmd.slice(2).toLowerCase())
 if(cmd==='week'){trail=[];return openView('planWeek',false)}
 const s=session17
 if(cmd==='retry'&&s)return watch17(s)
 if(cmd==='import'&&s?.ready&&s.empty&&!s.pending.size){
  const raw=guest17()
  if(!raw)return
  restore(raw,true);s.importing=raw;stage17(s,default17,lastSnapshot,true);refill();return flush17(s)
 }
 const message=t=>{authNote17=t;const el=inside('.authNote17');if(el)el.textContent=t}
 if(cmd==='logout'&&s?.pending.size&&!window.confirm('Changes are still queued. Sign out and resume syncing when you sign in again on this device?'))return
 const email=inside('[data-auth17=email]'),password=inside('[data-auth17=password]')
 if(email&&!email.reportValidity()||password&&!password.reportValidity())return
 authBusy17=true;message('Connecting…')
 try{
  const result=await cloud17.authenticate(cmd,email?.value.trim(),password?.value)
  if(cmd==='reload'){if(result.emailVerified)accountChanged17(result);else message('Your address is still unverified. Check your inbox.')}
  else if(cmd==='reset')message('If there is a matching account, check your inbox for a reset link.')
  else if(cmd==='verify')message('Verification sent. Check your inbox and spam folder.')
  else if(cmd==='logout'||cmd==='signup'||cmd==='login'){trail=[];openView('planAccount',false)}
 }catch(e){
  message(({'auth/network-request-failed':'Could not connect. Check your internet connection.','auth/too-many-requests':'Please wait a few minutes before trying again.','auth/email-already-in-use':'Try signing in or resetting your password.','auth/weak-password':'Choose a stronger password with at least six characters.'})[e.code]||'Could not complete this request. Check your details and try again.')
 }finally{authBusy17=false}
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches('[data-auth17]')){e.preventDefault();e.stopImmediatePropagation();inside('footer button')?.click()}
},true)
