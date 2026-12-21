const test=require('node:test'),assert=require('node:assert/strict')
const {run,validate,units}=require('../ui/model.js'),seed=require('../data/seed.json'),expected=require('./expected.json')
const keys=['dep','nbv','B','C','D','revenue','expense','ebitda','ebt','taxes','eat','fcf','fcfe','revEAC','costEAC','profit']
function check(a,b,id){assert.ok(Math.abs(a-b)<1e-5,id+' '+a+' vs '+b)}
test('Validasi data',()=>validate(seed,seed))
for(const u of Object.keys(expected))for(let m=0;m<2;m++)test(u+' skenario '+m,()=>{
 const s=run(seed,u,m),e=expected[u][m]
 s.rows.forEach((r,i)=>keys.forEach((k,j)=>check(r[k],e.rows[i][j],r.y+' '+k)))
 ;[s.irr,s.netPV,s.irrEq,s.equityPV].forEach((v,i)=>check(v,e.kpi[i],i))
})
