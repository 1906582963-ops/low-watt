import {move} from './navigation.js'
import {emitNoise} from './lamp.js'

export function walk(s,input,dt){
  s.yaw+=input.turn*dt*2.1
  s.pitch=Math.max(-1.13,Math.min(1.13,s.pitch+input.tilt*1.35*dt))
  s.low=input.low
  s.eye+=((s.low?1.12:1.65)-s.eye)*dt*12
  const pace=(s.low?1.45:3.1)*(s.winding?.55:1)
  const stride=dt*pace/Math.max(1,Math.hypot(input.forward,input.right))
  const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
  const x=s.x,z=s.z
  move(s,(sin*input.forward+cos*input.right)*stride,(sin*input.right-cos*input.forward)*stride)
  const travelled=Math.hypot(s.x-x,s.z-z)
  s.gait+=travelled*3.5
  s.foot-=travelled
  if(s.foot<=0 && travelled>0){
    s.foot=.9
    emitNoise(s,'step',s.low?1:4)
    s.events.push('step')
  }
  s.hurt=Math.max(0,s.hurt-dt)
}
export function hit(s){
  if(s.hurt>0 || s.end) return
  s.hp--
  s.hurt=2.2
  s.safe=0
  s.events.push('hit')
  if(!s.hp){
    s.end='lost'
    s.winding=false
    s.events.push('lost')
  }
}
export function recover(s,dt){
  if(s.hp>=3 || s.recovered || s.end) return
  s.safe=s.enemy.sees || s.enemy.mode==='hunt'?0:s.safe+dt
  if(s.safe>=12){
    s.recovered=true
    s.hp++
    s.notice='Pulse steady   /   Integrity +1'
    s.until=s.time+2
    s.events.push('recover')
  }
}
