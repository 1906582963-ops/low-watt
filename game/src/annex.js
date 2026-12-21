// One metre per unit, north is -Z. The same door cuts feed rendering and navigation.
export const rooms = [
  [1,'Freight Lift Lobby',24,48,36,54],
  [2,'Annex Reception',24,42,36,48],
  [3,'Central Corridor S',24,24,36,42],
  [4,'Records Stacks A',0,33,24,48],
  [5,'Catalogue Office',12,24,24,33],
  [6,'West Archive Vault',0,12,12,33],
  [7,'Staff Breakroom',0,0,24,12],
  [8,'North Junction',24,0,45,12],
  [9,'Monitoring Alcove',24,12,36,24],
  [10,'Microfilm Annex',12,12,24,24],
  [11,'Main Pump Gallery',36,12,54,33],
  [12,'Sub-Boiler Cellar',54,12,66,33],
  [13,'Crew Locker Room',36,33,66,48],
  [14,'Auxiliary Switchgear',45,0,66,12]
].map(([id,name,l,t,r,b]) => ({id,name,l,t,r,b,x:(l+r)/2,z:(t+b)/2}))

export const doors = [
  [1,2,30],[2,3,30],[2,13,45],[3,4,37],[3,9,30],[3,11,28],
  [4,5,18],[4,6,6],[5,6,28],[5,10,18],[6,7,6],[7,8,6],[7,10,18],
  [8,9,30],[8,11,40],[8,14,6],[11,12,22],[11,13,46],[11,14,50],
  [12,13,60],[12,14,60]
].map(([a,b,at])=>{
  const A=rooms[a-1], B=rooms[b-1], vertical=A.l===B.r || B.l===A.r
  return {a,b,at,vertical,x:vertical?Math.max(A.l,B.l):at,z:vertical?at:Math.max(A.t,B.t)}
})

export const roomAt = ({x,z}) => rooms.find(r=>x>=r.l && x<r.r && z>=r.t && z<r.b)
const archive={accent:'#E89A3C',core:'#FFE6B0',light:0xf09a3e,fog:0x090807,sky:0xe1e3fc,haze:[.96,.56,.16]}
const pump={accent:'#4BD694',core:'#B6FFE0',light:0x3fd48e,fog:0x060c0a,sky:0x73eab8,haze:[.18,.84,.52]}
const boiler={accent:'#E04A35',core:'#FFB09E',light:0xd9412e,fog:0x0d0607,sky:0xff756b,haze:[.90,.22,.14]}
const lift={accent:'#62C8EE',core:'#CCF4FF',light:0x4da8da,fog:0x060a10,sky:0x85ceff,haze:[.26,.72,.92]}
export function zone(id){
  if(id===1)return lift
  if(id===11 || id>=7 && id<=9)return pump
  return id>=12?boiler:archive
}
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing = (a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const walls = [], props = []
// Split room perimeters at every neighbouring corner. Shared spans get one wall.
const edges = new Set()
for(const r of rooms) for(const v of [true,false]){
  for(const fixed of v?[r.l,r.r]:[r.t,r.b]){
    const lo=v?r.t:r.l, hi=v?r.b:r.r
    const cuts = new Set([lo,hi])
    for(const n of rooms) for(const p of v?[n.t,n.b]:[n.l,n.r]){
      if(p>lo && p<hi) cuts.add(p)
    }
    const points=[...cuts].sort((a,b)=>a-b)
    const gaps=doors.filter(d=>d.vertical===v && (v?d.x:d.z)===fixed)
    for(let i=1;i<points.length;i++){
      let start=points[i-1], end=points[i]
      const key=[v,fixed,start].join('/')
      if(edges.has(key)) continue
      edges.add(key)
      function span(a,b){
        if(b-a<.001) return
        const mid=(a+b)/2
        walls.push({x:v?fixed:mid,z:v?mid:fixed,w:v?.2:b-a,d:v?b-a:.2,h:3.2,v})
      }
      for(const door of gaps.filter(g=>g.at+.8>start && g.at-.8<end).sort((a,b)=>a.at-b.at)){
        span(start,door.at-.8)
        start=door.at+.8
      }
      span(start,end)
    }
  }
}

// Panels face south. The lift switch faces north.
export const panels=[
  {id:0,room:1,x:30,z:53.56,face:-1},
  {id:1,room:6,x:3,z:12.46,face:1},
  {id:2,room:11,x:45,z:19.62,face:1},
  {id:3,room:12,x:63,z:12.46,face:1},
  {id:4,room:14,x:55,z:.46,face:1}
]
function place(kind,x,z,w,d,h){
  props.push({kind,x,z,w,d,h})
}
for(const p of panels) place('panel',p.x,p.z-.12*p.face,.88,.32,1.98)
place('pier',45,18.92,1.2,1,3.2)
place('cart',33.8,50,1.2,.7,1)
place('desk',27.4,45,3,1.2,1.23)
place('file',34.3,43,2,.8,1.85)
place('cart',32.4,32,1.4,.8,1.13)
place('pier',27,28,1,1,3.2)
place('pier',33,38,1,1,3.2)
for(const x of [3,9,14,20.8]){
  place('rack',x,34.6,4,.92,2.66)
  place('rack',x,39.4,4,.92,2.66)
  place('rack',x,44,4,.92,2.66)
}
place('chair',19.45,37.98,.82,.8,.75)
for(const x of [15.4,21.1]) place('desk',x,29.5,3.2,1.1,1.24)
place('file',14.3,25,3,.8,1.85)
for(const z of [17,22,26,30]){
  place('rack',2.9,z,4,.94,2.66)
  place('rack',9.3,z,3.6,.94,2.66)
}
place('locker',.6,14.2,.8,3,2.3)
place('table',13,5,4,1.6,1.13)
place('chair',15.8,5,.85,.85,.78)
place('chair',20.8,7.6,.85,.85,.78)
place('locker',22,1,3,.8,2.3)
place('pier',27.6,6.86,1.14,1.1,3.2)
place('file',27.6,8,1.2,1,1.85)
place('pier',36,5,1,1,3.2)
place('monitor',26.4,17,3.5,1.2,1.94)
place('file',34,21,2.6,.9,1.85)
place('monitor',14.6,14,3,1.2,1.94)
place('rack',21,20,4,.9,2.66)
place('desk',15,20,3,1,1.2)
for(const x of [40.8,49.2]) for(const z of [16,21,26]) place('tank',x,z,2.7,2.7,3)
for(const z of [17,23,29]){
  place('tank',57,z,3.1,3.1,3)
  place('tank',63,z,3.1,3.1,3)
}
place('cart',64.5,20,1.4,.8,1.1)
for(const x of [40,44,49,53,57,62]) for(const z of [37,43]) place('locker',x,z,.96,5.5,2.35)
place('table',64.5,44,1.3,3.1,1.12)
place('monitor',48,2,3.2,1.1,1.94)
place('file',52,8,4,.9,1.85)
place('file',62,3,4,.9,1.85)
export const solids = [...walls,...props]
