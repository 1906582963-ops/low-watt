import {distance,roomAt} from './annex.js'
import {clear} from './navigation.js'

// Each sheet is pinned just off a wall, facing the room. Angles count quarter turns.
export const incidents=[
  [28.72,42.16,0,'Shift handover','At 03:17 all four lines tripped with six men in the lift.'],
  [23.84,38.48,-1,'Dynamo memo','Each turn of my crank got an answer from the stacks.'],
  [16.58,24.16,0,'Doorway rule','I held the beam steady until he backed through the door.'],
  [4.44,12.16,0,'Vault log','The clerk issued seven lamps to a crew of six.'],
  [16.55,11.84,2,'Breakroom note','I crouched in the dark and counted seven pairs of boots.'],
  [31.43,23.84,2,'Console tape','After the second switch he started waiting at the forks.'],
  [44.55,32.84,2,'Pump warning','Wind at the fork, then take the other aisle.'],
  [61.42,12.16,0,'Boiler log','In the red light I saw him buttoning my coat.'],
  [56.44,.16,0,'Blackout directive','On the fourth switch, keep the beam above 20% and run south.']
].map(([x,z,turn,title,text],i)=>({
  id:i+1,room:roomAt({x,z}).id,x,z,yaw:turn*Math.PI/2,title,text
}))

export function collectIncident(s){
  for(const page of incidents){
    if(s.room!==page.room || s.pages.has(page.id) || distance(s,page)>1.8)continue
    if(!clear(s,page,s.eye,1.64))continue
    s.pages.add(page.id)
    s.lastPage=page
    s.readUntil=s.time+5
    s.events.push('page')
  }
}
