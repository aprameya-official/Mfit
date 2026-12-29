const {chromium}=require('playwright-core'), assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1180,height:732},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,480))})
 p.setDefaultTimeout(5000)
 await p.goto('file://'+require('path').resolve('../../docs/atelier/'+(process.env.FILE||'MFIT')+'.html'),{timeout:90000})
 const open=id=>p.evaluate(id=>openView(id,false),id)
 const find=s=>p.locator('aside .phone '+s).first()
 const tap=cmd=>find('[data-to="'+cmd+'"]').click()
 const id=()=>p.evaluate(()=>current)
 const snap=async name=>{await p.waitForTimeout(200);await p.locator('aside .phone').screenshot({path:'/tmp/r18'+name+'.png'})}
 const all=await p.evaluate(()=>[...document.querySelectorAll('.tile .phone.focus18')].map(x=>x.dataset.id))
 for(const os of ['ios','android']){
  if(os==='android')await p.click('.toolsR [data-to="os:android"]')
  for(const dark of [false,true]){
   const issues=await p.evaluate(async dark=>{
    document.body.classList.toggle('night',dark)
    await document.fonts.ready
    return [...document.querySelectorAll('.tile .phone')].flatMap(el=>{
     const body=el.querySelector('.body'),id=el.dataset.id
     return body.scrollWidth>body.clientWidth+1?[[id,body.scrollWidth-body.clientWidth]]:[]
    })
   },dark)
   console.log(os,dark,'overflow',JSON.stringify(issues))
  }
  for(const screen of all)await open(screen)
  await open('exercises')
  await snap('train'+os)
  await find('.field input').fill('zzzznonmatching')
  await tap('clearMoves18')
  assert.equal(await find('.field input').inputValue(),'')
  await tap('planWeek');assert.equal(await id(),'planWeek')
  await open('progress');await snap('progress'+os)
  await tap('stats')
  await tap('segment:1')
  assert.equal(await p.locator('aside .chart button').count(),3)
  await tap('bucket18:0')
  await tap('segment:2')
  assert.equal(await p.locator('aside .chart button').count(),4)
  await open('journal')
  await find('.top18 .card .bt button').click()
  await open('reviewFood')
  await tap('rv:add')
  assert.equal(await id(),'addedFood');await tap('fuel');assert.equal(await id(),'fuel')
  await p.evaluate(()=>dispatch('back'));assert.equal(await id(),'home')
  await open('logTraining')
  await tap('rv:finish');assert.equal(await id(),'logDone')
  await tap('exercises');assert.equal(await id(),'exercises')
  await p.evaluate(()=>dispatch('back'));assert.equal(await id(),'home')
  await open('review')
  await tap('save');assert.equal(await id(),'success')
  await tap('home');assert.equal(await id(),'home')
  await open('logged')
  await tap('fuel');assert.equal(await id(),'fuel')
  await p.evaluate(()=>closeView())
 }
 console.log('Verified',all.length,'screens on both OSes and four exits',errors.length,'errors')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
