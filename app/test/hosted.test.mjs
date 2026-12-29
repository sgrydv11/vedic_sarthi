import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

test('hosted bundle uses the migrated database and serves the companion release', async t => {
  const site=new URL('../../avantika-site/',import.meta.url)
  const temp=await mkdtemp(join(tmpdir(),'avantika-host-check-'))
  const output=join(temp,'worker.mjs')
  t.after(()=>rm(temp,{recursive:true,force:true}))
  execFileSync(process.execPath,[fileURLToPath(new URL('worker/build.mjs',site)),output])
  const {default:worker}=await import(pathToFileURL(output))
  const db=new DatabaseSync(':memory:')
  const local=new DatabaseSync(':memory:')
  t.after(()=>{db.close();local.close()})
  const {entries}=JSON.parse(await readFile(new URL('drizzle/meta/_journal.json',site)))
  for(const {tag} of entries)db.exec(await readFile(new URL('drizzle/'+tag+'.sql',site),'utf8'))
  for(const file of ['schema.sql','retail.sql','events.sql'])local.exec(await readFile(new URL('../'+file,import.meta.url),'utf8'))
  for(const {name} of local.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()){
    assert.deepEqual(db.prepare('SELECT * FROM pragma_table_info(?)').all(name),local.prepare('SELECT * FROM pragma_table_info(?)').all(name),name)
  }
  // Match the portion of the hosting database binding used by the production adapter.
  const DB={prepare(sql){const statement=db.prepare(sql);return {bind(...params){return {
    first:()=>statement.get(...params),all:()=>({results:statement.all(...params)}),
    run:()=>({meta:statement.run(...params)})
  }}}}}
  const url='https://preview.example'
  const get=(path,env={DB})=>worker.fetch(new Request(url+path),env)
  const post=(path,data)=>worker.fetch(new Request(url+'/api/'+path,{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(data)}),{DB})
  assert.equal((await get('/api/session',{})).status,503)
  assert.equal((await get('/ujjain-companion.json')).status,200)
  const catalog=await (await get('/api/catalog')).json()
  assert.ok(catalog.companion)
  assert.ok(catalog.blogs.length)
  const aartis=catalog.prayers.filter(item=>item.category==='aarti')
  assert.equal(aartis.filter(item=>item.verses?.length).length,2)
  assert.equal(aartis.filter(item=>!item.verses?.length).length,79)
  assert.ok(aartis.every(item=>item.composition!=='original'))
  const legacy={id:'ganesh-aarti',title:'Ganesh Aarti',category:'aarti',composition:'original',verses:['Removed test text']}
  db.prepare('INSERT INTO managed_catalog VALUES (?,?,?,?,?)').run('library',legacy.id,JSON.stringify(legacy),'staff','2026-12-30')
  const legacyCatalog=await (await get('/api/catalog')).json()
  assert.equal(legacyCatalog.prayers.find(item=>item.id===legacy.id).verses,undefined)
  const credentials={email:'worker-test@example.test',password:'worker-test-password'}
  await post('register',{...credentials,name:'QA'})
  const login=await post('login',credentials)
  assert.equal(login.status,200)
  const cookie=login.headers.get('set-cookie')
  assert.match(cookie,/; Secure/)
  const session=await worker.fetch(new Request(url+'/api/session',{headers:{Cookie:cookie.split(';')[0]}}),{DB})
  assert.equal((await session.json()).user.email,credentials.email)
  assert.ok(db.prepare('SELECT count(*) AS n FROM sessions').get().n>0)
  const originalFetch=globalThis.fetch
  t.after(()=>{globalThis.fetch=originalFetch})
  const forecast=()=>get('/api/weather').then(response=>response.json())
  globalThis.fetch=async()=>Response.json({properties:{timeseries:[{time:'2027-01-01T03:00:00Z',data:{instant:{details:{air_temperature:22}}}}]}})
  assert.equal((await forecast()).days[0].temperature,22)
  for(const provider of [async()=>Response.json({}),async()=>new Response(null,{status:503}),async()=>{throw new Error('offline')}]){
    globalThis.fetch=provider
    const result=await forecast()
    assert.equal(result.unavailable,true)
    assert.deepEqual(result.days,[])
  }
})
