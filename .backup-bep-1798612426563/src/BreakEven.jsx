import {Timeline,Shift} from "./Insight"
import {useMemo,useRef,useState} from 'react'
import {model,solve,controls,zero,optimize,historicalLimits} from './bep.cjs'
import {money,fmt} from './Shared'
import {events} from './analysis.cjs'
import './bep.css'

const signed=v=>(v>0?'+':'')+fmt(v)
const read=(r,k)=>({ab:r.a+r.b,ea:r.eaf,cf:r.ncf,om:r.maint,cap:r.capex})[k]

const bounds=[['ea','EAF','pp',100],['cf','CF neto','pp',100],['om','Hemat pemeliharaan','%',100],['cap','Hemat CAPEX','%',100],['ab','Tambahan A + B','%',100]]
function History({history,target}){
 return <details className="hist3"><summary>Lihat dasar perhitungan per unit</summary>
 <small>Data tahunan {history.start}–{history.end} dibandingkan dengan rata-rata proyeksi dasar 2027–{target}. EAF dan CF memakai persentil 75 dikurangi proyeksi (poin persentase). Penghematan memakai selisih relatif dari proyeksi ke persentil 25 biaya. CAPEX hanya memakai tahun dengan belanja positif. Tambahan A + B memakai median pendapatan per poin EAF agar kenaikan EAF tidak dihitung dua kali.</small>
 <small>Baris bertanda parsial, prognosa, proyeksi, estimasi atau alokasi dikecualikan. Biaya kosong atau nol tidak menjadi acuan penghematan. Minimal 3 tahun valid per parameter. Batas nol jika sampel kurang, tidak ada ruang perbaikan atau biaya dasar nol. Acuan historis perlu dicek terhadap kontrak, jadwal OH dan kebutuhan pemeliharaan.</small>
 {history.details.length>1&&<small>Untuk blok, batas bersama mengikuti batas terkecil dari seluruh anggota pada setiap parameter.</small>}
 {history.details.map(({unit,stats})=><div key={unit}><b>{unit}</b>
 <div className="histRows">{bounds.map(([k,name,u])=>{
  const x=stats[k],unitLabel=u==='pp'?'%':k==='ab'?' M/pp':' M'
  const display=v=>v==null?'—':(u==='pp'?fmt(v):money(v))+unitLabel
  return <div key={k}><b>{name} · {fmt(x.limit)} {u}</b>
  <small>{x.years.length}/5 tahun valid · {x.years.join(', ')||'Tidak tersedia'}</small>
  <small>P{x.q*100} {display(x.ref)} · Dasar {display(x.base)}{x.ref==null?' · Sampel kurang':''}</small></div>
 })}</div></div>)}
 </details>
}
function Optimizer({run,i,metric,set,p,base,data,mode,unit}){
 const history=useMemo(()=>historicalLimits(data,unit,mode==='Skema 2',base[i].y),[data,unit,mode,i])
 const [manual,update]=useState({})
 const limits=useMemo(()=>({...history.limits,...manual}),[history,manual])
 const valid=bounds.every(([k,,,max])=>limits[k]!==''&&+limits[k]>=0&&+limits[k]<=max&&Number.isInteger(Math.round(+limits[k]*1e6)/10000))
 const result=useMemo(()=>valid?optimize(run,i,metric,limits):null,[run,i,metric,limits,valid])
 const noCap=base.slice(0,i+1).every(a=>!a.capex)
 const done=result&&bounds.every(([k])=>p[k]===result.p[k])
 const annual=metric==='profit'?' per tahun':''
 const title=metric==='profit'?'Laba ekuivalen':'NPV kumulatif'
 return <div className="autoB">
  <div className="be-head"><strong>Cari kombinasi BEP · {base[i].y}</strong>
   <button onClick={()=>update({})}>Kembali ke histori</button></div>
  <small>V3 · Histori {history.start}–{history.end} · {unit} · {Object.keys(manual).length?Object.keys(manual).length+' batas manual':'Otomatis'}. Edit batas untuk mengganti saran atau isi 0 untuk mengunci. Pilih Terapkan untuk memperbarui grafik.</small>
  <History history={history} target={base[i].y}/>
  <div className="autoLimits">{bounds.map(([k,t,u,max])=><label key={k}>{t} ({u})
   <input type="number" min="0" max={max} step=".01" value={limits[k]} onChange={e=>update({...manual,[k]:e.target.value})}/>
   <small>{k in manual?'Manual · ':''}Histori {fmt(history.limits[k])} {u}</small></label>)}</div>
  {!valid?<p role="alert">Isi semua batas antara 0 dan 100 dengan maksimal dua angka desimal.</p>:
  <div aria-live="polite">
   <div className="be-head"><b style={{color:result.result<0?'var(--negative)':'var(--positive)'}}>{result.baseline>=0?'Dasar sudah mencapai target':result.result<0?'Belum BEP dalam batas uji':'Kombinasi mencapai BEP'}</b>
   <button className="primary" disabled={done} onClick={()=>set(result.p)}>{done?'Kombinasi tampil di grafik':'Terapkan kombinasi ke grafik'}</button></div>
   <div>{title} dari Rp{money(result.baseline)} menjadi <b>Rp{money(result.result)} miliar{annual}</b> · Perbaikan Rp{money(result.result-result.baseline)} miliar{annual}</div>
   <div className="autoValues">{bounds.map(([k,t,u])=><span key={k}>{t.replace('Hemat p','P').replace('Hemat ','')} <b>{signed(result.p[k])} {u}</b></span>)}</div>
   {limits.ab>0&&result.operating!=null&&<small>Tanpa tambahan A + B, hasil pada batas operasi Rp{money(result.operating)} miliar{annual}.</small>}
  </div>}
  <details><summary>Metode dan batasan</summary>
  <small>Pencarian dimulai dari data dasar, terpisah dari tarikan manual. Model mengutamakan tambahan A + B terkecil di luar pengaruh EAF, lalu meminimalkan porsi maksimum batas operasi yang dipakai. Jika nol belum terjangkau, model menampilkan perbaikan pada batas uji. Pencarian mengasumsikan dampak searah pada hasil dan memangkas perubahan yang tidak berpengaruh. Resolusi 0,01. Angka input adalah perubahan tahunan sebelum pembatasan EAF dan CF.</small>
  <small>{noCap?'CAPEX proyeksi hingga target bernilai nol di model. Entri kosong dihitung nol. ':''}Tinjau jadwal OH, pasokan gas, dispatch, biaya wajib dan kontrak sebelum memakai hasil. Model belum menghubungkan penghematan pemeliharaan dengan risiko penurunan EAF. CF yang naik mengubah produksi dan pendapatan D, sedangkan biaya bahan bakar diteruskan ke C.</small></details>
 </div>
}

export default function BreakEven({data,s,year,pick,mode}){
 const run=useMemo(()=>model(data,s.unit,mode==='Skema 2'),[data,s.unit,mode])
 const [p,set]=useState(zero),[metric,choose]=useState('profit'),[active,select]=useState('ab')
 const [locked,lock]=useState(null),drag=useRef(null)
 const base=s.rows.filter(r=>r.y>=2027),rows=useMemo(()=>run(p),[run,p])
 const i=Math.max(0,year-2027),r=rows[i],old=base[i],last=rows.at(-1)
 const [key,label,min,max,unit]=controls.find(a=>a[0]===active)
 const test=v=>run({...p,[key]:v})[i][metric]
 const next=useMemo(()=>r[metric]>=0?p[key]:solve(test,p[key],min,max,0),[run,p,i,metric,key])
 const gap=useMemo(()=>test(next),[run,p,i,metric,key,next])
 const met=r[metric]>=0
 const full=[...s.rows.filter(a=>a.y<2027),...rows]
 const before=events(s.rows,metric),after=events(full,metric)
 const cuts=after.cuts.filter(c=>c.at>2026)
 const [axis,fixAxis]=useState(null)
 function begin(e,axis){
  e.currentTarget.setPointerCapture(e.pointerId)
  const scale=e.currentTarget.getScreenCTM().d
  drag.current={id:e.pointerId,start:e.clientY,scale,value:r.profit,lo:0,hi:(axis.high-axis.low)*1000*240/206,fn:test,p,combined:true}
  fixAxis(axis)
 }
 const values=[...base,...rows].map(a=>a[metric])
 const low=Math.min(0,...values),high=Math.max(0,...values),pad=Math.max(1,(high-low)*.18)
 const [lo,hi]=locked||[low-pad,high+pad]
 const X=j=>74+666*j/(rows.length-1),Y=v=>24+240*(hi-v)/(hi-lo)
 const points=arr=>arr.map((a,j)=>X(j)+','+Y(a[metric])).join(' ')
 const move=e=>{
  const d=drag.current
  if(!d||e.pointerId!==d.id)return
  const dy=(e.clientY-d.start)/d.scale
  let target=d.value-dy*(d.hi-d.lo)/240
  if(d.combined){
   if(Math.abs(dy)<.1)return
   if(Math.abs(target)<Math.min(Math.abs(d.value)*.4,(d.hi-d.lo)*.012)||d.value*target<0&&Math.abs(target)<(d.hi-d.lo)*.025)target=0
  }else if(Math.abs(target)<(d.hi-d.lo)*.019)target=0
  const v=solve(d.fn,d.p[key],min,max,target)
  set({...d.p,[key]:v})
 }
 const finish=()=>{drag.current=null;lock(null);fixAxis(null)}
 const color=met?'var(--positive)':'var(--negative)'
 return <section className="bep">
  <div className="be-head">
   <div><strong>{s.unit} · {r.y}</strong><small>Simulasi lokal • Data asli tetap tersimpan</small></div>
   <div className="be-tabs">{[['profit','Laba ekuivalen'],['netPV','NPV kumulatif']].map(([k,t])=><button key={k} aria-pressed={metric===k} onClick={()=>choose(k)}>{t}</button>)}</div>
   <button onClick={()=>set(zero)}>Reset simulasi</button>
  </div>
  {metric==='profit'&&<div className="insights sim4">
    <Timeline s={{...s,rows:full}} year={r.y} pick={pick} tab={0} simulation={{original:s.rows,axis,begin,move,finish}}/>
    <div className="be-guide">Klik tahun untuk melihat angka. Pilih tahun mulai 2027 untuk mengganti target. Tarik lingkaran biru besar di {r.y} ke garis nol untuk mengubah <b>{label} ({signed(p[key])} {unit})</b>.</div>
  </div>}
  <Optimizer key={s.unit+mode} unit={s.unit} {...{run,i,metric,set,p,base,data,mode}}/>
  <div className="be-grid">
   <div>
    <div className="be-score"><div>Dasar<big>{money(old[metric])}</big></div><div>Simulasi<big style={{color}}>{money(r[metric])}</big></div><div>{met?'Surplus':'Kurang ke BEP'}<big>{money(Math.abs(r[metric]))}</big></div></div>
    <small>Rp miliar{metric==='profit'?' per tahun':''} · {metric==='profit'?'Pendapatan ekuivalen dikurangi biaya ekuivalen':'Akumulasi arus kas proyek terdiskonto sejak investasi awal'}</small>
    {metric==='profit'?<div className="detail4">
     <strong>Perbandingan tahun {r.y}</strong>
     <small>Rp miliar per tahun · Dasar dan simulasi</small>
     {['revEAC','costEAC','profit'].map((k,z)=><div key={k}><b style={{color:['var(--chart-revenue)','var(--chart-cost)','var(--chart-profit)'][z]}}>{['Pendapatan','Biaya','Laba'][z]}</b><span>{money(old[k])} → <b>{money(r[k])}</b></span></div>)}
    </div>:<>
    <Shift title="Balik modal proyek" before={before.first} after={after.first} end={last.y}/>
    <div className="be-legend"><span>┄ Dasar</span><b style={{color:'var(--accent)'}}>━ Simulasi</b><b style={{color:'var(--positive)'}}>━ BEP 0</b></div>
    <svg viewBox="0 0 780 310" aria-label="Proyeksi BEP" className="be-chart">
     {[0,1,2,3,4].map(j=>{const v=hi-j*(hi-lo)/4;return <g key={j}><line x1="74" x2="740" y1={Y(v)} y2={Y(v)} stroke="var(--edge)"/><text x="65" y={Y(v)+5} textAnchor="end">{fmt(v/1000,Math.abs(v)<10000?1:0)}</text></g>})}
     <line x1="74" x2="740" y1={Y(0)} y2={Y(0)} stroke="var(--positive)" strokeWidth="2"/>
     <line x1={X(i)} x2={X(i)} y1="22" y2="268" stroke="var(--muted)" strokeDasharray="3 4"/>
     <polyline points={points(base)} fill="none" stroke="var(--muted)" strokeWidth="3" strokeDasharray="6 6"/>
     <polyline points={points(rows)} fill="none" stroke="var(--accent)" strokeWidth="3.5"/>
     {before.cuts.filter(c=>c.at>=2027).map(c=><rect key={c.at} x="-7" y="-7" width="14" height="14" transform={'translate('+X(c.at-2027)+' '+Y(0)+') rotate(45)'} fill="none" stroke="var(--chart-reference)" strokeWidth="2"/>)}
     {cuts.filter(c=>c.at>=2027).map(c=><circle key={c.at} cx={X(c.at-2027)} cy={Y(0)} r="6" fill="var(--positive)"/>)}
     {rows.map((a,j)=><g key={a.y}>
      {(j===i|| (j%Math.ceil(rows.length/6)===0||j===rows.length-1)&&Math.abs(X(i)-X(j))>53 && (j===rows.length-1||740-X(j)>53))&&<text x={X(j)} y="292" textAnchor="middle" style={j===i?{fill:'var(--accent)',fontWeight:800}:{}}>{a.y}</text>}
      <circle cx={X(j)} cy={Y(a[metric])} r={j===i?11:4} fill="var(--surface)" stroke="var(--accent)" strokeWidth={j===i?5:2}/>
      <circle data-year={a.y} cx={X(j)} cy={Y(a[metric])} r={j===i?23:Math.min(18,330/(rows.length-1))} fill="transparent" style={{cursor:j===i?'ns-resize':'pointer',touchAction:'none'}}
       onPointerDown={e=>{
        if(j!==i){pick(a.y);return}
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current={id:e.pointerId,start:e.clientY,scale:e.currentTarget.getScreenCTM().d,value:r[metric],lo,hi,fn:test,p}
        lock([lo,hi])
       }} onPointerMove={move} onLostPointerCapture={finish} onPointerCancel={finish} onPointerUp={finish}>
       <title>{a.y} · {money(a[metric])} miliar</title>
      </circle>
     </g>)}
    </svg>
    <div className="be-guide">Klik titik tahun, lalu tarik lingkaran besar ke garis hijau. Parameter aktif <b>{label} ({signed(p[key])} {unit})</b> mengikuti tarikan.</div></>}
    <p><b style={{color}}>{met?'Target tercapai':'Belum BEP'} pada {r.y}</b> · {cuts.length?'Persilangan proyeksi '+cuts.map(c=>c.year+(c.touch?' • sentuh':c.up?' ↑':' ↓')).join(', '):'Tidak ada persilangan nol pada 2027–'+last.y}</p>
   </div>
   <div className="be-side">
    <strong>Parameter penggerak</strong>
    <small>Pilih satu untuk ditarik. Nilai lain tetap mengikuti skenario.</small>
    {controls.map(([k,t,l,h,u])=>{
     const show=a=>k==='ea'||k==='cf'?fmt(read(a,k))+'%':money(read(a,k))
     return <button className="be-param" key={k} aria-pressed={key===k} onClick={()=>select(k)}>
      <span>{t} <b>{signed(p[k])} {u}</b></span>
      <small>{show(old)} → {show(r)} {u==='%'?'M':''}</small>
     </button>
    })}
    <input aria-label={'Perubahan '+label} type="range" min={min} max={max} value={p[key]} step=".01" onChange={e=>set({...p,[key]:+e.target.value})}/>
    <div className="be-head"><small>{min} {unit}</small><button onClick={()=>set({...p,[key]:0})}>Reset {label}</button><small>+{max} {unit}</small></div>
    <div className="be-guide" aria-live="polite">{met?'Target sudah tercapai.':gap>=0?'Uji manual di luar batas otomatis. Untuk mencapai nol, ubah '+label+' menjadi '+signed(next)+' '+unit+' dari dasar.':'Batas '+label+' belum cukup. Coba gabungkan parameter lain.'}
    {!met&&<button className="primary" disabled={next===p[key]} onClick={()=>set({...p,[key]:next})}>{gap>=0?'Tarik ke BEP (manual)':'Terapkan batas terbaik'}</button>}</div>
   </div>
  </div>
  <small>M = Rp miliar · pp = poin persentase. Angka dasar → simulasi untuk {r.y}. Perubahan berlaku setiap tahun pada 2027–{last.y}, termasuk setiap unit dalam blok. EAF dibatasi 0–100% dan CF neto 0–EAF. Pendapatan A + B mengikuti EAF sebelum faktor tambahan. Perubahan biaya bahan bakar diteruskan ke pendapatan C. Rentang hingga +1.000% hanya untuk uji sensitivitas, bukan rekomendasi tarif.</small>
 </section>
}
