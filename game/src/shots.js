import {newRun,focusPanel} from './objectives.js'
import {roomAt,bearing} from './annex.js'
import {hit} from './survivor.js'

// Fixed checkpoints for browser capture. Everything visible uses the normal camera and HUD.
export function checkpoint(number){
  const s=newRun()
  const setup=[
    [16.5,37,Math.PI/2+.035,-.065,106,58,[1],24.48,37.78],
    [45,22.13,0,-.091,189,16,[1,3],42.89,16],
    [21.5,6,Math.PI/2+.017,.091,292,28,[1,2,3,4],26.65,6.49],
    [30,36.9,.09,-.039,258,32,[1,2,3],30.59,36.01]
  ][number-1]
  const [x,z,yaw,pitch,time,charge,ids,ex,ez]=setup
  Object.assign(s,{x,z,yaw,pitch,time,charge,fixed:new Set(ids),phase:1+Math.floor(ids.length/2)})
  s.room=roomAt(s).id
  Object.assign(s.enemy,{x:ex,z:ez,mode:'watch',stride:.42})
  s.enemy.yaw=bearing(s.enemy,s)
  if(number===2) Object.assign(s,{winding:true,windTime:1.2,crank:12,noise:1})
  if(number===3) Object.assign(s,{hp:2,low:true,eye:1.12,blackout:12})
  if(number===4){
    s.seen=new Set([1,2,3,4,5,6,8,9,11,12,13])
    s.hp=1
    hit(s)
  }
  s.focus=focusPanel(s)
  return s
}
