import * as T from 'three'
import {paint} from './surfaces.js'
import {doors,distance,bearing} from './annex.js'

const pi=Math.PI
function part(parent,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}
function joint(parent,x,y,z){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function oval(parent,mat,x,y,z,w,h,d){
  const mesh=part(parent,new T.SphereGeometry(1,20,14),mat,x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}
function rod(parent,mat,a,b,r,t=r){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
  const mesh=part(parent,new T.CylinderGeometry(t,r,v.length(),12),mat,...p.lerp(q,.5).toArray())
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  return mesh
}

export function archivistRig(scene,m){
  const root=joint(scene,0,0,0)
  const coat=new T.MeshStandardMaterial({color:0x151416,roughness:.47,metalness:.27})
  const mask=new T.MeshStandardMaterial({color:0x090a0d,roughness:.32})
  const body=joint(root,0,.98,0)
  const collar=joint(body,0,.79,0)
  const hood=joint(collar,-.08,.21,.08)
  // Ripple the actual hem so the long silhouette and its shadow move together.
  const canvas=new T.CylinderGeometry(.19,.375,1.55,48,8)
  const v=canvas.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(x,z)
    const fold=1+(.09-.067*y)*Math.cos(11*a+y)
    v.setXYZ(i,x*fold,y+(y<-.72?.042*Math.sin(a*9):0),z*fold*.68)
  }
  canvas.computeVertexNormals()
  const skirt=part(root,canvas,coat,0,.91,-.024)
  oval(body,coat,0,.48,0,.225,.43,.17)
  oval(body,coat,0,.74,.016,.34,.16,.183).rotation.z=.13
  rod(collar,coat,[0,0,0],[-.14,.39,.1],.134,.083)
  oval(hood,mask,-.067,.202,.035,.166,.255,.18)
  oval(hood,coat,-.071,.196,-.015,.18,.272,.173)
  rod(hood,m.dim,[-.113,.195,.211],[-.003,.202,.206],.006)
  for(let i=0;i<6;i++)oval(body,m.brass,-.04,.08+i*.12,.165,.014,.014,.009)
  const arm=joint(body,-.265,.73,.025)
  oval(arm,coat,-.036,-.06,0,.137,.16,.154)
  rod(arm,coat,[-.04,0,0],[-.23,-.566,.023],.122,.086)
  rod(arm,coat,[-.23,-.566,.023],[-.24,-1.115,.17],.093,.053)
  rod(arm,m.brass,[-.24,-1.08,.157],[-.24,-1.115,.17],.064)
  oval(arm,mask,-.24,-1.19,.18,.07,.126,.046)
  for(let i=-1;i<=1;i++){
    const x=-.24+i*.05
    rod(arm,mask,[x,-1.22,.18],[x+i*.04,-1.41+Math.abs(i)*.038,.19],.021,.012)
    rod(arm,mask,[x+i*.04,-1.41+Math.abs(i)*.038,.19],[x+i*.034,-1.47+Math.abs(i)*.038,.245],.013,.003)
  }
  rod(body,coat,[.245,.74,0],[.26,.21,.02],.124,.09)
  rod(body,coat,[.26,.21,.02],[.045,.32,.21],.092,.054)
  const shadow=part(root,new T.PlaneGeometry(1.6,1.1),m.shade,0,.018,0)
  shadow.rotation.x=-pi/2
  shadow.castShadow=false
  return s=>{
    const e=s.enemy,t=s.time
    const duck=doors.some(d=>distance(e,d)<1.08)
    const lunge=e.attack/.55
    const lean=s.phase===3?.37:s.phase===2?.24:.13
    root.position.set(e.x,.015*Math.sin(e.stride*2),e.z)
    root.rotation.y=pi-e.yaw
    body.rotation.x=lean+.45*lunge+(duck?.24:0)
    body.rotation.z=.11+.035*Math.sin(t*1.6)
    body.position.y=.98-(duck?.16:0)
    // Keep the mask turned toward the chase for a beat as the feet round a corner.
    const glance=e.yaw-bearing(e,s)
    const follow=e.mode==='search'?1-T.MathUtils.smoothstep(t-e.seenAt,.42,1.1):0
    collar.rotation.y=follow*T.MathUtils.clamp(Math.atan2(Math.sin(glance),Math.cos(glance)),-1.05,1.05)
    hood.rotation.z=.38+.066*Math.cos(t*1.28)
    hood.rotation.x=-lean*.84
    arm.rotation.x=-lean-.16*Math.sin(e.stride)-lunge*1.6-(s.phase===3?.55:0)
    arm.rotation.z=-.05+.075*Math.sin(e.stride)
    skirt.rotation.z=Math.sin(e.stride)*.045
  }
}

export function dynamoRig(m){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.015,3)
  const lamp=joint(scene,0,0,0)
  const hot=new T.MeshBasicMaterial({color:0xffdb85,toneMapped:false})
  const chrome=new T.MeshStandardMaterial({color:0xac7941,metalness:.68,roughness:.32})
  function barrel(mat,z,r,depth,front=r){
    const shell=part(lamp,new T.CylinderGeometry(r,front,depth,48),mat,0,0,z)
    shell.rotation.x=pi/2
  }
  barrel(m.black,.09,.079,.34)
  barrel(m.rubber,.108,.083,.12)
  for(let i=0;i<8;i++)barrel(m.black,.056+i*.015,.085,.006)
  barrel(chrome,-.018,.082,.021)
  barrel(m.black,-.074,.084,.109,.135)
  barrel(chrome,-.133,.139,.038)
  barrel(hot,-.152,.138,.009)
  barrel(m.black,-.179,.139,.045)
  barrel(chrome,-.207,.145,.013)
  barrel(hot,-.219,.134,.011)
  for(let i=0;i<20;i++){
    const a=i*pi/10
    const x=.138*Math.sin(a),y=.138*Math.cos(a)
    rod(lamp,chrome,[x,y,-.21],[x,y,-.127],.0051)
    oval(lamp,m.brass,x*.925,y*.925,-.11,.006,.006,.006)
  }
  const dial=joint(lamp,0,.084,.013)
  dial.rotation.x=.81
  part(dial,new T.CylinderGeometry(.059,.052,.029,36),chrome,0,0,0)
  const gauge=paint(192,192,c=>{
    c.fillStyle='#e7cb88'
    c.fillRect(0,0,192,192)
    c.fillStyle='#2d2117'
    c.font='bold 38px Georgia'
    c.fillText('V',81,119)
    for(let n=0;n<=20;n++){
      c.save()
      c.translate(96,96)
      c.rotate((n-10)*.196)
      c.fillRect(-2,-88,4,n%5?14:29)
      c.restore()
    }
  })
  part(dial,new T.CircleGeometry(.05,40),new T.MeshBasicMaterial({map:gauge}),0,.015,0).rotation.x=-pi/2
  const pointer=joint(dial,0,.016,0)
  rod(pointer,m.rubber,[0,0,.011],[0,0,-.043],.003,.001)
  const crank=joint(lamp,.082,0,.095)
  rod(crank,chrome,[0,0,0],[.046,0,0],.027)
  rod(crank,m.brass,[.044,0,0],[.044,.127,.012],.017,.012)
  rod(crank,m.black,[.032,.127,.012],[.131,.127,.012],.022,.026)
  rod(crank,chrome,[.122,.127,.012],[.138,.127,.012],.027)
  scene.add(new T.HemisphereLight(0xffebcf,0x4c4541,1.14))
  const key=new T.DirectionalLight(0xffb453,4.6)
  key.position.set(-1,2,-1)
  scene.add(key)
  const fill=new T.DirectionalLight(0xfce0b8,1.18)
  fill.position.set(1,2,1)
  scene.add(fill)
  return (renderer,s,aspect,fall)=>{
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    pointer.rotation.y=(.5-s.charge/100)*3.9
    crank.rotation.x=s.crank+.46
    const lift=s.winding?.064:0
    const x=Math.min(.39,aspect*.213)
    lamp.position.set(x-fall*(x+.45),-.326+lift+.008*Math.sin(s.gait*2)-.032*fall,-.885+lift)
    lamp.rotation.set(.23+lift+fall*.31,.58-1.55*fall,-.12+fall*1.36+.04*Math.sin(s.gait))
    hot.color.setHex(s.lit?0xffca67:0x422916)
    key.intensity=s.lit?4.2:1.2
    renderer.clearDepth()
    renderer.render(scene,camera)
  }
}
