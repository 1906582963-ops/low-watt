import {projection} from './lighting.js'
import {controls} from './controls.js'
import {soundscape} from './audio.js'
import {panel,instruments} from './interface.js'
import {simulate,newRun} from './objectives.js'
import {checkpoint} from './shots.js'
import {move} from './navigation.js'

const canvas=document.getElementById('view')
const shot=new URLSearchParams(location.search).get('shot')
const still=/^[1-5]$/.test(shot||'')
const audio=soundscape()
let graphics
try{graphics=projection(canvas)}
catch(error){
  document.getElementById('panel').textContent='Renderer unavailable. Enable WebGL 2 and reload. '+error.message
  throw error
}
let s=checkpoint(still?Number(shot):1), mode='title', back='title'
let previous=0,accumulator=0,slow=0,frames=0
const dt=1/60
const keys=controls(canvas,()=>mode,act,(x,y)=>{
  if(still)return
  s.yaw+=x*.0024
  s.pitch=Math.max(-1.13,Math.min(1.13,s.pitch-y*.0023))
})
function change(next){
  keys.reset()
  mode=next
  previous=accumulator=0
  if(next!=='play' && document.pointerLockElement===canvas) document.exitPointerLock?.()
  panel(mode,s,audio.muted())
}
function act(action){
  if(still)return
  switch(action){
    case 'start':
    case 'resume':
      audio.unlock()
      if(action==='start'){
        audio.reset()
        s=newRun()
      }
      change('play')
      keys.acquire()
      break
    case 'help':
    case 'journal':back=mode;change(action);break
    case 'back':change(back);break
    case 'pause':audio.pause();change('pause');break
    case 'title':
      audio.reset()
      audio.pause()
      s=checkpoint(1)
      change('title')
      break
    case 'mute':
      audio.mute()
      panel(mode,s,audio.muted())
  }
}
document.getElementById('panel').addEventListener('click',e=>{
  const action=e.target.closest('button')?.dataset.do
  if(action) act(action)
})
function settle(dt){
  s.fall+=dt
  if(s.end==='lost' && s.fall<1.7){
    const e=s.enemy
    move(e,-Math.sin(e.yaw)*dt*1.36,Math.cos(e.yaw)*dt*1.36,.32)
    e.stride+=dt*2.7
  }
}
function frame(time){
  const elapsed=previous?(time-previous)/1000:0
  previous=time
  if(!still){
    if(mode==='play'){
      accumulator=Math.min(accumulator+Math.min(.1,elapsed),5*dt)
      while(accumulator>=dt){
        simulate(s,keys.read(),dt)
        accumulator-=dt
        if(s.end){change('fall');break}
      }
      audio.play(s)
    }else if(mode==='fall'){
      settle(Math.min(.1,elapsed))
      if(s.fall>=1.8)change('end')
    }else if(mode==='title'){
      s.time+=Math.min(.1,elapsed)
      s.yaw=Math.PI/2-.36+.051*Math.sin((s.time-106)*.27)
    }
    if(elapsed>.036 && elapsed<.4 && ['play','title'].includes(mode))slow++
    if(++frames%90===0){
      if(slow>55)graphics.reduce()
      slow=0
    }
  }
  if(mode==='play')instruments(s,audio.muted(),keys.map())
  graphics.render(s)
  if(!still) requestAnimationFrame(frame)
}
if(still){
  if(s.end)for(let i=0;i<108;i++)settle(dt)
  change(s.end?'end':'play')
  await document.fonts.ready
  requestAnimationFrame(t=>{
    frame(t)
    requestAnimationFrame(t=>{frame(t);document.documentElement.dataset.ready='yes'})
  })
}else{
  change('title')
  requestAnimationFrame(frame)
}
