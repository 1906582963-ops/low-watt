import {newRun,simulate} from './objectives.js'
import {roomAt,bearing} from './annex.js'
import {playShift,fullShift} from './escape.js'

// Fixed checkpoints for browser capture. Everything visible uses the normal camera and HUD.
export function checkpoint(number){
  if(number===3)return playShift(fullShift)
  if(number===4)return playShift([1,2,3],undefined,true)
  const s=newRun()
  const setup={
    1:[16.5,37,Math.PI/2+.035,-.065,106,58,[1],[1,4],24.48,37.87],
    2:[45,22.20,0,-.077,189,15.65,[1,3],[1,2,4,7,8],42.89,16],
    5:[61.04,23.23,.19,-.11,278,22,[1,2,3,4],[1,2,3,4,7,8,9],62.68,20.91]
  }[number]
  const [x,z,yaw,pitch,time,charge,ids,pages,ex,ez]=setup
  Object.assign(s,{x,z,yaw,pitch,time,charge,fixed:new Set(ids),pages:new Set(pages),phase:1+Math.floor(ids.length/2)})
  s.room=roomAt(s).id
  Object.assign(s.enemy,{x:ex,z:ez,mode:'watch',stride:.42})
  s.enemy.yaw=bearing(s.enemy,s)
  if(number===2)Object.assign(s,{windTime:.9,crank:12})
  if(number===5){
    Object.assign(s,{hp:2,blackout:18})
    // The pursuit has just rounded the boiler. Keep tracking the last sighting.
    const last={x:60.15,z:22.11}
    Object.assign(s.enemy,{last,goal:last,mode:'hunt',seenAt:time-.4,alertUntil:time+4.6,wait:0})
  }
  simulate(s,{forward:0,right:0,turn:0,tilt:0,low:false,wind:number===2},1/60)
  s.events.length=0
  return s
}
