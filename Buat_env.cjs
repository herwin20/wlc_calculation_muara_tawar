'use strict'
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
process.chdir(__dirname)
function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')) }
  catch { throw Error('Periksa ' + file + ' di folder proyek WLC.') }
}
function main() {
  if (fs.existsSync('.env')) throw Error('.env sudah ada. Pindahkan file lama ke tempat aman sebelum melanjutkan.')
  const config = readJSON('config.json')
  const id = String(config.spreadsheetId || config.GOOGLE_SPREADSHEET_ID || '').trim()
  if (!/^[\w-]{15,160}$/.test(id)) throw Error('Periksa spreadsheetId di config.json.')
  const key = readJSON('credentials/service-account.json')
  if (key.type !== 'service_account' || !key.client_email || typeof key.private_key !== 'string')
    throw Error('Gunakan file JSON service account asli.')
  try {
    if (crypto.createPrivateKey(key.private_key).asymmetricKeyType !== 'rsa') throw Error()
  } catch { throw Error('Private key tidak valid. Unduh key JSON baru dari Google Cloud.') }
  const json = JSON.stringify({type:key.type,client_email:key.client_email,private_key:key.private_key})
  if (json.includes("'")) throw Error('Format credential tidak didukung.')
  const password = crypto.randomBytes(24).toString('base64url')
  const body = 'GOOGLE_SPREADSHEET_ID='+id+"\nGOOGLE_SERVICE_ACCOUNT_JSON='"+json+"'\nWLC_PASSWORD="+password+"\n"
  const ignore = fs.existsSync('.gitignore') ? fs.readFileSync('.gitignore','utf8').split(/\r?\n/) : []
  const missing = ['.env','.env.*','credentials/','config.json'].filter(s=>!ignore.includes(s))
  if (missing.length) fs.appendFileSync('.gitignore','\n'+missing.join('\n')+'\n')
  fs.writeFileSync('.env',body,{flag:'wx',mode:0o600})
  console.log('Berhasil membuat '+path.resolve('.env')+' untuk Import .env di Vercel.')
  console.log('Login Vercel untuk aplikasi WLC menggunakan username wlc dan nilai WLC_PASSWORD di .env. Simpan secara pribadi.')
}
try { main() } catch(e) { console.error(e.message); process.exitCode=1 }
