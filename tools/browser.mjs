import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {route} from '../game/src/navigation.js'
import {distance,bearing,panels} from '../game/src/annex.js'

// No application hooks. The driver reads the position arrow drawn by the Tab
// map and uses only mouse movement and keyboard events on the normal start URL.
const {chromium}=createRequire(import.meta.url)('playwright-core')
const directory=fileURLToPath(new URL('../game/',import.meta.url))
const origin='http://127.0.0.1:8471'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  await page.route('**/*',async request=>{
    const url=new URL(request.request().url())
    const relative=url.pathname==='/'?'index.html':url.pathname.slice(1)
    const path=resolve(directory,relative)
    if(url.origin!==origin || url.search || !path.startsWith(resolve(directory)+sep)){
      errors.push(url.href)
      return request.abort()
    }
    await request.fulfill({path})
  })
  // Advance animation frames without tying the route to GPU speed.
  const epoch=new Date('2026-12-21T02:00:00Z')
  await page.clock.install({time:epoch})
  await page.clock.pauseAt(new Date(+epoch+2000))
  await page.goto(origin+'/')
  const key=page.keyboard
  const read=id=>page.locator('#'+id).innerText()
  const tick=async(count=1)=>{
    for(let n=0;n<count;n++)await page.clock.fastForward(86)
  }
  async function arrow(){
    return page.locator('#plan').evaluate(plan=>{
      const m=plan.getContext('2d').getTransform()
      return {x:m.e/13,z:m.f/13,yaw:Math.atan2(m.b,m.a)}
    })
  }
  async function pointAt(p,q){
    const delta=bearing(p,q)-p.yaw
    const x=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))/.0024)
    if(!x)return
    await page.locator('#view').evaluate((view,pixels)=>{
      const drag=document.pointerLockElement!==view
      if(drag)view.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}))
      view.dispatchEvent(new MouseEvent('mousemove',{movementX:pixels,bubbles:true}))
      if(drag)view.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}))
    },x)
  }
  await page.locator('button[data-do=start]').click()
  await tick(2)
  assert.equal(await read('pages'),'PAGES 0/9')
  await key.down('w')
  await tick(33)
  await key.up('w')
  assert.equal(await read('pages'),'PAGES 1/9')
  assert.match(await read('heading'),/SHIFT HANDOVER/)
  const handover=await read('entry')
  assert(handover.length>20)
  await key.press('Escape')
  await page.locator('button[data-do=journal]').click()
  assert((await read('panel')).includes(handover))
  await key.press('Escape')
  await page.locator('button[data-do=resume]').click()
  await tick(2)
  assert.equal(await read('pages'),'PAGES 1/9')
  await key.down('w')
  await tick(22)
  await key.up('w')
  await key.press('f')
  await key.down('r')
  for(let i=0;i<350 && !await page.locator('#panel.defeat').count();i++)await tick()
  await key.up('r')
  assert.equal(await page.locator('#panel h2').innerText(),'FILAMENT LOST')
  const defeat=await page.locator('.ledger').innerText()
  assert.match(defeat,/PAGES 1\/9.*INTEGRITY 0\/3/)
  await key.press('r')
  await tick(2)
  assert.equal(await read('pages'),'PAGES 0/9')
  console.log('PASS  Chrome FILAMENT LOST  '+defeat+'  |  journal and retry OK')
  assert.match(await read('lines'),/0\/4/)
  await key.down('Tab')
  await tick()
  const order=[2,3,4,1,0]
  for(const [index,id] of order.entries()){
    const target=panels[id]
    const waypoints=route(await arrow(),{x:target.x,z:target.z+1.62*target.face})
    assert(waypoints.length)
    await key.down('w')
    for(const q of waypoints){
      let budget=80
      for(;;){
        const p=await arrow(),d=distance(p,q)
        if(d<.155)break
        assert(--budget>0,'Stuck heading toward panel '+id)
        await pointAt(p,q)
        await tick(Math.max(1,Math.floor(d/(3.1*5/60))-1))
      }
    }
    await key.up('w')
    await pointAt(await arrow(),target)
    await key.up('Tab')
    await tick()
    const prompt=await read('prompt')
    assert(prompt.includes(id?'RESTORE BREAKER 0'+id:'PULL LIFT GATE'),prompt)
    await key.press(index%2?'e':'Space')
    await tick(2)
    if(id){
      const lines=await read('lines')
      assert(lines.includes((index+1)+'/4'),lines)
      await key.down('r')
      await key.down('Tab')
      await tick(16)
      await key.up('r')
    }
    console.log('Chrome  '+prompt)
  }
  await tick(25)
  assert.equal(await page.locator('#panel h2').innerText(),'ASCENT COMPLETE')
  const summary=await page.locator('.ledger').innerText()
  assert.match(summary,/BREAKERS 4\/4.*PAGES [1-9]\/9.*PHASE III/)
  await page.locator('button[data-do=journal]').click()
  assert((await read('panel')).includes(handover))
  await key.press('Escape')
  assert.equal(await page.locator('.ledger').innerText(),summary)
  await key.press('r')
  await tick(2)
  assert.match(await read('lines'),/0\/4/)
  assert.equal(await read('watts'),'72%')
  assert.equal(await read('pages'),'PAGES 0/9')
  assert.deepEqual(errors,[])
  console.log('PASS  Chrome ASCENT COMPLETE  '+summary+'  |  retry OK')
}finally{
  await browser.close()
}
