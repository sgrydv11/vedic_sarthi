import { managedCatalog, hasOperationsAccess, staffCatalogFields, staffContent, blogCategories } from './admin.mjs'
import { devotionalApi, topics } from './devotional.mjs'
import { retailApi } from './retail.mjs'
import { solarCities, solarTimes } from './solar.mjs'
const hex = bytes => Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('')
const random = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)))
const randomUUID = () => crypto.randomUUID()
const encoder = new TextEncoder()
async function passwordDigest(password,salt,iterations) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:encoder.encode(salt),iterations,hash:'SHA-256'},key,256)))
}
async function hash(password,rounds) {
  const salt=random(16)
  return 'pbkdf2:'+rounds+':'+salt+':'+await passwordDigest(password,salt,rounds)
}
async function verify(password,stored,verifyLegacy) {
  const parts=stored.split(':')
  const [format,rounds,salt,digest]=parts.length===3?[parts[0],600000,...parts.slice(1)]:parts
  if (format!=='pbkdf2') return verifyLegacy?.(password,stored)||false
  const iterations=Number(rounds)
  if (![100000,600000].includes(iterations)) return false
  const actual=await passwordDigest(password,salt,iterations)
  if (!digest || digest.length!==actual.length) return false
  let difference=0
  for (let i=0;i<actual.length;i++) difference|=actual.charCodeAt(i)^digest.charCodeAt(i)
  return difference===0
}
const tokenHash = async token => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(token))))
const timeZone = 'Asia/Kolkata'
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date())
const statuses = {
  pooja: ['Requested', 'Assigned', 'Muhurat confirmed', 'Ritual in progress', 'Video ready', 'Prasad packed', 'Dispatched', 'Delivered'],
  daan: ['Requested', 'Assigned', 'Completed'],
  chadhava: ['Requested', 'Assigned', 'Completed'],
  store: ['Requested', 'Assigned', 'Completed'],
  consultation: ['Requested', 'Assigned', 'Scheduled', 'Completed'],
  astrology: ['Requested', 'Assigned', 'Completed'],
  support: ['Requested', 'Resolved']
}
const requestStatuses = [...new Set(Object.values(statuses).flat()),'Cancelled']
function fail(status, message) { throw Object.assign(new Error(message), { status }) }
const astroThemes={Mercury:'communication, learning, analysis and commercial decisions',Moon:'home, emotions, family and public visibility',Sun:'leadership, confidence and responsibility',Mars:'initiative, competition and disciplined action',Jupiter:'education, mentors, expansion and opportunity',Venus:'relationships, creativity, comfort and collaboration',Saturn:'structure, patience and long-term work',Rahu:'new environments, ambition and careful choices',Ketu:'simplification, reflection and spiritual focus'}
function astroText(value,fallback='—'){
  if(value===null||value===undefined||value==='')return fallback
  if(typeof value==='string'||typeof value==='number')return String(value)
  if(typeof value==='object'){
    const name=value.name||value.nakshatra||value.lord||value.planet||value.sign||value.rashi||value.label
    const pada=value.pada??value.nakshatra_pada??value.nakshatraPada
    if(name)return String(name)+(pada!==undefined&&pada!==null?` (Pada ${pada})`:'')
    try{return JSON.stringify(value)}catch{return fallback}
  }
  return String(value)
}
function astroEvidence(data={}){
  const big=data.summary?.big_three||{}
  const vedic=data.charts?.vedic||{}
  const dasha=vedic.vimshottari_dasha||{}
  const rows=[]
  if(big.sun||big.moon||big.ascendant) rows.push(`Sun: ${big.sun||'—'} · Moon: ${big.moon||'—'} · Ascendant: ${big.ascendant||'—'}`)
  if(vedic.janma_nakshatra) rows.push(`Janma Nakshatra: ${astroText(vedic.janma_nakshatra)}`)
  const maha=dasha.current_mahadasha||{}
  const antar=dasha.current_antardasha||{}
  if(maha.lord||antar.lord) rows.push(`Vimshottari: ${maha.lord||'—'} Mahadasha${antar.lord?` / ${antar.lord} Antardasha`:''}${maha.start||maha.end?` (${maha.start||'—'} to ${maha.end||'—'})`:''}`)
  const charts=vedic.divisional_charts||vedic.vargas||{}
  if(charts&&typeof charts==='object'){
    const names=Object.keys(charts).filter(key=>/^d?(1|2|3|4|7|9|10|12|16|20|24|27|30|40|45|60)$/i.test(key))
    if(names.length) rows.push(`Divisional charts available: ${names.map(name=>name.toUpperCase().startsWith('D')?name.toUpperCase():'D'+name).join(', ')}`)
  }
  return rows.slice(0,8)
}
function astroIntent(question=''){
  const q=question.toLowerCase()
  const routes=[
    ['career',/job|career|promotion|salary|work|employment|naukri|career|करियर|नौकरी/],
    ['business',/business|startup|entrepreneur|partnership|व्यवसाय|बिजनेस/],
    ['finance',/money|finance|wealth|income|loan|property|vehicle|paisa|धन|पैसा|प्रॉपर्टी/],
    ['relationship',/love|relationship|marriage|shaadi|partner|रिश्ता|विवाह|शादी/],
    ['foreign',/abroad|foreign|onsite|visa|overseas|विदेश/],
    ['education',/study|education|exam|learning|college|पढ़ाई|शिक्षा/],
    ['family',/family|parent|child|children|mother|father|परिवार|माता|पिता|संतान/],
    ['health',/health|illness|disease|wellbeing|स्वास्थ्य|बीमारी/],
    ['spiritual',/spiritual|meditation|mantra|remedy|पूजा|मंत्र|आध्यात्मिक/]
  ]
  const found=routes.filter(([,pattern])=>pattern.test(q)).map(([name])=>name)
  const timing=/when|kab|timing|next|future|upcoming|recent|change|aage|hoga|होगा|कब|भविष्य/.test(q)
  return {categories:found.length?found:['general'],timing}
}
function astroSummary(payload,question){
  const data=payload?.results?.find(item=>item.ok)?.data||{}
  const evidence=astroEvidence(data)
  const [placement,nakshatra,dasha]=evidence
  const parts=[]
  if(placement)parts.push(`Your calculated placements are ${placement}.`)
  if(nakshatra)parts.push(`Your ${nakshatra.toLowerCase()}.`)
  if(dasha)parts.push(`Your current Vimshottari period is ${dasha.replace(/^Vimshottari:\s*/,'')}.`)
  if(payload.detected_mode)parts.push(`This question was routed to ${payload.detected_mode} analysis.`)
  if(payload.rationale)parts.push(payload.rationale)
  return (parts.join(' ')||'The chart was computed, but no concise summary fields were returned.')+' This is a grounded traditional-astrology reading, not a guarantee or professional medical, legal or financial advice.'
}
function astroReadableFallback(payload,data,question){
  const big=data.summary?.big_three||{}
  const vedic=data.charts?.vedic||{}
  const dasha=vedic.vimshottari_dasha||{}
  const maha=dasha.current_mahadasha||{}
  const antar=dasha.current_antardasha||{}
  const placements=`Surya ${astroText(big.sun)}, Chandra ${astroText(big.moon)} aur Lagna ${astroText(big.ascendant)}`
  const nakshatra=vedic.janma_nakshatra?astroText(vedic.janma_nakshatra):'available nahi'
  const period=maha.lord?`${astroText(maha.lord)} Mahadasha${antar.lord?` / ${astroText(antar.lord)} Antardasha`:''}`:'current Vimshottari period available nahi'
  const dates=maha.start||maha.end?` (${maha.start||'—'} se ${maha.end||'—'})`:''
  const theme=astroThemes[maha.lord]||'apni priorities ko samajhne aur measured decisions lene'
  return `## Direct answer\n\nAapki kundli ke hisaab se **${placements}**. Janma Nakshatra **${nakshatra}** hai.\n\n### 1. Kundli snapshot\n\n- **Surya:** ${astroText(big.sun)}\n- **Chandra:** ${astroText(big.moon)}\n- **Lagna:** ${astroText(big.ascendant)}\n- **Janma Nakshatra:** ${nakshatra}\n\n### 2. Abhi ka Dasha phase\n\n- **Active period:** ${period}${dates}\n- **Traditional focus:** ${theme}.\n- Is phase ko samajhne ke liye Dasha lord ki natal house placement, dignity aur current transits ko saath mein dekhna zaroori hai.\n\n### 3. Aapke sawal ka reading focus\n\nAapne poocha: **${question}**. Astro Guru ne iske liye **${payload.detected_mode||'natal chart'}** ke saath current transit context dekha hai.\n\n- Jo factors chart mein clearly calculated hain, unhe facts ke roop mein dikhaya gaya hai.\n- Life events ko fixed ya guaranteed nahi maana gaya hai.\n- Strong timing tabhi batayi jayegi jab Dasha, transit aur relevant house indicators ek saath align karein.\n\n### 4. Practical guidance\n\n- Is period mein apne priorities ko likhkar step-by-step decisions lein.\n- Career, money, health ya relationship ke bade faislon mein real-world information aur expert advice bhi use karein.\n- Agla sawal specific rakhein—jaise **career growth**, **job change**, **marriage timing** ya **foreign opportunity**—taaki reading targeted ho.\n\n### Calculation note\n\nRashi, nakshatra aur Dasha dates calculated chart facts hain; unka interpretation traditional Jyotish framework mein hai. Yeh guarantee ya medical, legal ya financial advice nahi hai.`
}
function astroAnswer(payload,data,question){
  const candidate=payload?.answer||payload?.response||payload?.message||payload?.interpretation||data?.answer||data?.interpretation
  const machineSummary=typeof candidate==='string'&&/Your calculated placements are|This question was routed|Computed placements:|grounded traditional-astrology reading/i.test(candidate)
  if(typeof candidate==='string'&&candidate.trim()&&!machineSummary){
    const answer=candidate.trim()
    return /^#{1,3}\s|^\d+[.)]\s/m.test(answer)?answer:'## Direct answer\n\n'+answer
  }
  return astroReadableFallback(payload,data,question)||'## Direct answer\n\n'+astroSummary(payload,question)
}
async function astroGuru(input){
  const question=field(input,'question',800,true)
  const birthDate=field(input,'birthDate',20,true)
  const birthTime=field(input,'birthTime',10,false)
  const city=field(input,'city',160,true)
  const sessionId=field(input,'sessionId',160,false)
  const name=field(input,'name',120,false)
  const analysisDate=field(input,'analysisDate',20,false)||new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date())
  const intent=astroIntent(question)
  const parsedDate=/^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if(!parsedDate)fail(400,'Enter birth date as YYYY-MM-DD.')
  let geo={lat:Number(input.lat),lng:Number(input.lng),tz:field(input,'tz',80,false)}
  if(![geo.lat,geo.lng].every(Number.isFinite))try{
    const response=await fetch('https://astro-api-a2rc.onrender.com/geocode?city='+encodeURIComponent(city))
    if(!response.ok)throw new Error('Birth city was not found.')
    geo=await response.json()
  }catch(error){fail(502,error.message||'Astrology geocoding is temporarily unavailable.')}
  const hour=birthTime?Number(birthTime.slice(0,2)):12
  const minute=birthTime?Number(birthTime.slice(3,5)):0
  const profile={year:Number(parsedDate[1]),month:Number(parsedDate[2]),day:Number(parsedDate[3]),hour,minute,lat:Number(geo.lat??geo.latitude),lng:Number(geo.lng??geo.longitude),tz:geo.tz||geo.timezone||'UTC',time_known:Boolean(birthTime),systems:['western','vedic']}
  if(![profile.lat,profile.lng].every(Number.isFinite))fail(502,'The birth city did not return usable coordinates.')
  let response
  const routedQuestion=`LATEST USER QUESTION (answer only this, do not repeat or reuse the previous answer): ${question}\nAnalysis date: ${analysisDate}\nIntent categories: ${intent.categories.join(', ')}${intent.timing?'\nGive dated, approximate windows for the requested period (7 days, 30 days, 3 months, 6 months or 12 months as appropriate), while clearly separating astronomical dates from uncertain traditional interpretations.':''}\nAnswer in concise Hinglish using Markdown. Start with a numbered or ## heading that directly answers the latest question. Explain the active Dasha/Antardasha/Pratyantardasha change, the relevant planet, house and verified natal placement, then add a dated heading such as **4–22 December 2026 ke possible effects:** followed by 4–8 practical bullet points. End with supportive guidance and a short uncertainty note. Show the calculated astrological evidence used, mention conflicting or missing indicators, and never invent placements, exact personal event dates, certainty, medical diagnoses or guaranteed outcomes.`
  try{response=await fetch('https://astro-api-a2rc.onrender.com/interact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:routedQuestion}],...(sessionId?{session_id:sessionId}:{}),profile:{...profile,...(name?{name}: {})},max_context_tokens:7000})})}catch(error){fail(502,'Astro Guru is temporarily unavailable. Please try again.')}
  const payload=await response.json().catch(()=>null)
  if(!response.ok||!payload)fail(502,payload?.detail||'Astro Guru could not compute the chart.')
  const data=payload?.results?.find(item=>item.ok)?.data||{}
  return {answer:astroAnswer(payload,data,question),question,profile,analysisDate,intent,detectedMode:payload.detected_mode,actions:payload.actions_run,evidence:astroEvidence(data),results:payload.results,sessionId:payload.session_id}
}
function send(res, value, status = 200) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
  res.end(JSON.stringify(value))
}
async function read(req,limit=24000) {
  if (!req.headers['content-type']?.startsWith('application/json')) fail(415, 'Use application/json.')
  const parts = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > limit) fail(413, 'Request is too large.')
    parts.push(chunk)
  }
  try {
    const parsed = JSON.parse(await new Blob(parts).text())
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {}
  fail(400, 'Provide a valid request.')
}
function decodePhoto(data) {
  if(typeof data!=='string'||data.length>699052)fail(400,'Choose a JPEG, PNG or WebP photo up to 512 KB.')
  let bytes
  try {bytes=Uint8Array.from(atob(data),char=>char.charCodeAt(0))} catch {fail(400,'Invalid photo file.')}
  if(bytes.length>524288)fail(400,'Choose a photo up to 512 KB.')
  const prefix=hex(bytes.slice(0,12))
  const type=prefix.startsWith('ffd8ff')?'image/jpeg':
    prefix.startsWith('89504e470d0a1a0a')?'image/png':
    prefix.startsWith('52494646')&&prefix.endsWith('57454250')?'image/webp':null
  if(!type)fail(400,'Choose a JPEG, PNG or WebP photo.')
  return {bytes,type}
}
function photoPayload(data){
  if(data!==null)decodePhoto(data)
  return JSON.stringify(data===null?{}:{data})
}
function field(data, key, max, required = false) {
  const value = typeof data[key] === 'string' ? data[key].trim() : ''
  if (value.length > max || (required && !value)) fail(400, 'Check the ' + key + ' field.')
  return value
}
function date(data, key, future = false) {
  const value = field(data, key, 10, true)
  const parsed = new Date(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+parsed) ||
      parsed.toISOString().slice(0,10) !== value || (future && value < today())) fail(400, 'Enter a valid ' + key + '.')
  return value
}
function href(data, key, required = true) {
  const value = field(data, key, 1800, required)
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {}
  fail(400, 'Enter an HTTPS link.')
}
const passwordChangeNeeded=user=>Boolean(user?.password?.startsWith('temporary$'))
const view = ({id,name,email,role,password}) => ({id,name,email,role,...(passwordChangeNeeded({password})?{passwordChangeNeeded:true}:{})})
const requestView = row => ({...row, details:JSON.parse(row.details),history:JSON.parse(row.history)})
function booking(catalog, kind, input, topics) {
  const name = field(input,'name',100,true)
  let participation
  if (['pooja','chadhava'].includes(kind)) {
    const family=field(input,'family',250)
    const participants=field(input,'participants',20)||(family?'Family':'Individual')
    if (!['Individual','Family'].includes(participants)) fail(400,'Choose individual or family participation.')
    if (participants==='Family'&&!family) fail(400,'Enter the names of the additional family members.')
    participation={participants,family}
  }
  if (kind === 'pooja') {
    const ritual = catalog.rituals.find(item => item.id === input.service)
    if (!ritual) fail(400,'Choose a ritual.')
    if(ritual.stayPackage||ritual.tour){
      const guests=Number(field(input,'guests',2,true))
      if(!Number.isInteger(guests)||guests<1||guests>30)fail(400,'Enter a guest count from 1 to 30.')
      return [ritual.name,{name,...participation,mode:'visit',date:date(input,'date',true),package:ritual.stayPackage?.tier||ritual.name,packageType:ritual.stayPackage?'stay':'tour',guests,
        gotra:field(input,'gotra',80),sankalp:field(input,'sankalp',1000,!ritual.tour),language:field(input,'language',30,true),
        preferences:field(input,'packageNotes',1000),fee:null,total:null}]
    }
    const venueId=field(input,'venue',50)
    const venue=venueId&&topics.temples.find(temple=>temple.id===venueId&&temple.rituals.includes(ritual.id))
    if (venueId&&!venue) fail(400,'This ritual is not listed for that temple.')
    if (!['proxy','visit'].includes(input.mode)) fail(400,'Choose a booking mode.')
    const deliver = input.mode === 'proxy' && input.deliver === true
    const pincode = deliver ? field(input,'pincode',6,true) : ''
    if (deliver && !/^[1-9]\d{5}$/.test(pincode)) fail(400,'Enter a six-digit Indian PIN code.')
    const delivery = deliver ? 99 : 0
    return [ritual.name, {name,...(venue?{temple:venue.name}:{}),mode:input.mode,date:date(input,'date',true),gotra:field(input,'gotra',80),
      ...participation,nakshatra:field(input,'nakshatra',80),rashi:field(input,'rashi',80),
      sankalp:field(input,'sankalp',1000,true),language:field(input,'language',30,true), deliver,pincode,
      address:deliver ? field(input,'address',450,true) : '',fee:ritual.fee,delivery,total:ritual.fee === null ? null : ritual.fee + delivery}]
  }
  if (kind === 'chadhava' || kind === 'store') {
    const item = topics[kind].find(entry => entry.id === input.service)
    if (!item) fail(400,'Choose a valid service.')
    const details = {name,note:field(input,'note',1000)}
    if (kind === 'chadhava') {
      const temple = topics.temples.find(entry=>entry.id===input.temple)
      if (!temple) fail(400,'Choose a temple.')
      Object.assign(details,participation,{temple:temple.name})
      details.gotra = field(input,'gotra',80)
      details.sankalp = field(input,'sankalp',1000,true)
    } else {
      if (!Number.isInteger(input.amount) || input.amount < 1 || input.amount > 20) fail(400,'Choose a quantity from 1 to 20.')
      details.quantity = input.amount
    }
    return [item.name,details]
  }
  if (kind === 'daan') {
    if (!catalog.daan.some(item => item.name === input.service)) fail(400,'Choose a Daan option.')
    if (!Number.isInteger(input.amount) || input.amount < 1 || input.amount > 100000) fail(400,'Enter a whole amount between â‚¹1 and â‚¹100,000.')
    return [input.service,{name,amount:input.amount,note:field(input,'note',1000)}]
  }
  if (kind === 'support') return [field(input,'subject',100,true),{name,note:field(input,'note',1500,true)}]
  if (kind === 'consultation' || kind === 'astrology') {
    const topic = field(input,'service',100,true)
    if (!(kind === 'consultation' ? catalog.consult : catalog.astrology).includes(topic)) fail(400,'Choose a valid service.')
    const details = {name,note:field(input,'note',1000)}
    if (kind === 'consultation') {
      details.date = date(input,'date',true)
      details.channel = field(input,'channel',20,true)
      if (!['Chat','Audio','Video'].includes(details.channel)) fail(400,'Choose a consultation format.')
    } else {
      details.city = field(input,'city',100,true)
      if (['Janam Kundli','Kundli Milan'].includes(topic)) {
        details.birthDate = date(input,'birthDate')
        details.birthTime = field(input,'birthTime',5,true)
        if (details.birthDate > today() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(details.birthTime)) fail(400,'Check the birth details.')
        if (topic === 'Kundli Milan') {
          details.secondName = field(input,'secondName',100,true)
          details.secondCity = field(input,'secondCity',100,true)
          details.secondDate = date(input,'secondDate')
          details.secondTime = field(input,'secondTime',5,true)
          if (details.secondDate > today() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(details.secondTime)) fail(400,'Check the second birth profile.')
        }
      } else details.date = date(input,'date',topic === 'Shubh Muhurat')
    }
    return [topic,details]
  }
  fail(400,'Choose a service.')
}
async function transition(db, row, input, user) {
  const {kind, status, details} = row
  if (['Cancelled','Delivered','Completed','Resolved'].includes(status) ||
    (kind === 'pooja' && status === 'Video ready' && !details.deliver)) fail(409,'This request is closed.')
  if (input.action === 'cancel') {
    if (!((user.role === 'devotee' && status === 'Requested') || hasOperationsAccess(user))) fail(403,'Cancellation is unavailable.')
    return 'Cancelled'
  }
  if (user.role === 'devotee') fail(403,'Only staff can advance requests.')
  if (kind === 'support' && !hasOperationsAccess(user)) fail(403,'Support is handled by operations.')
  if (kind === 'pooja' && ['Video ready','Prasad packed','Dispatched'].includes(status) && !hasOperationsAccess(user)) fail(403,'Dispatch is handled by operations.')
  const next = statuses[kind][statuses[kind].indexOf(status)+1]
  if (next === 'Assigned') row.assigned = user.role === 'pandit' ? user.id : field(input,'assignee',80,true)
  if (next === 'Assigned' && !(await db.prepare("SELECT id FROM users WHERE id=? AND role='pandit'").get(row.assigned))) fail(400,'Select a Pandit account.')
  if (next === 'Muhurat confirmed' || next === 'Scheduled') {
    details.confirmedDate = date(input,'confirmedDate',true)
    details.confirmedTime = field(input,'confirmedTime',5,true)
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(details.confirmedTime)) fail(400,'Enter a valid time in IST.')
  }
  if (next === 'Scheduled') details.meeting = href(input,'meeting',false)
  if (next === 'Video ready' && details.mode === 'proxy') details.video = href(input,'video')
  if (next === 'Video ready' && details.mode === 'visit') return 'Completed'
  if (next === 'Dispatched') {
    details.awb = field(input,'AWB',100,true)
    details.tracking = href(input,'tracking')
  }
  if (next === 'Completed' || next === 'Resolved') {
    details.result = field(input,'result',2000,true)
    details.proof = href(input,'proof',false)
  }
  return next
}

export function createApplication({db,catalog:baseCatalog,staffCode={},google,verifyLegacy,secure=false,passwordRounds=600000,authThrottle,superadminBootstrap}) {
  const secureCookie=secure?'; Secure':''
  async function setSession(res, user) {
    const token = random(32)
    await db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now())
    const digest=await tokenHash(token)
    const expires=Date.now()+86400000
    if(passwordChangeNeeded(user)){
      const inserted=await db.prepare('INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND password=?').run(digest,expires,user.id,user.password)
      if(!inserted.changes)fail(401,'Sign in again with your new password.')
    }else await db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest,user.id,expires)
    res.appendHeader('Set-Cookie', 'avantika=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400'+secureCookie)
  }
  async function establish(res,user) {
    await setSession(res,user)
    send(res,{user:view(user)})
  }
  const retail = retailApi(db,{send,read,field,href,fail})
  const devotional = devotionalApi(db,{send,read,field,date,href,fail,today,randomUUID})
  return async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    try {
      const url = new URL(req.url,'https://'+req.headers.host)
      const path = url.pathname
      const method = req.method
      if (!path.startsWith('/api/')) fail(404,'Page not found.')
      if (['POST','PATCH','PUT','DELETE'].includes(method) && req.headers.origin && req.headers.origin !== (secure?'https://':'http://') + req.headers.host) fail(403,'Invalid request origin.')
      const token = req.headers.cookie?.match(/(?:^|; )avantika=([a-f0-9]{64})(?:;|$)/)?.[1]
      const user = token && await db.prepare('SELECT users.* FROM users JOIN sessions ON users.id=sessions.owner WHERE token=? AND expires>?').get(await tokenHash(token),Date.now())
      if (method === 'GET' && path === '/api/session') return send(res,{user:user ? view(user) : null,googleSignIn:google?.available(req)||false})
      if(path==='/api/change-initial-password'&&method==='POST'){
        if(!passwordChangeNeeded(user))fail(403,'No initial password change is pending.')
        const input=await read(req)
        const password=field(input,'password',128,true)
        if(password.length<12||await verify(password,user.password.slice(10),verifyLegacy))fail(400,'Choose a different password with at least 12 characters.')
        const next=await hash(password,passwordRounds)
        const changed=await db.prepare('UPDATE users SET password=? WHERE id=? AND password=?').run(next,user.id,user.password)
        if(!changed.changes)fail(409,'This password has already been changed.')
        await db.prepare('DELETE FROM sessions WHERE owner=?').run(user.id)
        return await establish(res,{...user,password:next})
      }
      if(passwordChangeNeeded(user)&&path!=='/api/logout')fail(403,'Change the initial password to continue.')
      if (method === 'GET' && ['/api/login/google','/api/login/google/callback'].includes(path)) {
        if (!google?.available(req)) fail(503,'Google sign-in is unavailable at this address.')
        if (path.endsWith('/callback')) return await google.finish(req,res,url,setSession)
        return google.start(res,url)
      }
      if (method === 'POST' && path === '/api/logout') {
        if (token) await db.prepare('DELETE FROM sessions WHERE token=?').run(await tokenHash(token))
        res.setHeader('Set-Cookie','avantika=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'+secureCookie)
        return send(res,{user:null})
      }
      if (method === 'POST' && ['/api/login','/api/register'].includes(path)) {
        const input = await read(req)
        const email = field(input,'email',180,true).toLowerCase()
        const password = field(input,'password',128,true)
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400,'Enter a valid email.')
        if (authThrottle) await authThrottle(req,path,email)
        let existing = await db.prepare('SELECT * FROM users WHERE email=?').get(email)
        const bootstrapMatches=Boolean(superadminBootstrap?.digest&&email===superadminBootstrap.email)
        if (path.endsWith('login')) {
          if(!existing&&bootstrapMatches&&await verify(password,superadminBootstrap.digest,verifyLegacy)){
            await db.prepare('INSERT INTO users VALUES (?,?,?,?,?) ON CONFLICT(email) DO NOTHING')
              .run(randomUUID(),'Super Admin',email,'temporary$'+superadminBootstrap.digest,'superadmin')
            existing=await db.prepare('SELECT * FROM users WHERE email=?').get(email)
          }
          const stored=existing?.password
          if (!stored || !(await verify(password,passwordChangeNeeded(existing)?stored.slice(10):stored,verifyLegacy))) fail(401,'Email or password is incorrect.')
          return await establish(res,existing)
        }
        if(bootstrapMatches)fail(409,'This email is unavailable for registration.')
        if (existing) fail(409,'This email already has an account.')
        if (password.length < (secure?12:8)) fail(400,secure?'Use at least 12 characters for your password.':'Use at least eight characters for your password.')
        const role = ['admin','pandit'].includes(input.role) ? input.role : 'devotee'
        if (role !== 'devotee' && (!staffCode[role] || staffCode[role] !== field(input,'code',200))) fail(403,'Staff registration code is invalid or unavailable.')
        const account = {id:randomUUID(),name:field(input,'name',100,true),email,password:await hash(password,passwordRounds),role}
        const inserted=await db.prepare('INSERT INTO users VALUES (?,?,?,?,?) ON CONFLICT(email) DO NOTHING').run(account.id,account.name,email,account.password,role)
        if (!inserted.changes) fail(409,'This email already has an account.')
        return await establish(res,account)
      }
      if(path==='/api/astro/guru'&&method==='POST')return send(res,await astroGuru(await read(req,12000)))
      if(path==='/api/companion/lost-found'&&method==='POST'){
        const input=await read(req,9000)
        const type=field(input,'type',30,true)
        if(!['lost-person','found-person','lost-item','found-item'].includes(type))fail(400,'Choose a valid report type.')
        const report={id:randomUUID(),type,title:field(input,'title',120,true),description:field(input,'description',1200,true),place:field(input,'place',180,true),contactName:field(input,'contactName',100,true),contactPhone:field(input,'contactPhone',30,true),status:'pending',createdAt:new Date().toISOString()}
        await db.prepare('INSERT INTO managed_catalog VALUES (?,?,?,?,?)').run('lost-found',report.id,JSON.stringify(report),'public',report.createdAt)
        return send(res,{id:report.id,status:report.status},201)
      }
      if(path==='/api/companion/lost-found'&&method==='GET'){
        const records=await db.prepare("SELECT payload FROM managed_catalog WHERE section='lost-found' AND json_extract(payload,'$.status')='approved' ORDER BY updated_at DESC LIMIT 100").all()
        return send(res,{reports:records.map(row=>{const report=JSON.parse(row.payload);delete report.contactName;delete report.contactPhone;return report})})
      }
      if(path==='/api/weather'&&method==='GET'){
        try {
          const response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=23.1765&lon=75.7885',{headers:{'User-Agent':'Avantika-Ujjain-Spiritual-Services/1.0 contact@avantika.local'},signal:AbortSignal.timeout(7000)})
          if(!response.ok)throw new Error('Weather provider unavailable')
          const body=await response.json()
          const timeseries=body.properties?.timeseries||[]
          if(!timeseries.length)throw new Error('No forecast available')
          const daily=new Map()
          for(const item of timeseries){const day=item.time.slice(0,10);const details=item.data?.instant?.details||{};if(!daily.has(day))daily.set(day,{date:day,temperature:details.air_temperature,wind:details.wind_speed,humidity:details.relative_humidity,summary:item.data?.next_1_hours?.summary?.symbol_code||item.data?.next_6_hours?.summary?.symbol_code||''})}
          return send(res,{source:'MET Norway',updatedAt:new Date().toISOString(),days:[...daily.values()].slice(0,7)})
        } catch(error) { return send(res,{source:'MET Norway',updatedAt:new Date().toISOString(),days:[],unavailable:true,message:'Live weather is temporarily unavailable.'}) }
      }
      const photoRoute=path.match(/^\/api\/photos\/([a-z]+)\/([a-zA-Z0-9_-]{1,100})$/)
      const needsCatalog=/^\/api\/(catalog|admin|events|devotional|requests|blogs)(\/|$)/.test(path)||(photoRoute&&method==='PATCH')
      const {catalog,topics:activeTopics,withPhoto,blogs}=needsCatalog?await managedCatalog(db,baseCatalog,topics):{catalog:baseCatalog,topics}
      const catalogRows=section=>({
        pandits:()=>catalog.pandits,poojas:()=>catalog.rituals.filter(x=>!x.tour&&!x.stayPackage),
        tours:()=>catalog.rituals.filter(x=>x.tour),stays:()=>catalog.rituals.filter(x=>x.stayPackage),
        temples:()=>activeTopics.temples,library:()=>catalog.prayers,videos:()=>catalog.videos||[],home:()=>catalog.homeSettings||[],blogs:()=>blogs,site:()=>catalog.sitePhotos
      })[section]()
      if(photoRoute){
        const [,section,id]=photoRoute
        if(!['events','site'].includes(section)&&!Object.hasOwn(staffCatalogFields,section))fail(404,'Photo not found.')
        if(method==='GET'){
          if(section==='events'&&!hasOperationsAccess(user)){
            const event=await db.prepare('SELECT id FROM ritual_events WHERE id=? AND active=1 AND day>=?').get(id,today())
            if(!event)fail(404,'Photo not found.')
          }
          if(section==='blogs'&&!hasOperationsAccess(user)){
            const row=await db.prepare("SELECT json_extract(payload,'$.status') AS status FROM managed_catalog WHERE section='blogs' AND id=?").get(id)
            const blog=(row||baseCatalog.blogs?.find(post=>post.id===id))?.status==='published'
            if(!blog)fail(404,'Photo not found.')
          }
          const row=await db.prepare('SELECT payload FROM managed_catalog WHERE section=? AND id=?').get('photo:'+section,id)
          const data=row&&JSON.parse(row.payload).data
          if(!data)fail(404,'Photo not found.')
          const {bytes,type}=decodePhoto(data)
          res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'})
          return res.end(bytes)
        }
        if(method!=='PATCH')fail(405,'Method not allowed.')
        if(!hasOperationsAccess(user))fail(403,'Operations access is required.')
        const item=section==='events'?await db.prepare('SELECT id FROM ritual_events WHERE id=?').get(id):catalogRows(section).find(row=>row.id===id)
        if(!item)fail(404,'Entry not found.')
        const {data}=await read(req,700000)
        await db.prepare('INSERT INTO managed_catalog VALUES (?,?,?,?,?) ON CONFLICT(section,id) DO UPDATE SET payload=excluded.payload,updated_by=excluded.updated_by,updated_at=excluded.updated_at')
          .run('photo:'+section,id,photoPayload(data),user.id,new Date().toISOString())
        return send(res,{id,managedPhoto:data===null?null:path})
      }
      if(path==='/api/catalog'&&method==='GET')return send(res,{...catalog,blogs:blogs.filter(post=>post.status==='published')})
      if(path==='/api/blogs'&&method==='GET')return send(res,{categories:blogCategories,posts:blogs.filter(post=>post.status==='published')})
      if(path.startsWith('/api/admin/')){
        if(!hasOperationsAccess(user))fail(403,'Operations access is required.')
        const section=path.split('/').at(-1)
        if(section==='site'&&method==='GET')return send(res,{rows:catalog.sitePhotos})
        if(section==='lost-found'){
          if(method==='GET'){
            const records=await db.prepare("SELECT payload FROM managed_catalog WHERE section='lost-found' ORDER BY updated_at DESC LIMIT 200").all()
            return send(res,{rows:records.map(row=>JSON.parse(row.payload)),fields:[['status','Status',[['pending','Pending moderation'],['approved','Approved'],['rejected','Rejected']]] ]})
          }
          if(method==='PATCH'){
            const input=await read(req);const id=field(input,'id',80,true);const status=field(input,'status',20,true)
            if(!['pending','approved','rejected'].includes(status))fail(400,'Choose a valid moderation status.')
            const row=await db.prepare("SELECT payload FROM managed_catalog WHERE section='lost-found' AND id=?").get(id)
            if(!row)fail(404,'Report not found.')
            const report={...JSON.parse(row.payload),status,moderatedAt:new Date().toISOString()}
            await db.prepare("UPDATE managed_catalog SET payload=?,updated_by=?,updated_at=? WHERE section='lost-found' AND id=?").run(JSON.stringify(report),user.id,report.moderatedAt,id)
            return send(res,{id,status})
          }
          fail(405,'Method not allowed.')
        }
        if(section==='blogs'&&method==='DELETE'){
          const id=field(await read(req),'id',100,true)
          if(!blogs.some(post=>post.id===id))fail(404,'Post not found.')
          if(baseCatalog.blogs?.some(post=>post.id===id)){
            await db.prepare("INSERT INTO managed_catalog VALUES ('blogs',?,?,?,?) ON CONFLICT(section,id) DO UPDATE SET payload=excluded.payload,updated_by=excluded.updated_by,updated_at=excluded.updated_at").run(id,JSON.stringify({id,status:'deleted'}),user.id,new Date().toISOString())
            await db.prepare("DELETE FROM managed_catalog WHERE section='photo:blogs' AND id=?").run(id)
          }else await db.prepare("DELETE FROM managed_catalog WHERE id=? AND section IN ('blogs','photo:blogs')").run(id)

          return send(res,{id})
        }
        if(section==='users'){
          if(method==='GET'){
            const search=(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,180)
            const offset=Math.max(0,Math.min(Number(url.searchParams.get('offset'))||0,100000))
            const users=await db.prepare('SELECT id,name,email,role FROM users WHERE instr(lower(name),?)>0 OR instr(lower(email),?)>0 ORDER BY email,id LIMIT 51 OFFSET ?').all(search,search,Math.trunc(offset))
            return send(res,{users:users.slice(0,50),more:users.length>50})
          }
          if(method==='POST'||method==='PATCH'){
            const input=await read(req)
            const name=field(input,'name',100,true)
            if(method==='PATCH'){
              const id=field(input,'id',80,true)
              const target=await db.prepare('SELECT role FROM users WHERE id=?').get(id)
              if(target?.role==='superadmin'||(target?.role==='admin'&&user.role!=='superadmin'))fail(403,'This account is managed by a Super Admin.')
              const changed=await db.prepare('UPDATE users SET name=? WHERE id=?').run(name,id)
              if(!changed.changes)fail(404,'User not found.')
              return send(res,{id})
            }
            const email=field(input,'email',180,true).toLowerCase()
            const password=field(input,'password',128,true)
            const role=field(input,'role',20,true)
            if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||!['devotee','pandit',...(user.role==='superadmin'?['admin']:[])].includes(role))fail(400,'Enter a valid email, at least 12 password characters, and a supported role.')
            if(email===superadminBootstrap?.email)fail(409,'This email is unavailable for registration.')
            const id=randomUUID()
            const inserted=await db.prepare('INSERT INTO users VALUES (?,?,?,?,?) ON CONFLICT(email) DO NOTHING').run(id,name,email,await hash(password,passwordRounds),role)
            if(!inserted.changes)fail(409,'This email already has an account.')
            return send(res,{id},201)
          }
          fail(405,'Method not allowed.')
        }
        if(!Object.hasOwn(staffCatalogFields,section))fail(404,'Unknown management section.')
        const rows=catalogRows(section)
        if(method==='GET')return send(res,{fields:staffCatalogFields[section],rows})
        if(!['POST','PATCH'].includes(method))fail(405,'Method not allowed.')
        const input=await read(req,725000)
        const id=method==='PATCH'?field(input,'id',100,true):'managed-'+randomUUID()
        const old=rows.find(x=>x.id===id)
        if(method==='PATCH'&&!old)fail(404,'Entry not found.')
        const item=staffContent(section,input,old,id,field,fail)
        const timestamp=new Date().toISOString()
        const args=[section,id,JSON.stringify(item),user.id,timestamp]
        const hasPhoto=Object.hasOwn(input,'photoData')
        if(hasPhoto)args.push('photo:'+section,id,photoPayload(input.photoData),user.id,timestamp)
        await db.prepare('INSERT INTO managed_catalog VALUES (?,?,?,?,?)'+(hasPhoto?',(?,?,?,?,?)':'')+
          ' ON CONFLICT(section,id) DO UPDATE SET payload=excluded.payload,updated_by=excluded.updated_by,updated_at=excluded.updated_at').run(...args)
        return send(res,{id},method==='POST'?201:200)
      }
      if (path==='/api/events' && method==='GET') {
        const events=hasOperationsAccess(user)?await db.prepare('SELECT * FROM ritual_events ORDER BY day LIMIT 200').all():
          await db.prepare('SELECT * FROM ritual_events WHERE active=1 AND day>=? ORDER BY day LIMIT 100').all(today())
        return send(res,{events:events.map(item=>withPhoto('events',item))})
      }
      if (path==='/api/events' && method==='POST') {
        if (!hasOperationsAccess(user)) fail(403,'Operations access is required.')
        const values=await read(req)
        const {kind,service,temple}=values
        const options=kind==='pooja'?catalog.rituals:kind==='chadhava'?topics.chadhava:[]
        if (!options.some(item=>item.id===service)||!activeTopics.temples.some(item=>item.id===temple)) fail(400,'Choose a supported ritual and temple.')
        const id=randomUUID()
        await db.prepare('INSERT INTO ritual_events(id,kind,service,temple,day,title,description) VALUES (?,?,?,?,?,?,?)')
          .run(id,kind,service,temple,date(values,'day',true),field(values,'title',100,true),field(values,'description',900,true))
        return send(res,{id},201)
      }
      if (path.startsWith('/api/events/') && method==='PATCH') {
        if (!hasOperationsAccess(user)) fail(403,'Operations access is required.')
        const input=await read(req)
        const {active}=input
        if(Object.hasOwn(input,'title')){
          const id=path.split('/').at(-1)
          const changed=await db.prepare('UPDATE ritual_events SET title=?,description=?,day=? WHERE id=?')
            .run(field(input,'title',100,true),field(input,'description',900,true),date(input,'day',true),id)
          if(!changed.changes)fail(404,'Event not found.')
          return send(res,{id})
        }
        if (typeof active!=='boolean') fail(400,'Choose whether the event is active.')
        const result=await db.prepare('UPDATE ritual_events SET active=? WHERE id=?').run(active?1:0,path.split('/').at(-1))
        if (!result.changes) fail(404,'Event not found.')
        return send(res,{active})
      }
      if (path==='/api/solar' && method==='GET') {
        const city=url.searchParams.get('city')||'Ujjain'
        const day=date({day:url.searchParams.get('date')||today()},'day')
        if (!Object.hasOwn(solarCities,city)||day<'1900-01-01'||day>'2100-12-31') fail(400,'Choose a supported city and a date from 1900 through 2100.')
        return send(res,{...solarTimes(city,day),cities:Object.keys(solarCities)})
      }
      if (await retail(req,res,path,user)) return
      if (await devotional(req,res,path,user,activeTopics)) return
      if (!user) fail(401,'Sign in to continue.')
      if (path === '/api/requests' && method === 'GET') {
        const query = 'SELECT * FROM requests '
        const sort = ' ORDER BY created DESC'
        const rows = hasOperationsAccess(user) ? await db.prepare(query+sort).all() : user.role === 'pandit'
          ? await db.prepare(query+"WHERE assigned=? OR (assigned IS NULL AND status='Requested' AND kind!='support')"+sort).all(user.id)
          : await db.prepare(query+'WHERE owner=?'+sort).all(user.id)
        const staff = hasOperationsAccess(user) ? await db.prepare("SELECT id,name FROM users WHERE role='pandit' ORDER BY name").all() : []
        return send(res,{requests:rows.map(row => {
          const value = requestView(row)
          if(row.kind==='pooja'&&value.details.package){
            const {packageType,package:packageName}=value.details
            value.requestType=packageType||(packageName!==row.title||
              catalog.rituals.some(item=>item.stayPackage&&item.name===row.title)?'stay':'tour')
          }else value.requestType=row.kind
          if (user.role === 'pandit' && !row.assigned) value.details = {date:value.details.date}
          return value
        }),staff,...(hasOperationsAccess(user)?{statuses:requestStatuses}:{})})
      }
      if (path === '/api/requests' && method === 'POST') {
        if (user.role !== 'devotee') fail(403,'Use a devotee account to submit a request.')
        const input = await read(req)
        const kind = field(input,'kind',20,true)
        const id = field(input,'id',36,true)
        if (!/^[0-9a-f-]{36}$/.test(id)) fail(400,'Invalid request ID.')
        const existing = await db.prepare('SELECT * FROM requests WHERE id=?').get(id)
        if (existing?.owner === user.id) return send(res,requestView(existing))
        if (existing) fail(409,'Request ID is already in use.')
        const campaign=field(input,'campaign',36)
        let event
        if (campaign) {
          event=await db.prepare('SELECT * FROM ritual_events WHERE id=? AND active=1 AND day>=?').get(campaign,today())
          if (!event||event.kind!==kind||event.service!==input.service) fail(409,'This event is unavailable.')
          input.date=event.day
          input.temple=event.temple
        }
        const [title,details] = booking(catalog,kind,input,activeTopics)
        if (event) {
          details.event=event.title
          details.date=event.day
          details.temple=activeTopics.temples.find(item=>item.id===event.temple).name
        }
        const created = new Date().toISOString()
        const history = [{status:'Requested',date:created}]
        const inserted=await db.prepare('INSERT INTO requests VALUES (?,?,NULL,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').run(id,user.id,kind,title,'Requested',JSON.stringify(details),JSON.stringify(history),created)
        if (!inserted.changes) {
          const concurrent=await db.prepare('SELECT * FROM requests WHERE id=?').get(id)
          if (concurrent?.owner===user.id) return send(res,requestView(concurrent))
          fail(409,'Request ID is already in use.')
        }
        return send(res,{id,status:'Requested'},201)
      }
      const match = path.match(/^\/api\/requests\/([a-f0-9-]+)$/)
      if (match && method === 'PATCH') {
        const input = await read(req)
        const saved = await db.prepare('SELECT * FROM requests WHERE id=?').get(match[1])
        if (!saved || (user.role === 'devotee' && saved.owner !== user.id) ||
          (user.role === 'pandit' && (saved.kind === 'support' || (saved.assigned && saved.assigned !== user.id)))) fail(404,'Request not found.')
        if (input.expected !== saved.status) fail(409,'This request changed. Refresh and try again.')
        const row = requestView(saved)
        const next = await transition(db,row,input,user)
        row.history.push({status:next,date:new Date().toISOString()})
        const update = await db.prepare('UPDATE requests SET assigned=?,status=?,details=?,history=? WHERE id=? AND status=?').run(row.assigned,next,JSON.stringify(row.details),JSON.stringify(row.history),row.id,saved.status)
        if (!update.changes) fail(409,'This request changed. Refresh and try again.')
        return send(res,{...row,status:next})
      }
      fail(404,'Page not found.')
    } catch (error) {
      if (!error.status && error.code !== 'ENOENT') console.error(error)
      send(res,{error:error.status ? error.message : error.code === 'ENOENT' ? 'File not found.' : 'Something went wrong.'},error.status || (error.code === 'ENOENT' ? 404 : 500))
    }
  }
}
