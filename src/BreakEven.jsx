import {members} from '../ui/model'
import {Timeline,Shift} from "./Insight"
import {useMemo,useRef,useState} from 'react'
import {model,solve,controls,zero,optimize,investmentThreshold,historicalLimits} from './bep.cjs'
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
function Optimizer({run,i,metric,set,p,base,data,mode,unit,invested}){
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
  <small>V7 · {invested?"Rencana CAPEX disertakan · ":""}Histori {history.start}–{history.end} · {unit} · {Object.keys(manual).length?Object.keys(manual).length+' batas manual':'Otomatis'}. Edit batas untuk mengganti saran atau isi 0 untuk mengunci. Pilih Terapkan untuk memperbarui grafik.</small>
  <History history={history} target={base[i].y}/>
  <div className="autoLimits">{bounds.map(([k,t,u,max])=><label key={k}>{t} ({u})
   <input type="number" min="0" max={max} step=".01" value={limits[k]} onChange={e=>update({...manual,[k]:e.target.value})}/>
   <small>{k in manual?'Manual · ':''}Histori {fmt(history.limits[k])} {u}</small></label>)}</div>
  {!valid?<p role="alert">Isi semua batas antara 0 dan 100 dengan maksimal dua angka desimal.</p>:
  <div aria-live="polite">
   <div className="be-head"><b style={{color:result.result<0?'var(--negative)':'var(--positive)'}}>{result.baseline>=0?'Target tercapai tanpa optimasi':result.result<0?'Belum BEP dalam batas uji':'Kombinasi mencapai BEP'}</b>
   <button className="primary" disabled={done} onClick={()=>set(result.p)}>{done?'Kombinasi tampil di grafik':'Terapkan kombinasi ke grafik'}</button></div>
   <div>{title} dari Rp{money(result.baseline)} menjadi <b>Rp{money(result.result)} miliar{annual}</b> · Perbaikan Rp{money(result.result-result.baseline)} miliar{annual}</div>
   <div className="autoValues">{bounds.map(([k,t,u])=><span key={k}>{t.replace('Hemat p','P').replace('Hemat ','')} <b>{signed(result.p[k])} {u}</b></span>)}</div>
   {limits.ab>0&&result.operating!=null&&<small>Tanpa tambahan A + B, hasil pada batas operasi Rp{money(result.operating)} miliar{annual}.</small>}
  </div>}
  <details><summary>Metode dan batasan</summary>
  <small>Pencarian menyertakan rencana investasi yang aktif dan dimulai dari data dasar, terpisah dari tarikan manual. Model mengutamakan tambahan A + B terkecil di luar pengaruh EAF, lalu meminimalkan porsi maksimum batas operasi yang dipakai. Jika nol belum terjangkau, model menampilkan perbaikan pada batas uji. Pencarian mengasumsikan dampak searah pada hasil dan memangkas perubahan yang tidak berpengaruh. Resolusi 0,01. Angka input adalah perubahan tahunan sebelum pembatasan EAF dan CF.</small>
  <small>{noCap?'CAPEX proyeksi hingga target bernilai nol di model. Entri kosong dihitung nol. ':''}Tinjau jadwal OH, pasokan gas, dispatch, biaya wajib dan kontrak sebelum memakai hasil. Model belum menghubungkan penghematan pemeliharaan dengan risiko penurunan EAF. CF yang naik mengubah produksi dan pendapatan D, sedangkan biaya bahan bakar diteruskan ke C.</small></details>
 </div>
}

const initialPlan=unit=>({unit:(members[unit]||[unit])[0],amount:'0',year:2027,start:2028,gain:'0',saving:'0',on:true})
function planValid(d,end){
 return [d.amount,d.gain,d.saving].every(v=>v!==''&&Number.isFinite(+v)&&+v>=0)&&+d.gain<=100&&+d.saving<=100&&Number.isSafeInteger(Math.round(+d.amount*1e9))&&
 d.year>=2027&&d.year<=end&&d.start>=d.year&&d.start<=end+1
}
function Minimum({data,scope,mode,p,d,year,edit,delta}){
 const rev=mode==='Skema 2'
 const history=useMemo(()=>historicalLimits(data,d.unit,rev,year).limits,[data,d.unit,rev,year])
 const [custom,update]=useState({})
 const ea=custom.ea??history.ea,om=custom.om??history.om
 const ok=[ea,om].every(v=>v!==''&&+v>=0&&+v<=100&&Math.abs(v*100-Math.round(v*100))<1e-7)
 const result=useMemo(()=>ok?investmentThreshold(data,scope,rev,p,d,year,+ea,+om):null,[data,scope,rev,p,d.unit,d.amount,d.year,d.start,d.gain,year,ea,om,ok])
 return <section className="min7">
  <div className="be-head"><strong>Ambang kelayakan investasi · {year}</strong><button onClick={()=>update({})}>Gunakan batas histori</button></div>
  <small>Target Δ NPV proyek ≥ 0 sampai {year} dengan parameter lain tetap. Batas awal mengikuti histori {d.unit}. Ubah batas di bawah untuk menguji asumsi lain.</small>
  <div className="capFields">
   <label>Maks. kenaikan EAF (pp)<input name="maxEaf" type="number" min="0" max="100" step=".01" value={ea} onChange={e=>update({...custom,ea:e.target.value})}/></label>
   <label>Maks. hemat pemeliharaan (%)<input name="maxOm" type="number" min="0" max="100" step=".01" value={om} onChange={e=>update({...custom,om:e.target.value})}/></label>
  </div>
  {!ok?<p role="alert">Isi batas 0–100 dengan maksimal dua desimal.</p>:!result?<p>Belum ada periode manfaat sampai tahun target. Ubah tahun target atau tahun mulai manfaat.</p>:<>
   <div className="minStatus"><b>{delta>=0?'Input memenuhi ambang':'Input belum memenuhi ambang'} · Δ NPV Rp{fmt(delta,3)} juta</b>
   <span>{result.balanced?'Ada kombinasi yang memenuhi batas uji.':'Pada kedua batas maksimum masih kurang Rp'+fmt(-result.limit.delta,3)+' juta.'}</span></div>
   <div className="capScroll"><table><thead><tr>{['Alternatif','EAF (pp)','Hemat (%)','Δ NPV (Rp juta)','Batas uji',''].map(t=><th key={t}>{t}</th>)}</tr></thead>
    <tbody>{result.choices.map(([name,x],i)=><tr key={name}><td>{name}</td>{x?<><td>+{fmt(x.gain)}</td><td>{fmt(x.saving)}</td><td>{fmt(x.delta,3)}</td><td style={{color:x.out?'var(--negative)':'var(--positive)'}}>{x.out?'Di luar batas':'Dalam batas'}</td><td><button className={x.out?'':'primary'} onClick={()=>edit({...d,gain:String(x.gain),saving:String(x.saving),on:true})}>{x.out?'Uji manual':'Terapkan'}</button></td></>:<td colSpan="5">{i?'Tidak tercapai hingga 100% atau 100 pp':'Tidak tercapai dalam batas'}</td>}</tr>)}</tbody>
   </table></div>
   <small>Kombinasi seimbang memakai porsi terkecil yang sama dari kedua batas, lalu mengurangi perubahan yang tidak diperlukan. Pencarian bertahap 0,01 mengasumsikan manfaat meningkat searah. EAF aktual dibatasi 100%. Angka di luar batas hanya untuk sensitivitas. Δ NPV positif berarti investasi menambah nilai menurut model, meskipun NPV total unit bisa tetap negatif. Nilai kini mengikuti tahun dasar WLC.</small>
  </>}
 </section>
}

function Investment({draft:d,edit,s,baseCase,withPlan,year,valid,data,mode,p}){
 const units=members[s.unit]||[s.unit], end=baseCase.at(-1).y
 const patch=fields=>edit({...d,...fields})
 const active=valid&&+d.amount>0
 const before=baseCase[year-2027],after=withPlan[year-2027]
 const past=s.rows.filter(r=>r.y<2027)
 const a=events([...past,...baseCase]),b=events([...past,...withPlan])
 const change=(k,scale=1000)=>signed((after[k]-before[k])/scale)
 return <div className="cap6">
  <div className="be-head"><strong>Rencana investasi CAPEX</strong>
   <div className="be-tabs"><button disabled={!active} aria-pressed={d.on&&active} onClick={()=>patch({on:!d.on})}>{d.on?'Nonaktifkan rencana':'Aktifkan rencana'}</button>
   <button onClick={()=>edit(initialPlan(s.unit))}>Hapus rencana</button></div>
  </div>
  <small>Masukkan satu investasi tambahan. Nilai 1,5 berarti Rp1,5 miliar. Isi asumsi manfaat secara terpisah atau biarkan nol untuk melihat dampak biaya saja.</small>
  <div className="capFields">
   {units.length>1&&<label>Unit penerima<select value={d.unit} onChange={e=>patch({unit:e.target.value})}>{units.map(u=><option key={u}>{u}</option>)}</select></label>}
   <label>Investasi (Rp miliar)<input name="amount" type="number" min="0" step="any" value={d.amount} onChange={e=>patch({amount:e.target.value})}/></label>
   <label>Tahun investasi<select name="capYear" value={d.year} onChange={e=>patch({year:+e.target.value,start:+e.target.value+1})}>{baseCase.map(r=><option key={r.y}>{r.y}</option>)}</select></label>
   <label>Mulai manfaat<select name="benefitYear" value={d.start} onChange={e=>patch({start:+e.target.value})}>{baseCase.filter(r=>r.y>=d.year).map(r=><option key={r.y}>{r.y}</option>)}<option value={end+1}>Setelah {end}</option></select></label>
   <label>Kenaikan EAF (pp)<input name="gain" type="number" min="0" max="100" step="any" value={d.gain} onChange={e=>patch({gain:e.target.value})}/></label>
   <label>Hemat pemeliharaan (%)<input name="saving" type="number" min="0" max="100" step="any" value={d.saving} onChange={e=>patch({saving:e.target.value})}/></label>
  </div>
  {!valid?<p role="alert">Rencana belum diterapkan. Isi nominal ≥ 0 dan kedua manfaat antara 0 dan 100.</p>:!active?<small>Belum ada investasi tambahan. Manfaat aktif saat nominal lebih dari nol.</small>:<>
   <b>{d.on?'Rencana aktif di grafik':'Grafik tanpa rencana'} · {d.unit} · Rp{fmt(+d.amount,Math.abs(+d.amount)<.01?6:2)} miliar pada {d.year}</b>
   <small>Dampak investasi saja pada {s.unit} tahun {year}. Angka di bawah membandingkan tanpa → dengan rencana, dengan parameter simulasi lain tetap sama.</small>
   {year<d.year?<p>Tahun target mendahului investasi. Pilih tahun {d.year} atau sesudahnya untuk melihat dampak biaya.</p>:year<d.start&&<p>{d.start>end?'Manfaat di luar periode studi.':'Biaya sudah masuk. Manfaat mulai '+d.start+'.'}</p>}
   <div className="capStats" aria-live="polite">
    <div><small>EAF · {change('eaf',1)} pp</small><b>{fmt(before.eaf)}% → {fmt(after.eaf)}%</b></div>
    <div><small>Pemeliharaan · Rp miliar</small><b>{money(before.maint)} → {money(after.maint)}</b></div>
    <div><small>Δ laba ekuivalen · Rp miliar/tahun</small><b>{change('profit')}</b></div>
    <div><small>Δ NPV proyek · Rp miliar</small><b>{change('netPV')}</b></div>
   </div>
   <div className="shiftGrid5"><Shift title="BEP 1 · Investasi" before={a.first} after={b.first} end={end} startLabel="Tanpa → Dengan"/><Shift title="BEP 2 · Investasi" before={a.second} after={b.second} end={end} startLabel="Tanpa → Dengan"/></div>
   <Minimum key={d.unit} scope={s.unit} delta={after.netPV-before.netPV} {...{data,mode,p,d,year,edit}}/>
   <details><summary>Dampak tahunan hingga {end} · Rp miliar</summary>
   <div className="capScroll"><table><thead><tr>{['Tahun','CAPEX tambahan','EAF tanpa → dengan','Pemeliharaan tanpa → dengan','Δ NPV proyek'].map(t=><th key={t}>{t}</th>)}</tr></thead>
   <tbody>{withPlan.map((x,j)=>{const y=baseCase[j];return <tr key={x.y}><td>{x.y}</td><td>{money(x.capex-y.capex)}</td><td>{fmt(y.eaf)}% → {fmt(x.eaf)}%</td><td>{money(y.maint)} → {money(x.maint)}</td><td>{money(x.netPV-y.netPV)}</td></tr>})}</tbody></table></div></details>
  </>}
  <small>CAPEX dibayar satu kali di luar penghematan CAPEX dasar. Manfaat berlaku hingga {end}, mulai tahun yang dipilih. EAF maksimal 100%. Penghematan dihitung dari biaya setelah penyesuaian manual. Proyeksi CF tidak otomatis naik. Penyusutan mengikuti model WLC. Data simulasi direset saat pindah unit atau skema.</small>
 </div>
}

export default function BreakEven({data,s,year,pick,mode}){
 const [draft,edit]=useState(()=>initialPlan(s.unit))
 const valid=planValid(draft,s.rows.at(-1).y)
 const enabled=valid&&+draft.amount>0
 const plain=useMemo(()=>model(data,s.unit,mode==='Skema 2'),[data,s.unit,mode])
 const planned=useMemo(()=>enabled?model(data,s.unit,mode==='Skema 2',draft):plain,[plain,draft,enabled])
 const run=draft.on?planned:plain
 const [p,set]=useState(zero),[metric,choose]=useState('profit'),[active,select]=useState('ab')
 const [locked,lock]=useState(null),drag=useRef(null)
 const base=s.rows.filter(r=>r.y>=2027)
 const baseCase=useMemo(()=>plain(p),[plain,p])
 const withPlan=useMemo(()=>planned===plain?baseCase:planned(p),[planned,plain,p,baseCase])
 const rows=draft.on?withPlan:baseCase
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
   <button onClick={()=>{set(zero);edit(initialPlan(s.unit))}}>Reset simulasi</button>
  </div>
  <Investment {...{draft,edit,s,data,mode,p,baseCase,withPlan,valid,year:r.y}}/>
  <details className="inline7"><summary>Kamus WLC · Arti, fungsi dan rumus</summary><Dictionary /></details>
  {metric==='profit'&&<div className="insights sim4">
    <Timeline s={{...s,rows:full}} year={r.y} pick={pick} tab={0} simulation={{investment:enabled&&draft.on?draft:null,original:s.rows,axis,begin,move,finish}}/>
    <div className="be-guide">Klik tahun untuk melihat angka. Pilih tahun mulai 2027 untuk mengganti target. Tarik lingkaran biru besar di {r.y} ke garis nol untuk mengubah <b>{label} ({signed(p[key])} {unit})</b>.</div>
  </div>}
  <Optimizer key={s.unit+mode} unit={s.unit} invested={enabled&&draft.on} {...{run,i,metric,set,p,base,data,mode}}/>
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
     const show=a=>k==='cap'&&a===r?money(baseCase[i].capex):k==='ea'||k==='cf'?fmt(read(a,k))+'%':money(read(a,k))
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

const terms7=[
 ['Dasar','WLC · Whole Life Cost','Biaya sepanjang umur studi. Dipakai untuk membandingkan biaya dan manfaat antarperiode.','PV biaya = investasi awal + Σ (biaya operasi + CAPEX)ₜ / (1 + i)ᵗ'],
 ['Dasar','CAPEX · Capital Expenditure','Belanja investasi. Rencana tambahan dibebankan sekali pada tahun yang dipilih.','CAPEXₜ = CAPEX dasarₜ × (1 + perubahan/100) + investasi tambahanₜ'],
 ['Dasar','OPEX · Operating Expenditure','Biaya operasi tahunan sebelum penyusutan, bunga dan pajak.','OPEX = B biaya + C biaya + D biaya'],
 ['Operasi','EAF · Equivalent Availability Factor','Ketersediaan setara setelah memperhitungkan kehilangan kapasitas. Model membaca EAF tahunan untuk pendapatan A dan B.','EAF = jam tersedia setara / jam periode × 100%. EAF simulasi = min(100%, EAF sebelum investasi + kenaikan pp)'],
 ['Operasi','pp · poin persentase','Perubahan mutlak antara dua persentase. Kenaikan 95% ke 97% adalah 2 pp.','Δ pp = persentase akhir − persentase awal'],
 ['Operasi','CF / NCF · Net Capacity Factor','Pemanfaatan kapasitas berdasarkan energi neto. Kenaikan EAF tidak otomatis menaikkan produksi.','NCF = MWh neto / (MW acuan × jam periode) × 100%. Model simulasi membatasi NCF ≤ EAF.'],
 ['Operasi','PS · Pemakaian sendiri','Bagian produksi bruto yang dipakai pembangkit. Digunakan untuk estimasi bruto jika data kosong.','MWh bruto = MWh neto / (1 − PS/100)'],
 ['Operasi','SFC · Specific Fuel Consumption','Konsumsi bahan bakar per kWh bruto. Dipakai untuk estimasi kebutuhan gas.','Gas (MMBtu) = MWh bruto × 1.000 × SFC gas (MMBtu/kWh)'],
 ['Operasi','Biaya pemeliharaan','Biaya perawatan dalam kelompok B. Hemat investasi mulai berlaku pada tahun manfaat.','Biaya sesudah = biaya setelah penyesuaian manual × (1 − hemat/100)'],
 ['Pendapatan','A dan B · Pendapatan berbasis ketersediaan','Komponen pendapatan yang merespons EAF. Model mendahulukan angka tahunan yang terisi.','Proyeksi tiap komponen = tarif × 12 × EAF (%) × faktor / 1.000. Faktor GT Blok 1–2 = 1, ST dan Blok 5 = MW/100.'],
 ['Pendapatan','B, C, D · Kelompok biaya','Memisahkan biaya tetap, bahan bakar dan bahan operasi.','B = pegawai + pemeliharaan + administrasi + beli listrik + lainnya. C = gas + HSD. D = pelumas + kimia.'],
 ['Pendapatan','C, D, F · Pendapatan lain dalam model','C mengikuti biaya bahan bakar bila kosong. D mengikuti produksi neto pada proyeksi. F mengikuti data atau eskalasi.','C = biaya bahan bakar jika kosong. D = tarif D × MWh neto / 1.000. Fₜ = Fₜ₋₁ × (1 + laju eskalasi) jika kosong.'],
 ['Pendapatan','Total pendapatan','Nilai tahunan seluruh komponen pendapatan sebelum dikurangi biaya.','Pendapatan = A + B + C + D + F pendapatan'],
 ['Arus kas','EBITDA','Laba sebelum bunga, pajak, penyusutan dan amortisasi. Dipakai untuk menilai hasil operasi.','EBITDA = pendapatan − OPEX'],
 ['Arus kas','NBV · Net Book Value','Nilai buku bersih akhir tahun. Menjadi dasar penyusutan berikutnya.','NBV akhir = NBV awal + CAPEX − penyusutan, kecuali ada nilai pengganti pada skema reval.'],
 ['Arus kas','Penyusutan dan revaluasi','Alokasi nilai buku ke sisa umur studi. Skema 2 memakai nilai revaluasi dan penyusutan yang tersedia.','Penyusutan standar = NBV awal / (41 − t). CAPEX tahun berjalan masuk NBV akhir.'],
 ['Arus kas','EBT dan EAT','Laba sebelum dan sesudah pajak. Model tidak memberi kredit pajak saat EBT negatif.','EBT = EBITDA − penyusutan − bunga. Pajak = maks(EBT, 0) × tarif pajak. EAT = EBT − pajak.'],
 ['Arus kas','FCF · Free Cash Flow','Arus kas proyek untuk menghitung NPV dan IRR proyek.','FCF = EAT + bunga × (1 − tarif pajak) + penyusutan − CAPEX'],
 ['Arus kas','FCFE · Free Cash Flow to Equity','Arus kas yang tersisa bagi pemilik modal setelah pembayaran pokok.','FCFE = EAT − pokok utang + penyusutan − CAPEX + penarikan dana yang dimodelkan'],
 ['Kelayakan','WACC · Weighted Average Cost of Capital','Biaya modal rata-rata tertimbang. Model menggunakan tingkat diskonto proyek dari parameter unit.','WACC = E/(D+E) × Ke + D/(D+E) × Kd × (1 − tarif pajak). E = ekuitas, D = utang, Ke dan Kd = biaya masing-masing sumber dana.'],
 ['Kelayakan','PV · Present Value','Nilai kini suatu arus kas pada tahun dasar studi.','PVₜ = arus kasₜ / (1 + tingkat diskonto)ᵗ'],
 ['Kelayakan','NPV · Net Present Value','Nilai kini bersih kumulatif hingga tahun target. Menilai proyek sejak investasi awal.','NPV proyek = −investasi awal + Σ FCFₜ / (1 + WACC)ᵗ'],
 ['Kelayakan','CoE dan NPV ekuitas','Cost of Equity adalah biaya modal pemilik yang digunakan untuk mendiskontokan FCFE.','NPV ekuitas = −investasi awal × (1 − porsi utang) + Σ FCFEₜ / (1 + CoE)ᵗ'],
 ['Kelayakan','Δ NPV · Nilai tambah investasi','Mengisolasi manfaat satu rencana CAPEX dengan parameter lain sama. Nol adalah titik impas tambahan.','Δ NPV = NPV dengan investasi − NPV tanpa investasi. Nilai ≥ 0 memenuhi ambang V7.'],
 ['Kelayakan','Kombinasi minimum EAF dan penghematan','Memilih kombinasi yang memakai porsi maksimum terkecil dari dua batas. Batas nol mengunci parameter.','Minimalkan maks(kenaikan EAF / batas EAF, hemat / batas hemat) dengan Δ NPV ≥ 0. Parameter terkunci dikeluarkan dari rasio.'],
 ['Kelayakan','IRR · Internal Rate of Return','Tingkat diskonto yang membuat NPV nol. Perubahan tanda arus kas berulang dapat menghasilkan lebih dari satu akar.','0 = −investasi awal + Σ FCFₜ / (1 + IRR)ᵗ'],
 ['Ekuivalen','CRF · Capital Recovery Factor','Faktor pengubah nilai kini menjadi nilai tahunan setara.','CRF = i / [1 − (1 + i)⁻ⁿ]. Jika i = 0, CRF = 1/n.'],
 ['Ekuivalen','EAC · Equivalent Annual Cost','Biaya tahunan ekuivalen sebelum pajak. Digambarkan pada kurva merah.','EAC = PV biaya × CRF'],
 ['Ekuivalen','Pendapatan ekuivalen','Nilai tahunan setara dari pendapatan terdiskonto. Digambarkan pada kurva hijau.','Pendapatan ekuivalen = [Σ pendapatanₜ / (1 + i)ᵗ] × CRF'],
 ['Ekuivalen','Laba ekuivalen dan puncak laba','Kurva biru menunjukkan laba tahunan setara. Puncak adalah nilai tertinggi dalam periode studi.','Laba ekuivalen = pendapatan ekuivalen − EAC. Tahun puncak = tahun dengan laba ekuivalen terbesar.'],
 ['Ekuivalen','BEP 1 dan BEP 2 · Break-even Point','BEP 1 adalah peralihan pertama menuju laba. BEP 2 adalah peralihan ke rugi setelah puncak laba. Balik modal proyek dilihat dari NPV kumulatif.','BEP laba saat pendapatan ekuivalen = EAC. Untuk dua tahun berturut dengan tanda berbeda, titik = tahun awal − laba awal / (laba akhir − laba awal).'],
 ['Ekuivalen','Pergeseran BEP','Mengukur seberapa cepat atau lambat titik impas berpindah. Selisih memakai titik interpolasi.','Δ tahun = BEP simulasi − BEP awal. Negatif berarti lebih awal. Jika salah satu titik tidak ada, selisih tidak dihitung.'],
 ['Dasar','P25, P50, P75 · Persentil histori','Batas otomatis memakai minimal tiga observasi valid dari lima tahun acuan. Nilai negatif dibatasi nol.','Batas EAF/CF = P75 − rerata proyeksi. Hemat = (1 − P25 biaya / rerata biaya proyeksi) × 100%. A+B memakai P50 pendapatan per poin EAF.']
]
export function Dictionary(){
 const [q,find]=useState(''),[group,filter]=useState('Semua')
 const entries=terms7.filter(row=>(group==='Semua'||row[0]===group)&&row.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 return <div className="bep book7">
  <div className="be-head"><strong>Kamus WLC · {entries.length} istilah</strong><button onClick={()=>{find('');filter('Semua')}}>Tampilkan semua</button></div>
  <p>Rumus mengikuti model Muara Tawar. Nilai uang dalam perhitungan memakai Rp juta. Tampilan Rp miliar membagi nilai itu dengan 1.000. t dihitung dari tahun dasar sebelum operasi pertama, n jumlah tahun sampai target, i tingkat diskonto EAC. Gunakan suku bunga dan tarif pajak dalam bentuk desimal.</p>
  <div className="capFields"><label>Cari istilah atau rumus<input type="search" value={q} onChange={e=>find(e.target.value)} placeholder="Contoh Δ NPV, EAF atau CAPEX"/></label><label>Kelompok<select value={group} onChange={e=>filter(e.target.value)}>{['Semua',...new Set(terms7.map(r=>r[0]))].map(x=><option key={x}>{x}</option>)}</select></label></div>
  {!entries.length&&<p>Tidak ada istilah yang cocok. Coba kata lain atau tampilkan semua.</p>}
  <div className="terms7">{entries.map(([cat,name,meaning,formula])=><article key={name}><small>{cat}</small><b>{name}</b><p>{meaning}</p><div>{formula}</div></article>)}</div>
 </div>
}
