import {bearing,distance,panels,roomAt} from './annex.js'
import {clear} from './navigation.js'
import {makeArchivist,stalk} from './archivist.js'
import {walk,recover} from './survivor.js'
import {windLamp,emitNoise} from './lamp.js'
import {collectIncident} from './incidents.js'

export function newRun(){
  return {
    x:30,z:51.4,yaw:0,pitch:-.035,eye:1.65,gait:0,foot:.44,
    hp:3,hurt:0,safe:0,low:false,recovered:false,time:0,end:'',fall:0,
    charge:72,on:true,lit:true,winding:false,windTime:0,tick:0,crank:0,noise:0,
    room:1,seen:new Set([1]),fixed:new Set(),phase:1,blackout:0,
    pages:new Set(),lastPage:null,readUntil:0,
    enemy:makeArchivist(),sounds:[],events:[],focus:null,
    notice:'Restore four breakers   /   Hold TAB for floor plan',until:6
  }
}
export function focusPanel(s){
  return panels.find(p=>{
    if(s.fixed.has(p.id) || (s.z-p.z)*p.face<=.03) return false
    const handle={x:p.x,z:p.z+.19*p.face}
    const d=distance(s,handle)
    return d<=2.4 && Math.cos(s.yaw-bearing(s,p))>.74 &&
      Math.abs(Math.atan2(1.35-s.eye,Math.max(.65,d))-s.pitch)<.88 &&
      clear(s,handle,s.eye,1.35)
  })
}
function restore(s,p){
  s.fixed.add(p.id)
  s.phase=1+Math.floor(s.fixed.size/2)
  s.events.push('power')
  emitNoise(s,'switch',12)
  s.notice=['','Line 01 live','Line 02 live','Line 03 live','Line 04 live'][p.id]+'   /   '+(4-s.fixed.size)+' remaining'
  if(s.fixed.size===2) s.notice='It remembers where you wind the lamp.'
  if(s.fixed.size===4) s.notice='Blackout   /   Keep the beam on. Return south.'
  s.until=s.time+4
}
export function simulate(s,input,dt){
  if(s.end) return
  s.time+=dt
  s.sounds.length=0
  windLamp(s,input,dt)
  walk(s,input,dt)
  s.room=roomAt(s).id
  s.seen.add(s.room)
  collectIncident(s)
  const p=focusPanel(s)
  if(input.use && p){
    if(p.id) restore(s,p)
    else if(s.fixed.size<4){
      s.notice='Freight lift offline   /   '+(4-s.fixed.size)+' lines down'
      s.until=s.time+2
      s.events.push('click')
    }
  }
  s.focus=focusPanel(s)
  if(s.phase===3) s.blackout+=dt
  stalk(s,dt)
  recover(s,dt)
  if(!s.end && input.use && p?.id===0 && s.fixed.size===4){
    s.end='won'
    s.events.push('won')
    s.winding=false
  }
}
