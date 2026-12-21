import {rooms,doors,panels,distance,bearing,zone} from './annex.js'
import {incidents} from './incidents.js'

const byId=id=>document.getElementById(id)
const put=(id,value)=>{if(byId(id).textContent!==value) byId(id).textContent=value}
const pad=n=>String(n).padStart(2,'0')
const clock=s=>pad(Math.floor(s.time/60))+':'+pad(Math.floor(s.time%60))
const phase=s=>'PHASE '+['','I','II','III'][s.phase]
const pageCount=s=>'PAGES '+s.pages.size+'/'+incidents.length
let currentPalette
function setLighting(id){
  const palette=zone(id)
  if(currentPalette===palette)return
  currentPalette=palette
  const style=document.documentElement.style
  style.setProperty('--gold',palette.accent)
  style.setProperty('--core',palette.core)
  style.setProperty('--rule',palette.accent+'73')
}
function marks(id,max,value){
  const el=byId(id)
  while(el.children.length<max) el.append(document.createElement('i'))
  for(let i=0;i<max;i++) el.children[i].classList.toggle('live',value instanceof Set?value.has(i+1):value>i)
}
function plan(s){
  const c=byId('plan').getContext('2d')
  c.setTransform(13,0,0,13,0,0)
  c.clearRect(0,0,66,54)
  c.lineWidth=.21
  for(const r of rooms){
    c.fillStyle=s.room===r.id?'#675237':s.seen.has(r.id)?'#36332e':'#1e2022'
    c.fillRect(r.l,r.t,r.r-r.l,r.b-r.t)
    c.strokeStyle='#c2ae89'
    c.strokeRect(r.l,r.t,r.r-r.l,r.b-r.t)
  }
  c.fillStyle='#fbe7c8'
  for(const d of doors)c.fillRect(d.x-(d.vertical?.32:1),d.z-(d.vertical?1:.32),d.vertical?.64:2,d.vertical?2:.64)
  c.textAlign='center'
  c.letterSpacing='0px'
  c.font='bold 1.85px monospace'
  for(const p of panels){
    c.fillStyle=s.fixed.has(p.id)?'#948d80':'#ffc065'
    const offset=p.id===3?.68:p.id===1 || p.id===4?-.68:0
    c.fillText(p.id?s.fixed.has(p.id)?'OK':pad(p.id):'L',p.x+offset,p.z+p.face*1.14+.62,2.2)
  }
  for(const page of incidents){
    if(s.pages.has(page.id))continue
    const x=page.x+1.44*Math.sin(page.yaw),z=page.z+1.44*Math.cos(page.yaw)
    c.fillStyle='#9be6db'
    c.fillRect(x-.59,z-.76,1.18,1.52)
    c.fillStyle='#101111'
    for(const y of [-.33,0,.33])c.fillRect(x-.39,z+y,.78,.14)
  }
  c.translate(s.x,s.z)
  c.rotate(s.yaw)
  c.beginPath()
  c.moveTo(0,-1.52)
  c.lineTo(.92,.9)
  c.lineTo(0,.53)
  c.lineTo(-.92,.9)
  c.closePath()
  c.fillStyle='#fff6db'
  c.fill()
}
function threatCue(s){
  const e=s.enemy
  if(e.attack)return 'MOVE AWAY'
  if(e.warning)return 'RUSH IMMINENT'
  if(e.burst)return 'RUN'
  if(e.withdraw>0)return 'BACKING AWAY'
  if(s.phase===3)return s.lit?'SURGES BELOW 20% · KEEP LIT':'LAMP OFF · RUSH RISK'
  if(e.sees && distance(s,e)<5)return 'IN SIGHT · BACK AWAY'
  if(s.phase===1)return 'STEADY BEAM DRIVES IT BACK'
  if(s.time-(e.memory.at(-1)?.time??-20)<4)return 'HEARD THE CRANK'
  return 'REMEMBERS WHERE YOU WIND'
}
export function instruments(s,muted,map){
  setLighting(s.room)
  const e=s.enemy,n=s.fixed.size
  put('location','B-4   /   '+rooms[s.room-1].name.toUpperCase())
  marks('fuses',4,s.fixed)
  put('lines','BREAKERS '+n+'/4')
  put('pages',pageCount(s))
  put('objective',n===4?'LIFT POWERED · ESCAPE SOUTH TO R01':'RESTORE 4 BREAKERS · RIDE THE LIFT')
  put('phase',phase(s)+'  '+['','●○○','●●○','●●●'][s.phase])
  put('enemy',['','ARCHIVIST — OBSERVING','ARCHIVIST — LISTENING','BLACKOUT HUNT'][s.phase])
  byId('enemy').classList.toggle('blackout',s.phase===3)
  put('warning',threatCue(s))
  byId('warning').classList.toggle('urgent',!!(e.attack || e.warning || e.burst))
  put('watts',Math.ceil(s.charge-.000001)+'%')
  byId('hud').classList.toggle('winding',!!s.winding)
  put('action',s.winding?'CRANKING':s.lit?'LAMP ON':s.charge?'LAMP OFF':'EMPTY')
  byId('energy').style.width=s.charge+'%'
  byId('energy').style.background=s.charge<20?'#e76527':''
  put('noise',(s.noise>.44?'((( NOISE )))':s.low?'CROUCH   ···':s.noise?'NOISE   |··':'NOISE   ···')+(muted?'  / MUTE':''))
  marks('hearts',3,s.hp)
  put('watch',clock(s)+'   /   TAB MAP')
  const p=s.focus
  put('prompt',p?p.id?'[E] RESTORE BREAKER 0'+p.id:n===4?'[E] PULL LIFT GATE':'LIFT OFFLINE   /   '+(4-n)+' TO GO':'')
  const direction=Math.sin(bearing(s,e)-s.yaw)
  const hint=distance(e,s)<7 && e.hidden?(direction<-.35?'‹  FOOTSTEPS LEFT':direction>.35?'FOOTSTEPS RIGHT  ›':'FOOTSTEPS NEARBY'):''
  const nearby=s.phase===3 && s.time-e.seenAt<1
  put('guide',s.time<s.until?s.notice:!s.charge?'Hold R to wind the lamp':nearby?'':hint)
  byId('incident').hidden=s.time>=s.readUntil
  if(s.time<s.readUntil){
    put('heading','PAGE '+pad(s.lastPage.id)+'  /  '+s.lastPage.title.toUpperCase())
    put('entry',s.lastPage.text)
  }
  byId('edge').style.opacity=String(Math.max(0,(s.hurt-1.5)*.99,e.attack*1.2,e.warning*.75))
  byId('map').hidden=!map
  if(map) plan(s)
}
export function panel(mode,s,muted){
  setLighting(s.room)
  const ui=byId('panel')
  const game=mode==='play'||mode==='fall'
  byId('hud').hidden=mode!=='play'
  byId('edge').style.opacity=0
  ui.hidden=game
  if(game) return
  ui.className=''
  function button(action,text,primary=false){
    return '<button data-do="'+action+'" class="'+(primary?'primary':'')+'">'+text+'</button>'
  }
  const audio=button('mute',muted?'Audio off [M]':'Audio on [M]')
  const retry=button('start','Descend again [R]',true)
  const title=button('title','Title screen')
  const help=button('help','How to play')
  const journal=button('journal','Pages '+s.pages.size+'/9')
  const header='<div class="kicker">Municipal waterworks &nbsp; / &nbsp; Annex B-4</div>'
  let body=''
  if(mode==='journal'){
    const list=incidents.map(p=>s.pages.has(p.id)
      ?'<li><b>'+pad(p.id)+' · '+p.title+'</b> '+p.text+'</li>'
      :'<li class="missing">'+pad(p.id)+' · '+rooms[p.room-1].name+'</li>').join('')
    body='<div class="help journal">'+header+'<h2>INCIDENT PAGES</h2><ol>'+list+'</ol>'+button('back','Back [Esc]',true)+'</div>'
  }else if(mode==='help'){
    body='<div class="help">'+header+'<h2>FIELD NOTES</h2>'+
      '<dl><dt>WASD</dt><dd>Move. Look with the mouse, drag, or use arrow keys.</dd>'+
      '<dt>SHIFT</dt><dd>Crouch behind desks. Walk quietly past the stacks.</dd>'+
      '<dt>F / LMB</dt><dd>Switch the lamp. A steady beam drives it back early on.</dd>'+
      '<dt>R / RMB</dt><dd>Hold to wind. The Archivist follows the sound. Wind at a fork, then slip away.</dd>'+
      '<dt>TAB</dt><dd>Hold for the floor plan. Time keeps moving.</dd>'+
      '<dt>▤ PAGES</dt><dd>Walk close to a numbered sheet to collect it. Read it again from pause. All nine are optional.</dd>'+
      '<dt>E / SPACE</dt><dd>Face a panel and tap to restore power. Hold Q or E to turn.</dd>'+
      '<dt>ESC / M</dt><dd>Pause / mute. After the blackout, keep the lamp above 20%.</dd></dl>'+
      button('back','Back',true)+'</div>'
  }else if(mode==='title'){
    body=header+'<h1>LOW WATT</h1><div class="numbers">First-person 3D horror<br>14 rooms, 21 doorways, 4 breakers,<br>3 pursuit phases, 9 incident pages,</div>'+
      '<p>a hand-crank lamp that calls the Archivist</p>'+
      '<nav>'+button('start','Descend  [Enter]',true)+help+audio+'</nav>'+
      '<footer>Restore four breakers. Return to the freight lift.<br>WASD move &nbsp; · &nbsp; R wind &nbsp; · &nbsp; F lamp &nbsp; · &nbsp; E use &nbsp; · &nbsp; TAB map</footer>'
  }else if(mode==='pause'){
    body=header+'<h2>SHIFT PAUSED</h2><nav>'+button('resume','Resume [Esc]',true)+help+audio+'</nav><nav>'+journal+button('start','Restart [R]')+title+'</nav>'
  }else{
    const lost=s.end==='lost'
    ui.className=lost?'end defeat':'end escape'
    body='<div class="kicker">ANNEX B-4 &nbsp; / &nbsp; SHIFT REPORT</div><h2>'+(lost?'FILAMENT LOST':'ASCENT COMPLETE')+'</h2>'+
      '<p>'+(lost?'It filed your name with the others.':s.pages.size===incidents.length?'Six men rode up in the lift. I watched them go.':'The lift stopped. The clicking below did not.')+'</p>'+
      '<div class="ledger">BREAKERS '+s.fixed.size+'/4 · '+pageCount(s)+' · ROOMS '+s.seen.size+'/14 · INTEGRITY '+s.hp+'/3 · '+phase(s)+' · '+clock(s)+'</div>'+
      '<nav>'+retry+journal+title+'</nav>'
  }
  ui.innerHTML='<article>'+body+'</article>'
}
