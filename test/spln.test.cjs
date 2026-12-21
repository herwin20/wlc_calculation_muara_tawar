const test=require('node:test'),assert=require('node:assert/strict'),inspect=require('../src/spln.cjs'),seed=require('../data/seed.json'),{run}=require('../ui/model')
const s=run(seed,'GT11'),fs={age:'before',npv:500,irr:10}
test('FS dan umur belum dikonfirmasi',()=>{
 assert.equal(inspect(s,seed,{},2027).decision,'Menunggu FS / IRR')
 assert.equal(inspect(s,seed,{age:'before'},2027).decision,'Menunggu FS / IRR')
 assert.equal(inspect(s,seed,{...fs,age:'after'},2027).decision,'Kajian Perpanjangan Umur')
})
test('Kedua indikator harus mencapai FS, termasuk saat nilainya sama',()=>{
 for(const [npv,irr,expected] of [[500,10,'BaU'],[600,8,'Optimasi'],[500,15,'Optimasi'],[500,10,'BaU']])
 assert.equal(inspect({...s,netPV:500000,irr:.10},seed,{age:'before',npv,irr},2027).decision,expected)
 assert.equal(inspect({...s,irr:null},seed,fs,2027).ready,false)
})
test('Skema, CAPEX dan kelengkapan data memperbarui pemeriksaan',()=>{
 assert.equal(inspect(s,seed,{...fs,npv:550},2027).decision,'Optimasi')
 assert.equal(inspect(run(seed,'GT11',true),seed,{...fs,npv:550},2027).decision,'BaU')
 const d=structuredClone(seed)
 for(const r of d.Tahunan)if(r[0]==='GT11'&&r[1]>=2027)r[9]=r[1]===2027?5000000:0
 const report=inspect(run(d,'GT11'),d,fs,2027)
 assert.equal(report.decision,'Optimasi')
 assert.equal(report.rows.find(r=>r.title==='Investasi').status,'Perlu verifikasi')
 assert.equal(report.rows.length,13)
})
