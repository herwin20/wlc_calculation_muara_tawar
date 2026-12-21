const test=require('node:test'),assert=require('node:assert/strict'),{ranges}=require('../sheets.cjs'),d=require('../data/seed.json')
test('Perubahan satu tahun hanya menulis sel yang berubah',()=>{
 const r=d.Tahunan[31],a=[...r];a[9]=120;a[26]='Cek'
 assert.deepEqual(ranges('Tahunan',32,r,a).map(x=>x.range),['Tahunan!J32','Tahunan!AA32'])
 a[1]=2035;assert.throws(()=>ranges('Tahunan',32,r,a))
})
test('Simulasi autentikasi, edit GT21 2033, dan penolakan perubahan bersamaan',async t=>{
 const fs=require('node:fs'),crypto=require('node:crypto'),service=require('../sheets.cjs')
 const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
 const original=fs.readFileSync
 const exists=fs.existsSync; t.mock.method(fs,"existsSync",p=>String(p).endsWith("config.json")||exists(p))
 t.mock.method(fs,'readFileSync',(p,...args)=>{
  if(String(p).endsWith('config.json'))return JSON.stringify({spreadsheetId:'abcdef0123456789'})
  if(String(p).endsWith('service-account.json'))return JSON.stringify({type:'service_account',client_email:'test@example.invalid',private_key:privateKey.export({format:'pem',type:'pkcs8'})})
  return original(p,...args)
 })
 let writes=0
 const source=structuredClone(d)
 t.mock.method(global,'fetch',async(url,opt)=>{
  if(url.endsWith('/token')){
   const [a,b,c]=opt.body.get('assertion').split('.')
   assert(crypto.verify('RSA-SHA256',Buffer.from(a+'.'+b),publicKey,Buffer.from(c,'base64url')))
   return Response.json({access_token:'mock'})
  }
  assert.equal(opt.headers.Authorization,'Bearer mock')
  if(url.includes('batchGet'))return Response.json({valueRanges:Object.values(source).map(values=>({values}))})
  assert(url.endsWith('values:batchUpdate'))
  assert.deepEqual(JSON.parse(opt.body),{valueInputOption:'RAW',data:[{range:'Tahunan!J158',values:[[50000]]}]})
  writes++;source.Tahunan[157][9]=50000;return Response.json({})
 })
 const before=d.Tahunan[157],after=[...before];after[9]=50000
 assert.deepEqual(before.slice(0,2),['GT21',2033])
 const change={tab:'Tahunan',before,after}
 assert.equal((await service.save(change)).Tahunan[157][9],50000)
 await assert.rejects(service.save(change),/Baris ini berubah/)
 assert.equal(writes,1)
})
test('Migrasi 5 ke 7 lalu 9 unit sekali saja, data lama tetap',async t=>{
 const service=require('../sheets.cjs'),crypto=require('node:crypto')
 const {privateKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
 const prev=process.env; t.after(()=>{process.env=prev});process.env={...prev,GOOGLE_SPREADSHEET_ID:'mock-sheet-1234567890',GOOGLE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:'service_account',client_email:'test@example.invalid',private_key:privateKey.export({format:'pem',type:'pkcs8'})})}
 let writes=0
 const source={Tahunan:d.Tahunan.slice(0,201),Parameter:d.Parameter.slice(0,6)}
 t.mock.method(global,'fetch',async(url,opt)=>{
   if(url.endsWith('/token'))return Response.json({access_token:'mock'})
   if(url.includes('batchGet'))return Response.json({valueRanges:Object.values(source).map(values=>({values}))})
   if(url.includes('?fields='))return Response.json({sheets:Object.keys(source).map((title,sheetId)=>({properties:{title,sheetId}}))})
   assert.ok(url.endsWith(':batchUpdate'))
   const reqs=JSON.parse(opt.body).requests
   assert.deepEqual(reqs.map(r=>r.appendCells.rows.length),[80,2])
   for(const {appendCells:a} of reqs)Object.values(source)[a.sheetId].push(...a.rows.map(r=>r.values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.numberValue??'')))
   writes++
   return Response.json({})
 })
 assert.equal((await service.read()).legacy,true)
 await service.addBlock(true);await service.addBlock(true);await service.addBlock();await service.addBlock()
 assert.equal(writes,2);assert.deepEqual(source,d)
})
