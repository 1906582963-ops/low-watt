import {doors,bearing,distance} from './annex.js'
import {move,route,heardThroughDoors,clear} from './navigation.js'
import {hit} from './survivor.js'

const patrol=[[29,38],[25,37],[18,37],[18,26],[9,28],[6,31],[9,37],[30,37],
  [30,28],[45,28],[45,21],[39,23],[40,6],[30,6],[30,26]]
const position=p=>({x:p.x,z:p.z})
export function makeArchivist(){
  return {x:24.52,z:37.72,yaw:Math.PI/2,mode:'watch',wait:5,
    step:0,stride:0,index:0,goal:null,path:[],replan:0,memory:[],
    sees:false,seenAt:-20,exposed:0,attack:0,withdraw:0,warning:0,
    burst:0,cooldown:0,stun:0,alertUntil:0,hidden:false}
}
function eavesdrop(e,s){
  for(const sound of s.sounds){
    if(!heardThroughDoors(e,sound,sound.range)) continue
    if(sound.kind==='wind'){
      const last=e.memory.at(-1)
      if(last && distance(last,sound)<2 && sound.time-last.time<2) e.memory.pop()
      e.memory.push(sound)
      if(e.memory.length>2) e.memory.shift()
    }
    if(e.sees || e.withdraw>0 || s.room===1) continue
    if(sound.kind==='step' && e.mode==='ambush') continue
    e.mode='listen'
    e.goal=position(sound)
    e.alertUntil=s.time+10
    if(s.phase===2 && sound.kind==='wind' && e.memory.length===2){
      const [a,b]=e.memory
      const heading=distance(a,b)>1?bearing(a,b):e.lastHeading??e.yaw
      const future={x:b.x+6*Math.sin(heading),z:b.z-6*Math.cos(heading)}
      const next=doors.reduce((d,c)=>distance(c,future)<distance(d,future)?c:d)
      if(distance(next,b)<10 && next.a!==1){
        const side=next.vertical?Math.sign(b.x-next.x):Math.sign(b.z-next.z)
        const offset=(side||1)*.68
        e.goal={x:next.x+(next.vertical?offset:.71),z:next.z+(next.vertical?.71:offset)}
        e.mode='ambush'
      }
    }
  }
}
function follow(e,target,speed,dt){
  e.replan-=dt
  if(e.replan<=0 || !e.path.length || distance(e.path.at(-1),target)>1){
    e.path=route(e,target)
    e.replan=.32
  }
  while(e.path.length && distance(e,e.path[0])<.07) e.path.shift()
  if(!e.path.length) return
  const point=e.path[0], step=Math.min(dt*speed,distance(e,point))
  e.yaw=bearing(e,point)
  const old=position(e)
  move(e,Math.sin(e.yaw)*step,-Math.cos(e.yaw)*step,.32)
  const moved=distance(e,old)
  e.stride+=moved*2.6
  e.step-=moved
  e.stun=moved<step*.25?e.stun+dt:0
  if(e.stun>.8){
    e.path=[]
    e.stun=0
    if(!e.sees) e.goal=null
  }
}
function backAway(e,s,dt){
  e.yaw=bearing(e,s)
  move(e,-Math.sin(e.yaw)*dt*1.8,Math.cos(e.yaw)*dt*1.8,.32)
  e.mode='recoil'
  e.goal=null
  e.attack=e.warning=e.burst=e.exposed=0
  e.withdraw-=dt
}
export function stalk(s,dt){
  const e=s.enemy,d=distance(e,s),aim=bearing(s,e)
  const open=d<20 && clear(e,s,1.92,s.eye)
  const lit=open && s.lit && d<9+s.charge*.085 &&
    Math.cos(aim-s.yaw)>.958 && Math.abs(Math.atan2(1.58-s.eye,d)-s.pitch)<.39
  const facing=Math.cos(e.yaw-bearing(e,s))>-.18
  const range=s.lit?14:s.low?3.6:7
  const visible=open && s.room!==1 && (lit || d<1.85 || d<range && facing)
  if(visible && !e.sees && s.time-e.seenAt>2) s.events.push('scrape')
  e.sees=visible
  e.hidden=!open
  e.cooldown=Math.max(0,e.cooldown-dt)
  eavesdrop(e,s)
  if(e.withdraw>0) return backAway(e,s,dt)
  if(visible){
    if(e.last && distance(s,e.last)>.01) e.lastHeading=bearing(e.last,s)
    e.seenAt=s.time
    e.last=position(s)
    e.goal=e.last
    e.mode='hunt'
    e.alertUntil=s.time+5
    e.wait=0
    e.yaw=bearing(e,s)
  }else{
    e.warning=e.burst=0
    if(e.mode==='hunt') e.mode='search'
  }
  e.exposed=lit?e.exposed+dt:0
  if(lit && s.phase<3 && e.exposed>(s.phase===1?1.2:2.4)){
    e.withdraw=1.75
    return backAway(e,s,dt)
  }
  if(visible && d<1.15 && s.hurt<=0){
    if(!e.attack) s.events.push('warning')
    e.attack+=dt
    if(e.attack>=.55){
      hit(s)
      e.withdraw=1.25
      e.attack=0
    }
    return
  }
  e.attack=0
  if(lit && s.phase===1 && e.exposed<.8) return
  if(visible && s.phase===3 && (!s.lit || s.charge<20) && !e.cooldown && d>2){
    if(!e.warning) s.events.push('warning')
    e.warning+=dt
    if(e.warning<.6) return
    e.warning=0
    e.burst=1.1
    e.cooldown=4
  }else e.warning=0
  e.burst=Math.max(0,e.burst-dt)
  if(!visible && e.mode!=='patrol' && s.time>e.alertUntil) e.goal=null
  if(e.goal && distance(e,e.goal)<.48 && !visible){
    e.wait=e.mode==='ambush'?3.8:e.mode==='patrol'?.55:1.8
    e.mode='watch'
    e.goal=null
  }
  if(!e.goal){
    if(e.wait>0 && e.z<45){
      e.wait-=dt
      e.yaw+=dt*.65
      return
    }
    const [x,z]=patrol[e.index++%patrol.length]
    e.goal={x,z}
    e.mode='patrol'
  }
  const pace=e.burst>0?6.8:visible?[0,2.23,2.95,3.32][s.phase]:
    e.mode==='patrol'?1.35+.22*s.phase:2.28+.23*s.phase
  follow(e,e.goal,pace,dt)
  if(e.step<=0){
    e.step=1.21
    if(d<18) s.events.push('wet')
  }
}
