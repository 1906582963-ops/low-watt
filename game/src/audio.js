import {bearing,distance} from './annex.js'
import {seeded} from './surfaces.js'

export function soundscape(){
  let ctx,master,bus,noise,muted=false,beat=0,drip=0
  const rand=seeded(3424)
  function unlock(){
    try{
      if(!ctx){
        ctx=new AudioContext()
        master=ctx.createGain()
        master.gain.value=muted?0:.58
        master.connect(ctx.destination)
        noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
        const samples=noise.getChannelData(0)
        for(let i=0;i<samples.length;i++)samples[i]=rand()*2-1
      }
      ctx.resume().catch(()=>{})
    }catch{muted=true}
  }
  function reset(){
    if(!ctx)return
    if(bus){
      bus.out.disconnect()
      for(const source of bus.sources)source.stop()
    }
    bus={out:ctx.createGain(),sources:new Set()}
    bus.out.connect(master)
    beat=0
    drip=2
  }
  function note(type,hz,end,vol,length,delay=0,pan=0,attack=.008){
    if(!ctx || !bus || muted || vol<=0)return
    const start=ctx.currentTime+delay, mix=ctx.createGain(), side=ctx.createStereoPanner()
    const source=type==='noise'?ctx.createBufferSource():ctx.createOscillator()
    if(type==='noise'){
      source.buffer=noise
      source.loop=true
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      filter.Q.value=1.3
      filter.frequency.value=hz
      source.connect(filter).connect(mix)
    }else{
      source.type=type
      source.frequency.setValueAtTime(hz,start)
      source.frequency.exponentialRampToValueAtTime(end,start+length)
      source.connect(mix)
    }
    side.pan.value=pan
    mix.connect(side).connect(bus.out)
    mix.gain.setValueAtTime(.00001,start)
    mix.gain.exponentialRampToValueAtTime(vol,start+attack)
    mix.gain.exponentialRampToValueAtTime(.00001,start+length)
    const sources=bus.sources
    sources.add(source)
    source.onended=()=>sources.delete(source)
    source.start(start)
    source.stop(start+length+.01)
  }
  function play(s){
    const e=s.enemy,d=distance(s,e)
    const pan=Math.sin(bearing(s,e)-s.yaw)*.88
    const level=Math.max(0,1-d/18)*(e.hidden?.52:1)
    if(!ctx || !bus || muted){s.events.length=0;return}
    if(s.time>=drip){
      note('sine',1300,695,.043,.28,0,rand()*2-1)
      note('noise',180,0,.068,5,0,0,1.8)
      drip=s.time+2+rand()*3
    }
    if(s.time>=beat){
      note('sine',52,51,.067,1.8,0,0,.41)
      if(d<9 || s.hp<3)for(const i of [0,1])note('sine',74,42,.165-i*.05,.33,i*.16)
      beat=s.time+(d<5?.5:.92)
    }
    for(const event of s.events){
      switch(event){
        case 'page':
          note('noise',3700,0,.066,.23,0,-.24,.047)
          note('noise',1670,0,.088,.24,.12,.1,.04)
          break
        case 'click':note('noise',2340,0,.23,.092);break
        case 'spark':note('noise',1700,0,.085,.045);break
        case 'ratchet':
          note('noise',2100+rand()*730,0,.18,.083,0,.3,.002)
          note('triangle',550,233,.075,.081,.023,.26)
          break
        case 'step':note('noise',246,0,s.low?.067:.186,.23);break
        case 'wet':
          note('sine',97,40,level*.34,.35,0,pan)
          note('noise',e.hidden?216:596,0,level*.29,.42,.054,pan)
          break
        case 'scrape':
          for(const h of [182,187])note('triangle',h,h*.9,.065,1.4,0,pan,.39)
          break
        case 'warning':
          note('sawtooth',75,210,.11,.58,0,pan,.19)
          note('noise',530,0,.31,.7,0,pan,.24)
          break
        case 'power':
          note('sine',111,48,.5,.58)
          note('triangle',1990,1630,.052,.37)
          note('sine',80,160,.17,1.32,.12,0,.43)
          break
        case 'recover':note('sine',310,465,.093,.74);break
        case 'hit':note('sine',130,36,.6,.55);note('sine',2110,2020,.032,1.55);break
        case 'lost':
          note('noise',1080,0,.48,.29,.48)
          note('triangle',92,46,.26,3.4,.28)
          break
        case 'won':
          note('noise',534,0,.29,1.53,0,0,.53)
          for(const hz of [146.83,220,329.63])note('sine',hz,hz,.14,4,.62,0,.4)
      }
    }
    s.events.length=0
  }
  function mute(){
    muted=!muted
    if(ctx)master.gain.setTargetAtTime(muted?0:.58,ctx.currentTime,.025)
  }
  return {unlock,reset,play,mute,muted:()=>muted,pause:()=>ctx?.suspend().catch(()=>{})}
}
