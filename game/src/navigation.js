import {solids,roomAt,distance,doors} from './annex.js'

const bounds=solids.map(o=>({
  l:o.x-o.w/2,r:o.x+o.w/2,t:o.z-o.d/2,b:o.z+o.d/2,h:o.h,object:o
}))
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function resolve(body,r,push){
  for(const o of bounds){
    if(body.x<=o.l-r || body.x>=o.r+r || body.z<=o.t-r || body.z>=o.b+r) continue
    const x=body.x-clamp(body.x,o.l,o.r), z=body.z-clamp(body.z,o.t,o.b)
    const d=Math.hypot(x,z)
    if(d>=r) continue
    if(!push || !d) return false
    body.x+=x*(r/d-1)
    body.z+=z*(r/d-1)
  }
  return true
}
export function move(body,dx,dz,r=.29){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.13))
  for(let i=0;i<steps;i++){
    body.x+=dx/steps
    body.z+=dz/steps
    resolve(body,r,true)
  }
}
// Clip a 3D segment to each solid. Clearance > 0 tests a swept body instead.
export function clear(a,b,ay=1.6,by=1.6,margin=0,ignore=null){
  let dx=b.x-a.x,dz=b.z-a.z
  if(!dx) dx=1e-9
  if(!dz) dz=1e-9
  for(const o of bounds){
    if(o.object===ignore || Math.min(ay,by)>o.h) continue
    const x1=(o.l-margin-a.x)/dx, x2=(o.r+margin-a.x)/dx
    const z1=(o.t-margin-a.z)/dz, z2=(o.b+margin-a.z)/dz
    const near=Math.max(0,Math.min(x1,x2),Math.min(z1,z2))
    const far=Math.min(1,Math.max(x1,x2),Math.max(z1,z2))
    if(near<=far && ay+(by-ay)*(by>ay?near:far)<=o.h) return false
  }
  return true
}

const stride=133, count=stride*109, free=new Uint8Array(count)
const cell=i=>({x:i%stride/2,z:Math.floor(i/stride)/2})
const parent=new Int32Array(count), cost=new Float64Array(count)
for(let i=0;i<count;i++){
  const p=cell(i)
  free[i]=roomAt(p) && resolve(p,.34,false)?1:0
}
function closest(p){
  const c=Math.round(p.x*2)+Math.round(p.z*2)*stride
  if(free[c]) return c
  let best=-1, d=Infinity
  for(let z=-4;z<=4;z++) for(let x=-4;x<=4;x++){
    const i=c+x+z*stride
    if(!free[i]) continue
    const q=cell(i), s=distance(p,q)
    if(s<d && clear(p,q,0,0)){best=i; d=s}
  }
  return best
}
const traversable=(a,b)=>clear(a,b,0,0,.321)
export function route(from,to){
  if(traversable(from,to)) return [to]
  const start=closest(from), end=closest(to)
  if(start<0 || end<0) return []
  const open=[]
  function offer(id,score){
    let i=open.length
    while(i>0){
      const p=(i-1)>>1
      if(open[p].score<=score) break
      open[i]=open[p]
      i=p
    }
    open[i]={id,score}
  }
  function take(){
    const first=open[0].id, last=open.pop()
    if(open.length){
      let i=0
      while(2*i+1<open.length){
        let j=2*i+1
        if(j+1<open.length && open[j+1].score<open[j].score) j++
        if(last.score<=open[j].score) break
        open[i]=open[j]
        i=j
      }
      open[i]=last
    }
    return first
  }
  cost.fill(Infinity)
  cost[start]=0
  offer(start,0)
  while(open.length){
    const here=take()
    if(here===end){
      const path=[]
      for(let j=end;j!==start;j=parent[j]) path.push(cell(j))
      const result=[]
      let anchor=from
      for(let j=path.length-1;j>=0;){
        let k=j
        while(k>0 && traversable(anchor,path[k-1])) k--
        anchor=path[k]
        result.push(anchor)
        j=k-1
      }
      if(traversable(anchor,to)) result.push(to)
      return result
    }
    for(const next of [here-1,here+1,here-stride,here+stride]){
      const g=cost[here]+1
      if(!free[next] || g>=cost[next]) continue
      cost[next]=g
      parent[next]=here
      const h=Math.abs(next%stride-end%stride)+Math.abs(Math.floor(next/stride)-Math.floor(end/stride))
      offer(next,g+h)
    }
  }
  return []
}

export function heardThroughDoors(listener,source,range){
  if(distance(listener,source)>range) return false
  if(clear(listener,source)) return true
  const origin=roomAt(source), target=roomAt(listener)
  if(!origin || !target) return false
  const queue=[{id:origin.id,p:source,left:range}]
  while(queue.length){
    const {id,p,left}=queue.pop()
    if(id===target.id && distance(p,listener)+1<left) return true
    for(const d of doors){
      if(p===d || (d.a!==id && d.b!==id)) continue
      const remaining=left-distance(p,d)-1.4
      if(remaining>0) queue.push({id:d.a===id?d.b:d.a,p:d,left:remaining})
    }
  }
  return false
}
