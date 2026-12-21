import * as T from 'three'
import {buildAnnex} from './scenery.js'
import {archivistRig,dynamoRig} from './figures.js'
import {paint,seeded} from './surfaces.js'
import {distance,rooms,zone} from './annex.js'

// Integrate scattering only up to the first opaque surface along each view ray.
function airborneLight(target){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    room:{value:target.texture},depth:{value:target.depthTexture},
    fov:{value:new T.Vector2()},power:{value:1},spread:{value:.42},
    offset:{value:new T.Vector3()},tint:{value:new T.Color()},clock:{value:0},
    haze:{value:Array.from({length:4},()=>new T.Vector4())},
    hazeTint:{value:Array.from({length:4},()=>new T.Vector3())}
  }
  const film=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D room,depth;
      uniform float power,spread,clock;
      uniform vec3 offset,tint;
      uniform vec4 haze[4];
      uniform vec3 hazeTint[4];
      uniform vec2 fov;
      varying vec2 st;
      float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      void main(){
        float z=texture2D(depth,st).x;
        float reach=min(17.,.045*42./(42.-z*(42.-.045)));
        vec2 ray=(st*2.-1.)*fov;
        float scatter=0.;
        float jitter=grain(gl_FragCoord.xy+floor(clock*12.));
        for(int i=0;i<16;i++){
          float t=(float(i)+jitter)/16.;
          float d=t*t*reach;
          vec2 fromLens=ray*d-offset.xy;
          float radius=.03+spread*max(0.,d+offset.z);
          float r=length(fromLens+offset.xy*d/7.)/radius;
          float nearLens=1.-smoothstep(.95,2.8,d);
          float fog=1.-smoothstep(.06+.16*nearLens,1.,r);
          float falloff=(1.+2.8*nearLens)/(.58+d*d*.21);
          scatter+=fog*fog*smoothstep(-offset.z,-offset.z+.18,d)*t*reach*falloff;
        }
        vec3 color=texture2D(room,st).rgb;
        color+=tint*power*scatter*.009;
        vec3 view=vec3(ray,-1.);
        for(int i=0;i<4;i++){
          vec3 center=haze[i].xyz;
          float along=clamp(dot(center,view)/dot(view,view),0.,reach);
          vec3 miss=center-view*along;
          float d2=dot(miss,miss);
          float glow=.066/(.056+d2)+.15*exp(-d2*.41);
          color+=hazeTint[i]*glow*haze[i].w*smoothstep(.3,2.,along);
        }
        vec2 edge=st-.5;
        color*=1.-.68*smoothstep(.11,.57,dot(edge,edge));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb=sqrt(gl_FragColor.rgb*gl_FragColor.rgb+vec3(.0017,.0021,.0031))+(jitter-.5)*.018;
      }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),film))
  return {uniforms,draw:renderer=>renderer.render(scene,camera)}
}

export function projection(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.21
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.autoClear=false
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(64,1,.045,42)
  scene.background=new T.Color(0x090b0f)
  scene.fog=new T.FogExp2(0x090b0f,.065)
  const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
  target.depthTexture=new T.DepthTexture(1,1)
  const {uniforms,draw}=airborneLight(target)
  const {districts,m,pilots,levers,gates,sheets}=buildAnnex(scene)
  // Uneven patches of old glazed tile break up reflected bulbs on the floor.
  m.floor.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
       vec2 wetUV=vMapUv*.573+vec2(.275,.25);
       float puddle=smoothstep(.22,.38,texture2D(map,wetUV).r);
       roughnessFactor=mix(.115,.68,puddle);
       diffuseColor.rgb*=.58+.42*puddle;`)
  }
  const rig=archivistRig(scene,m),dynamo=dynamoRig(m)
  const ambient=new T.HemisphereLight(0xe1e3fc,0xac9276,.385)
  const spot=new T.SpotLight(0xffb554,171,19,.44,.68,1.65)
  spot.castShadow=true
  spot.shadow.mapSize.set(1024,1024)
  spot.shadow.bias=-.00023
  spot.shadow.normalBias=.012
  spot.shadow.camera.near=.12
  scene.add(ambient,spot,spot.target,camera)
  const shaft=new T.PointLight(0x7ce0f4,0,8,1.6)
  shaft.position.set(30,2.71,52.32)
  const alarm=new T.PointLight(0xe94c32,0,8,1.5)
  const emergencyHaze=new T.Vector3(...zone(12).haze)
  const alarmFog=new T.Color(0x6e2519)
  const galleryFog=new T.Color(0x165236)
  scene.add(shaft,alarm)
  const pools=Array.from({length:4},()=>{
    const p=new T.PointLight(0xffa240,4,8,1.68)
    scene.add(p)
    return p
  })
  const dust=new T.BufferGeometry(),r=seeded(342)
  const dots=new Float32Array(160*3)
  for(let i=0;i<dots.length;i+=3){
    const d=r()*7+.9,a=r()*6.28,u=r()*.27*d
    dots[i]=u*Math.sin(a)
    dots[i+1]=u*Math.cos(a)
    dots[i+2]=-d
  }
  dust.setAttribute('position',new T.BufferAttribute(dots,3))
  const mote=paint(32,32,c=>{
    const g=c.createRadialGradient(16,16,0,16,16,15)
    g.addColorStop(0,'#ffffff')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle=g
    c.fillRect(0,0,32,32)
  })
  const motes=new T.Points(dust,new T.PointsMaterial({map:mote,color:0xffcd7d,size:.015,transparent:true,opacity:.27,depthWrite:false}))
  camera.add(motes)
  const lens=new T.Vector3(),axis=new T.Vector3()
  const gallery=rooms.find(r=>r.id===11)
  function setLens(angle){
    camera.fov=angle
    camera.updateProjectionMatrix()
    const tangent=Math.tan(angle*Math.PI/360)
    uniforms.fov.value.set(tangent*camera.aspect,tangent)
  }
  let factor=1
  function resize(scale=factor){
    factor=scale
    const width=Math.max(1,Math.round(innerWidth*factor)),height=Math.max(1,Math.round(innerHeight*factor))
    renderer.setSize(width,height,false)
    target.setSize(width,height)
    camera.aspect=width/height
    setLens(camera.fov)
  }
  resize(Math.min(1,1600/innerWidth))
  addEventListener('resize',()=>resize(Math.min(1,1600/innerWidth)))
  function render(s){
    const palette=zone(s.room)
    // Widen smoothly inside the gallery, leaving the doorways at the normal FOV.
    const depth=Math.min(s.x-gallery.l,gallery.r-s.x,s.z-gallery.t,gallery.b-s.z)
    const inGallery=T.MathUtils.smoothstep(depth,0,7)
    const angle=64+17*inGallery
    if(angle!==camera.fov)setLens(angle)
    const t=s.time+s.fall
    const drop=s.end==='lost'?Math.min(1,s.fall*1.5)**2:0
    const ascent=s.end==='won'?Math.min(1,s.fall*.67):0
    const shock=Math.max(0,s.hurt-1.8)*(1-drop)
    const bob=.018*Math.sin(s.gait*2)+.005*Math.sin(2*t)
    camera.position.set(s.x,T.MathUtils.lerp(s.eye+bob,.225,drop),s.z)
    camera.rotation.set(s.pitch*(1-drop)-.078*drop+shock*.08*Math.sin(44*t),
      -s.yaw+ascent*Math.PI,drop*.489+shock*.084*Math.sin(t*38)+.004*Math.cos(s.gait),'YXZ')
    if(ascent){
      const yaw=Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))
      camera.rotation.set(T.MathUtils.lerp(s.pitch,-.195,ascent),-yaw*(1-ascent),0,'YXZ')
      camera.position.set(T.MathUtils.lerp(s.x,30,ascent),1.62+ascent*.51,T.MathUtils.lerp(s.z,52.92,ascent))
    }
    shaft.intensity=(s.room===1?2:0)+ascent*21
    alarm.position.set(s.x+.58*Math.sin(s.yaw),1.48,s.z-.58*Math.cos(s.yaw))
    const emergency=s.phase===3 && palette===zone(12)?1-drop:0
    alarm.intensity=drop*27+emergency*11
    const power=s.lit?(.22+.78*Math.min(1,s.charge/58))*(s.charge<18?.83+.17*Math.sin(t*36):1):0
    const offset=uniforms.offset.value
    offset.set(.28-drop*.56,-.22+.19*drop+(s.winding?.062:0),-.51)
    lens.copy(offset).applyQuaternion(camera.quaternion).add(camera.position)
    lens.y=Math.max(.12,lens.y)
    spot.position.copy(lens)
    spot.target.position.set(2.14*drop,.17*drop,-7).applyQuaternion(camera.quaternion).add(camera.position)
    spot.angle=.30+.15*power
    spot.distance=11+9*power
    spot.intensity=power*(s.room===11?81:147)*(1-.76*drop)*(1-ascent)
    spot.color.setRGB(1,.26+.235*power,.075+.082*power)
    uniforms.tint.value.copy(spot.color)
    uniforms.clock.value=t
    uniforms.power.value=power*(1-ascent)
    uniforms.spread.value=Math.tan(spot.angle)*.5
    scene.background.setHex(palette.fog)
    scene.fog.color.copy(scene.background).lerp(galleryFog,inGallery).lerp(alarmFog,drop+emergency)
    ambient.color.setHex(palette.sky)
    ambient.groundColor.setHex(palette.light)
    ambient.intensity=(s.phase===3?.63:.82)+ascent*.85+drop*1.12
    scene.fog.density=s.phase===3?.083:.064
    motes.visible=s.lit && ascent<.5
    motes.rotation.z=t*.016
    motes.position.y=.045*Math.sin(t*.85)
    motes.material.opacity=.19*power
    for(const mesh of districts) mesh.visible=mesh.geometry.boundingBox.distanceToPoint(camera.position)<26
    for(const {page,sheet} of sheets)sheet.visible=!s.pages.has(page.id) && distance(page,s)<19
    for(const p of pilots){
      p.dist=distance(p,s)
      const grid=s.phase!==3 || s.blackout<.025*p.z
      p.active=p.priority===4?!grid:grid || p.priority===1 || p.priority===2
      p.lamp.visible=p.dist<23 && p.active
      p.rank=p.dist-(p.priority===2?3:p.priority===3?5:0)
    }
    pilots.sort((a,b)=>a.rank-b.rank)
    camera.updateMatrixWorld()
    let n=0
    for(const p of pilots){
      if(!p.lamp.visible || pools.slice(0,n).some(l=>distance(l.position,p)<1.2)) continue
      const l=pools[n],haze=uniforms.haze.value[n]
      // During the alarm the neighbouring inspection lights also switch to red.
      uniforms.hazeTint.value[n++].set(...p.palette.haze).lerp(emergencyHaze,drop)
      l.color.setHex(p.palette.light).lerp(alarm.color,drop)
      l.position.set(p.x,p.y-.19,p.z)
      l.intensity=(p.priority===4?23:p.priority===3?14:p.priority===2?8:6.7)*(.94+.06*Math.sin(15*t+p.x))
      if(p.palette===zone(11))l.intensity*=1.55
      if(p.palette===zone(1))l.intensity*=1.4+ascent
      if(p.palette===zone(12))l.intensity*=1.64
      const spill=p.palette===palette?1:1-.86*ascent
      l.intensity*=spill*(1+drop*.6)
      axis.copy(l.position).applyMatrix4(camera.matrixWorldInverse)
      const density=(p.priority===4?.74:p.priority===3?Math.min(.78,.036+p.dist*p.dist*.006):.061)*spill
      haze.set(axis.x,axis.y,axis.z,density*(p.palette===zone(1)?1+ascent*3:1))
      if(n===pools.length) break
    }
    while(n<pools.length){
      uniforms.haze.value[n].w=0
      pools[n++].intensity=0
    }
    for(const {p,lever,strip,core} of levers){
      const on=p.id?s.fixed.has(p.id):s.fixed.size===4
      lever.rotation.x=(on?-.72:.72)*p.face
      strip.material=on || Math.sin(t*4)>0?core:m.black
    }
    gates.forEach((g,i)=>g.position.x=30+(i?1:-1)*(2.26-2.26*ascent))
    rig(s)
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.clear()
    draw(renderer)
    if(!ascent)dynamo(renderer,s,camera.aspect,drop)
  }
  return {render,reduce:()=>{if(factor>.67)resize(Math.max(.66,factor*.82))}}
}
