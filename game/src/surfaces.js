import * as T from 'three'

export function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function weather(kind,seed){
  const rand=seeded(seed)
  const map=paint(512,512,(c,w,h)=>{
    c.fillStyle='#b8b1a5'
    c.fillRect(0,0,w,h)
    for(let i=0;i<630;i++){
      const x=rand()*w,y=rand()*h,r=4+rand()*57
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,rand()>.5?'#f2ead432':'#271c1180')
      g.addColorStop(1,'#59463300')
      c.fillStyle=g
      c.fillRect(x-r,y-r,r*2,r*2)
    }
    const floor=kind==='floor'
    if(floor || kind==='tile' || kind==='wall'){
      const width=floor?128:kind==='wall'?256:64
      const height=floor?128:kind==='wall'?256:32
      for(let y=0;y<h;y+=height) for(let x=-width;x<w;x+=width){
        const a=x+(kind==='tile' && y%64?32:0)
        c.fillStyle='rgba(37,29,21,'+rand()*.22+')'
        c.fillRect(a,y,width,height)
        c.fillStyle=kind==='wall'?'#251f1a55':'#261e17c4'
        c.fillRect(a,y,width,2)
        c.fillRect(a,y,2,height)
        c.fillStyle='#ffeedd66'
        c.fillRect(a+2,y+2,width-2,1)
        if(kind==='wall') for(const i of [16,240]) for(const j of [24,232]){
          c.fillStyle='#33291892'
          c.beginPath()
          c.arc(a+i,y+j,3,0,6.29)
          c.fill()
        }
      }
    }
    for(let i=0;i<520;i++){
      const x=rand()*w,y=rand()*h,length=rand()**3*(floor?80:240)
      c.fillStyle=rand()>.6?'#ede4ce33':'#3d24164a'
      c.fillRect(x,y,floor?length:rand()*4,floor?1:length)
    }
    const pixels=c.getImageData(0,0,w,h)
    for(let i=0;i<pixels.data.length;i+=4){
      const n=(rand()-.5)*(kind==='wall'?53:36)
      for(let j=0;j<3;j++) pixels.data[i+j]+=n
    }
    c.putImageData(pixels,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

export function surfaces(){
  const kit={}
  function finish(name,color,roughness=.82,metalness=.04,map=null){
    const m=new T.MeshStandardMaterial({color,roughness,metalness,map})
    if(map){
      m.bumpMap=map
      m.bumpScale=name==='floor'?.026:.016
    }
    kit[name]=m
    return m
  }
  const steel=weather('steel',388), paper=weather('paper',242)
  finish('wall',0xc1b9ab,.94,0,weather('wall',311))
  finish('tile',0x797876,.39,.16,weather('tile',55))
  finish('floor',0x797777,.32,.2,weather('floor',195))
  finish('roof',0x615f5b,.95,0,steel)
  finish('frame',0x787a7e,.48,.48,steel)
  finish('black',0x28292e,.48,.32)
  finish('rust',0x955735,.56,.42,steel)
  finish('paint',0x65594b,.56,.31,steel)
  finish('brass',0xc99a56,.36,.58)
  finish('stripe',0xf0a34a,.56,.15)
  finish('bone',0xe1cca6,.9,0,paper)
  finish('manila',0xc9a878,.94,0,paper)
  finish('linen',0xa08c74,.85,0,paper)
  finish('rubber',0x13151a,.65,.12)
  finish('glass',0x201f1c,.14,.35)
  kit.glow=new T.MeshBasicMaterial({color:0xffc56e,toneMapped:false})
  kit.dim=new T.MeshBasicMaterial({color:0xc47733,toneMapped:false})
  kit.shade=new T.MeshBasicMaterial({color:0x07080b,transparent:true,opacity:.62,depthWrite:false,
    map:paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,10,64,64,64)
      g.addColorStop(0,'#ffffff')
      g.addColorStop(1,'#ffffff00')
      c.fillStyle=g
      c.fillRect(0,0,128,128)
    })})
  return kit
}

export function enamel(text,number='',large=false,palette){
  const map=paint(512,128,(c,w,h)=>{
    c.fillStyle='#201f1a'
    c.fillRect(0,0,w,h)
    c.strokeStyle=palette?.accent||'#bc9054'
    c.lineWidth=4
    c.strokeRect(5,5,w-10,h-10)
    c.fillStyle=palette?.accent||'#dea755'
    if(number){
      c.fillRect(12,12,110,104)
      c.fillStyle='#211e1c'
      c.font='bold 78px Arial'
      c.textAlign='center'
      c.fillText(number,67,91,105)
    }
    c.textAlign='center'
    c.fillStyle=palette?.core||'#f7deae'
    c.font='bold '+(large?78:53)+'px Arial'
    c.fillText(text,number?317:256,86,number?350:466)
    const r=seeded(2129)
    for(let i=0;i<900;i++){
      c.fillStyle='#21170e59'
      c.fillRect(r()*512,r()*128,r()*4,r()*3)
    }
  })
  return new T.MeshBasicMaterial({map,color:palette?0xdcdcdc:0xe8c08c,toneMapped:false})
}
