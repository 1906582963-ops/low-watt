import {bearing,distance,panels} from './annex.js'
import {route} from './navigation.js'
import {newRun,simulate} from './objectives.js'
import {incidents} from './incidents.js'

// Detour through the crew lockers into the south end of the pump gallery.
// The boiler and vault sheets lie on our way out of their breaker rooms.
export const fullShift=['P1',{x:37.16,z:46.43},'P7',2,3,4,'P9','P5','P3',1,'P6','P2',0]

// A deterministic input replay for the lift. Position, inventory, encounters and
// elapsed time belong exclusively to the same fixed-step simulation used in play.
export function playShift(order=[2,3,4,1,0],observe=()=>{},linger=false){
  const state=newRun()
  const dt=1/60
  const idle={forward:0,right:0,turn:0,tilt:0,low:false,wind:false,use:false}
  let frames=0
  function step(input){
    if(state.end) throw Error('Run already finished at '+state.time)
    if(++frames>60*300) throw Error('Route timed out')
    simulate(state,{...idle,...input},dt)
    observe(state,frames)
    state.events.length=0
  }
  function face(point){
    const delta=bearing(state,point)-state.yaw
    const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
    const turn=Math.sign(angle)
    const steps=Math.round(Math.abs(angle)/(2.1*dt))
    for(let i=0;i<steps;i++)step({turn})
  }
  function walkTo(target,id){
    const path=route(state,target)
    if(!path.length)throw Error('No route to '+id)
    for(const point of path){
      let attempts=0
      while(distance(state,point)>.079){
        if(++attempts>720)throw Error('Blocked on way to '+id)
        face(point)
        step({forward:1})
      }
    }
  }
  for(const id of order){
    if(typeof id==='string'){
      const page=incidents.find(p=>'P'+p.id===id)
      if(!page)throw Error('Unknown page '+id)
      if(!state.pages.has(page.id)){
        walkTo({x:page.x+Math.sin(page.yaw),z:page.z+Math.cos(page.yaw)},id)
        if(!state.pages.has(page.id))throw Error('Missed page '+id)
      }
      continue
    }
    if(typeof id==='object'){
      walkTo(id,'waypoint')
      continue
    }
    const panel=panels[id]
    walkTo({x:panel.x,z:panel.z+panel.face*1.62},id)
    face(panel)
    step({})
    if(state.focus?.id!==id)throw Error('Cannot operate panel '+id)
    step({use:true})
    if(id){
      if(!state.fixed.has(id))throw Error('Breaker did not latch')
      for(let i=0;i<120;i++)step({wind:true})
    }
  }
  if(linger){
    // Idle just past the boiler door. Let the ratchet draw the Listener in.
    walkTo({x:55,z:21.84},'boiler aisle')
    face({x:51,z:23.82})
    for(let i=0;i<7200 && !state.end;i++)step({wind:i%540<116})
  }
  return state
}
