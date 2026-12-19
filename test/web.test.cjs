const test=require('node:test'),assert=require('node:assert/strict'),createServer=require('../dev.cjs')
test('Browser lokal, akses terbatas dan simulasi Sheets',async t=>{
 const server=createServer({config:()=>true,read:async()=>['ok'],save:async x=>x})
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const localAlias=await fetch(origin+'/',{headers:{host:'localhost:'+server.address().port}})
 assert.equal(localAlias.status,200)
 for(const path of ['/credentials/service-account.json','/config.json','/sheets.cjs','/data/seed.json'])assert.equal((await fetch(origin+path)).status,404)
 const post=(url,from=origin)=>fetch(origin+url,{method:'POST',headers:{origin:from,'Content-Type':'application/json','X-WLC':'1'},body:'{"x":1}'})
 assert.equal((await post('/api/save','https://other.invalid')).status,403)
 assert.deepEqual(await (await post('/api/load')).json(),{data:['ok']})
 assert.deepEqual(await (await post('/api/save')).json(),{data:{x:1}})
})
