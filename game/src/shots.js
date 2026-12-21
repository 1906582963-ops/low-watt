import {newRun,focusPanel} from './objectives.js'
import {roomAt,bearing} from './annex.js'
import {playShift} from './escape.js'

// Fixed checkpoints for browser capture. Everything visible uses the normal camera and HUD.
export function checkpoint(number){
  if(number===3)return playShift()
  if(number===4)return playShift([1,2,3],undefined,true)
  const s=newRun()
  const setup=[
    [16.5,37,Math.PI/2+.035,-.065,106,58,[1],24.48,37.87],
    [45,22.20,0,-.077,189,16,[1,3],42.89,16]
  ][number-1]
  const [x,z,yaw,pitch,time,charge,ids,ex,ez]=setup
  Object.assign(s,{x,z,yaw,pitch,time,charge,fixed:new Set(ids),phase:1+Math.floor(ids.length/2)})
  s.room=roomAt(s).id
  Object.assign(s.enemy,{x:ex,z:ez,mode:'watch',stride:.42})
  s.enemy.yaw=bearing(s.enemy,s)
  if(number===2) Object.assign(s,{winding:true,windTime:1.2,crank:12,noise:1})
  s.focus=focusPanel(s)
  return s
}
