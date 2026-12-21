import * as T from 'three'
import {rooms,doors,panels,walls,props,roomAt,zone} from './annex.js'
import {surfaces,seeded,enamel,paint} from './surfaces.js'
import {incidents} from './incidents.js'

function pinSheets(scene){
  const paper=new T.PlaneGeometry(.43,.56)
  return incidents.map(page=>{
    const map=paint(192,256,c=>{
      c.fillStyle='#eddfbe'
      c.fillRect(0,0,192,256)
      c.fillStyle='#a4311e'
      c.fillRect(0,12,192,42)
      c.fillStyle='#fff4d7'
      c.textAlign='center'
      c.font='bold 30px monospace'
      c.fillText('INCIDENT',96,44)
      c.fillStyle='#302f26'
      c.font='bold 106px monospace'
      c.fillText(String(page.id).padStart(2,'0'),96,148)
      c.font='bold 20px monospace'
      c.fillText(page.title.toUpperCase(),96,176,166)
      for(let j=0;j<5;j++)c.fillRect(15,189+j*10,j===4?93:162,4)
      c.fillStyle='#82786c'
      c.fillRect(70,0,52,16)
    })
    const sheet=new T.Mesh(paper,new T.MeshStandardMaterial({
      map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.44,roughness:.94
    }))
    sheet.position.set(page.x,1.64,page.z)
    sheet.rotation.y=page.yaw
    sheet.rotateZ(.033*Math.sin(page.id*34))
    scene.add(sheet)
    return {page,sheet}
  })
}

// Bake static geometry by district and finish, with UVs measured in metres.
function foundry(scene,materials){
  const cube=new T.BoxGeometry(), drum=new T.CylinderGeometry(.5,.5,1,16)
  const flat=new T.PlaneGeometry(), ring=new T.TorusGeometry(.43,.05,6,20)
  const transform=new T.Matrix4(), normal=new T.Matrix3(), vec=new T.Vector3()
  const chunks=new Map()
  function add(geo,finish,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const m=materials[finish]||finish
    const key=m.id+'/'+Math.floor(x/16)+'/'+Math.floor(z/16)
    if(!chunks.has(key)) chunks.set(key,{m,p:[],n:[],uv:[],idx:[]})
    const b=chunks.get(key),offset=b.p.length/3
    transform.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    transform.scale(vec.set(w,h,d))
    transform.setPosition(x,y,z)
    normal.getNormalMatrix(transform)
    const {position,normal:n,uv}=geo.attributes
    for(let i=0;i<position.count;i++){
      vec.fromBufferAttribute(position,i).applyMatrix4(transform)
      b.p.push(vec.x,vec.y,vec.z)
      vec.fromBufferAttribute(n,i).applyNormalMatrix(normal)
      b.n.push(vec.x,vec.y,vec.z)
      const physical=m.map?.wrapS===T.RepeatWrapping && geo===cube
      const su=physical?(Math.abs(n.getX(i))?d:w)/3.6:1
      const sv=physical?(Math.abs(n.getY(i))?d:h)/3.6:1
      b.uv.push(uv.getX(i)*su,uv.getY(i)*sv)
    }
    for(const i of geo.index.array)b.idx.push(i+offset)
  }
  function bake(){
    const districts=[]
    for(const {m,p,n,uv,idx} of chunks.values()){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(idx)
      geo.computeBoundingBox()
      const mesh=new T.Mesh(geo,m)
      mesh.castShadow=m.isMeshStandardMaterial && ![materials.floor,materials.roof].includes(m)
      mesh.receiveShadow=!!m.isMeshStandardMaterial
      scene.add(mesh)
      districts.push(mesh)
    }
    chunks.clear()
    return districts
  }
  return {box:(...a)=>add(cube,...a),cyl:(...a)=>add(drum,...a),
    poster:(m,x,y,z,w,h,yaw=0,rx=0)=>add(flat,m,x,y,z,w,h,1,rx,yaw),
    ring:(...a)=>add(ring,...a),bake}
}

export function buildAnnex(scene){
  const m=surfaces(), rand=seeded(1978), pi=Math.PI
  const {box,cyl,poster,ring,bake}=foundry(scene,m)
  const pilots=[],levers=[],gates=[]
  const cores=new Map(rooms.map(r=>[r.id,new T.MeshBasicMaterial({color:zone(r.id).core,toneMapped:false})]))
  const bulb=(x,y,z,priority=0)=>{
    const id=roomAt({x,z}).id
    const lamp=new T.Mesh(new T.SphereGeometry(.066,10,7),cores.get(id))
    lamp.position.set(x,y,z)
    scene.add(lamp)
    pilots.push({x,y,z,lamp,priority,palette:zone(id)})
  }
  // Caged inspection lamps between the tanks and above the archive loading bay.
  for(const [x,z] of [[28.1,36.61],[32.3,28.3],[29,5.9],[42.3,20.2],[47.7,20.2],[59,19.2],[8,36.9],[42.1,40.5]]){
    cyl('rubber',x,2.84,z,.038,.72,.038)
    cyl('frame',x,2.52,z,.4,.095,.4)
    cyl('black',x,2.28,z,.23,.044,.23)
    for(let i=0;i<6;i++){
      const a=pi*i/3
      cyl('frame',x+.107*Math.sin(a),2.38,z+.107*Math.cos(a),.014,.23,.014)
    }
    bulb(x,2.39,z,3)
  }
  // Separate DC circuit for the caged red emergency lamps between boilers.
  for(const [x,z] of [[60.72,15.15],[59.1,20.36],[60.93,25.75],[59.18,31.15]]){
    cyl('frame',x,2.86,z,.036,.68,.036)
    cyl('black',x,2.58,z,.37,.09,.37)
    cyl('black',x,2.27,z,.21,.04,.21)
    for(let j=0;j<6;j++)cyl('frame',x+.1*Math.sin(j*pi/3),2.4,z+.1*Math.cos(j*pi/3),.012,.32,.012)
    bulb(x,2.41,z,4)
  }
  box('black',35.85,1.97,37,.08,1.37,5.4)
  for(let j=0;j<26;j++){
    const z=34.52+.197*j
    box(j%3?'dim':'paint',35.796,1.97,z,.025,1.19,.16)
  }
  for(const y of [1.48,1.81,2.14,2.47])box('frame',35.76,y,37,.055,.067,5.32)
  const notice=paint(192,256,c=>{
    c.fillStyle='#cbb68c'
    c.fillRect(0,0,192,256)
    c.fillStyle='#3f3023'
    c.font='bold 32px monospace'
    c.fillText('CAUTION',19,43)
    c.fillRect(18,53,156,6)
    c.font='bold 68px Georgia'
    c.fillText('B-4',28,126)
    for(let i=0;i<9;i++)c.fillRect(18,i*10+149,i%3?151:120,4)
  })
  const form=new T.MeshStandardMaterial({map:notice,roughness:.89})
  for(const [x,z,angle] of [[24.158,34.9,pi/2],[23.842,35.5,-pi/2],[31.7,42.158,0],[24.158,4.24,pi/2],[23.842,4.3,-pi/2],[28.3,24.158,0],[47.66,32.842,pi]]){
    poster(form,x,1.63,z,.48,.64,angle)
  }
  for(const r of rooms){
    const w=r.r-r.l,d=r.b-r.t
    box('floor',r.x,-.06,r.z,w,.12,d)
    box('roof',r.x,3.28,r.z,w,.16,d)
    const pipes=[3,4,8,11,12].includes(r.id)?5:2
    for(let i=0;i<pipes;i++){
      const x=r.x+(i-1.6)*.29, size=i%2?.12:.195
      cyl(i===2?'rust':'frame',x,2.95,r.z,size,d,size,pi/2)
      for(let z=r.t+1;z<r.b;z+=3){
        cyl('black',x,2.95,z,size+.062,.134,size+.062,pi/2)
        if(i===0) box('black',r.x,2.78,z,pipes*.4+.7,.067,.08)
      }
    }
    for(let x=r.l+2;x<r.r;x+=4.4){
      box('frame',x,3.07,r.z,.17,.21,d)
      box('black',x,2.99,r.z,.28,.052,d)
    }
    for(let i=0;i<16;i++){
      const a=rand()*pi*2,dist=rand()*2.6
      box(i%2?'bone':'linen',r.x+Math.sin(a)*dist,.009+i*.0004,r.z+Math.cos(a)*dist,.22,.004,.29,0,a)
    }
  }
  for(const {x,z,w,d,v} of walls){
    box('wall',x,1.6,z,w,3.2,d)
    function band(mat,y,h,extra){
      box(mat,x,y,z,w+(v?extra:0),h,d+(v?0:extra))
    }
    band('tile',.59,1.18,.018)
    band('black',.093,.18,.066)
    band('frame',1.19,.057,.055)
    band('rust',1.29,.045,.022)
    band('frame',2.87,.09,.064)
  }
  const signs=rooms.map(r=>enamel(r.name.toUpperCase(),String(r.id).padStart(2,'0'),false,zone(r.id)))
  for(const d of doors){
    const {x,z,vertical:v}=d
    function local(mat,u,y,f,w,h,depth){
      box(mat,x+(v?f:u),y,z+(v?u:f),v?depth:w,h,v?w:depth)
    }
    local('wall',0,2.7,0,1.6,1,.2)
    local('black',0,2.27,0,1.97,.16,.38)
    local('frame',0,2.35,0,2.06,.055,.4)
    local('black',0,.015,0,1.7,.03,.43)
    for(const i of [-1,1]){
      local('frame',i*.884,1.1,0,.17,2.2,.37)
      local('black',i*.97,1.1,0,.06,2.2,.31)
      if(d.a!==1)for(const y of [.25,.38,.51,1.89,2.02]) local('stripe',i*.882,y,0,.135,.063,.39)
      const side=roomAt({x:x+(v?i:0),z:z+(v?0:i)})
      const dest=d.a===side.id?d.b:d.a
      const rot=v?i*pi/2:i>0?0:pi
      poster(signs[dest-1],x+(v?i*.129:0),2.61,z+(v?0:i*.129),1.87,.468,rot)
      local('black',0,2.95,i*.23,.79,.16,.25)
      local('frame',0,2.874,i*.24,.58,.036,.19)
      bulb(x+(v?i*.42:0),2.85,z+(v?0:i*.42),dest===1?1:0)
      local('frame',i*.88,1.48,0,.055,.36,.386)
    }
  }
  for(const p of props){
    const {x,z,w,d,h,kind}=p
    poster('shade',x,.006,z,w*1.75+1,d*1.75+1,0,-pi/2)
    if(kind==='rack'){
      for(const i of [-1,1])for(const j of [-1,1]){
        box('frame',x+i*(w/2-.04),h/2,z+j*(d/2-.04),.074,h,.08)
        for(let k=0;k<6;k++)box('black',x+i*(w/2-.04),.22+k*.45,z+j*(d/2-.04),.028,.058,.088)
      }
      for(let level=0;level<6;level++){
        const y=.10+level*.5
        box('frame',x,y,z,w,.054,d)
        if(level===5) break
        for(let i=-w/2+.31;i<w/2-.1;i+=.485){
          if(rand()<.22) continue
          const height=.27+rand()*.135,offset=rand()*.15-.075
          box(['linen','manila','paint','bone'][Math.floor(rand()*4)],x+i,y+height/2+.03,z+offset,.45,height,.78)
          box('paint',x+i,y+height,z+offset,.46,.07,.79)
          box('bone',x+i,y+.174,z+offset,.241,.113,.797)
          box('black',x+i,y+.184,z+offset,.144,.023,.805)
          if(rand()<.22)box('bone',x+i,y+.091,z+offset,.203,.009,.94,.09,rand()*.19)
        }
      }
      continue
    }
    if(kind==='tank'){
      cyl('paint',x,h/2,z,w*.92,h,d*.92)
      for(const y of [.12,.4,1.5,2.67,2.88]) cyl('frame',x,y,z,w,.118,d)
      for(let i=0;i<12;i++){
        const a=pi*i/6
        cyl('rust',x+Math.sin(a)*w*.46,1.51,z+Math.cos(a)*w*.46,.086,2.71,.086)
      }
      for(const side of [-1,1]){
        const q=z+side*d*.49
        cyl('black',x,1.1,q,.44,.23,.44,pi/2)
        ring('rust',x,1.1,q+.15*side,.71,.71,.71)
        for(let a=0;a<3;a++)box('rust',x,1.1,q+.15*side,.6,.04,.04,0,0,a*pi/3)
        cyl('bone',x,2,q,.32,.1,.32,pi/2)
        box('black',x,2,q,.017,.22,.114,0,0,.7)
      }
      continue
    }
    if(kind==='file' || kind==='locker'){
      const v=d>w, count=Math.max(1,Math.round(Math.max(w,d)/.71))
      const size=Math.max(w,d)/count
      box('paint',x,h/2,z,w,h,d)
      for(let i=0;i<count;i++){
        const offset=(i+.5-count/2)*size
        const drawers=kind==='file'?4:1
        for(let j=0;j<drawers;j++){
          const y=(j+.5)*h/drawers
          function part(mat,u,vv,width,height,depth){
            box(mat,x+(v?0:offset+u),y+vv,z+(v?offset+u:0),v?w+depth:width,height,v?width:d+depth)
          }
          part('frame',0,0,size-.037,h/drawers-.039,.034)
          part('black',0,.08,.18,.065,.074)
          part('brass',0,.057,.128,.019,.087)
          if(drawers===1) for(let k=0;k<5;k++)part('black',0,.7+.05*k,size*.63,.017,.05)
        }
      }
      continue
    }
    if(kind==='pier'){
      box('wall',x,h/2,z,w,h,d)
      box('tile',x,.61,z,w+.03,1.22,d+.03)
      for(const y of [.15,1.2,2.88])box('frame',x,y,z,w+.09,.078,d+.09)
      for(const i of [-1,1]) box('stripe',x+i*(w/2-.08),.79,z,.09,.68,d+.05)
      continue
    }
    if(kind==='chair'){
      box('paint',x,.42,z,.15,.79,.78,.1,.25,-.29)
      box('black',x+.32,.14,z,.65,.132,.76,.04,.25,.24)
      cyl('frame',x-.25,.34,z,.08,.49,.08,0,0,1.21)
      for(let i=0;i<3;i++)box('frame',x-.51,.36,z,.064,.74,.066,i*1.05,0,-.24)
      continue
    }
    if(kind==='panel') continue
    for(const a of [-1,1]) for(const b of [-1,1])box('frame',x+a*(w/2-.06),.47,z+b*(d/2-.07),.077,.94,.077)
    box('paint',x,.92,z,w,.107,d)
    if(kind!=='table')box('frame',x,.51,z,w-.08,.79,d*.75)
    if(kind==='monitor')for(let j=-1;j<=1;j++){
      box('paint',x+j*.9,1.36,z,.83,.77,.75)
      box('glass',x+j*.9,1.38,z+.33,.7,.55,.15)
      box('dim',x+j*.9+.3,1.052,z+.39,.04,.02,.02)
    }
    if(kind==='desk'||kind==='table'){
      cyl('bone',x-.38,1.065,z,.14,.18,.14)
      for(let k=0;k<5;k++)box('bone',x+rand()*.51,.986+k*.005,z+rand()*.22,.21,.005,.3,0,rand())
    }
  }
  for(const p of panels){
    const {x,z,face:f,id}=p
    box('black',x,1.38,z-f*.11,.89,1.32,.32)
    box('rust',x,1.38,z+f*.055,.81,1.23,.052)
    box('frame',x,1.35,z+f*.08,.7,1.08,.06)
    box('rubber',x,1.31,z+f*.118,.51,.62,.044)
    for(const side of [-1,1]){
      cyl('brass',x+side*.17,2.62,z-f*.12,.053,1.18,.053)
      for(const y of [.91,1.79])box('brass',x+side*.31,y,z+f*.11,.032,.032,.04)
    }
    poster(enamel(id?'BREAKER 0'+id:'LIFT GATE','',true,zone(p.room)),x,1.86,z+f*.134,.72,.18,f>0?0:pi)
    const lever=new T.Group()
    lever.position.set(x,1.33,z+f*.13)
    const arm=new T.Mesh(new T.BoxGeometry(.12,.12,.32),m.brass)
    arm.position.z=.13*f
    const grip=new T.Mesh(new T.BoxGeometry(.44,.095,.088),m.stripe)
    grip.position.z=.29*f
    lever.add(arm,grip)
    scene.add(lever)
    const strip=new T.Mesh(new T.BoxGeometry(.58,.06,.04),m.glow)
    strip.position.set(x,.914,z+f*.136)
    scene.add(strip)
    levers.push({lever,strip,p,core:cores.get(p.room)})
    bulb(x,2.15,z+.42*f,2)
    if(id)poster(enamel('LINE  0'+id,'',true,zone(p.room)),x,2.48,z+.11*f,1.36,.34)
  }
  for(const side of [-1,1]){
    const jamb=30+side*2.27
    box('frame',jamb,1.57,51.3,.19,3.14,.27)
    box('black',jamb,1.57,51.45,.14,3.14,.067)
    box(cores.get(1),jamb,1.96,51.494,.064,1.33,.03)
    box('frame',30+side*1.45,3.055,50.25,.47,.24,2.45)
    box(cores.get(1),30+side*1.45,2.921,50.25,.31,.035,2.24)
    bulb(30+side*1.45,2.86,50.25,1)
    const gate=new T.Group()
    for(let n=0;n<15;n++){
      const rail=new T.Mesh(new T.BoxGeometry(.035,2.88,.045),m.frame)
      rail.position.set(n*.16*side,1.47,0)
      gate.add(rail)
    }
    for(const y of [.18,.96,2.74]){
      const bar=new T.Mesh(new T.BoxGeometry(2.3,.076,.074),m.frame)
      bar.position.set(1.12*side,y,0)
      gate.add(bar)
    }
    const edge=new T.Mesh(new T.BoxGeometry(.088,2.98,.12),m.frame)
    edge.position.set(0,1.5,.02)
    gate.add(edge)
    gate.position.set(2.26*side+30,0,51.3)
    gates.push(gate)
    scene.add(gate)
  }
  poster(enamel('FREIGHT  /  B-4','',false,zone(1)),30,2.78,53.86,3,.75,pi)
  for(let i=0;i<2;i++){
    const x=i?9:27,z=i?.17:42.17
    cyl('frame',x,2.27,z,.69,.08,.69,pi/2)
    cyl('bone',x,2.27,z+.035,.59,.052,.59,pi/2)
    box('black',x+.09,2.25,z+.067,.215,.027,.01)
    box('black',x-.033,2.14,z+.067,.022,.267,.01,0,0,-.25)
  }
  return {districts:bake(),m,pilots,levers,gates,sheets:pinSheets(scene)}
}
