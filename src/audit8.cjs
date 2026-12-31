const {units,members,first,run}=require('../ui/model')
function level(n){
 if(n===5)return 'Perlu konfirmasi'
 if(n>5)return '1 · Fire Fighting'
 if(n===4)return '2 · Stabilizing'
 if(n===3)return '3 · Preventing'
 if(n===2)return '4 · Optimizing'
 return '5 · Excellence'
}
const fmt=x=>x.toLocaleString('id-ID',{maximumFractionDigits:2})
const med=xs=>{
 xs.sort((a,b)=>a-b)
 const i=Math.floor(xs.length/2)
 return xs.length%2?xs[i]:(xs[i-1]+xs[i])/2
}
function inspect(data,reval=false){
 const result={}
 const actual=r=>r[1]<=2025&&!/parsial|prognosa|proyeksi|rjpu|forecast|ytd/i.test(r[26])
 for(const unit of units){
  const mw=data.Parameter.find(a=>a[0]===unit)[2]
  const rows=data.Tahunan.filter(a=>a[0]===unit&&actual(a)).sort((a,b)=>a[1]-b[1])
  const items=[]
  for(const r of rows){
   const y=r[1],cf=r[3],ea=r[4],gross=r[5],net=r[6],note=r[26]||''
   const add=(line,field,text,check)=>items.push({unit,y,line,field,text,check,note,oh:r[2]})
   const ok=Number.isFinite
   const missing=[3,4,5,6,13].filter(k=>!ok(r[k]))
   if(missing.length)add('profit','Data kosong',missing.map(k=>data.Tahunan[0][k]).join(', ')+' belum terisi.','Cocokkan dengan laporan operasi dan biaya tahunan.')
   if(/kosong dihitung nol|tidak tersedia|tumpang tindih/i.test(note))
    add('costEAC','Catatan sumber','Ada data yang perlu ditelusuri pada catatan tahunan.','Verifikasi kelengkapan atau potensi pencatatan ganda pada sumber.')
   if([ea,cf].some(v=>ok(v)&&(v<0||v>100))||(ok(ea)&&ok(cf)&&cf>ea+.1)||(ea===0&&net>0))
    add('revEAC','EAF dan CF','EAF '+(ok(ea)?fmt(ea)+'%':'—')+', CF '+(ok(cf)?fmt(cf)+'%':'—')+', produksi neto '+(ok(net)?fmt(net)+' MWh':'—')+'.','Periksa jam tersedia, derating, dan basis kapasitas CF serta EAF.')
   if(ok(net)&&ok(gross)&&net>gross+.01)
    add('profit','Produksi','Neto '+fmt(net)+' MWh melebihi bruto '+fmt(gross)+' MWh.','Cek meter ekspor dan pemakaian sendiri.')
   const calc=net*100/(mw*(y%4===0?8784:8760))
   if(ok(net)&&ok(cf)&&Math.abs(calc-cf)>2)
    add('profit','CF dan produksi','CF tercatat '+fmt(cf)+'%, hasil dari MWh neto dan '+fmt(mw)+' MW sebesar '+fmt(calc)+'%.','Periksa perubahan kapasitas acuan atau periode operasi.')
   for(const [k,name,line] of [[13,'Pemeliharaan','costEAC'],[9,'CAPEX','costEAC'],[21,'Pendapatan A','revEAC'],[22,'Pendapatan B','revEAC'],[17,'Biaya gas','costEAC'],[18,'Biaya HSD','costEAC']]){
    if(!ok(r[k])||r[k]<=0)continue
    const ratio=k===17?7:k===18?8:null
    if(ratio&&!(r[ratio]>0))continue
    const val=a=>ratio?a[k]/a[ratio]:a[k]
    const peers=rows.filter(a=>a!==r&&Math.abs(a[1]-y)<=5&&a[k]>0&&(!ratio||a[ratio]>0))
    if(peers.length<3)continue
    const m=med(peers.map(val)),v=val(r),f=v/m
    if(k===9?f>=100:(f>=10||f<=.1)){
     const unitLabel=ratio?' Rp juta/'+(k===17?'MMBtu':'liter'):' Rp juta'
     const show=x=>ratio?x.toLocaleString('id-ID',{maximumSignificantDigits:5}):fmt(x)
     add(line,name+(ratio?' per volume':''),show(v)+unitLabel+' dibanding median '+show(m)+unitLabel+' ('+peers.length+' pembanding).',f>=500||f<=.002?'Cek perbedaan satuan rupiah, ribu dan juta serta posisi desimal.':k===9||k===13?'Periksa WO, overhaul, kapitalisasi dan alokasi biaya.':'Cocokkan tarif, volume dan metode alokasi tahun tersebut.')
    }
   }
  }
  const graph=run(data,unit,reval,true).rows.filter(r=>rows.some(a=>a[1]===r.y))
  for(let i=1;i<graph.length-1;i++){
   const a=graph[i-1],r=graph[i],b=graph[i+1]
   if(a.y+1!==r.y||r.y+1!==b.y)continue
   for(const line of ['revEAC','costEAC']){
    if(items.some(t=>t.y===r.y&&t.line===line))continue
    const lo=Math.min(a[line],b[line]),hi=Math.max(a[line],b[line])
    if(lo>0&&(r[line]>hi*1.5||r[line]<lo*.5)){
     const raw=rows.find(v=>v[1]===r.y)
     items.push({unit,y:r.y,line,field:line==='revEAC'?'Pendapatan ekuivalen':'Biaya ekuivalen',
      text:'Nilai tiga tahun berurutan '+[a,r,b].map(t=>t.y+' = '+fmt(t[line]/1000)).join(' · ')+' (Rp miliar/tahun).',
      check:'Periksa perubahan pendapatan, belanja besar dan tahun pembukuan.',note:raw[26],oh:raw[2]})
    }
   }
  }
  const unavailable=data.pending?.includes(unit)||!rows.length
  result[unit]={unit,items,years:rows.length,start:rows[0]?.[1],unavailable,estimated:rows.some(a=>/estimasi|alokasi/i.test(a[26]))}
 }
 for(const [unit,ids] of Object.entries(members)){
  const parts=ids.map(id=>result[id])
  result[unit]={unit,items:parts.flatMap(p=>p.items),years:parts.reduce((n,p)=>n+p.years,0),start:first(unit),unavailable:parts.some(p=>p.unavailable),estimated:parts.some(p=>p.estimated)}
 }
 for(const entry of Object.values(result)){
  entry.items.sort((a,b)=>b.y-a.y||a.unit.localeCompare(b.unit))
  entry.level=entry.unavailable?'Data belum lengkap':level(entry.items.length)
 }
 return result
}
module.exports={level,inspect}
