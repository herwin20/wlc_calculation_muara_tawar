const {run,members,is5}=require('../ui/model')
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const controls=[
 ['ab','Pendapatan A + B',-100,1000,'%'],
 ['ea','EAF',-100,100,'pp'],
 ['cf','CF neto',-100,100,'pp'],
 ['om','Pemeliharaan',-100,100,'%'],
 ['cap','CAPEX dasar',-100,100,'%']
]
const zero={ab:0,ea:0,cf:0,om:0,cap:0}
function model(data,unit,reval,plan=null){
 const units=members[unit]||[unit]
 const Parameter=data.Parameter.filter(p=>units.includes(p[0]))
 const base=new Map()
 for(const p of Parameter) for(const r of run(data,p[0],reval,true).rows)
   base.set(p[0]+r.y,[p,r])
 const source=data.Tahunan.filter(a=>units.includes(a[0]))
 return ({ab,ea,cf,om,cap},investment=plan)=>{
  const Tahunan=source.map(a=>{
   if(a[1]<2027)return a
   const [p,r]=base.get(a[0]+a[1]), b=a.slice()
   const plan=investment
   const allocated=plan&&plan.unit===a[0]&&+plan.amount>0
   const benefit=allocated&&r.y>=plan.start
   const improve=benefit?+plan.gain:0
   const e=clamp(clamp(r.eaf+ea,0,100)+improve,0,100), h=clamp(r.ncf+cf,0,e)
   if(ea||cf||improve){
    b[4]=e; b[3]=h
    if(h!==r.ncf){
     const hour=r.y%4?8760:8784
     b[6]=r.ncf>0?r.net*h/r.ncf:h*p[2]*hour/100
     b[5]=r.net>0?r.gross*b[6]/r.net:b[6]/(1-p[3]/100)
     const ratio=r.gross>0?b[5]/r.gross:0
     b[7]=r.gross>0?r.gas*ratio:b[5]*1000*p[4]
     b[8]=r.hsd*ratio
     b[17]=r.gross>0?r.gasCost*ratio:b[7]*p[6]/1e6
     b[18]=r.oilCost*ratio
     // Preserve the original difference between fuel reimbursement and cost.
     b[23]=r.c+(b[17]+b[18]-r.C)
     b[24]=r.net>0?r.dd*b[6]/r.net:p[10]*b[6]/1000
    }else for(const [i,k] of [[5,'gross'],[6,'net'],[7,'gas'],[8,'hsd']])b[i]=r[k]
   }
   if(ea||ab||improve){
    const f=12*(is5(a[0])||a[0].startsWith('ST')?p[2]/100:1)/1000
    b[21]=(r.eaf?r.a*e/r.eaf:p[8]*e*f)*(1+ab/100)
    b[22]=(r.eaf?r.b*e/r.eaf:p[9]*e*f)*(1+ab/100)
   }
   if(om||benefit)b[13]=r.maint*(1+om/100)*(benefit?1-plan.saving/100:1)
   if(cap)b[9]=r.capex*(1+cap/100)
   if(allocated&&r.y===plan.year)b[9]=r.capex*(1+cap/100)+plan.amount*1000
   return b
  })
  return run({Parameter,Tahunan},unit,reval,true).rows.filter(r=>r.y>=2027)
 }
}
// Search increments of 0.01, choosing the nearest feasible change from the current setting.
function solve(fn,current,min,max,target){
 const v=fn(current)
 if(v===target)return current
 const l=fn(min),h=fn(max)
 if(Math.abs(h-l)<1e-7)return current
 const edge=(target>v)===(h>l)?max:min
 let a=Math.round(current*100),b=edge*100
 if((fn(edge)-target)*(v-target)>0)return edge
 while(Math.abs(b-a)>1){
  const m=Math.round((a+b)/2)
  if((fn(m/100)-target)*(v-target)>0)a=m
  else b=m
 }
 return b/100
}
module.exports={model,solve,controls,zero}

// Bound changes in hundredths. Prefer zero billing uplift, then minimum
// peak fraction of operating limits. Trim redundant changes on plateaus.
function optimize(run,index,metric,limits){
 const score=p=>run(p)[index][metric]
 const baseline=score(zero)
 const ops=['ea','cf','om','cap']
 function at(t,ab=0){
  const p={...zero,ab}
  for(const k of ops)p[k]=Math.floor(limits[k]*100*t/10000+1e-8)*(k==='ea'||k==='cf'?1:-1)/100 || 0
  return p
 }
 function firstPassing(high,make,target){
  let low=0
  while(low<high){
   const m=Math.floor((low+high)/2)
   if(score(make(m))>=target)high=m
   else low=m+1
  }
  return make(low)
 }
 if(baseline>=0)return {p:zero,baseline,result:baseline}
 let p=at(10000)
 const operating=score(p)
 const maxAB=Math.round(limits.ab*100)
 if(operating<0&&maxAB){
  const candidate=at(10000,maxAB/100)
  if(score(candidate)>operating)p=score(candidate)>=0?
   firstPassing(maxAB,n=>at(10000,n/100),0):candidate
 }
 if(score(p)>=0)p=firstPassing(10000,n=>at(n,p.ab),0)
 const target=Math.min(score(p),0)
 for(const k of ['ab','cap','om','cf','ea']){
  if(!p[k])continue
  const sign=Math.sign(p[k])
  p=firstPassing(Math.round(Math.abs(p[k])*100),n=>({...p,[k]:sign*n/100}),target)
 }
 if(score(p)<baseline)p=zero
 const result=score(p)
 return {p,baseline,result,operating}
}
module.exports.optimize=optimize

// Historical reference for the 2027 projection in this workbook.
function historicalLimits(data,scope,reval,target,now=new Date().getFullYear()){
 const units=members[scope]||[scope]
 const bad=/parsial|prognosa|s\.?d\.?\s|proyeksi|rjpu|forecast|ytd|belum lengkap/i
 const records=data.Tahunan.filter(a=>units.includes(a[0]))
 const end=now>2026&&units.every(u=>records.some(a=>a[0]===u&&a[1]===2026&&!bad.test(a[26])&&/realisasi|aktual|final/i.test(a[26])))?2026:2025
 const keys=['ea','cf','om','cap','ab']
 const avg=xs=>xs.reduce((s,v)=>s+v,0)/xs.length
 const details=units.map(unit=>{
  const hist=records.filter(a=>a[0]===unit&&a[1]>=end-4&&a[1]<=end&&!bad.test(a[26])&&!/estimasi|alokasi/i.test(a[26])).sort((a,b)=>a[1]-b[1])
  const proj=run(data,unit,reval,true).rows.filter(a=>a.y>=2027&&a.y<=target)
  const pct=x=>Number.isFinite(x)&&x>=0&&x<=100
  function sample(a,k){
   const e=a[4],c=a[3]
   const conflict=pct(e)&&((pct(c)&&c>e+.01)||(e===0&&a[6]>0))
   if(k==='ea')return pct(e)&&!conflict?e:null
   if(k==='cf')return pct(c)&&!conflict?c:null
   if(k==='om')return a[13]>0?a[13]:null
   if(k==='cap')return a[9]>0?a[9]:null
   return pct(e)&&e>0&&!conflict&&Number.isFinite(a[21])&&Number.isFinite(a[22])&&a[21]+a[22]>0?(a[21]+a[22])/e:null
  }
  const stats={}
  for(const k of keys){
   const xs=hist.map(a=>[a[1],sample(a,k)]).filter(a=>Number.isFinite(a[1]))
   const values=xs.map(a=>a[1]).sort((a,b)=>a-b)
   const q=k==='ea'||k==='cf'?.75:k==='ab'?.5:.25
   const t=(values.length-1)*q,j=Math.floor(t)
   const ref=values.length>=3?values[j]+(t-j)*(values[Math.ceil(t)]-values[j]):null
   const series=proj.map(r=>({ea:r.eaf,cf:r.ncf,om:r.maint,cap:r.capex,ab:r.eaf>0?(r.a+r.b)/r.eaf:null})[k]).filter(v=>Number.isFinite(v)&&(k!=='cap'||v>0))
   const base=series.length?avg(series):0
   let room=0
   if(ref!==null&&series.length){
    if(k==='ea'||k==='cf')room=ref-base
    else if(base>0)room=(k==='ab'?ref/base-1:1-ref/base)*100
   }
   stats[k]={years:xs.map(v=>v[0]),ref,base,q,limit:Math.floor(clamp(room,0,100)*100+1e-7)/100}
  }
  return {unit,stats}
 })
 const limits=Object.fromEntries(keys.map(k=>[k,Math.min(...details.map(d=>d.stats[k].limit))]))
 return {start:end-4,end,limits,details}
}
module.exports.historicalLimits=historicalLimits

// All search coordinates are integer hundredths. Evaluate each candidate
// against the same no-investment simulation, including block-level tax.
function investmentThreshold(data,scope,reval,p,d,target,ea,om){
 if(target<d.year||target<d.start)return null
 const i=target-2027
 const base=model(data,scope,reval)(p)[i].netPV
 const evaluate=model(data,scope,reval)
 const E=Math.round(ea*100),M=Math.round(om*100)
 const cache=new Map()
 function point(e,m){
  const k=e+','+m
  if(!cache.has(k)){
   const gain=e/100,saving=m/100
   const delta=evaluate(p,{...d,gain,saving})[i].netPV-base
   cache.set(k,{gain,saving,delta,out:e>E||m>M})
  }
  return cache.get(k)
 }
 function search(max,fn){
  if(!(fn(max).delta>=0))return null
  let a=0,b=max
  while(a<b){
   const mid=Math.floor((a+b)/2)
   if(fn(mid).delta>=0)b=mid
   else a=mid+1
  }
  return fn(a)
 }
 // Minimum max(e/E,m/M) is attained at one of the two grids.
 const limit=point(E,M)
 let balanced=null
 if(limit.delta>=0){
  const scale=Math.max(1,E)*Math.max(1,M)
  const v=search(scale,t=>point(Math.floor(t*E/scale),Math.floor(t*M/scale)))
  const left=search(Math.round(v.gain*100),e=>point(e,Math.round(v.saving*100)))
  balanced=search(Math.round(v.saving*100),m=>point(Math.round(left.gain*100),m))
 }
 const given=Math.round(+d.gain*100)
 return {balanced,limit,choices:[
  ['Kombinasi seimbang',balanced],
  ['EAF sesuai input',search(10000,m=>point(given,m))],
  ['EAF di batas uji',search(10000,m=>point(E,m))],
  ['Penghematan di batas uji',search(10000,e=>point(e,M))],
  ['Hanya pemeliharaan',search(10000,m=>point(0,m))],
  ['Hanya EAF',search(10000,e=>point(e,0))]
 ]}
}
module.exports.investmentThreshold=investmentThreshold
