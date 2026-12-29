function preferenceUI(train,eat){
 const select=(text,key,array,index)=>setting(text,'<select aria-label="'+text+'" data-pt="'+key+'">'+array.map((x,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+escape2(x)+'</option>').join('')+'</select>')
 const preference=(k,title,placeholder)=>'<label class="personal16">'+title+'<input type="text" maxlength="140" data-pt="'+k+'" placeholder="'+placeholder+'" value="'+escape2(cfg[k])+'"></label>'
 return (train?title('Training')+D('Sheet',select('Goal','focus',goals,cfg.focus)+select('Equipment','gear',kits,cfg.gear)+select('Experience','level',levels16,cfg.level)+preference('trainText','Exercise preferences','e.g. core, glutes and squats'))+
   (cfg.span?D('Days',dayName.map((x,i)=>B(x,'weekday:'+i,cfg.days.includes(i)?'pOn':'pFlat')).join('')):'')+
   setting('Start time',timeInput('time',cfg.time))+chips([15,20,30,45,60].map(n=>n+' min'),[15,20,30,45,60].indexOf(cfg.duration),'duration'):'')+
  (eat?title('Meals',link('Meal times','times'))+D('Sheet',select('Eating style','diet',diets,cfg.diet)+preference('foodText','Foods you enjoy','e.g. Indian curries, rice and lentils')+
   setting('Protein priority',B(cfg.highProtein?'On':'Off','protein',cfg.highProtein?'pOn':''))+
   setting('Daily targets',link(budgetA()+' kcal · '+state.macroGoals[0]+' g protein','targets'))+
   setting('Max prep',chips(['10 min','20 min','30 min'],cfg.prep/10-1,'prep'))+
   tiny('Exclude from suggestions')+D('Days',avoids.map((name,i)=>B(name,'avoid:'+i,cfg.avoid.includes(name.toLowerCase())?'pOn':'pFlat')).join(''))+
   note('Filters use recipe tags. Check ingredients and labels for allergens.')):'')+previewTip()
}
function additionalScreen(id,page,go){
 if(id==='planHistory'){
  const list=history16.map((item,i)=>{
   const t=({generate:'Generated plan',apply:'Swap or workout',saveMeal:'Meal edit',savetime:'Schedule edit',trade:'Day exchange'})[item.action]
   return D('Sheet',detail(t,fmt(item.changes[0].n)+' · '+item.changes.length+' dates · '+new Date(item.time).toLocaleString())+(!i?B('Undo latest change','undo'):'')) 
  }).join('')
  return page(note('Recent saved edits. Undo keeps your logged meals.')+(list||note('Your first saved change will appear here.')),go('My week','range:1'))
 }
 if(id==='planEntry'){
  const m=state.mealHistory[state.entry||0]
  if(!m?.planned)return page(note('No planned meal logged for this date.'),go('Nutrition diary','diary:stay'))
  return page(title(stamp(day))+D('Row',pic(m.planned)+detail(m.title,m.amount.label))+setting('Energy',m.energy+' kcal')+['Protein','Carbs','Fat'].map((l,i)=>setting(l,m.mac[i]+' g')).join('')+note('This record keeps the portion you logged, even if you swap the planned meal later.')+link('Remove from diary','unlog'),go('Nutrition diary','diary:stay'))
 }
}
