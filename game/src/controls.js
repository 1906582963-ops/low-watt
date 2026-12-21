export function controls(canvas,mode,act,look){
  const keys=new Set()
  let drag=null,wind=false,use=false,toggle=false,eStart=null,locked=false
  const down=k=>Number(keys.has(k))
  function reset(){
    keys.clear()
    drag=eStart=null
    wind=use=toggle=false
  }
  const playing=()=>mode()==='play'
  function acquire(){
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
  document.addEventListener('pointerlockchange',()=>{
    const prev=locked
    locked=document.pointerLockElement===canvas
    if(locked && !playing()) document.exitPointerLock?.()
    if(!locked && prev && playing()) act('pause')
  })
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey) return
    const k=e.code
    if(playing() && ['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)) e.preventDefault()
    if(e.repeat) return
    if(k==='KeyM') return act('mute')
    if(k==='Escape'){
      if(playing())act('pause')
      else if(mode()==='pause')act('resume')
      else if(mode()==='help')act('back')
      return
    }
    if(!playing()){
      if(mode()==='title' && k==='Enter' && e.target.tagName!=='BUTTON')act('start')
      if(k==='KeyR' && ['pause','end'].includes(mode()))act('start')
      return
    }
    keys.add(k)
    if(k==='KeyF') toggle=true
    if(k==='Space') use=true
    if(k==='KeyE') eStart=performance.now()
  })
  document.addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(e.code==='KeyE' && eStart!==null){
      if(playing() && performance.now()-eStart<180) use=true
      eStart=null
    }
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('mousedown',e=>{
    if(!playing())return
    if(e.button===2) wind=true
    if(e.button===0) drag={dx:0,dy:0,travel:0,moved:false}
  })
  document.addEventListener('mousemove',e=>{
    if(!playing())return
    if(drag){
      drag.dx+=e.movementX
      drag.dy+=e.movementY
      drag.travel+=Math.hypot(e.movementX,e.movementY)
      if(drag.travel>5) drag.moved=true
    }
    if(locked || drag?.moved)look(e.movementX,e.movementY)
  })
  document.addEventListener('mouseup',e=>{
    if(e.button===2)wind=false
    if(e.button===0){
      if(playing() && drag && !drag.moved)toggle=true
      drag=null
    }
  })
  function blur(){
    reset()
    if(playing())act('pause')
  }
  window.addEventListener('blur',blur)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
  function read(){
    const state={
      forward:down('KeyW')-down('KeyS'),right:down('KeyD')-down('KeyA'),
      low:keys.has('ShiftLeft')||keys.has('ShiftRight'),
      turn:down('ArrowRight')-down('ArrowLeft')-down('KeyQ')+Number(eStart!==null && performance.now()-eStart>=180),
      tilt:down('ArrowUp')-down('ArrowDown'),wind:wind||keys.has('KeyR'),toggle,use
    }
    toggle=use=false
    return state
  }
  return {reset,acquire,read,map:()=>keys.has('Tab')}
}
