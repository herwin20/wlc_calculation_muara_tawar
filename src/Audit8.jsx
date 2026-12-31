import './audit8.css'
export function Summary8({entry:e}){
 return <div className="qa8 qaHead">
  <div><strong>Deteksi anomali · {e.unit}</strong>
  <small>Histori {e.start}–2025 · {e.years} data unit-tahun · 2026 parsial dan proyeksi dikecualikan</small></div>
  <div><strong>{e.items.length} indikasi</strong><small>{new Set(e.items.map(a=>a.y)).size} tahun ditandai</small></div>
  <div><small>Estimasi level LCCM</small><strong>{e.level}</strong></div>
 </div>
}
export function Markers8({items,rows,x,y,lines,pick,hover}){
 return rows.flatMap(r=>{
  const issues=items.filter(a=>a.y===r.y)
  if(!issues.length)return []
  const keys=[...new Set(issues.map(a=>lines.some(l=>l[0]===a.line)?a.line:lines[0][0]))]
  return keys.map(k=>{
   const name=r.y+' · '+issues.map(a=>a.unit+' '+a.field).join(', ')
   return <g key={k+r.y} className="qaPoint" data-issue={r.y} transform={'translate('+x(r.y)+' '+y(r[k])+')'}
    role="button" tabIndex={0} aria-label={name} onFocus={()=>hover(r.y)} onMouseEnter={()=>hover(r.y)}
    onClick={()=>{pick(r.y);hover(null)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(r.y);hover(null)}}}>
    <title>{name}</title><circle r="10" fill="transparent"/><circle r="7" fill="#d82036" stroke="var(--surface)" strokeWidth="1.7"/>
    <path d="M0 -3.6V.5M0 3V3.2" stroke="white" strokeWidth="1.9" strokeLinecap="round"/>
   </g>
  })
 })
}
function Finding({a}){
 return <article><b>{a.unit} · {a.y} · {a.field}</b>{a.oh&&<span> OH {a.oh}</span>}
  <div>{a.text}</div><small>{a.check}</small>{a.note&&<small>Catatan sumber · {a.note}</small>}</article>
}
export function Report8({audit,unit,year,pick,change,show}){
 const e=audit[unit],all=e.items,selected=all.filter(a=>a.y===year)
 const years=[...new Set(all.map(a=>a.y))]
 return <div className="qa8 qaReport">
  <div className="qaTitle"><strong><span>●</span> Indikasi yang perlu diverifikasi</strong>
   <small>Klik titik merah atau pilih tahun untuk melihat penyebab.</small></div>
  <div className="qaYears">{years.map(y=><button key={y} aria-pressed={year===y} onClick={()=>show(y)}>{y} · {all.filter(a=>a.y===y).length}</button>)}</div>
  <div aria-live="polite">{selected.length?selected.map((a,i)=><Finding key={i} a={a}/>):all.length?<small>Pilih tahun bertanda merah. Temuan terbaru ditampilkan di bawah.</small>:<small>{e.unavailable?'Data belum lengkap.':'Tidak ada indikasi dari pemeriksaan ini.'}</small>}
   {!selected.length&&all.length>0&&<Finding a={all[0]}/>}</div>
  <details><summary>Semua indikasi {unit} ({all.length})</summary>
   <div className="qaList">{all.map((a,i)=><div key={i}><Finding a={a}/><button onClick={()=>{change(a.unit);pick(a.y);show(a.y)}}>Lihat {a.unit} · {a.y}</button></div>)}</div>
  </details>
  <details open><summary>Rekap level LCCM per unit dan blok</summary>
   <small>Estimasi dari indikasi sebelum verifikasi. Pilih unit atau blok untuk membuka grafiknya.</small>
   <div className="qaCards">{Object.values(audit).map(row=><button key={row.unit} aria-pressed={unit===row.unit} onClick={()=>{change(row.unit);if(row.items.length)show(row.items[0].y)}}>
    <b>{row.unit} · {row.items.length} indikasi</b><small>{row.level}</small></button>)}</div>
  </details>
  <details><summary>Aturan pemeriksaan dan cara membaca level</summary>
   <p>Satu indikasi dihitung per unit, tahun dan aturan. Satu titik bisa memuat beberapa indikasi. Blok menjumlahkan temuan unit anggota, termasuk bila nilainya saling mengimbangi di grafik gabungan. Titik menunjukkan tahun dan kurva yang terkait. Pada tampilan satu kurva, penanda mengikuti kurva yang tersedia.</p>
   <p>Rubrik plant diterapkan sebagai estimasi per unit dan blok. Lebih dari 5 masuk level 1, 4 masuk level 2, 3 masuk level 3, 2 masuk level 4, dan 0–1 masuk level 5. Tepat 5 belum diatur dalam tabel acuan.</p>
   <p>Aturan penyaringan aplikasi mencakup EAF dan CF di luar 0–100%, CF melebihi EAF lebih dari 0,1 poin, produksi ketika EAF nol, neto di atas bruto lebih dari 0,01 MWh, serta selisih CF terhadap produksi neto di atas 2 poin. Aplikasi juga memeriksa kolom utama yang kosong dan catatan tentang data tidak tersedia, nol pengganti atau potensi tumpang tindih.</p>
   <p>Nilai positif pemeliharaan, pendapatan A/B dan biaya per volume gas/HSD dibandingkan dengan median minimal tiga tahun lain dalam rentang ±5 tahun. Rasio ≥10 atau ≤0,1 ditandai. Untuk CAPEX hanya rasio ≥100. Pendapatan atau biaya ekuivalen juga diperiksa bila lebih dari 150% atau kurang dari 50% terhadap kedua tahun tetangga positif, jika belum ada temuan pada kurva yang sama.</p>
   <p>Ambang deteksi adalah asumsi penyaringan. Histori dapat memuat estimasi dan alokasi. Periksa perubahan tarif, gangguan, overhaul dan dokumen sumber sebelum menetapkan anomali. Data kosong yang ditolak validasi saat pemuatan perlu diperbaiki di sumber. Tidak ada perubahan otomatis pada data.</p>
  </details>
 </div>
}
