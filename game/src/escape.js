import {bearing,distance,panels} from './annex.js'
import {route} from './navigation.js'
import {newRun,simulate} from './objectives.js'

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
    if(!path.length)throw Error('No route to panel '+id)
    for(const point of path){
      let attempts=0
      while(distance(state,point)>.079){
        if(++attempts>720)throw Error('Blocked on way to panel '+id)
        face(point)
        step({forward:1})
      }
    }
  }
  for(const id of order){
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
