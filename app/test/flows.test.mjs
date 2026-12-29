import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID, pbkdf2Sync } from 'node:crypto'

test('devotee, Pandit and operations complete a proxy pooja', async t => {
  const data = await mkdtemp(join(tmpdir(),'avantika-'))
  const setupPassword='test-initial-password'
  const setupEmail='super-admin@example.test'
  const digest='pbkdf2:100000:test-salt:'+pbkdf2Sync(setupPassword,'test-salt',100000,32,'sha256').toString('hex')
  const child = spawn(process.execPath,['server.mjs'],{
    cwd:new URL('../',import.meta.url),
    env:{...process.env,PORT:'0',AVANTIKA_DATA:data,PANDIT_CODE:'test-pandit-invite',ADMIN_CODE:'test-admin-invite',SUPERADMIN_EMAIL:setupEmail,SUPERADMIN_DIGEST:digest},
    stdio:['ignore','pipe','inherit']
  })
  t.after(async()=>{
    if (child.exitCode === null) {
      child.kill()
      await once(child,'exit')
    }
    await rm(data,{recursive:true,force:true})
  })
  const url = await new Promise((resolve,reject)=>{
    let output = ''
    const timer = setTimeout(()=>reject(new Error('Server did not start.')),10000)
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Server exited: '+code))})
    child.stdout.on('data',chunk=>{
      output += chunk
      const address = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if (address) {clearTimeout(timer);resolve(address)}
    })
  })

  async function call(path,method='GET',body,cookie,expected=200) {
    const headers = {...(body&&{'Content-Type':'application/json'}),...(cookie&&{Cookie:cookie})}
    const response=await fetch(url+'/api/'+path,{method,headers,body:body?JSON.stringify(body):undefined})
    const json=await response.json()
    if (Array.isArray(expected)) assert.ok(expected.includes(response.status),JSON.stringify(json))
    else assert.equal(response.status,expected,JSON.stringify(json))
    return {...json,httpStatus:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0]}
  }
  const register=(role,code)=>call('register','POST',{name:role,email:role+'@example.test',password:'test-password',role,code})
  const devotee=await register('devotee')
  const pandit=await register('pandit','test-pandit-invite')
  const operations=await register('admin','test-admin-invite')
  await t.test('guest report persists in SQLite and follows the staff moderation lifecycle',async()=>{
    const endpoint='companion/lost-found'
    const draft={type:'lost-item',title:'QA scarf',description:'Plain scarf',place:'Desk',contactName:'QA Visitor',contactPhone:'0000000000'}
    await call(endpoint,'POST',{...draft,title:''},null,400)
    const report=await call(endpoint,'POST',draft,null,201)
    const db=new DatabaseSync(join(data,'avantika.sqlite'),{readOnly:true})
    try {
      const stored=()=>JSON.parse(db.prepare('SELECT payload FROM managed_catalog WHERE section=? AND id=?').get('lost-found',report.id).payload)
      assert.equal(stored().status,'pending')
      assert.equal((await call(endpoint)).reports.length,0)
      for(const actor of [null,devotee.cookie,pandit.cookie])
        await call('admin/lost-found','GET',null,actor,403)
      const login=await call('login','POST',{email:'admin@example.test',password:'test-password'})
      assert.equal((await call('session','GET',null,login.cookie)).user.role,'admin')
      assert.equal((await call('admin/lost-found','GET',null,login.cookie)).rows[0].contactPhone,draft.contactPhone)
      for(const status of ['approved','rejected']){
        await call('admin/lost-found','PATCH',{id:report.id,status},login.cookie)
        assert.equal(stored().status,status)
        const {reports}=await call(endpoint)
        assert.deepEqual(reports.map(row=>row.id),status==='approved'?[report.id]:[])
        for(const row of reports) assert.ok(!('contactName' in row || 'contactPhone' in row))
      }
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
      assert.equal(db.prepare('PRAGMA quick_check').get().quick_check,'ok')
      await call('logout','POST',null,login.cookie)
      assert.equal((await call('session','GET',null,login.cookie)).user,null)
    } finally { db.close() }
  })
  await call('register','POST',{name:'Unauthorized',email:'blocked@example.test',password:'test-password',role:'admin',code:'wrong'},null,403)
  assert.equal((await fetch(url+'/')).status,200)
  assert.equal((await fetch(url+'/hero.webp')).status,200)
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
  const id=randomUUID()
  const draft={id,kind:'pooja',service:'rudrabhishek',name:'Devotee',mode:'proxy',date,language:'Hindi',sankalp:'Family prayer',deliver:true,pincode:'456001',address:'Example address'}
  await call('requests','POST',{...draft,pincode:'45600'},devotee.cookie,400)
  await call('requests','POST',draft,devotee.cookie,201)
  await call('requests','POST',draft,devotee.cookie)
  const other=await call('register','POST',{name:'Other',email:'other@example.test',password:'test-password'})
  assert.equal((await call('requests','GET',null,other.cookie)).requests.length,0)
  assert.equal((await call('requests','GET',null,pandit.cookie)).requests[0].details.sankalp,undefined)
  const action=(expected,values,account,status)=>call('requests/'+id,'PATCH',{expected,action:'advance',...values},account.cookie,status)
  await action('Requested',{},devotee,403)
  await action('Requested',{assignee:pandit.user.id},operations)
  await action('Requested',{},pandit,409)
  assert.equal((await call('requests','GET',null,pandit.cookie)).requests[0].details.sankalp,'Family prayer')
  await action('Assigned',{confirmedDate:date,confirmedTime:'10:00'},pandit)
  await action('Muhurat confirmed',{},pandit)
  await action('Ritual in progress',{video:'javascript:alert(1)'},pandit,400)
  await action('Ritual in progress',{video:'https://example.test/video'},pandit)
  await action('Video ready',{},pandit,403)
  await action('Video ready',{},operations)
  await action('Prasad packed',{AWB:'DEMO123',tracking:'https://example.test/track'},operations)
  await action('Dispatched',{},operations)
  const {requests:[order]}=await call('requests','GET',null,devotee.cookie)
  assert.equal(order.status,'Delivered')
  assert.equal(order.details.total,2199)
  assert.equal(order.details.awb,'DEMO123')
  assert.equal(order.history.length,8)

  const support=randomUUID()
  await call('requests','POST',{id:support,kind:'support',name:'Devotee',subject:'Video question',note:'Where is my video?'},devotee.cookie,201)
  assert.ok(!(await call('requests','GET',null,pandit.cookie)).requests.some(row=>row.id===support))
  assert.equal((await call('requests/'+support,'PATCH',{expected:'Requested',result:'Open your tracking page.'},operations.cookie)).status,'Resolved')

  const pledge=randomUUID()
  await call('requests','POST',{id:pledge,kind:'daan',name:'Devotee',service:'Gau Seva',amount:101},devotee.cookie,201)
  const cancelled=await call('requests/'+pledge,'PATCH',{expected:'Requested',action:'cancel'},devotee.cookie)
  assert.equal(cancelled.status,'Cancelled')

  const videoOnly=randomUUID()
  await call('requests','POST',{...draft,id:videoOnly,deliver:false},devotee.cookie,201)
  for (const [expected,fields] of [
    ['Requested',{}],['Assigned',{confirmedDate:date,confirmedTime:'10:00'}],['Muhurat confirmed',{}],
    ['Ritual in progress',{video:'https://example.test/video'}]
  ]) await call('requests/'+videoOnly,'PATCH',{expected,...fields},pandit.cookie)
  await call('requests/'+videoOnly,'PATCH',{expected:'Video ready'},operations.cookie,409)
  const devotional=await call('devotional')
  const mangal=devotional.temples.find(temple=>temple.id==='mangalnath')
  assert.equal(mangal.state,'Madhya Pradesh')
  assert.ok(mangal.rituals.includes('mangal-bhaat-puja'))
  assert.ok(devotional.temples.some(temple=>temple.id==='mahakal'))
  assert.ok(devotional.temples.some(temple=>temple.id==='prem-mandir'))
  const photoPath='photos/temples/mangalnath'
  const photo='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII='
  const replacement='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR42mNkAAAAJgAi8joaTgAAAABJRU5ErkJggg=='
  await call(photoPath,'PATCH',{data:photo},devotee.cookie,403)
  await call(photoPath,'PATCH',{data:btoa('<svg/>')},operations.cookie,400)
  for(const data of [photo,replacement]){
    assert.equal((await call(photoPath,'PATCH',{data},operations.cookie)).managedPhoto,'/api/'+photoPath)
    const publicPhoto=await fetch(url+'/api/'+photoPath)
    assert.equal(publicPhoto.status,200)
    assert.equal(publicPhoto.headers.get('content-type'),'image/png')
    assert.equal(Buffer.from(await publicPhoto.arrayBuffer()).toString('base64'),data)
    assert.equal((await call('devotional')).temples.find(row=>row.id==='mangalnath').managedPhoto,'/api/'+photoPath)
  }
  await call(photoPath,'PATCH',{data:null},operations.cookie)
  await call(photoPath,'GET',null,null,404)
  assert.equal((await call('devotional')).temples.find(row=>row.id==='mangalnath').managedPhoto,null)
  const initialBlogs=(await call('blogs')).posts
  assert.ok(initialBlogs.length>0)
  const blogFields={title:'Test press item',category:'newspaper',credit:'Test publication',body:'Test coverage.',source:'https://example.test/article',status:'draft'}
  await call('admin/blogs','POST',blogFields,devotee.cookie,403)
  await call('admin/blogs','POST',{...blogFields,photoData:'invalid'},operations.cookie,400)
  assert.equal((await call('admin/blogs','GET',null,operations.cookie)).rows.length,initialBlogs.length)
  const {id:blogId}=await call('admin/blogs','POST',{...blogFields,photoData:photo},operations.cookie,201)
  const blogPhoto='photos/blogs/'+blogId
  assert.equal((await call('blogs')).posts.length,initialBlogs.length)
  await call(blogPhoto,'GET',null,null,404)
  assert.equal((await fetch(url+'/api/'+blogPhoto,{headers:{Cookie:operations.cookie}})).status,200)
  await call('admin/blogs','PATCH',{...blogFields,id:blogId,status:'published',photoData:replacement},operations.cookie)
  assert.ok((await call('catalog')).blogs.some(post=>post.id===blogId))
  assert.equal((await call('blogs')).posts.find(post=>post.id===blogId).managedPhoto,'/api/'+blogPhoto)
  assert.equal(Buffer.from(await (await fetch(url+'/api/'+blogPhoto)).arrayBuffer()).toString('base64'),replacement)
  await call('admin/blogs','PATCH',{...blogFields,id:blogId,status:'published',photoData:null},operations.cookie)
  assert.equal((await call('blogs')).posts.find(post=>post.id===blogId).managedPhoto,null)
  await call('admin/blogs','DELETE',{id:blogId},operations.cookie)
  const sampleId=initialBlogs[0].id
  await call('admin/blogs','DELETE',{id:sampleId},operations.cookie)
  assert.ok(!(await call('catalog')).blogs.some(post=>post.id===sampleId))
  await call('admin/blogs','DELETE',{id:sampleId},operations.cookie,404)
  assert.equal((await call('blogs')).posts.length,initialBlogs.length-1)
  await call('photos/site/home-hero','PATCH',{data:photo},operations.cookie)
  assert.equal((await call('catalog')).sitePhotos[0].managedPhoto,'/api/photos/site/home-hero')
  await call('photos/site/home-hero','PATCH',{data:null},operations.cookie)
  assert.equal((await call('catalog')).sitePhotos[0].managedPhoto,null)
  const venueRequest={...draft,id:randomUUID(),service:'mangal-bhaat-puja',venue:'mangalnath',deliver:false}
  await call('requests','POST',{...venueRequest,venue:'prem-mandir'},devotee.cookie,400)
  await call('requests','POST',venueRequest,devotee.cookie,201)
  assert.equal((await call('requests','GET',null,devotee.cookie)).requests.find(row=>row.id===venueRequest.id).details.temple,'Mangalnath Temple')
  await call('mandir','GET',null,null,401)
  await call('mandir','PUT',{deity:'Shiva'},devotee.cookie)
  await call('mandir','POST',{offering:'Diya'},devotee.cookie)
  await call('mandir','POST',{offering:'Diya'},devotee.cookie)
  assert.equal((await call('mandir','GET',null,devotee.cookie)).activity[0].total,2)
  assert.equal((await call('mandir','GET',null,other.cookie)).deity,null)
  const reflection=await call('community','POST',{title:'Reflection',text:'A quiet moment.'},devotee.cookie,201)
  assert.equal((await call('community')).posts.length,0)
  await call('community/'+reflection.id,'PATCH',{state:'Published'},devotee.cookie,403)
  await call('community/'+reflection.id,'PATCH',{state:'Published'},operations.cookie)
  assert.equal((await call('community')).posts[0].title,'Reflection')
  await call('devotional/content','POST',{category:'darshan',title:'Temple darshan',text:'A published recording.',
    temple:'mahakal',url:'https://example.test/darshan'},operations.cookie,201)
  assert.ok((await call('devotional')).content.some(item=>item.title==='Temple darshan'))
  const offering=randomUUID()
  await call('requests','POST',{id:offering,kind:'chadhava',service:'flower',temple:'mahakal',sankalp:'Family prayer',name:'Devotee'},devotee.cookie,201)
  await call('requests/'+offering,'PATCH',{expected:'Requested'},pandit.cookie)
  await call('requests/'+offering,'PATCH',{expected:'Assigned',result:'Flowers offered.'},pandit.cookie)
  assert.equal((await call('requests','GET',null,devotee.cookie)).requests.find(item=>item.id===offering).status,'Completed')
  const shop=randomUUID()
  await call('requests','POST',{id:shop,kind:'store',service:'mala',amount:2,name:'Devotee'},devotee.cookie,201)
  const solar=await call('solar?city=Varanasi&date=2026-11-22')
  assert.equal(solar.city,'Varanasi')
  assert.ok(solar.sunrise>='06:10'&&solar.sunrise<='06:30')
  assert.ok(solar.sunset>='17:00'&&solar.sunset<='17:20')
  await call('solar?city=Invalid&date=2026-11-22','GET',null,null,400)

  const product={id:'test-mala',name:'Test mala',description:'QA only',price:100,stock:2,active:true}
  await call('shop/products','PUT',product,devotee.cookie,403)
  await call('shop/products','PUT',product,operations.cookie)
  await call('shop/cart','PUT',{product:product.id,quantity:2},devotee.cookie)
  await call('shop/cart','PUT',{product:product.id,quantity:2},other.cookie)
  const retail={id:randomUUID(),name:'QA Devotee',address:'Sample test address',pin:'456001',total:200}
  const attempts=[{body:retail,owner:devotee},{body:{...retail,id:randomUUID()},owner:other}]
  const results=await Promise.all(attempts.map(({body,owner})=>call('shop/orders','POST',body,owner.cookie,[201,409])))
  assert.deepEqual(results.map(row=>row.httpStatus).sort(),[201,409])
  const winnerIndex=results.findIndex(row=>row.httpStatus===201)
  const {body:won,owner:winner}=attempts[winnerIndex]
  const loser=attempts[1-winnerIndex].owner
  assert.match(results[1-winnerIndex].error,/prices or stock changed/)
  await call('shop/orders','POST',won,winner.cookie)
  assert.equal((await call('shop/cart','GET',null,winner.cookie)).items.length,0)
  assert.equal((await call('shop/orders','GET',null,loser.cookie)).orders.length,0)
  await call('shop/orders/'+won.id,'PATCH',{expected:'Submitted',action:'advance'},operations.cookie)
  await call('shop/orders/'+won.id,'PATCH',{expected:'Confirmed',action:'cancel'},winner.cookie)
  assert.equal((await call('shop/products')).products[0].stock,2)
  assert.equal((await call('shop/orders','GET',null,winner.cookie)).orders[0].status,'Cancelled')

  const event=await call('events','POST',{kind:'chadhava',service:'flower',temple:'mahakal',day:date,title:'QA Temple Event',description:'QA only'},operations.cookie,201)
  const linked=randomUUID()
  await call('requests','POST',{id:linked,kind:'chadhava',service:'flower',campaign:event.id,name:'Devotee',sankalp:'QA test'},devotee.cookie,201)
  assert.equal((await call('requests','GET',null,devotee.cookie)).requests.find(r=>r.id===linked).details.event,'QA Temple Event')
  await call('events/'+event.id,'PATCH',{active:false},operations.cookie)
  assert.equal((await call('events')).events.length,0)
  await call('requests','POST',{id:randomUUID(),kind:'chadhava',service:'flower',campaign:event.id,name:'Devotee',sankalp:'QA test'},devotee.cookie,409)
  const packageId=randomUUID()
  const packageDraft={...draft,id:packageId,service:'ujjain-stay-semi-private',guests:'2',packageNotes:'Vegetarian meals'}
  await call('requests','POST',{...packageDraft,guests:'31'},devotee.cookie,400)
  await call('requests','POST',packageDraft,devotee.cookie,201)
  const packageRequest=(await call('requests','GET',null,devotee.cookie)).requests.find(row=>row.id===packageId)
  assert.equal(packageRequest.details.package,'Semi-private')
  assert.equal(packageRequest.requestType,'stay')
  assert.equal(packageRequest.details.guests,2)
  assert.equal(packageRequest.details.mode,'visit')
  assert.equal(packageRequest.details.preferences,'Vegetarian meals')
  assert.equal(packageRequest.details.total,null)
  const tourId=randomUUID()
  await call('requests','POST',{...packageDraft,id:tourId,service:'tour-ujjain-darshan',sankalp:''},devotee.cookie,201)
  const tourRequest=(await call('requests','GET',null,devotee.cookie)).requests.find(row=>row.id===tourId)
  assert.equal(tourRequest.details.package,'Ujjain Darshan')
  assert.equal(tourRequest.requestType,'tour')
  const {requests:operationsQueue,statuses:queueStatuses}=await call('requests','GET',null,operations.cookie)
  for(const status of ['Requested','Completed','Cancelled','Assigned','Delivered','Resolved'])assert.ok(queueStatuses.includes(status))
  assert.equal(operationsQueue.find(row=>row.id===packageId).requestType,'stay')
  assert.equal(operationsQueue.find(row=>row.id===tourId).requestType,'tour')
  assert.equal(operationsQueue.find(row=>row.id===id).requestType,'pooja')
  assert.equal(tourRequest.details.total,null)
  await call('admin/users','GET',null,devotee.cookie,403)
  await call('admin/library','POST',{title:'Denied'},pandit.cookie,403)
  const catalogEntries=[
    ['pandits',{name:'QA Pandit',topics:'Rituals',intro:'Test introduction'}],
    ['poojas',{name:'QA Pooja',category:'Test',place:'Ujjain',description:'Test pooja',fee:'123'}],
    ['tours',{name:'QA Tour',place:'Ujjain',description:'Test tour',duration:'1 day',tourCategory:'Pilgrimage',itinerary:'Morning | Temple visit',highlights:'Temple'}],
    ['temples',{name:'QA Temple',city:'Ujjain',state:'Madhya Pradesh',deity:'Shiva',description:'Test temple',practices:'Darshan'}],
    ['library',{title:'QA Reading',category:'aarti',summary:'Test reading',verses:'First stanza'}]
  ]
  for(const [section,fields] of catalogEntries){
    const {id:entryId}=await call('admin/'+section,'POST',fields,operations.cookie,201)
    const key=section==='library'?'title':'name'
    await call('admin/'+section,'PATCH',{...fields,id:entryId,[key]:'Edited '+fields[key]},operations.cookie)
    const collection=section==='temples'?(await call('devotional')).temples:(await call('catalog'))[section==='library'?'prayers':section==='pandits'?'pandits':'rituals']
    assert.equal(collection.find(row=>row.id===entryId)[key],'Edited '+fields[key])
  }
  await call('events/'+event.id,'PATCH',{title:'Updated QA Event',description:'Edited itinerary',day:date},operations.cookie)
  assert.equal((await call('events','GET',null,operations.cookie)).events.find(row=>row.id===event.id).title,'Updated QA Event')
  const managedUser=await call('admin/users','POST',{name:'QA User',email:'managed@example.test',password:'test-managed-password',role:'devotee'},operations.cookie,201)
  await call('admin/users','PATCH',{id:managedUser.id,name:'Edited QA User'},operations.cookie)
  const accounts=await call('admin/users?q=managed%40example.test','GET',null,operations.cookie)
  assert.deepEqual(accounts.users,[{id:managedUser.id,name:'Edited QA User',email:'managed@example.test',role:'devotee'}])
  const initial=await call('login','POST',{email:setupEmail,password:setupPassword})
  assert.equal(initial.user.role,'superadmin')
  assert.equal(initial.user.passwordChangeNeeded,true)
  await call('admin/users','GET',null,initial.cookie,403)
  const elevated=await call('change-initial-password','POST',{password:'new-test-password'},initial.cookie)
  assert.equal(elevated.user.passwordChangeNeeded,undefined)
  await call('login','POST',{email:setupEmail,password:setupPassword},null,401)
  const newAdmin={name:'QA Added Admin',email:'added-admin@example.test',password:'test-added-admin-password',role:'admin'}
  await call('admin/users','POST',newAdmin,operations.cookie,400)
  await call('admin/users','POST',newAdmin,elevated.cookie,201)
  assert.equal((await call('login','POST',newAdmin)).user.role,'admin')
  await call('logout','POST',null,devotee.cookie)
  await call('requests','GET',null,devotee.cookie,401)
})
