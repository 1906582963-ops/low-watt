export function windLamp(s,input,dt){
  if(input.toggle){
    s.on=!s.on
    s.events.push('click')
  }
  s.noise=Math.max(0,s.noise-dt*2.5)
  if(!input.wind) s.slip=false
  if(s.charge>=100) s.slip=true
  s.winding=input.wind && !s.slip
  if(s.winding){
    s.windTime+=dt
    s.crank+=dt*10
    s.charge+=18*dt
    s.tick-=dt
    if(s.tick<=0){
      s.tick+=.11
      s.events.push('ratchet')
      emitNoise(s,'wind',9+9*Math.min(1,s.windTime/1.5))
    }
  }else{
    s.tick=0
    s.windTime=0
  }
  if(s.on) s.charge-=dt*(s.charge>50?2.4:s.charge>15?1.6:.8)
  s.charge=Math.max(0,Math.min(100,s.charge))
  s.lit=s.on && s.charge>0
  if(s.lit && s.charge<18 && Math.floor(s.time*1.7)!==Math.floor((s.time-dt)*1.7)) s.events.push('spark')
}
export function emitNoise(s,kind,range){
  s.sounds.push({kind,range,x:s.x,z:s.z,time:s.time})
  s.noise=Math.max(s.noise,range/18)
}
