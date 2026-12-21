import assert from 'node:assert/strict'
import {playShift,fullShift} from '../game/src/escape.js'
import {rooms,doors,panels,distance} from '../game/src/annex.js'
import {focusPanel} from '../game/src/objectives.js'
import {incidents} from '../game/src/incidents.js'
import {clear} from '../game/src/navigation.js'

assert.equal(rooms.length,14)
assert.equal(doors.length,21)
assert.equal(panels.length,5)
assert.equal(incidents.length,9)
for(const key of ['id','room','title','text'])assert.equal(new Set(incidents.map(p=>p[key])).size,9)
assert(panels.slice(1).every(b=>incidents.some(p=>p.room===b.room)))
const locked=playShift([0])
assert.equal(locked.room,1)
assert.equal(locked.focus?.id,0)
assert.equal(locked.end,'')
assert.equal(locked.fixed.size,0)
assert.equal(locked.pages.size,0)
console.log('PASS  Freight lift locked before power')

function run(order,linger=false){
  const log=[],restored=[],phases=new Set(),pages=new Set()
  let hits=0,ticks=0,previous,clicks=0
  const result=playShift(order,(s,n)=>{
    ticks=n
    if(previous)assert(distance(previous,s)<=3.1/60+.00001,'Discontinuous movement')
    previous={x:s.x,z:s.z}
    phases.add(s.phase)
    if(s.events.includes('ratchet'))clicks++
    if(s.events.includes('hit'))hits++
    if(s.events.includes('page')){
      const page=s.lastPage
      assert(incidents.includes(page))
      assert(!pages.has(page.id),'Duplicate pickup')
      assert.equal(s.room,page.room)
      assert(distance(s,page)<=1.8 && clear(s,page,s.eye,1.64))
      assert(s.readUntil>s.time)
      pages.add(page.id)
      log.push('P'+page.id+'@'+n)
    }
    assert.equal(s.pages.size,pages.size)
    if(s.events.includes('power')){
      const id=[...s.fixed].at(-1)
      assert.equal(s.room,panels[id].room)
      assert(distance(s,panels[id])<2.4)
      assert(!restored.includes(id))
      restored.push(id)
      log.push('B'+id+'@'+n)
    }
    if(s.events.includes('won')){
      assert.equal(focusPanel(s)?.id,0)
      assert.equal(s.room,1)
      assert.equal(s.fixed.size,4)
      log.push('LIFT@'+n)
    }
  },linger)
  assert.deepEqual(restored,order.filter(id=>Number.isInteger(id) && id>0))
  assert.deepEqual(result.pages,pages)
  if(order===fullShift){
    assert.deepEqual(pages,new Set(incidents.map(p=>p.id)))
    assert.deepEqual(result.seen,new Set(rooms.map(r=>r.id)))
  }else assert(pages.size<9)
  assert.equal(ticks,Math.round(result.time*60))
  assert(clicks>0)
  if(linger){
    assert(hits>=3)
    assert.equal(result.hp,0)
    assert.equal(result.end,'lost')
    assert.equal(result.room,12)
  }else{
    assert.deepEqual([...phases],[1,2,3])
    assert(result.hp>0)
    assert.equal(result.end,'won')
    assert(log.at(-1).startsWith('LIFT@'))
  }
  console.log('PASS  '+(linger?'FILAMENT LOST':'ASCENT COMPLETE')+'   '+log.join('  ')+
    '   ticks='+ticks+' rooms='+result.seen.size+' pages='+pages.size+'/9 hp='+result.hp+' winding clicks='+clicks)
}
run([2,3,4,1,0])
run([3,4,2,1,0])
run(fullShift)
run([1,2,3],true)
if(process.argv.includes('--browser'))await import('./browser.mjs')
