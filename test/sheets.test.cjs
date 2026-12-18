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
