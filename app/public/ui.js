const hasOperationsAccess=user=>['admin','superadmin'].includes(user?.role)
const $ = (selector, root = document) => root.querySelector(selector)
const main = $('#main')
const dialog = $('#dialog')
const modal = $('#modal')
const navigation = $('#nav')
const navToggle = $('#nav-toggle')
const navDrawer = $('#nav-drawer')
const drawerLinks = $('#drawer-links')
const helpAgent = $('#help-agent')
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function astroMarkdown(value){
  const lines=String(value??'').split(/\r?\n/),out=[];let list=false
  const closeList=()=>{if(list){out.push('</ul>');list=false}}
  for(const raw of lines){
    const line=raw.trim()
    if(!line){closeList();continue}
    const bold=text=>text.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    if(/^[-*]\s+/.test(line)){if(!list){out.push('<ul>');list=true}out.push('<li>'+bold(escape(line.replace(/^[-*]\s+/,'')))+'</li>');continue}
    closeList()
    if(/^###\s+/.test(line))out.push('<h4>'+bold(escape(line.replace(/^###\s+/,'')))+'</h4>')
    else if(/^##\s+/.test(line))out.push('<h3>'+bold(escape(line.replace(/^##\s+/,'')))+'</h3>')
    else out.push('<p>'+bold(escape(line))+'</p>')
  }
  closeList();return out.join('')
}
const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value)
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
const formatDate = date => new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'}).format(new Date(date))
const requestTimestamp = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})
const short = id => id.slice(0,8).toUpperCase()
let user, catalog, googleSignIn
let disposeVideoPlayer
let noticeTimer
const nav = [['home','Home','home'],['poojas','Poojas','diya'],['poojas/packages','Packages','luggage'],['guide','Free travel guide','pin'],['simhasth','Simhasth 2028','calendar'],['planner','Trip planner','luggage'],['map','Map & safety','pin'],['live-darshan','Live darshan','play'],['weather','Weather','sun'],['temples','Temples','pin'],['chadhava','Chadhava','heart'],['events','Events','calendar'],['panchang','Panchang','sun'],['astrology','Astrology','stars'],['library','Library','book'],['consult','Consult','chat'],['blogs','Blogs','list']]
const names = {chadhava:'Chadhava',store:'Shop request',pooja:'Pooja',daan:'Daan',astrology:'Astrology',consultation:'Consultation',support:'Support'}
const symbols = {mandir:'diya',temples:'pin',chadhava:'heart',devotional:'book',community:'chat',store:'list',poojas:'diya',panchang:'calendar',astrology:'stars',library:'book',daan:'heart',consult:'chat',jaap:'mala',requests:'list'}
const paths = {
 diya:'M3 14h18c-1.5 5-5 7-9 7s-7.5-2-9-7Z M12 14c-5-3 2-5 0-11 5 4 6 9 0 11Z',
 calendar:'M4 6h16v15H4Z M4 10h16 M8 3v5 M16 3v5 M8 14h2 M13 14h3 M8 18h2',
 stars:'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z M19 3v4 M17 5h4',
 book:'M12 6c-2-2-4-3-9-2v15c4-1 7 0 9 2 2-2 5-3 9-2V4c-5-1-7 0-9 2v15 M6 8h3 M15 8h3',
 heart:'M12 20 4 12C-1 7 6 2 12 7c6-5 13 0 8 5Z',
 chat:'M3 4h18v13H9l-6 4Z M7 9h10 M7 13h7',
 mala:'M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z M12 20v3 M4 12h2 M18 12h2 M12 4v2 M7 7l1 1 M17 7l-1 1',
 list:'M6 3h12v18H6Z M9 8h6 M9 12h6 M9 16h4',
 pin:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 search:'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z M15 15l5 5',
 eye:'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 eyeOff:'M3 3l18 18 M10 6.2c.6-.1 1.3-.2 2-.2 6.4 0 10 6 10 6a15 15 0 0 1-3 3.3 M6 7.7A15 15 0 0 0 2 12s3.6 6 10 6c1.5 0 2.8-.3 4-.8',
 menu:'M4 6h16 M4 12h16 M4 18h16',
 close:'M6 6l12 12 M18 6L6 18',
 home:'M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-6h4v6',
 luggage:'M5 7h14v13H5Z M9 7V4h6v3 M9 10v7 M15 10v7',
 people:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
 play:'M8 5v14l11-7Z',
 video:'M4 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z M18 10l4-2v8l-4-2',
 check:'m4 12 5 5L20 6',
 sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M19 5l-1 1 M6 18l-1 1'
}
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
const button = (label, attributes = '', cls = 'primary') => '<button class="'+cls+'" '+attributes+'>'+label+'</button>'
const link = (label, path, cls = 'primary') => '<a class="'+cls+'" href="#'+path+'">'+label+'</a>'
function heading(label, title, description) {
  return '<div class="page-heading"><p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p>'+description+'</p></div>'
}
function inform(text) {
  $('#notice').textContent = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { $('#notice').textContent = '' }, 5000)
}
async function api(path, method='GET', data) {
  const response = await fetch('/api/'+path,{method,headers:data ? {'Content-Type':'application/json'} : {},body:data ? JSON.stringify(data) : undefined})
  const value = await response.json().catch(()=>{throw new Error('The service is unavailable. Please reconnect and try again.')})
  if (!response.ok) throw new Error(value.error)
  return value
}
function open(title, html, wiring) {
  dialog.setAttribute('aria-label',title)
  modal.innerHTML = '<div class="modal-title"><h2>'+escape(title)+'</h2><button class="icon-button" aria-label="Close dialog">×</button></div>'+html
  $('.icon-button',modal).onclick = () => dialog.close()
  wiring?.()
  if (!dialog.open) dialog.showModal()
}
const helpTopics=[
  {label:'Book a pooja',match:/\b(pooja|puja|ritual|pandit|sankalp)\b|पूजा/i,answer:'Choose a pooja, open its details, and select Request pooja. You can request an in-person visit or a pooja on your behalf.',route:'poojas',link:'Browse poojas'},
  {label:'Track a request',match:/\b(track|request|status|prasad|delivery|video|cancel|order)\b|प्रसाद/i,answer:'Sign in and open My requests. Select a request to see its status, video, or courier link when available.',route:'requests',link:'My requests'},
  {label:'Tour and stay packages',match:/\b(tour|stay|package|hotel|room|darshan|travel)\b|दर्शन/i,answer:'Open Tour packages to compare itineraries and Ujjain stay options. Send a request with your dates and group size for a quote.',route:'poojas/packages',link:'View packages'},
  {label:'Panchang and astrology',match:/\b(panchang|festival|tithi|kundli|astrology|horoscope)\b|पंचांग|कुंडली/i,answer:'Panchang shows daily timings and observances. Astrology has Kundli, Kundli Milan, and Gochar tools.',route:'panchang',link:'Open Panchang'},
  {label:'Account and sign-in',match:/\b(account|password|login|sign[ -]in|register)\b/i,answer:'Use Sign in at the top of the site. If you are locked out, contact support. Share your email address with support only when needed and keep your password private.',route:'support',link:'Contact support'},
  {label:'Contact support',match:/\b(support|contact|human|agent|help)\b|सहायता/i,answer:'Open Help and support to submit a ticket. Sign in first so you can track the response in My requests.',route:'support',link:'Help and support'}
]
function askAstroGuru(){
  const questionOptions=[
    ['Current time and next changes',['How is my current time going?','What is going to happen next?','What are the important turning points in the next 12 months?']],
    ['Career and money',['When are new job opportunities traditionally indicated?','When should I explore a job change or promotion?','When are financial growth themes prominent?']],
    ['Love and marriage',['When are traditionally favourable marriage periods?','What are my relationship strengths and challenges?','How can I improve marital harmony?']],
    ['Business and foreign opportunities',['Should I pursue employment, freelancing or business?','What are my foreign travel and relocation indications?','When might international job themes become relevant?']],
    ['Dasha, transits and remedies',['Which Mahadasha and Antardasha are currently active?','Which planetary transits are affecting me currently?','Which traditional remedies relate to my active Dasha?']]
  ]
  const options='<option value="">Choose a question…</option>'+questionOptions.map(([group,items])=>'<optgroup label="'+escape(group)+'">'+items.map(item=>'<option value="'+escape(item)+'">'+escape(item)+'</option>').join('')+'</optgroup>').join('')+'<option value="custom">Write my own question</option>'
  let savedProfile={}
  try{savedProfile=JSON.parse(sessionStorage.getItem('astroGuruProfile')||'{}')||{}}catch{}
  const profileNote=savedProfile.birthDate?'Your saved Kundli details will be used for this reading.':'Calculate your Janam Kundli once first; Astro Guru will then reuse those details.'
  open('Ask Astro Guru','<p>Choose a question first, then ask Astro Guru. '+profileNote+'</p><form class="astro-guru-form"><label>What would you like to ask?<select name="questionPreset">'+options+'</select></label><label>Your question<textarea name="question" rows="4" maxlength="800" required placeholder="Choose a question above or write your own."></textarea></label><button class="primary" type="submit">Ask Astro Guru</button></form><div class="astro-guru-result" aria-live="polite"></div>',()=>{
    const form=$('.astro-guru-form',modal),result=$('.astro-guru-result',modal)
    form.elements.questionPreset.onchange=()=>{if(form.elements.questionPreset.value&&form.elements.questionPreset.value!=='custom')form.elements.question.value=form.elements.questionPreset.value;if(form.elements.questionPreset.value==='custom'){form.elements.question.value='';form.elements.question.focus()}}
    let sessionId=''
    const locate=async values=>{try{const directory=await fetch('/india-birthplaces.json').then(response=>response.json());const wanted=values.city.toLowerCase();outer:for(const regions of Object.values(directory.regions||{}))for(const cities of Object.values(regions||{})){const found=cities.find(entry=>String(entry[0]).toLowerCase()===wanted);if(found&&found[1]!=null&&found[2]!=null){values.lat=found[1];values.lng=found[2];values.tz='Asia/Kolkata';break outer}}}catch{}return values}
    const render=data=>{sessionId=data.sessionId||sessionId;const evidence=(data.evidence||[]).map(item=>'<li>'+escape(item)+'</li>').join('');const categories=data.intent?.categories?.join(', ')||'general';result.innerHTML='<article class="card info"><h3>Astro Guru</h3><div class="astro-answer">'+astroMarkdown(data.answer)+'</div><details open><summary>Computed evidence</summary><p>Intent: '+escape(categories)+' · Analysis date: '+escape(data.analysisDate||'today')+' · Mode: '+escape(data.detectedMode||'natal')+' · Actions: '+escape((data.actions||[]).join(', ')||'natal')+'</p>'+(evidence?'<ul>'+evidence+'</ul>':'<p>Detailed evidence was not returned by the calculation service.</p>')+'</details><form class="astro-followup-form"><label>Ask a follow-up question<textarea name="question" rows="3" maxlength="800" required placeholder="Ask another question about this same chart."></textarea></label><button class="secondary" type="submit">Continue this reading</button></form></article>';const followForm=$('.astro-followup-form',result),followQuestion=followForm.elements.question,followButton=followForm.querySelector('button');followQuestion.addEventListener('input',()=>{followButton.textContent=followQuestion.value.trim()?'Ask follow-up':'Continue this reading'});followForm.onsubmit=followup}
    const followup=async event=>{event.preventDefault();const followForm=event.currentTarget;const button=followForm.querySelector('button');button.disabled=true;const nextQuestion=followForm.elements.question.value.trim();const values={...savedProfile,question:nextQuestion};sessionId='';form.elements.question.value=nextQuestion;form.elements.questionPreset.value='custom';result.insertAdjacentHTML('afterbegin','<p role="status">Starting a fresh reading for your new question…</p>');try{render(await api('astro/guru','POST',await locate(values)))}catch(error){result.insertAdjacentHTML('afterbegin','<p role="alert">'+escape(error.message||'Astro Guru could not answer right now.')+'</p>')}finally{button.disabled=false}}
    form.onsubmit=async event=>{event.preventDefault();const button=form.querySelector('button');button.disabled=true;result.innerHTML='<p role="status">Computing your chart and reading the relevant dasha/transit data…</p>';try{if(!savedProfile.birthDate)throw new Error('Please calculate your Janam Kundli first so Astro Guru has verified birth details.');const values={...savedProfile,...Object.fromEntries(new FormData(form))};const data=await api('astro/guru','POST',await locate(values));render(data)}catch(error){result.innerHTML='<p role="alert">'+escape(error.message||'Astro Guru could not answer right now.')+'</p>'}finally{button.disabled=false}}
  })
}
function askForHelp(){
  open('Ask for help','<p>Ask about using Avantika or choose a topic.</p>'+button('Ask Astro Guru','type="button" data-astro-guru','secondary')+'<div class="help-topics">'+
    helpTopics.slice(0,4).map((topic,i)=>button(escape(topic.label),'type="button" data-help-topic="'+i+'"','secondary')).join('')+
    '</div><div class="help-messages" role="log" aria-label="Help conversation"></div>'+
    '<form class="help-form">'+input('question','Your question',{type:'search',maxlength:300})+button('Ask','type="submit"')+'</form>'+
    '<p class="help-contact">'+link('Contact support','support','breadcrumb-link')+'</p>',()=>{
    const messages=$('.help-messages',modal)
    const form=$('.help-form',modal)
    $('[data-astro-guru]',modal).onclick=()=>{dialog.close();window.location.hash='#astrology/janam-kundli'}
    const reply=(question,topic)=>{
      const answer=topic||{answer:'I couldn’t match that question to a help topic. Choose a topic above or contact support for help.',route:'support',link:'Help and support'}
      messages.insertAdjacentHTML('beforeend','<div class="help-exchange"><p class="help-question">'+escape(question)+'</p><p>'+
        escape(answer.answer)+' '+link(escape(answer.link),answer.route,'breadcrumb-link')+'</p></div>')
      messages.scrollTop=messages.scrollHeight
    }
    for(const control of modal.querySelectorAll('[data-help-topic]'))control.onclick=()=>{
      const topic=helpTopics[Number(control.dataset.helpTopic)]
      reply(topic.label,topic)
    }
    form.onsubmit=event=>{
      event.preventDefault()
      const question=form.elements.question.value.trim().slice(0,300)
      if(!question)return
      const tracking=/\b(track|status|cancel)\b/i.test(question)
      reply(question,tracking?helpTopics[1]:helpTopics.find(topic=>topic.match.test(question)))
      form.reset()
    }
    messages.addEventListener('click',event=>{if(event.target.closest('a'))dialog.close()})
    $('.help-contact a',modal).onclick=()=>dialog.close()
  })
}
let passwordFieldCount=0
function input(name,label,{type='text',required=true,value='',min='',max='',hint='',autocomplete='new-password',minlength=0,maxlength=0}={}) {
  if(type==='password'){
    const id='password-field-'+ ++passwordFieldCount
    return '<div class="password-field"><label for="'+id+'">'+escape(label)+'</label><div class="password-control">'+
      '<input id="'+id+'" name="'+name+'" type="password" autocomplete="'+autocomplete+'" value="'+escape(value)+'" '+(required?'required ':'')+
      (minlength?'minlength="'+minlength+'" ':'')+'><button type="button" class="password-toggle" aria-label="Show password" aria-controls="'+id+'">'+icon('eye')+'</button>'+
      '</div>'+(hint?'<small>'+escape(hint)+'</small>':'')+'</div>'
  }
  return '<label>'+escape(label)+'<input name="'+name+'" type="'+type+'" value="'+escape(value)+'" '+(required?'required ':'')+(min?'min="'+min+'" ':'')+(max?'max="'+max+'" ':'')+(maxlength?'maxlength="'+maxlength+'" ':'')+(type==='number'?'step="1" ':'')+'>'+ (hint?'<small>'+escape(hint)+'</small>':'')+'</label>'
}
document.addEventListener('click',event=>{
  const toggle=event.target.closest('.password-toggle')
  if(!toggle)return
  const field=document.getElementById(toggle.getAttribute('aria-controls'))
  const show=field.type==='password'
  field.type=show?'text':'password'
  toggle.setAttribute('aria-label',show?'Hide password':'Show password')
  toggle.innerHTML=icon(show?'eyeOff':'eye')
})
function area(name,label,required=true) {
  return '<label>'+escape(label)+'<textarea name="'+name+'" rows="3" maxlength="1500" '+(required?'required':'')+'></textarea></label>'
}
function select(name,label,options) {
  return '<label>'+escape(label)+'<select name="'+name+'" required>'+options.map(option => {
    const [value,text] = Array.isArray(option)?option:[option,option]
    return '<option value="'+escape(value)+'">'+escape(text)+'</option>'
  }).join('')+'</select></label>'
}
function submitForm(task, complete, root=modal) {
  const form = $('form',root)
  form.onsubmit = async event => {
    event.preventDefault()
    const submit = $('button[type=submit]',form)
    const error = $('.form-error',form)
    submit.disabled = true
    error.textContent = ''
    try {
      await task(Object.fromEntries(new FormData(form)))
      complete()
    } catch (problem) {
      error.textContent = problem.message
    } finally { submit.disabled = false }
  }
}
function formBody(fields, label) { return '<form>'+fields+'<p class="form-error" role="alert"></p>'+button(label,'type="submit"')+'</form>' }
function auth(mode='login', continuation) {
  const creating = mode === 'register'
  const fields = (creating ? input('name','Name') : '')+input('email','Email',{type:'email'})+input('password','Password',{type:'password',autocomplete:creating?'new-password':'current-password',hint:creating?'At least eight characters. Hosted accounts require 12.':''})+
    (creating?select('role','Account type',[['devotee','Devotee'],['pandit','Pandit'],['admin','Operations']])+'<div id="staffCode" hidden>'+input('code','Staff registration code',{required:false})+'</div>':'')
  const googleOption = googleSignIn && !creating
    ? '<a class="secondary google-signin" href="/api/login/google?returnTo='+encodeURIComponent(location.hash.slice(1))+'">Sign in with Google</a>'
    : ''
  open(creating?'Create an account':'Sign in',googleOption+formBody(fields,creating?'Create account':'Sign in')+
    '<p>'+button(creating?'Use an existing account':'Create an account','id="authSwap"','text-button')+'</p>',()=>{
      $('#authSwap').onclick = () => auth(creating?'login':'register',continuation)
      if (creating) $('select[name=role]',modal).onchange = e => { $('#staffCode').hidden = e.target.value === 'devotee' }
      submitForm(async values => { ({user}=await api(mode,'POST',values)) },()=>{
        dialog.close()
        render()
        continuation?.()
      })
    })
}
const ritualSummary = item => '<article class="ritual card">'+(entryImage(item,tourPhotoForCard(item))||'<div class="ritual-art '+(['shiva','mangal','river'][catalog.rituals.indexOf(item)%3])+'"><span class="tag">'+escape(item.category)+'</span><span class="ritual-glyph" aria-hidden="true">'+icon(['diya','sun','stars'][catalog.rituals.indexOf(item)%3])+'</span></div>')+'<div class="ritual-body"><h3>'+escape(item.name)+'</h3><p class="location">'+icon('pin')+escape(item.place)+'</p>'+(item.description?'<p>'+escape(item.description)+'</p>':'')+'<div class="ritual-action"><span>'+(item.fee===null?'Quote on request':money(item.fee))+'</span>'+link('View pooja','poojas/'+item.id,'secondary')+'</div></div></article>'
function entryPhoto(item,fallback='') {
  return item.managedPhoto===undefined?fallback:item.managedPhoto
}
function entryImage(item,source=item.managedPhoto) {
  return source?'<img class="entry-photo" src="'+escape(source)+'" alt="'+escape(item.name||item.title)+'" loading="lazy">':''
}
function tourPhotoForCard(item) {
  return item.tour?tourPhoto(item)?.url:item.managedPhoto
}
function panditProfiles() {
  const pandits=catalog.pandits||[]
  if(!pandits.length)return ''
  return '<section class="section pandit-section" aria-labelledby="pandit-heading"><div class="tour-heading-row"><h2 id="pandit-heading">Pandit Ji profiles</h2><div class="pandit-carousel-controls"><button class="secondary" type="button" id="pandit-prev" aria-label="Previous pandit">‹</button><button class="secondary" type="button" id="pandit-next" aria-label="Next pandit">›</button></div></div><div class="pandit-carousel" id="pandit-carousel" tabindex="0" aria-label="Pandit Ji profiles">'+
    pandits.map(pandit=>'<article class="card pandit-card">'+
      (entryPhoto(pandit,pandit.photo?'/'+pandit.photo+'.jpg':'')?'<div class="pandit-portrait">'+entryImage(pandit,entryPhoto(pandit,pandit.photo?'/'+pandit.photo+'.jpg':''))+'</div>':'<span class="feature-icon" aria-hidden="true">'+icon('diya')+'</span>')+
      '<div><h3>'+escape(pandit.name)+'</h3><p class="eyebrow">'+escape(pandit.topics)+'</p><p>'+escape(pandit.intro)+'</p>'+
      (pandit.fictional?'<small>Demo profile · replace from Admin</small>':'')+'</div></article>').join('')+'</div></section>'
}
function tourPhoto(item) {
  return item.managedPhoto===undefined?(item.tour.image?{url:'/'+item.tour.image.path,alt:item.tour.image.alt}:null):
    item.managedPhoto?{url:item.managedPhoto,alt:item.name}:null
}
function tourImage(image) {
  return image?'<img class="tour-image" src="'+escape(image.url)+'" alt="'+escape(image.alt)+'" width="735" height="490" loading="lazy">':''
}
function tourInclusions(item) {
  return item.tour?.inclusions?.length?'<h4>Planned inclusions</h4><ul class="tour-highlights">'+item.tour.inclusions.map(point=>'<li>'+escape(point)+'</li>').join('')+'</ul>':''
}
function tourCards(repeatPhotos=false) {
  const tours=catalog.rituals.filter(item=>item.tour)
  const photos=tours.map(tourPhoto).filter(Boolean)
  return tours.map((item,index)=>{
    const image=tourPhoto(item)||(item.managedPhoto===undefined&&repeatPhotos&&photos.length?{...photos[index%photos.length],alt:''}:null)
    return '<article class="card info tour-card">'+tourImage(image)+'<p class="eyebrow">'+escape(item.tour.category+' · '+item.tour.duration)+'</p><h3>'+escape(item.name)+'</h3>'+
    '<p>'+escape(item.place)+'</p><ul class="tour-highlights">'+item.tour.highlights.map(point=>'<li>'+escape(point)+'</li>').join('')+'</ul>'+tourInclusions(item)+'<div class="actions">'+link('View itinerary','poojas/'+item.id,'secondary')+
    link('Request tour','poojas/'+item.id+'/book','primary')+'</div></article>'
  }).join('')
}
function homeTours() {
  return '<section class="section" aria-labelledby="tour-heading"><div class="tour-heading-row"><h2 id="tour-heading">Tour packages</h2>'+
    link('View all packages','poojas/packages','secondary')+'</div>'+
    '<div class="tour-carousel" id="home-tours" tabindex="0" aria-label="Tour packages carousel">'+tourCards(true)+'</div></section>'
}
function videoPlayerSection() {
  return '<section class="section video-section" aria-labelledby="video-heading"><div class="tour-heading-row"><div><p class="eyebrow">DARSHAN AND GUIDES</p><h2 id="video-heading">Live darshan</h2></div><div class="video-carousel-controls"><button class="secondary" type="button" id="video-prev" aria-label="Previous video">‹</button><button class="secondary" type="button" id="video-next" aria-label="Next video">›</button></div></div>'+
    '<form class="video-loader" id="video-loader"><label class="video-url"><span>Video URL</span><input name="url" type="url" required placeholder="YouTube, Vimeo, MP4, WebM, OGG or M3U8" autocomplete="url"></label><button class="primary" type="submit">Play</button></form>'+
    '<p class="video-help">Paste a public video link. YouTube, Vimeo, direct video files, and HLS live streams are supported.</p>'+
    '<div class="video-stage card" id="video-stage"><div class="video-empty"><span class="feature-icon">'+icon('play')+'</span><strong>Shri Mahakaleshwar, Ujjain</strong><button class="primary" id="watch-darshan" type="button">Watch temple broadcast</button></div></div><div class="video-sources"><a href="https://www.shrimahakaleshwar.mp.gov.in/live-darshan" target="_blank" rel="noopener" class="secondary">Official temple darshan page</a><span id="video-source"></span></div><p class="video-error" id="video-error" role="alert"></p>'+
    '<div class="video-carousel" id="video-carousel" aria-label="Loaded videos"><p class="video-empty-list">Your loaded videos will appear here.</p></div></section>'
}
function setupVideoPlayer() {
  const form=$('#video-loader'), stage=$('#video-stage'), error=$('#video-error'), track=$('#video-carousel')
  if(!form||!stage||!track)return
  const channel='UCEUuwXHmHckwmdANSy4c7Sw'
  const official={title:'Mahakaleshwar live darshan',kind:'youtube',url:'https://www.youtube.com/embed/live_stream?channel='+channel}
  const items=[official,...(catalog.videos||[])]
  let active=-1,hls,player,revision=0
  const fallback=$('#video-source')
  const setError=message=>{error.textContent=message}
  const stop=()=>{
    revision++
    if(hls){hls.destroy();hls=null}
    if(player){player.destroy();player=null}
    stage.replaceChildren()
  }
  disposeVideoPlayer=stop
  const draw=()=>{
    track.innerHTML=items.map((item,index)=>'<button type="button" class="video-card" data-index="'+index+'" aria-pressed="'+(index===active)+'"><span class="video-card-icon">'+icon('play')+'</span><strong>'+escape(item.title)+'</strong></button>').join('')
    for(const id of ['video-prev','video-next'])$('#'+id).hidden=items.length<2
  }
  const play=async index=>{
    stop()
    const current=revision,item=items[index]
    const valid=()=>current===revision&&stage.isConnected
    active=index;draw();setError('')
    fallback.replaceChildren()
    const source=parseVideoSource(item.url)
    if(!source){setError('This video address is unsupported. Choose another video.');return}
    if(source.embed){
      const frame=document.createElement('iframe')
      frame.title=item.title;frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
      frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin'
      const embed=new URL(source.embed)
      embed.searchParams.set('autoplay','1')
      if(source.kind==='youtube'){
        embed.searchParams.set('playsinline','1')
        embed.searchParams.set('enablejsapi','1')
        embed.searchParams.set('origin',location.origin)
      }
      frame.src=embed.href
      stage.append(frame)
      const link=document.createElement('a')
      link.href=source.watch;link.textContent=source.kind==='youtube'?'Open on YouTube':'Open on Vimeo'
      link.className='secondary';link.rel='noopener';link.target='_blank';fallback.append(link)
      if(source.kind==='youtube'){
        try{
          await youtubeReady()
          if(valid())player=new YT.Player(frame,{events:{onError:event=>{
            if(valid())setError(event.data===153?'YouTube could not identify this player. Open on YouTube to continue.':
              [101,150].includes(event.data)?'The broadcaster allows this video on YouTube only.':
              'This broadcast is unavailable. Check the temple page or choose another video.')
          }}})
        }catch{/* The native iframe retains its controls and the provider link. */}
      }
      return
    }
    const video=document.createElement('video')
    video.controls=true;video.playsInline=true;video.autoplay=true
    video.onerror=()=>{if(valid())setError('Playback failed. Check the video address or choose another stream.')}
    stage.append(video)
    try{
      if(source.kind==='hls'&&!video.canPlayType('application/vnd.apple.mpegurl')){
        if(!window.Hls)await loadPlayerScript('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js')
        if(!valid())return
        if(!window.Hls?.isSupported())throw new Error('This browser cannot play this live stream.')
        hls=new Hls()
        hls.on(Hls.Events.ERROR,(_event,data)=>{
          if(data.fatal&&valid()){hls.destroy();hls=null;setError('The live stream stopped. Select it again to retry.')}
        })
        hls.loadSource(source.url);hls.attachMedia(video)
      }else video.src=source.url
    }catch(problem){if(valid())setError(problem.message)}
  }
  track.onclick=event=>{
    const button=event.target.closest('button[data-index]')
    if(button)play(Number(button.dataset.index))
  }
  form.onsubmit=event=>{
    event.preventDefault()
    const url=form.elements.url.value.trim(),source=parseVideoSource(url)
    if(!source){setError('Enter a public HTTPS YouTube, Vimeo, MP4, WebM, OGG or M3U8 link.');return}
    let index=items.findIndex(item=>item.url===url)
    if(index<0)index=items.push({url,title:source.kind==='youtube'?'YouTube video':source.kind==='vimeo'?'Vimeo video':source.kind==='hls'?'Live stream':'Video file'})-1
    form.reset();play(index)
  }
  $('#video-prev').onclick=()=>play((Math.max(0,active)-1+items.length)%items.length)
  $('#video-next').onclick=()=>play((active+1)%items.length)
  $('#watch-darshan').onclick=()=>play(0)
  draw()
}
const playerScripts=new Map()
function loadPlayerScript(url){
  if(!playerScripts.has(url)){
    const script=document.createElement('script')
    const loaded=new Promise((resolve,reject)=>{
      script.onload=resolve
      script.onerror=()=>{script.remove();playerScripts.delete(url);reject(new Error('The video player could not load. Please retry.'))}
    })
    playerScripts.set(url,loaded);script.src=url;document.head.append(script)
  }
  return playerScripts.get(url)
}
function youtubeReady(){
  if(window.YT?.Player)return Promise.resolve()
  return loadPlayerScript('https://www.youtube.com/iframe_api').then(()=>new Promise((resolve,reject)=>{
    if(window.YT?.Player)return resolve()
    const started=Date.now()
    const timer=setInterval(()=>{
      if(window.YT?.Player){clearInterval(timer);resolve()}
      else if(Date.now()-started>5000){clearInterval(timer);reject(new Error('YouTube API unavailable'))}
    },100)
  }))
}
function parseVideoSource(input){
  let url
  try{url=new URL(input)}catch{return null}
  if(url.protocol!=='https:'||url.username||url.password)return null
  const host=url.hostname.replace(/^www\./,''),path=url.pathname
  if(['youtu.be','youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)){
    const channel=url.searchParams.get('channel')
    if(path==='/embed/live_stream'&&/^UC[\w-]{22}$/.test(channel||''))return {
      kind:'youtube',embed:'https://www.youtube-nocookie.com/embed/live_stream?channel='+channel,watch:'https://www.youtube.com/channel/'+channel+'/live'}
    const id=host==='youtu.be'?path.slice(1):path==='/watch'?url.searchParams.get('v'):path.match(/^\/(?:embed|live|shorts)\/([\w-]+)\/?$/)?.[1]
    return /^[\w-]{11}$/.test(id||'')?{kind:'youtube',embed:'https://www.youtube-nocookie.com/embed/'+id,watch:'https://www.youtube.com/watch?v='+id}:null
  }
  if(['vimeo.com','player.vimeo.com'].includes(host)){
    const match=path.match(/^\/(?:video\/)?(\d+)\/?(?:([a-zA-Z0-9]+)\/?)?$/)
    if(!match)return null
    const hash=url.searchParams.get('h')||match[2]
    return {kind:'vimeo',embed:'https://player.vimeo.com/video/'+match[1]+(hash?'?h='+encodeURIComponent(hash):''),watch:url.href}
  }
  if(/\.m3u8$/i.test(path))return {kind:'hls',url:url.href}
  if(/\.(mp4|webm|ogg)$/i.test(path))return {kind:'file',url:url.href}
  return null
}
function setupTourCarousel(track) {
  if(!track)return
  const originals=[...track.children]
  if(originals.length<2)return
  const duplicate=card=>{
    const copy=card.cloneNode(true)
    copy.setAttribute('aria-hidden','true')
    for(const anchor of copy.querySelectorAll('a'))anchor.tabIndex=-1
    return copy
  }
  track.prepend(...originals.map(duplicate))
  const trailing=originals.map(duplicate)
  track.append(...trailing)
  const distance=(from,to)=>to.getBoundingClientRect().left-from.getBoundingClientRect().left
  const step=()=>distance(originals[0],originals[1])
  const span=()=>distance(originals[0],trailing[0])
  track.scrollLeft=span()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let settle
  const normalize=()=>{
    const width=span()
    if(!width)return
    if(track.scrollLeft<width-1)track.scrollLeft+=width
    else if(track.scrollLeft>=2*width-1)track.scrollLeft-=width
  }
  track.addEventListener('scroll',()=>{
    clearTimeout(settle)
    settle=setTimeout(normalize,120)
  },{passive:true})
  const timer=setInterval(()=>{
    if(!track.isConnected){clearInterval(timer);return}
    if(reduced.matches||document.hidden||track.matches(':hover,:focus-within'))return
    normalize()
    track.scrollBy({left:step(),behavior:'smooth'})
  },2000)
}
function setupPanditCarousel(track) {
  if(!track||track.children.length<2)return
  const step=()=>{const first=track.children[0],second=track.children[1];return second.getBoundingClientRect().left-first.getBoundingClientRect().left}
  const move=direction=>track.scrollBy({left:direction*step(),behavior:'smooth'})
  $('#pandit-prev')?.addEventListener('click',()=>move(-1))
  $('#pandit-next')?.addEventListener('click',()=>move(1))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const timer=setInterval(()=>{if(!track.isConnected){clearInterval(timer);return}if(reduced.matches||document.hidden||track.matches(':hover,:focus-within'))return;move(1)},4000)
}
function home() {
  const homeVisible=id=>catalog.homeSettings?.find(item=>item.id===id)?.visible!==false
  const hero=catalog.sitePhotos?.find(item=>item.id==='home-hero')
  const heroImage=hero?.managedPhoto===undefined?'<div class="hero-image" role="img" aria-label="Illustration of a sandstone temple at dawn"></div>':
    hero.managedPhoto?'<div class="hero-image managed-hero"><img src="'+escape(hero.managedPhoto)+'" alt=""></div>':''
  const quick = [['poojas','Book a Pooja'],['panchang','Panchang'],['astrology','Kundli & Milan'],['jaap','Jaap Mala'],['library','Ritual Guides'],['consult','Consult an Acharya'],['requests','My Requests'],['mandir','My Mandir'],['temples','Temple Directory'],['chadhava','Chadhava'],['devotional','Devotional Library'],['community','Community'],['store','Store']]
  main.innerHTML = '<div class="welcome"><p>'+icon('pin')+' Ujjain, Madhya Pradesh</p><span>'+new Intl.DateTimeFormat('en-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date())+'</span></div>'+
    '<section class="hero"><div class="hero-copy"><p class="eyebrow">POOJA ON YOUR BEHALF</p><h1>Bring the sacred<br>closer to home.</h1><p>Request a pooja in Ujjain, follow your Sankalp from anywhere, and receive a complimentary ritual video.</p><div class="actions">'+link('Explore poojas','poojas','primary gold')+link('Plan a visit','library/pilgrimage','hero-link')+'</div></div>'+heroImage+'</section>'+ 
    '<a class="guide-home-banner card" href="#guide"><div><p class="eyebrow">ASK A LOCAL · FREE CITY GUIDE</p><h2>Get Ujjain shortcuts, food tips and temple timing</h2><p>Ask about local markets, handmade goods, fair prices, nearby stays, aartis and the best order for your day.</p></div><span>'+icon('people')+'</span></a>'+ 
    '<a class="simhasth-home-banner card" href="#simhasth"><div><p class="eyebrow">SIMHASTH 2028 · FREE PUBLIC GUIDE</p><h2>Plan your Ujjain yatra with dates, routes and safety help</h2><p>Check the snan calendar, ready-made itineraries, temple map and emergency numbers before you travel.</p></div><span>'+icon('calendar')+'</span></a>'+
    '<div class="benefits"><span>'+icon('check')+' Complimentary ritual video</span><span>'+icon('check')+' Free Prasad</span><span>'+icon('check')+' Delivery within India</span></div>'+
    (homeVisible('tours')?homeTours():'')+(homeVisible('videos')?videoPlayerSection():'')+(homeVisible('quick-services')?'<section class="section"><h2>Explore services</h2><div class="quick-grid">'+quick.filter(([path])=>homeVisible(path.split('/')[0])).map(([path,label])=>'<a class="quick card" href="#'+path+'"><span class="feature-icon">'+icon(symbols[path])+'</span>'+label+'</a>').join('')+'</div></section>':'')+
    (homeVisible('poojas')?'<section class="section"><div class="section-top"><div><p class="eyebrow">UJJAIN RITUALS</p><h2>Featured poojas</h2></div>'+link('View catalog','poojas','secondary')+'</div><div class="grid">'+catalog.rituals.slice(0,3).map(ritualSummary).join('')+'</div></section>':'')+(homeVisible('blogs')&&catalog.blogs?.length?homeBlogPreview():'')+(homeVisible('pandits')?panditProfiles():'')
  setupTourCarousel($('#home-tours'))
  setupTourCarousel($('#home-blogs'))
  setupPanditCarousel($('#pandit-carousel'))
  setupVideoPlayer()
}
function homeBlogPreview() {
  const posts=(catalog.blogs||[]).filter(post=>post.status==='published').slice(0,3)
  if(!posts.length)return ''
  const categories={blog:'Blog posts',newspaper:'Newspaper ads & coverage',media:'Media ads & coverage','user-review':'User reviews','celebrity-review':'Celebrity reviews'}
  return '<section class="section" aria-labelledby="home-blogs-heading"><div class="section-top"><div><p class="eyebrow">FROM THE JOURNAL</p><h2 id="home-blogs-heading">Latest blogs</h2></div>'+link('View all blogs','blogs','secondary')+'</div><div class="tour-carousel blog-carousel" id="home-blogs" tabindex="0" aria-label="Latest blogs carousel">'+posts.map(post=>'<article class="card info blog-card"><p class="eyebrow">'+escape(categories[post.category]||'Blog')+'</p><h3>'+escape(post.title)+'</h3><p>'+escape(post.body.length>150?post.body.slice(0,147).trimEnd()+'…':post.body)+'</p>'+link('Read more','blogs/'+post.id,'secondary')+'</article>').join('')+'</div></section>'
}
const travelGuideModes={
  free:{label:'Free local tips',price:'₹0',summary:'Ask for practical city knowledge before you spend: shortcuts, market lanes, temple timing and honest local context.',stops:['Ask which temple gate or lane is quickest today','Check the day’s aarti and darshan timing before leaving','Find a local food stop that fits your route and budget','Learn which market is best for the item you want'],traffic:'A local guide can suggest side roads, pickup points and quieter walking approaches when the main temple roads are crowded.',food:'Ask where locals eat poha, kachori, thali or sattvik food, what a fair price is, and which places are better for families.',route:'Tell the guide where you are staying and what you want to see; they can suggest the best first stop and the safest last stop for that day.'},
  budget:{label:'Budget local picks',price:'Value tips',summary:'Find fair prices for food, autos, local markets, handicrafts and simple stays without losing time.',stops:['Compare the fair auto or cab price before starting','Choose a market for souvenirs, pooja items and handmade goods','Ask for a clean, well-located hotel within your budget','Plan temple visits around lower-crowd timing'],traffic:'Use local pickup points and short walking links to avoid paying for repeated detours or waiting in the busiest lanes.',food:'Get recommendations for filling local meals, family-friendly stalls and places where menu prices are visible before ordering.',route:'Share your daily budget and must-see list; the guide can arrange a practical order with fewer crossings and less paid transport.'},
  comfort:{label:'Comfort local picks',price:'Comfort tips',summary:'Ask for calmer routes, better hotels, dependable cab contacts, family-friendly food and relaxed temple timing.',stops:['Choose a hotel area with easier access and quieter nights','Reserve a reliable cab pickup point before peak traffic','Ask which aarti or darshan window is comfortable for your group','Add a nearby staycation or scenic break without rushing'],traffic:'A local guide can flag road closures, festival crowds, parking limits and a better departure time for each temple.',food:'Ask for trusted restaurants, clean family dining, regional specialties and places that can handle dietary preferences.',route:'Share your group’s pace, mobility needs and interests so the guide can suggest a comfortable first stop, break point and final stop.'}
}
const localGuideTopics=[['Temple timing & aarti','Ask about today’s darshan windows, aarti timings, entry gates, queues and the best order for nearby temples.'],['Shortcuts & traffic','Ask for side roads, walking lanes, pickup points, parking guidance and the best time to leave.'],['Food & fair prices','Ask where locals eat, what to order, family-friendly options and what a reasonable price looks like.'],['Hotels & nearby stays','Ask which areas are convenient, quiet or close to temples, plus nearby scenic staycation ideas.'],['Handmade goods & markets','Ask where to find pooja items, handicrafts, textiles, souvenirs and local-market price ranges.']]
function travelGuide(){
  const modeCards=Object.entries(travelGuideModes).map(([id,mode],index)=>'<button class="guide-mode-card '+(index===0?'selected':'')+'" type="button" data-guide-mode="'+id+'"><strong>'+mode.label+'</strong><span>'+mode.price+'</span><small>'+mode.summary+'</small></button>').join('')
  const detail=mode=>'<div class="guide-detail"><div class="guide-detail-grid"><section><p class="eyebrow">Suggested order</p><ol class="steps">'+mode.stops.map(item=>'<li>'+escape(item)+'</li>').join('')+'</ol></section><section><p class="eyebrow">Traffic & timing</p><p>'+escape(mode.traffic)+'</p><p class="eyebrow">Food & breaks</p><p>'+escape(mode.food)+'</p></section></div><section class="guide-route"><p class="eyebrow">Route at a glance</p><p>'+escape(mode.route)+'</p></section></div>'
  main.innerHTML=breadcrumbs([['Home','home'],['Local city guide']])+heading('ASK A LOCAL','Local city guide & support','Packages arrange the complete setup. This free guide is different: ask a local helper for city hacks, fair prices, shortcuts, food, markets and temple timing.')+'<section class="guide-banner card"><div><p class="eyebrow">CITY HACKS · FOOD · MARKETS · AARTI</p><h2>Ask someone who knows the city</h2><p>Get practical, current suggestions for where to start, how to move between places, what to buy and when to visit.</p></div><div class="guide-banner-mark">'+icon('people')+'</div></section><section class="section"><h2>What can you ask?</h2><div class="guide-topic-grid">'+localGuideTopics.map(([title,body])=>'<article class="card guide-topic"><h3>'+escape(title)+'</h3><p>'+escape(body)+'</p></article>').join('')+'</div></section><section class="section"><p class="eyebrow">CHOOSE YOUR TIP STYLE</p><div class="guide-mode-grid">'+modeCards+'</div><div id="guide-mode-detail">'+detail(travelGuideModes.free)+'</div></section><section class="card info guide-support"><h2>Ask the local guide</h2><p>Tell us your hotel area, arrival time, group needs and what you want to see. We can help with the first stop, last stop, traffic buffer, food break, market route and aarti timing.</p><div class="actions">'+link('Ask local guide','support','primary')+link('See complete packages','poojas/packages','secondary')+'</div></section>'
  for(const control of main.querySelectorAll('[data-guide-mode]'))control.onclick=()=>{for(const item of main.querySelectorAll('[data-guide-mode]'))item.classList.toggle('selected',item===control);$('#guide-mode-detail').innerHTML=detail(travelGuideModes[control.dataset.guideMode])}
}
function poojas() {
  const unique=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b))
  const locations=catalog.rituals.flatMap(item=>item.locations||[])
  const all=(label,values)=>[['',label],...unique(values)]
  main.innerHTML=heading('RITUAL CATALOG','Find a pooja','Explore rituals by category, state, city or temple.')+
    '<p>'+link('Compare Ujjain stay packages','poojas/packages','primary')+'</p>'+
    '<div class="filters"><label class="search">'+icon('search')+'<input id="search" type="search" aria-label="Search poojas" placeholder="Search pooja or venue"></label>'+
    select('category','Category',all('All categories',catalog.rituals.map(item=>item.category)))+
    select('state','State',all('All states',locations.map(location=>location.state)))+
    select('city','City',all('All cities',locations.map(location=>location.city).filter(Boolean)))+
    '</div><p id="ritual-count" role="status"></p><div id="ritual-grid" class="grid"></div>'
  const category=$('select[name=category]')
  const state=$('select[name=state]')
  const city=$('select[name=city]')
  const search=$('#search')
  const filter=()=>{
    const query=search.value.toLowerCase().trim()
    const found=catalog.rituals.filter(item=>
      (!category.value||category.value===item.category)&&
      ((!state.value&&!city.value)||(item.locations||[]).some(location=>
        (!state.value||state.value===location.state)&&(!city.value||city.value===location.city)))&&
      [item.name,item.place,item.category,...(item.locations||[]).flatMap(location=>[location.city,location.state])]
        .some(value=>value?.toLowerCase().includes(query)))
    $('#ritual-count').textContent=found.length+' '+(found.length===1?'pooja':'poojas')
    $('#ritual-grid').innerHTML=found.map(ritualSummary).join('')||'<p>No poojas match these filters.</p>'
  }
  state.onchange=()=>{
    const previous=city.value
    const choices=locations.filter(location=>!state.value||location.state===state.value).map(location=>location.city).filter(Boolean)
    city.replaceChildren(new Option('All cities',''),...unique(choices).map(value=>new Option(value,value)))
    if(choices.includes(previous))city.value=previous
    filter()
  }
  city.onchange=category.onchange=search.oninput=filter
  filter()
}
function panchang(version,day,city) {
  main.innerHTML = heading('VEDIC CALENDAR','Panchang & festivals','Explore the Hindu calendar and daily timings for your city.')+
    '<section id="daily-panchang"><p role="status">Loading Panchang…</p></section>'+
    '<div class="callout section"><div><h2>Ask a pandit about a date</h2></div>'+button('Request Panchang','data-astrology="Daily Panchang"')+'</div>'
  const target=$('#daily-panchang')
  import('./panchang.js').then(({mountPanchang})=>{
    if (version===renderNumber && target.isConnected) mountPanchang(target,day,city)
  }).catch(()=>{
    if (target.isConnected) target.textContent='Panchang could not load. Reload the page to try again.'
  })
}
const jyotishTools={'janam-kundli':'Janam Kundli','kundli-milan':'Kundli Milan',gochar:'Gochar and Sade Sati'}
function jyotishPage(mode) {
  const title=jyotishTools[mode]
  main.innerHTML=breadcrumbs([['Astrology','astrology'],[title]])+heading('VEDIC ASTROLOGY',title,'')+
    '<section id="jyotish-tool"><p role="status">Loading calculator…</p></section>'+
    (mode==='gochar'?'':'<p class="astrology-actions">'+link('Request a Pandit review','astrology/'+mode+'/book','secondary')+' <button id="ask-astro-guru" class="secondary" type="button">Ask Astro Guru</button></p>')
  if(mode!=='gochar')$('#ask-astro-guru').onclick=askAstroGuru
  const target=$('#jyotish-tool')
  import('./jyotish.js').then(({mountJyotish})=>{
    if(target.isConnected)mountJyotish(target,mode)
  }).catch(()=>{
    if(target.isConnected)target.textContent='The astrology calculator could not load. Refresh the page to try again.'
  })
}
function servicePage(kind,subpage,step) {
  const isDaan = kind==='daan'
  const isAstro = kind==='astrology'
  if(isAstro&&!step&&Object.hasOwn(jyotishTools,subpage))return jyotishPage(subpage)
  const items = isDaan ? catalog.daan : catalog[isAstro?'astrology':'consult'].map(name=>({name}))
  if (subpage) {
    const item=items.find(entry=>slug(entry.name)===subpage)
    if (!item||(step&&step!=='book')) return missingPage(isDaan?'chadhava':kind,'All services')
    const label=isDaan?'Daan':isAstro?'Astrology':'Consultations'
    const parent=isDaan?'chadhava':kind
    const route=isDaan?'chadhava/daan-'+subpage:kind+'/'+subpage
    const type=isDaan?'daan':isAstro?'astrology':'consultation'
    const summary=isDaan?'Record a pledge for operations to review. The site collects no online donation.':
      isAstro?'Send your details for a Pandit to review. Results appear in My Requests when staff complete the review.':
      'Send a preferred date and format. Operations can confirm the appointment and share a meeting link.'
    const chain=[[isDaan?'Chadhava':label,parent],[item.name,step?route:null]]
    if (step) return bookingPage(chain,item.name,summary,type,item.name)
    main.innerHTML=breadcrumbs(chain)+heading(label,escape(item.name),escape(item.description||summary))+
      '<section class="card info detail-body"><h2>What happens after you submit</h2><p>'+escape(summary)+'</p>'+
      link(isDaan?'Create pledge':'Continue to request',route+'/book')+'</section>'
    return
  }
  main.innerHTML = heading(isDaan?'SACRED GIVING':isAstro?'VEDIC ASTROLOGY':'ACHARYA CONSULTATIONS',isDaan?'Daan & Gau Seva':isAstro?'Astrology':'Request a consultation',
    isDaan?'Choose a cause and submit a pledge for manual fulfillment. This preview collects no donation funds.':isAstro?'Calculate a birth chart, compare Kundlis or check transits. You can also request a Pandit review.':'Choose a topic, consultation format and preferred date. Staff can schedule your request in the operations portal.')+
    (isAstro?'<p>'+link('Gochar and Sade Sati','astrology/gochar','secondary')+'</p>':'')+
    '<div class="grid">'+items.map(item=>'<article class="card info"><span class="feature-icon">'+icon(symbols[kind])+'</span><h3>'+escape(item.name)+'</h3>'+
    (item.description?'<p>'+escape(item.description)+'</p>':'')+(isAstro&&item.name==='Daily Panchang'?link('Open Panchang','panchang','secondary'):link('View details',kind+'/'+slug(item.name),'secondary'))+'</article>').join('')+'</div>'+(!isDaan&&!isAstro?panditProfiles():'')
  setupPanditCarousel($('#pandit-carousel'))
}
const prayerTypes = [['mantra','Mantra'],['aarti','Aarti'],['chalisa','Chalisa']]
function libraryTabs(active) {
  const sections=[['all','Ritual guides'],...prayerTypes,['scriptures','Granth']]
  return '<nav class="tabs" aria-label="Library sections">'+sections.map(([id,label])=>
    '<a href="#library/'+id+'"'+(id===active?' class="selected" aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'
}
const devanagariConsonants=Object.fromEntries(Array.from('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ').map((letter,i)=>[letter,'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h ḷ'.split(' ')[i]]))
const devanagariMarks=Object.fromEntries(Array.from('अआइईउऊऋएऐओऔािीुूृेैोौंँःऽॐ।॥').map((letter,i)=>[letter,'a ā i ī u ū ṛ e ai o au ā i ī u ū ṛ e ai o au ṃ ̃ ḥ ’ Om . .'.split(' ')[i]]))
function romanPrayer(text) {
  const chars=Array.from(text.normalize('NFC'))
  return chars.map((letter,index)=>{
    if(letter==='्'||letter==='़')return ''
    const base=devanagariConsonants[letter]
    if(!base)return devanagariMarks[letter]??letter
    const next=chars[index+(chars[index+1]==='़'?2:1)]
    return base+('ािीुूृेैोौ्'.includes(next??'\u0000')?'':'a')
  }).join('')
}
function prayerLanguage(hindi) {
  return '<label>Reading script<select id="prayer-language"><option value="hi" '+(hindi?'selected':'')+'>हिन्दी / Devanagari</option>'+
    '<option value="en" '+(!hindi?'selected':'')+'>English / Roman transliteration</option></select></label>'
}
function prayerLibrary(category, article) {
  const label=prayerTypes.find(([id])=>category===id)[1]
  const entries=(catalog.prayers||[]).filter(item=>item.category===category)
  const path='library/'+category
  const hindi=localRead('prayer-script','hi')==='hi'
  const wireLanguage=onChange=>$('#prayer-language').addEventListener('change',event=>{
    localWrite('prayer-script',event.target.value)
    onChange()
  })
  if (article) {
    const entry=entries.find(item=>item.id===article)
    if (!entry) return missingPage(path,'All '+label+' entries')
    main.innerHTML=breadcrumbs([['Library','library'],[label,path],[entry.title]])+
      heading(label,escape(entry.title),'')+
      '<article class="card info detail-body">'+entryImage(entry)+'<h2>About this '+label.toLowerCase()+'</h2><p>'+escape(entry.summary)+'</p>'+prayerLanguage(hindi)+'<div id="prayer-reading"></div>'+
      (entry.id==='hanuman-chalisa-story'?link('Read Hanuman Chalisa',path+'/hanuman-chalisa','secondary'):'')+'</article>'
    const showReading=()=>{
      const original=$('#prayer-language').value==='hi'
      $('#prayer-reading').innerHTML=entry.verses?.length
        ? '<section class="prayer-text" lang="'+(original?'hi':'hi-Latn')+'"><h2>'+(original?'मूल पाठ':'Roman transliteration')+'</h2>'+
          (entry.composition==='original'?'<p class="eyebrow">'+(original?'अवंतिका की नई रचना':'Original Avantika composition')+'</p>':entry.composition==='traditional'?'<p class="eyebrow">'+(original?'परंपरागत पाठ':'Traditional text')+'</p>':'')+
          entry.verses.map(verse=>'<p>'+escape(original?verse:romanPrayer(verse)).replaceAll('\\n','<br>')+'</p>').join('')+'</section>'
        : '<p>'+ (original?'पूरा पाठ अभी उपलब्ध नहीं है।':'Complete lyrics are not available yet.')+'</p>'
    }
    wireLanguage(showReading)
    showReading()
    return
  }
  main.innerHTML=heading('DEVOTIONAL LIBRARY',label,'')+libraryTabs(category)+prayerLanguage(hindi)+
    '<label class="prayer-search">Search '+label+'<input id="prayer-search" type="search" placeholder="Search by title"></label>'+
    '<p id="prayer-count" role="status"></p><div id="prayer-list" class="grid"></div>'+
    (category==='aarti'&&entries.some(item=>!item.verses?.length)?'<details class="festival-entry" id="missing-aarti"><summary>Aarti texts not found in the library · '+entries.filter(item=>!item.verses?.length).length+'</summary><ul>'+
      entries.filter(item=>!item.verses?.length).sort((a,b)=>a.title.localeCompare(b.title)).map(item=>'<li data-search="'+escape([item.title,item.hindi,item.id].filter(Boolean).join(' ').normalize('NFKC').toLowerCase())+'">'+link(escape(item.title),path+'/'+item.id,'breadcrumb-link')+'</li>').join('')+'</ul></details>':'')
  const search=$('#prayer-search')
  const show=()=>{
    const query=search.value.normalize('NFKC').toLowerCase().trim()
    const original=$('#prayer-language').value==='hi'
    const matches=entries.filter(item=>
      (category!=='aarti'||item.verses?.length)&&
      [item.title,item.hindi,item.id].filter(Boolean).some(value=>value.normalize('NFKC').toLowerCase().includes(query)))
    $('#prayer-count').textContent=matches.length+(category==='aarti'?' available to read':' '+(matches.length===1?'entry':'entries'))
    const pending=$('#missing-aarti')
    if(pending){
      const rows=[...pending.querySelectorAll('li')]
      for(const row of rows)row.hidden=!row.dataset.search.includes(query)
      const count=rows.filter(row=>!row.hidden).length
      pending.hidden=count===0
      pending.querySelector('summary').textContent='Aarti texts not found in the library · '+count
      pending.open=Boolean(query&&count)
    }
    $('#prayer-list').innerHTML=matches.length?matches.map(item=>
      '<article class="card info"><h3>'+escape(original&&item.hindi?item.hindi:item.title)+'</h3>'+
      (item.hindi?'<p lang="'+(original?'en':'hi')+'">'+escape(original?item.title:item.hindi)+'</p>':'')+
      link('Read '+label,path+'/'+item.id,'secondary')+'</article>').join(''):(pending&&!pending.hidden?'':'<p>No entries match your search.</p>')
  }
  search.addEventListener('input',show)
  wireLanguage(show)
  show()
}
const scriptures=[
  ['bhagavad-gita','Bhagavad Gita','श्रीमद्भगवद्गीता','Krishna and Arjuna discuss action, knowledge, meditation and devotion at Kurukshetra.'],
  ['sundarkand','Sundarkand','सुन्दरकाण्ड','The fifth book of the Ramcharitmanas follows Hanuman from the ocean crossing to his return with news of Sita.'],
  ['durga-saptashati','Durga Saptashati','दुर्गा सप्तशती','The Devi Mahatmya in the Markandeya Purana tells how the Goddess confronts Madhu and Kaitabha, Mahishasura, and Shumbha and Nishumbha.'],
  ['vishnu-sahasranama','Vishnu Sahasranama','विष्णु सहस्रनाम','In the Mahabharata, Bhishma answers Yudhishthira’s questions about worship and recites a thousand names of Vishnu.']
]
const gitaChapterNames=[
  'Arjuna’s Grief','Knowledge of the Self','The Yoga of Action','Knowledge and Action','Renunciation','Meditation',
  'Knowledge and Realization','The Imperishable Brahman','Royal Knowledge','Divine Manifestations','The Cosmic Form',
  'Devotion','The Field and Its Knower','The Three Gunas','The Supreme Person','Divine and Demonic Qualities','Three Kinds of Faith','Liberation and Renunciation'
]
const scriptureGuides={
  sundarkand:[
    ['The ocean crossing','Hanuman accepts the mission to find Sita and crosses the ocean. His encounters along the way test his judgment as well as his strength.'],
    ['Sita in the Ashoka grove','Hanuman finds Sita and presents Rama’s ring. She gives him a token to carry back to Rama.'],
    ['Lanka and the return','After his capture, Hanuman escapes and sets parts of Lanka ablaze. He returns across the ocean with news of Sita.'],
    ['Vibhishana and the ocean','Vibhishana leaves Ravana and seeks Rama’s refuge. Rama’s party reaches the ocean and prepares to cross.']
  ],
  'durga-saptashati':[
    ['Chapter 1 · Madhu and Kaitabha','The sage Medhas recounts how Brahma praises the Goddess while Vishnu sleeps. Vishnu awakens and defeats the two adversaries.'],
    ['Chapters 2–4 · Mahishasura','The gods’ energies unite in the Goddess. She defeats Mahishasura, after which the gods praise her.'],
    ['Chapters 5–13 · Shumbha and Nishumbha','The Goddess confronts the brothers and their armies. The closing chapters return to King Suratha and the merchant Samadhi, who seek her blessing.']
  ],
  'vishnu-sahasranama':[
    ['Setting','Yudhishthira asks Bhishma whom one should praise and worship and what practice leads beyond sorrow.'],
    ['The names','The names reflect qualities, forms and deeds associated with Vishnu. Different commentators explain their roots and meanings in different ways.'],
    ['Closing praise','The concluding verses describe the value of recitation and frame the hymn as a practice of remembrance and devotion.']
  ]
}
async function scriptureLibrary(id,chapter) {
  const path='library/scriptures'
  if(!id){
    main.innerHTML=heading('DEVOTIONAL LIBRARY','Granth','Read the Bhagavad Gita chapter by chapter and explore guides to other Hindu scriptures.')+libraryTabs('scriptures')+
      '<div class="grid">'+scriptures.map(([key,title,hindi,summary])=>'<article class="card info"><h2>'+escape(title)+'</h2><p lang="hi">'+escape(hindi)+'</p><p>'+escape(summary)+'</p>'+
       link(key==='bhagavad-gita'?'Read scripture':'Read guide',path+'/'+key,'secondary')+'</article>').join('')+'</div>'
    return
  }
  const entry=scriptures.find(book=>book[0]===id)
  if(!entry||(chapter&&(id!=='bhagavad-gita'||!/^([1-9]|1[0-8])$/.test(chapter))))return missingPage(path,'All scriptures')
  const [,title,hindi,summary]=entry
  const route=path+'/'+id
  const number=Number(chapter||1)
  main.innerHTML=breadcrumbs([['Library','library'],['Granth',path],[title]])+heading('GRANTH',title,summary)+
    '<p lang="hi">'+escape(hindi)+'</p>'
  if(id!=='bhagavad-gita'){
    main.insertAdjacentHTML('beforeend','<article class="card info detail-body"><h2>Reading guide</h2>'+
      scriptureGuides[id].map(([label,text])=>'<h3>'+escape(label)+'</h3><p>'+escape(text)+'</p>').join('')+'</article>')
    return
  }
  main.insertAdjacentHTML('beforeend','<div class="filters">'+select('gitaChapter','Chapter',gitaChapterNames.map((name,i)=>[i+1,(i+1)+' · '+name]))+
    prayerLanguage(localRead('prayer-script','hi')==='hi')+'</div>'+
    '<div class="actions">'+(number>1?link('Previous chapter',route+'/'+(number-1),'secondary'):'')+
    (number<18?link('Next chapter',route+'/'+(number+1),'secondary'):'')+'</div>'+
    '<div id="gita-verses" class="card info detail-body"><p role="status">Loading chapter…</p></div>'+
    '<p>This edition includes the opening question in chapter 13. <a href="https://github.com/gita/gita">Sanskrit and Roman text source</a>.</p>')
  const target=$('#gita-verses')
  const chapterControl=$('[name=gitaChapter]')
  chapterControl.value=String(number)
  chapterControl.onchange=()=>{location.hash=route+'/'+chapterControl.value}
  try {
    const response=await fetch('/library-gita.json')
    if(!response.ok)throw new Error('Chapter data unavailable')
    const chapters=await response.json()
    if(!target.isConnected)return
    const script=$('#prayer-language')
    const show=()=>{
      const roman=script.value==='en'
      target.innerHTML='<h2>'+number+' · '+escape(gitaChapterNames[number-1])+'</h2>'+
        '<ol class="steps prayer-text" lang="'+(roman?'sa-Latn':'sa')+'">'+chapters[number-1].map(verse=>
        '<li value="'+verse.number+'"><p>'+escape(roman?verse.roman:verse.text).replaceAll('\n','<br>')+'</p></li>').join('')+'</ol>'
    }
    script.onchange=()=>{localWrite('prayer-script',script.value);show()}
    show()
  }catch{
    if(target.isConnected)target.textContent='This chapter could not load. Refresh the page to try again.'
  }
}
function library(subpage,article,chapter) {
  if(subpage==='scriptures')return scriptureLibrary(article,chapter)
  if (prayerTypes.some(([id])=>id===subpage)) return prayerLibrary(subpage,article)
  const types = [['all','All guides'],['home','Home puja'],['vrat','Vrat'],['karmkand','Karmkand'],['pilgrimage','Pilgrimage']]
  const category = types.find(([id])=>subpage===id)?.[1] || 'All guides'
  if (article) {
    const guide=catalog.guides.find(item=>slug(item.name)===article&&(category==='All guides'||item.category===category))
    if (!guide) return missingPage('library','All guides')
    main.innerHTML=breadcrumbs([['Ritual library','library'],[category,'library/'+subpage],[guide.name]])+
      heading(escape(guide.category),escape(guide.name),'')+
      '<article class="card info detail-body">'+guideBody(guide)+'</article>'
    wireChecklist(guide,main)
    return
  }
  main.innerHTML = heading('PRACTICE & TRADITION','Library','Read devotional prayers and guides for home puja, vrat, ceremonies and pilgrimage.')+libraryTabs('all')+
    '<nav class="tabs" aria-label="Guide categories">'+types.map(([id,label])=>'<a class="'+(label===category?'selected':'')+'" href="#library/'+id+'">'+label+'</a>').join('')+'</nav><div class="grid">'+catalog.guides
      .filter(g=>category==='All guides'||g.category===category).map(g=>'<article class="card info"><span class="eyebrow">'+g.category+'</span><h3>'+g.name+'</h3><p>'+g.steps[0]+'</p>'+link('Read guide','library/'+(subpage||'all')+'/'+slug(g.name),'secondary')+'</article>').join('')+'</div>'
}
function localRead(key, fallback) {
  try { return JSON.parse(localStorage.getItem('avantika:'+key)) ?? fallback } catch { return fallback }
}
function localWrite(key,value) {
  try { localStorage.setItem('avantika:'+key,JSON.stringify(value)) } catch {}
}
function guideBody(guide) {
  const checked=localRead('guide:'+guide.name,[])
  return (guide.materials.length?'<h2>Samagri checklist</h2><fieldset class="checklist">'+guide.materials.map((item,i)=>
    '<label><input type="checkbox" value="'+i+'" '+(checked.includes(i)?'checked':'')+'>'+escape(item)+'</label>').join('')+'</fieldset>':'')+
    '<h2>Guide</h2><ol class="steps">'+guide.steps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol>'
}
function wireChecklist(guide,root) {
  $('.checklist',root)?.addEventListener('change',()=>localWrite('guide:'+guide.name,[...root.querySelectorAll('.checklist :checked')].map(box=>Number(box.value))))
}
const mantras = [
  ['Om Namah Shivaya','ॐ नमः शिवाय','Om Namaḥ Śivāya'],
  ['Mahamrityunjaya','ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात् ॥','Om Tryambakaṃ Yajāmahe Sugandhiṃ Puṣṭivardhanam · Urvārukam Iva Bandhanān Mṛtyor Mukṣīya Māmṛtāt'],
  ['Gayatri','ॐ भूर्भुवः स्वः । तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि । धियो यो नः प्रचोदयात् ॥','Om Bhūr Bhuvaḥ Svaḥ · Tat Savitur Vareṇyaṃ · Bhargo Devasya Dhīmahi · Dhiyo Yo Naḥ Pracodayāt']
]
function jaap() {
  main.innerHTML = heading('DAILY PRACTICE','Jaap Mala','Count a round of 108 repetitions. Your progress is saved on this device.')+
    '<section class="card jaap">'+select('mantra','Mantra',mantras.map(([name],i)=>[String(i),name]))+'<div id="mantra"></div><div id="jaap-count" aria-live="polite"></div><progress max="108" value="0" aria-label="Current mala progress"></progress><div class="actions">'+button('Count one','id="bead"')+button('Reset count','id="reset"','secondary')+'</div></section>'
  const chooser = $('select[name=mantra]')
  const update = (delta=null) => {
    const [name,sanskrit,translit] = mantras[Number(chooser.value)]
    const total = delta===0 ? 0 : localRead('jaap:'+name,0)+(delta||0)
    const count = total && (total%108||108)
    localWrite('jaap:'+name,total)
    $('#mantra').innerHTML = '<p class="sanskrit" lang="sa">'+sanskrit+'</p><p>'+translit+'</p>'
    $('#jaap-count').innerHTML = '<strong>'+count+' / 108</strong><span>'+Math.floor(total/108)+' completed mala'+(Math.floor(total/108)===1?'':'s')+'</span>'
    $('progress').value = count
  }
  chooser.onchange = () => update()
  $('#bead').onclick = () => update(1)
  $('#reset').onclick = () => open('Reset this mantra’s count?','<p>This clears the saved count for the selected mantra on this device.</p>'+button('Reset count','id="confirmReset"'),()=>{
    $('#confirmReset').onclick=()=>{ update(0); dialog.close() }
  })
  update()
}
function requestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Local Wi-Fi uses HTTP, where randomUUID is unavailable but getRandomValues works.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2,'0')).join('')
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}
function requestForm(kind, service, event, inline=false,venue) {
  if (!user) {
    if (inline) { $('#booking-form').innerHTML=button('Sign in to continue','data-auth'); return }
    return auth('login',()=>requestForm(kind,service,event))
  }
  if (user.role!=='devotee') {
    const message='Sign in with a devotee account to submit a request.'
    if (inline) $('#booking-form').textContent=message
    else inform(message)
    return
  }
  const id = requestId()
  const ritual = kind==='pooja' ? catalog.rituals.find(item=>item.id===service) : null
  let fields = (event?'<p>'+escape(event.title+' · '+event.day)+'</p>':'')+input('name','Full name',{value:user.name})
  if (['pooja','chadhava'].includes(kind)) fields+='<div class="pair">'+
    select('participants','Participation',['Individual','Family'])+
    '<div id="family-fields" hidden>'+input('family','Additional family names',{required:false})+'</div></div>'
  const trip=ritual?.stayPackage||ritual?.tour
  if(trip)fields+=input('guests','Number of guests',{type:'number',min:1,max:30,value:1})+
    input('date','Preferred arrival date',{type:'date',value:today(),min:today()})+select('language','Priest language',['Hindi','English','Sanskrit'])+
    input('gotra','Gotra',{required:false})+area('sankalp','Sankalp or intention',!ritual.tour)+area('packageNotes','Pickup, room, meal or pooja preferences',false)
  else if (ritual) fields += select('mode','Booking mode',[['proxy','Pooja on your behalf'],['visit','In-person visit']])+
    '<div class="pair">'+input('date','Preferred date',{type:'date',value:event?.day||today(),min:today()})+select('language','Priest language',['Hindi','English','Sanskrit'])+'</div>'+
    '<div class="pair">'+input('gotra','Gotra',{required:false})+input('nakshatra','Nakshatra',{required:false})+input('rashi','Rashi',{required:false})+'</div>'+
    area('sankalp','Sankalp or intention')+'<div id="delivery-options"><label class="tick"><input name="deliver" type="checkbox"> Send free Prasad to an address in India</label><div id="shipping" hidden>'+input('pincode','Indian PIN code',{required:false})+area('address','Delivery address',false)+'</div></div><div id="quote" class="quote"></div>'
  if (kind==='chadhava') fields += (event?'':select('temple','Temple',devotion.temples.map(temple=>[temple.id,temple.name])))+
    input('gotra','Gotra',{required:false})+area('sankalp','Sankalp or intention')
  if (kind==='store') fields += input('amount','Quantity',{type:'number',min:'1',max:'20',value:'1'})+area('note','Requirements',false)
  if (kind==='daan') fields += input('amount','Pledge amount in INR',{type:'number',min:'1',max:'100000'})+area('note','Note',false)
  if (kind==='consultation') fields += '<div class="pair">'+input('date','Preferred date',{type:'date',value:today(),min:today()})+select('channel','Preferred format',['Chat','Audio','Video'])+'</div>'+area('note','Topic or question',false)
  if (kind==='astrology') {
    const kundli = ['Janam Kundli','Kundli Milan'].includes(service)
    fields += input('city',kundli?'Birth city':'City',{value:kundli?'':'Ujjain'})
    if (kundli) fields += '<div class="pair">'+input('birthDate','Birth date',{type:'date',max:today()})+input('birthTime','Exact local birth time',{type:'time'})+'</div>'
    else fields += input('date','Date',{type:'date',value:today(),min:service==='Shubh Muhurat'?today():''})
    if (service==='Kundli Milan') fields += '<h3>Second birth profile</h3>'+input('secondName','Second person’s name')+input('secondCity','Second birth city')+'<div class="pair">'+input('secondDate','Second birth date',{type:'date',max:today()})+input('secondTime','Second local birth time',{type:'time'})+'</div>'
    fields+=area('note','Context for the Pandit',false)
  }
  if (kind==='support') fields+=input('subject','Subject')+area('note','How can we help?')
  const body=formBody(fields,'Submit request')
  const wire=root=>{
    const participation=$('select[name=participants]',root)
    if (participation) {
      const family=$('#family-fields',root)
      const field=$('input',family)
      participation.onchange=()=>{
        field.required=participation.value==='Family'
        family.hidden=!field.required
        field.disabled=!field.required
      }
      participation.onchange()
    }
    if (event&&ritual) $('input[name=date]',root).readOnly=true
    if (ritual&&!trip) {
      const mode = $('select[name=mode]',root)
      const delivery = $('input[name=deliver]',root)
      const updateQuote = () => {
        const proxy = mode.value==='proxy'
        const ship = proxy && delivery.checked
        $('#delivery-options',root).hidden = !proxy
        $('#shipping',root).hidden = !ship
        $('input[name=pincode]',root).required = ship
        $('textarea[name=address]',root).required = ship
        const fee = ritual.fee
        const line = (label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>'
        $('#quote',root).innerHTML = line('Ritual fee',fee===null?'Quote on request':money(fee))+
          (proxy?line('Ritual video','Free')+line('Prasad',ship?'Free':'Not requested'):'')+line('Delivery estimate',money(ship?99:0))+
          line('Estimated total',fee===null?'Quote on request':money(fee+(ship?99:0)))+'<p>Prices are preview estimates. No payment is collected. Staff confirm the venue, availability and delivery.</p>'
      }
      mode.onchange = delivery.onchange = updateQuote
      updateQuote()
    }
    submitForm(values=>api('requests','POST',{id,kind,service,...values,...(trip?{mode:'visit'}:{}),campaign:event?.id,venue:venue?.id,deliver:values.deliver==='on',amount:Number(values.amount)}),()=>{
      if (!inline) dialog.close()
      inform('Request submitted. Reference '+short(id)+'.')
      location.hash='requests/'+id
    },root)
  }
  if (inline) { const root=$('#booking-form'); root.innerHTML=body; wire(root) }
  else open(ritual?.name || service || 'Contact support',body,()=>wire(modal))
}
const detailLabels = {event:'Temple event',temple:'Temple',quantity:'Quantity',name:'Devotee',mode:'Mode',date:'Requested date',package:'Package',guests:'Guests',preferences:'Package preferences',gotra:'Gotra',family:'Family members',participants:'Participation',nakshatra:'Nakshatra',rashi:'Rashi',sankalp:'Sankalp',language:'Priest language',pincode:'PIN code',address:'Address',fee:'Ritual estimate',delivery:'Delivery estimate',total:'Total estimate',amount:'Pledged amount',note:'Note',channel:'Format',city:'City',birthDate:'Birth date',birthTime:'Birth time',secondName:'Second name',secondCity:'Second city',secondDate:'Second birth date',secondTime:'Second birth time',confirmedDate:'Confirmed date',confirmedTime:'Confirmed time (IST)',awb:'Courier AWB',result:'Staff response'}
const isClosed = row => ['Cancelled','Delivered','Completed','Resolved'].includes(row.status) || row.status==='Video ready'&&!row.details.deliver
const requestTypes={pooja:'Pooja',tour:'Tour package',stay:'Stay package',consultation:'Consultation',chadhava:'Chadhava',daan:'Daan',astrology:'Astrology',store:'Shop request',support:'Support'}
const requestType=row=>row.requestType||row.kind
function sortRequests(rows,order){
  const submitted=(a,b)=>String(a.created).localeCompare(String(b.created))||a.id.localeCompare(b.id)
  const schedule=row=>{
    const {confirmedDate,confirmedTime,date}=row.details
    return confirmedDate?confirmedDate+'T'+(confirmedTime||'23:59'):date?date+'T23:59':''
  }
  const bySchedule=(a,b,direction)=>{
    const first=schedule(a),second=schedule(b)
    return first&&second?direction*first.localeCompare(second):Number(!first)-Number(!second)
  }
  const compare={
    newest:(a,b)=>submitted(b,a),
    oldest:submitted,
    earliest:(a,b)=>bySchedule(a,b,1)||submitted(a,b),
    latest:(a,b)=>bySchedule(a,b,-1)||submitted(b,a),
    relevant:(a,b)=>Number(isClosed(a))-Number(isClosed(b))||
      (isClosed(a)?submitted(b,a):bySchedule(a,b,1)||submitted(a,b))
  }
  return [...rows].sort(compare[order]||compare.relevant)
}
function operationsQueue(rows,statuses){
  const filterOptions=[['','All types'],...Object.entries(requestTypes)]
  const statusOptions=[['','All statuses'],...[...new Set([...statuses,...rows.map(row=>row.status)])].map(status=>[status,status])]
  const sortOptions=[['relevant','Relevance'],['newest','Newest submitted'],['oldest','Oldest submitted'],['earliest','Earliest scheduled'],['latest','Latest scheduled']]
  main.lastElementChild.outerHTML='<div class="filters">'+select('requestType','Request type',filterOptions)+
    select('requestStatus','Status',statusOptions)+
    select('requestSort','Sort by',sortOptions)+'</div><p id="request-count" role="status"></p><div class="request-grid" id="request-results"></div>'
  const type=$('[name=requestType]',main),status=$('[name=requestStatus]',main),sort=$('[name=requestSort]',main)
  const key='operations-queue:'+user.id
  const preferences=localRead(key,{})
  if(filterOptions.some(([id])=>id===preferences.type))type.value=preferences.type
  if(statusOptions.some(([id])=>id===preferences.status))status.value=preferences.status
  if(sortOptions.some(([id])=>id===preferences.sort))sort.value=preferences.sort
  const draw=()=>{
    const filtered=rows.filter(row=>(!type.value||requestType(row)===type.value)&&(!status.value||row.status===status.value))
    const results=sortRequests(filtered,sort.value)
    $('#request-count').textContent=results.length+' of '+rows.length+' requests'
    $('#request-results').innerHTML=results.map(row=>requestCard(row)).join('')||
      '<p>'+(rows.length?'No requests match these filters.':'No requests yet.')+'</p>'
    localWrite(key,{type:type.value,status:status.value,sort:sort.value})
  }
  type.onchange=status.onchange=sort.onchange=draw
  draw()
}
const actions = {
  pooja:{Requested:'Assign',Assigned:'Confirm Muhurat','Muhurat confirmed':'Start ritual','Ritual in progress':'Record ritual completion','Video ready':'Mark Prasad packed','Prasad packed':'Record dispatch',Dispatched:'Mark delivered'},
  chadhava:{Requested:'Assign',Assigned:'Record offering and proof'},
  store:{Requested:'Assign',Assigned:'Record availability or quote'},
  daan:{Requested:'Assign',Assigned:'Record fulfillment'},
  consultation:{Requested:'Assign',Assigned:'Schedule session',Scheduled:'Record session outcome'},
  astrology:{Requested:'Assign',Assigned:'Share reviewed result'},
  support:{Requested:'Resolve ticket'}
}
function requestCard(row,expanded=false) {
  const {details} = row
  const entries = Object.entries(detailLabels).filter(([key])=>typeof details[key]==='number'||details[key])
  const staff = user.role!=='devotee'
  const actionable = !isClosed(row)&&staff&&(hasOperationsAccess(user)||!['Video ready','Prasad packed','Dispatched'].includes(row.status))
  const cancellable = !isClosed(row)&&(hasOperationsAccess(user)||user.role==='devotee'&&row.status==='Requested')
  const action = row.status==='Requested'&&user.role==='pandit'?'Claim request':actions[row.kind][row.status]
  const formatValue = (key,value) => ['fee','delivery','total','amount'].includes(key)?money(value):key==='mode'?(value==='proxy'?'Pooja on your behalf':'In-person visit'):value
  return '<article class="card request"><div class="section-top"><div><p class="eyebrow">'+escape(requestTypes[requestType(row)]||names[row.kind])+' · '+short(row.id)+'</p><h3>'+escape(row.title)+'</h3></div><span class="pill">'+row.status+'</span></div>'+
    '<p>Submitted '+requestTimestamp.format(new Date(row.created))+' IST</p><details '+(expanded?'open':'')+'><summary>Request details and timeline</summary><dl>'+entries.map(([key,label])=>'<dt>'+label+'</dt><dd>'+escape(formatValue(key,details[key]))+'</dd>').join('')+'</dl><ol class="steps">'+row.history.map(event=>'<li>'+escape(event.status)+' <small>'+formatDate(event.date)+'</small></li>').join('')+'</ol></details>'+
    '<div class="actions">'+(expanded?'':link('Open request','requests/'+row.id,'secondary'))+[['video','Watch ritual video'],['tracking','Track Prasad'],['proof','Open supporting material'],['meeting','Join consultation']].filter(([key])=>details[key]).map(([key,label])=>'<a class="secondary" href="'+escape(details[key])+'" target="_blank" rel="noopener noreferrer">'+label+'</a>').join('')+
    (actionable?button(action,'data-transition="'+row.id+'"'):'')+(cancellable?button('Cancel request','data-cancel="'+row.id+'"','secondary'):'')+'</div></article>'
}
let queue = []
let staff = []
let renderNumber = 0
async function requests(version,id) {
  if (!user) {
    main.innerHTML=heading('YOUR ACCOUNT','My requests','Sign in to track poojas, pledges, consultations and support requests.')+button('Sign in','data-auth')
    return
  }
  const isStaff = user.role!=='devotee'
  main.innerHTML = heading('REQUEST TRACKING',isStaff?(hasOperationsAccess(user)?'Operations dashboard':'Pandit dashboard'):'My requests',
    isStaff?'Review the queue and record each step of fulfillment.':'Follow the status of your requests and open results when they are available.')+'<p>Loading requests…</p>'
  try {
    const data=await api('requests')
    if (renderNumber!==version) return
    queue=data.requests
    staff=data.staff
    if (id) {
      const row=queue.find(item=>item.id===id)
      if (!row) return missingPage('requests','All requests')
      main.innerHTML=breadcrumbs([['My requests','requests'],[short(row.id)]])+heading('REQUEST TRACKING',escape(row.title),'Reference '+short(row.id))+
        '<div class="detail-body">'+requestCard(row,true)+'</div>'
      return
    }
    if(hasOperationsAccess(user))return operationsQueue(queue,data.statuses||[])
    main.lastElementChild.outerHTML = queue.length ? '<div class="request-grid">'+queue.map(row=>requestCard(row)).join('')+'</div>' : '<div class="card info"><p>No requests yet.</p>'+(isStaff?'':link('Explore poojas','poojas'))+'</div>'
  } catch (e) { if (renderNumber===version) main.lastElementChild.textContent=e.message }
}
function changeRequest(id,cancel) {
  const row=queue.find(item=>item.id===id)
  let fields=''
  if (cancel) fields='<p>Cancel this request? Its status and history will remain visible.</p>'
  else if (row.status==='Requested'&&row.kind!=='support'&&hasOperationsAccess(user)) {
    if (!staff.length) return inform('Create a Pandit account before assigning requests.')
    fields=select('assignee','Assign to Pandit',staff.map(item=>[item.id,item.name]))
  } else if (row.status==='Assigned'&&['pooja','consultation'].includes(row.kind)) {
    fields='<div class="pair">'+input('confirmedDate','Confirmed date',{type:'date',value:row.details.date>=today()?row.details.date:today(),min:today()})+input('confirmedTime','Confirmed time (IST)',{type:'time'})+'</div>'+(row.kind==='consultation'?input('meeting','HTTPS meeting link',{type:'url',required:false}):'')
  } else if (row.status==='Ritual in progress'&&row.details.mode==='proxy') {
    fields=input('video','Private HTTPS link to complimentary video',{type:'url'})
  } else if (row.status==='Prasad packed') {
    fields=input('AWB','Courier AWB number')+input('tracking','HTTPS courier tracking link',{type:'url'})
  } else if (row.kind!=='pooja'&&!(row.status==='Requested'&&row.kind!=='support')) {
    fields=area('result','Outcome or response')+input('proof','HTTPS evidence or report link',{type:'url',required:false})
  } else fields='<p>Record this step for '+escape(row.title)+'.</p>'
  open(cancel?'Cancel request':row.title,formBody(fields,cancel?'Confirm cancellation':'Save update'),()=>{
    submitForm(values=>api('requests/'+id,'PATCH',{expected:row.status,action:cancel?'cancel':'advance',...values}),()=>{
      dialog.close()
      inform('Request updated.')
      render()
    })
  })
}
function support() {
  main.innerHTML=heading('HELP DESK','Help and support','Send a question about a ritual, video, delivery or booking. Include your request reference when available.')+button('Create support request','data-support')
}
function account() {
  if (!user) return auth()
  open(user.name,'<p>'+escape(user.email)+'</p><div class="actions">'+link(user.role==='devotee'?'My requests':'Open dashboard','requests')+button('Sign out','id="signout"','secondary')+'</div>',()=>{
    $('a',modal).onclick=()=>{dialog.close()}
    $('#signout').onclick=async()=>{try{await api('logout','POST');user=null;dialog.close();render()}catch(e){inform(e.message)}}
  })
}
let devotion
const devotionTitles = {darshan:'Darshan',audio:'Devotional audio',reading:'Readings',panchang:'Panchang notes',horoscope:'Horoscope',event:'Upcoming observances'}
const devotionPages = {
  mandir:['My Mandir','Choose a deity and keep a private record of your virtual offerings.'],
  temples:['Explore temples across India','Find temples by state, city or deity. Read their stories and see related poojas.'],
  chadhava:['Chadhava','Request an offering in your name. Operations confirms availability and records fulfillment.'],
  devotional:['Devotional library','Read guides and explore darshan, devotional audio and dated updates published by operations.'],
  community:['Community','Share a devotional reflection. Operations reviews each post before it is public.'],
  store:['Devotional store','Request availability and a quote for devotional essentials. Payment is handled outside this service.']
}
function contentCard(item) {
  const mediaPath=item.url?new URL(item.url).pathname:''
  const audio=item.category==='audio'&&/\.(mp3|m4a|ogg|wav)$/i.test(mediaPath)
  const video=item.category==='darshan'&&/\.(mp4|webm)$/i.test(mediaPath)
  const player=audio?'audio':video?'video':''
  const temple=devotion.temples.find(entry=>entry.id===item.temple)
  return '<article class="card info"><h3>'+escape(item.title)+'</h3>'+
    (item.day||temple?'<p class="eyebrow">'+escape([item.day,temple?.name].filter(Boolean).join(' · '))+'</p>':'')+
    '<p class="preserve-text">'+escape(item.text)+'</p>'+
    (player?'<'+player+' class="devotional-player" controls preload="none" src="'+escape(item.url)+'"></'+player+'>':'')+
    (item.url?'<a class="secondary" href="'+escape(item.url)+'" target="_blank" rel="noopener noreferrer">Open '+escape(devotionTitles[item.category].toLowerCase())+'</a>':'')+'</article>'
}
function chooseMandir(model) {
  const choices = devotion.deities.includes(model.deity)
    ? [model.deity,...devotion.deities.filter(item=>item!==model.deity)] : devotion.deities
  open('Choose a deity',formBody(select('deity','Deity',choices),'Save mandir'),()=>{
    submitForm(values=>api('mandir','PUT',values),()=>{dialog.close();render()})
  })
}
function mandirPanel(model) {
  return '<section class="card info"><h2>'+escape(model.deity||'Set up your mandir')+'</h2>'+
    button(model.deity?'Change deity':'Choose a deity','id="chooseMandir"','secondary')+
    (model.deity?'<div class="actions">'+devotion.offerings.map((item,i)=>button('Offer '+item,'data-offering="'+i+'"')).join('')+'</div>':'')+'</section>'+
    (model.activity.length?'<section class="section"><h2>Offering history</h2><ul>'+model.activity.map(item=>'<li>'+escape(item.day)+' · '+escape(item.offering)+' × '+escape(item.total)+'</li>').join('')+'</ul></section>':'')
}
function publishContent() {
  open('Publish devotional content',formBody(select('category','Category',devotion.sections.map(item=>[item,devotionTitles[item]]))+
    input('title','Title')+area('text','Description or entry')+input('url','HTTPS media or source link',{type:'url',required:false})+
    input('day','Date',{type:'date',required:false})+select('temple','Temple',[['','General'],...devotion.temples.map(item=>[item.id,item.name])]).replace(' required',''),
    'Publish'),()=>submitForm(values=>api('devotional/content','POST',values),()=>{dialog.close();inform('Entry published.');render()}))
}
function submitCommunity() {
  if (!user) return auth('login',submitCommunity)
  open('Write a reflection',formBody(input('title','Title')+area('text','Reflection'),'Submit for review'),
    ()=>submitForm(values=>api('community','POST',values),()=>{dialog.close();inform('Submitted for review.');render()}))
}
async function moderate(id,state,target) {
  target.disabled=true
  try { await api('community/'+id,'PATCH',{state});render() }
  catch(error){ inform(error.message);target.disabled=false }
}
function externalTempleLink(label,url) {
  return '<a class="breadcrumb-link" href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>'
}
function templePhoto(temple,detail=false) {
  if(temple.managedPhoto)return '<figure class="temple-photo">'+entryImage(temple)+'</figure>'
  if(temple.managedPhoto===null)return ''
  if (!temple.photo) return detail?'<p class="card info">A verified photograph is not available for this listing.</p>':''
  const photo=temple.photo
  return '<figure class="temple-photo"><img src="'+escape(photo.url)+'" alt="'+escape(temple.name)+'" loading="lazy" width="480" height="320">'+
    (detail?'<figcaption>'+externalTempleLink('Photo source',photo.source)+(photo.credit?' · '+escape(photo.credit):'')+
      (photo.licenseUrl?' · '+externalTempleLink(photo.license,photo.licenseUrl):' · '+escape(photo.license))+'</figcaption>':'')+'</figure>'
}
async function devotionalPage(page,version,subpage,step,routeParams=new URLSearchParams()) {
  const [title,description]=page==='chadhava'?['Chadhava','Request a temple offering in your name or pledge support for Gau Seva and other causes.']:devotionPages[page]
  main.innerHTML=heading('AVANTIKA',title,description)+'<p id="devotion-content">Loading…</p>'
  try {
    const result=await api('devotional')
    const panel=page==='community'?await api('community'):page==='mandir'&&user?await api('mandir'):null
    if (version!==renderNumber) return
    devotion=result
    const target=$('#devotion-content')
    const grid=html=>'<div class="grid">'+html+'</div>'
    if (page==='mandir') {
      target.outerHTML=panel?mandirPanel(panel):button('Sign in to set up your mandir','data-auth')
      if (!panel) return
      $('#chooseMandir').onclick=()=>chooseMandir(panel)
      for (const control of main.querySelectorAll('[data-offering]')) control.onclick=async()=>{
        control.disabled=true
        try { await api('mandir','POST',{offering:devotion.offerings[Number(control.dataset.offering)]});inform('Offering saved.');render() }
        catch(error){inform(error.message);control.disabled=false}
      }
    } else if (page==='temples') {
      if (subpage) {
        const temple=devotion.temples.find(item=>item.id===subpage)
        const media=temple?devotion.content.filter(item=>item.temple===temple.id):[]
        const ritual=temple?.rituals.includes(step)?catalog.rituals.find(item=>item.id===step):null
        if (!temple||(step&&!ritual&&!['darshan','events','poojas'].includes(step))) return missingPage('temples','All temples')
        const route='temples/'+temple.id
        const chain=[['Temples','temples'],[temple.name,step?route:null]]
        if (ritual) return bookingPage([...chain,['Poojas',route+'/poojas']],ritual.name,'Request '+ritual.name+' at '+temple.name+'. Operations will confirm arrangements.','pooja',ritual.id,null,temple)
        if (step==='events') {
          const {events}=await api('events')
          if (version!==renderNumber) return
          const available=events.filter(event=>event.temple===temple.id&&event.active&&event.day>=today())
          main.innerHTML=breadcrumbs([...chain,['Events']])+heading('TEMPLE EVENTS',escape(temple.name),'Upcoming events at this temple.')+
            (available.length?grid(available.map(event=>'<article class="card info"><h3>'+escape(event.title)+'</h3><p>'+escape(event.day)+'</p>'+
              link('View event','events/'+event.id,'secondary')+'</article>').join('')):'<p>No events are scheduled here yet.</p>')
          return
        }
        if (step==='poojas') {
          const rituals=catalog.rituals.filter(item=>temple.rituals.includes(item.id))
          main.innerHTML=breadcrumbs([...chain,['Poojas']])+heading('TEMPLE POOJAS',escape(temple.name),'Request a listed pooja for this temple. Operations confirms availability.')+
            (rituals.length?grid(rituals.map(item=>'<article class="card info"><h3>'+escape(item.name)+'</h3><p>'+escape(item.description)+'</p>'+
              link('Request pooja',route+'/'+item.id,'secondary')+'</article>').join('')):'<p>No poojas are listed for this temple yet.</p>')
          return
        }
        main.innerHTML=breadcrumbs(step?[...chain,['Darshan']]:chain)+heading(escape(temple.city+' · '+temple.state),
          escape(step?'Darshan at '+temple.name:temple.name),'')+
          (step?'<section class="section"><h2>Darshan and readings</h2>'+
            (media.length?grid(media.map(contentCard).join('')):'<p>Temple media will appear here when operations publishes it.</p>')+'</section>':
            '<div class="temple-detail">'+templePhoto(temple,true)+'<section class="card info"><p class="eyebrow">'+escape(temple.deity)+'</p><h2>Story and significance</h2>'+
            '<p>'+escape(temple.description)+'</p>'+(temple.practices.length?'<h3>Traditions and observances</h3><ul>'+
            temple.practices.map(item=>'<li>'+escape(item)+'</li>').join('')+'</ul>':'')+(temple.address?'<h3>Address</h3><p>'+escape(temple.address)+'</p>':'')+
            '<div class="actions">'+(temple.rituals.length?link('Temple poojas',route+'/poojas'):'')+link('Darshan and readings',route+'/darshan','secondary')+
            link('Temple events',route+'/events','secondary')+'</div>'+
            '<div class="actions">'+(temple.guide?'<span>Source: Madhya Pradesh temple guide</span>':'')+
            (temple.directorySource?externalTempleLink('Sri Mandir listing',temple.directorySource):'')+
            (temple.reference?externalTempleLink('Official reference',temple.reference):temple.wiki?externalTempleLink('Temple reference','https://en.wikipedia.org/wiki/'+encodeURIComponent(temple.wiki.replaceAll(' ','_'))):'')+'</div></section></div>')
      } else {
        const states=[...new Set(devotion.temples.map(item=>item.state))].sort()
        const cities=[...new Set(devotion.temples.map(item=>item.city))].sort()
        const initialCity=routeParams.get('city')||''
        target.outerHTML='<div class="filters"><label>Search temples<input id="temple-search" placeholder="Name, city or deity"></label>'+
          select('templeState','State or territory',[['','All states'],...states])+select('templeCity','City',[['','All cities'],...cities.map(city=>[city,city])])+'</div><p id="temple-count" role="status"></p><div class="grid" id="temple-grid"></div>'
        const filter=()=>{
          const query=$('#temple-search').value.trim().toLowerCase()
          const state=$('select[name=templeState]').value
          const city=$('select[name=templeCity]').value
          const shown=devotion.temples.filter(item=>(!state||item.state===state)&&(!city||item.city===city)&&[item.name,item.city,item.deity,item.state].some(value=>value.toLowerCase().includes(query)))
          $('#temple-count').textContent=shown.length+' '+(shown.length===1?'place':'places')
          $('#temple-grid').innerHTML=shown.map(item=>
            '<article class="card temple-card">'+templePhoto(item)+'<div class="info"><h3>'+escape(item.name)+'</h3><p class="eyebrow">'+escape(item.city+' · '+item.state)+'</p>'+
            '<p>'+escape(item.description)+'</p><div class="actions">'+link('View temple','temples/'+item.id,'secondary')+
            (item.rituals.length?link('Temple poojas','temples/'+item.id+'/poojas','secondary'):'')+'</div></div></article>').join('')||'<p>No temples match.</p>'
        }
        if(cities.includes(initialCity))$('select[name=templeCity]').value=initialCity
        $('#temple-search').oninput=$('select[name=templeState]').onchange=$('select[name=templeCity]').onchange=filter
        filter()
      }
    } else if (page==='chadhava') {
      if (subpage?.startsWith('daan-')) return servicePage('daan',subpage.slice(5),step)
      if (subpage) return offeringDetail(subpage,step)
      const {events}=await api('events')
      if (version!==renderNumber) return
      const scheduled=events.filter(event=>event.kind==='chadhava'&&event.active&&event.day>=today())
      const headingLinks='<nav class="tabs" aria-label="Giving sections">'+
        [['offerings','Temple offerings'],['daan','Daan & Gau Seva'],['how','How it works']].map(([id,label])=>button(label,'data-giving-section="'+id+'"','secondary')).join('')+'</nav>'
      const card=(item,path,label)=>'<article class="card info"><h3>'+escape(item.name)+'</h3><p>'+escape(item.description)+'</p>'+link(label,path,'secondary')+'</article>'
      target.outerHTML=headingLinks+
        '<section id="giving-offerings" class="section"><h2>Upcoming temple offerings</h2>'+
        (scheduled.length?grid(scheduled.map(event=>{
          const temple=devotion.temples.find(item=>item.id===event.temple)
          return card({name:event.title,description:[event.day,temple?.name,event.description].filter(Boolean).join(' · ')},'events/'+event.id,'View event')
        }).join('')):'<p>No dated offerings are scheduled. You can still request an offering below.</p>')+
        '<h2 class="section">Request a temple offering</h2>'+grid(devotion.chadhava.map(item=>card(item,'chadhava/'+item.id,'View offering')).join(''))+'</section>'+
        '<section id="giving-daan" class="section"><h2>Daan & Gau Seva</h2><p>Choose a cause and record a pledge for Operations to review.</p>'+
        grid(catalog.daan.map(item=>card(item,'chadhava/daan-'+slug(item.name),'View cause')).join(''))+'</section>'+
        '<section id="giving-how" class="section detail-body"><h2>How it works</h2><ol class="steps"><li>Choose an offering, event, or cause.</li>'+
        '<li>Add the participant names and Sankalp for a temple offering, or enter a pledge amount for Daan.</li>'+
        '<li>Follow staff review, fulfillment updates and any evidence in My Requests.</li></ol>'+
        '<div class="actions">'+link('My requests','requests')+link('Get help','support','secondary')+'</div>'+
        '<h2 class="section">Common questions</h2><details><summary>Can I include my family?</summary><p>Yes. Choose Family on a temple offering and add the additional names.</p></details>'+
        '<details><summary>Where will I see fulfillment evidence?</summary><p>Open the request in your account. Staff can attach a supporting link after fulfillment.</p></details>'+
        '<details><summary>Can I pay or donate online?</summary><p>This page records offering requests and Daan pledges. Operations handles payment separately.</p></details></section>'
      for (const control of main.querySelectorAll('[data-giving-section]')) control.onclick=()=>document.getElementById('giving-'+control.dataset.givingSection)?.scrollIntoView()
    } else if (page==='community') {
      target.outerHTML=button('Share a reflection','data-community-post')+'<div class="grid section">'+(panel.posts.map(post=>
        '<article class="card info"><h3>'+escape(post.title)+'</h3><p class="eyebrow">'+escape(post.author+' · '+post.state)+'</p><p class="preserve-text">'+escape(post.text)+'</p>'+
        (hasOperationsAccess(user)?'<div class="actions">'+(post.state!=='Published'?button('Publish','data-moderate="'+post.id+'" data-state="Published"'):'')+
        (post.state!=='Hidden'?button('Hide','data-moderate="'+post.id+'" data-state="Hidden"','secondary'):'')+'</div>':'')+'</article>').join('')||'<p>No reflections have been published yet.</p>')+'</div>'
    } else {
      target.outerHTML=(hasOperationsAccess(user)?button('Publish content','data-publish-content'):'')+
        devotion.sections.map(section=>{
          const entries=devotion.content.filter(item=>item.category===section)
          return '<section class="section"><h2>'+devotionTitles[section]+'</h2>'+
            (entries.length?grid(entries.map(contentCard).join('')):'<p>No entries published yet.</p>')+'</section>'
        }).join('')
    }
  } catch(error) {
    if (version===renderNumber) $('#devotion-content').textContent=error.message
  }
}
function productForm(product={}) {
  open(product.id?'Edit product':'Add product',formBody(
    input('id','Product ID',{value:product.id||'',hint:'Lowercase letters, numbers and hyphens.'})+
    input('name','Name',{value:product.name||''})+input('description','Description',{value:product.description||''})+
    input('price','Price in INR',{type:'number',min:'1',max:'100000',value:product.price||''})+
    input('stock','Quantity in stock',{type:'number',min:'0',max:'100000',value:product.stock??''})+
    '<label class="tick"><input type="checkbox" name="active" '+(product.active?'checked':'')+'> Publish listing</label>',
    'Save product'),()=> {
      if (product.id) $('input[name=id]',modal).readOnly=true
      submitForm(values=>api('shop/products','PUT',{...values,price:Number(values.price),stock:Number(values.stock),active:values.active==='on'}),
        ()=>{dialog.close();render()})
    })
}
function quantityForm(product) {
  open(product.name,formBody(input('quantity','Quantity',{type:'number',min:'0',max:String(Math.min(20,product.stock)),value:product.quantity??1,hint:'Use 0 to remove this product.'}),'Save to cart'),()=>{
    submitForm(values=>api('shop/cart','PUT',{product:product.id,quantity:Number(values.quantity)}),()=>{
      dialog.close();inform('Cart updated.');render()
    })
  })
}
function checkout(total,root) {
  const id=requestId()
  root.innerHTML=formBody(input('name','Recipient name',{value:user.name})+
    area('address','Indian delivery address')+input('pin','PIN code')+
    '<div class="quote"><strong>Items '+money(total)+'</strong><p>Operations confirms delivery and any charges. Payment is arranged separately.</p></div>','Submit order')
  submitForm(values=>api('shop/orders','POST',{id,total,...values}),()=>{
    inform('Order submitted.');location.hash='orders/'+id
  },root)
}
function orderAction(order,action) {
  const dispatch=order.status==='Confirmed'&&action==='advance'
  open(action==='cancel'?'Cancel order':'Update order',
    formBody(dispatch?input('tracking','HTTPS courier tracking link',{type:'url'}):'<p>Confirm this order update.</p>','Confirm'),
    ()=>submitForm(values=>api('shop/orders/'+order.id,'PATCH',{expected:order.status,action,...values}),()=>{dialog.close();render()}))
}
async function shop(page,version,subpage) {
  const labels={store:['Devotional store','Browse available products or ask about devotional essentials.'],
    cart:['Cart','Review quantities and submit an Indian delivery address.'],orders:['Store orders','Follow confirmation, dispatch and delivery.']}
  main.innerHTML=heading('AVANTIKA STORE',...labels[page])+'<p id="shop-panel">Loading…</p>'
  try {
    const path=page==='store'?'products':page
    if (!user&&page!=='store') {
      $('#shop-panel').outerHTML=button('Sign in','data-auth')
      return
    }
    const result=await api('shop/'+path)
    if (page==='store') devotion=await api('devotional')
    if (version!==renderNumber) return
    const panel=$('#shop-panel')
    if (page==='store') {
      if (subpage) return productDetail(result.products.find(item=>item.id===subpage))
      const amount=item=>item.stock>0?money(item.price)+' · '+item.stock+' in stock':money(item.price)+' · Out of stock'
      panel.outerHTML='<div class="actions">'+
        (hasOperationsAccess(user)?button('Add product','id="add-product"')+link('Orders','orders','secondary'):
          link('View cart','cart','secondary')+link('My orders','orders','secondary'))+'</div>'+
        (result.products.length?'<div class="filters section">'+input('productQuery','Search products')+
          select('productSort','Sort by',[['name','Name'],['low','Price low to high'],['high','Price high to low']])+
          '<label class="tick"><input type="checkbox" id="only-stock"> In stock</label></div>':'<p>No products are listed for direct order yet.</p>')+
        '<div class="grid section" id="product-grid">'+result.products.map((item,index)=>'<article class="card info" data-listing="'+index+'"><h3>'+escape(item.name)+'</h3><p>'+escape(item.description)+'</p><p>'+
          escape(amount(item)+(item.active?'':' · Unpublished'))+'</p>'+
          (hasOperationsAccess(user)?button('Edit product','data-product="'+index+'"','secondary'):
            link('View product','store/'+item.id,'secondary'))+'</article>').join('')+'</div>'+
        '<section class="section"><h2>Request a quote</h2><div class="grid">'+devotion.store.map(item=>
          '<article class="card info"><h3>'+escape(item.name)+'</h3><p>'+escape(item.description)+'</p>'+
          button('Request quote','data-store="'+escape(item.id)+'"','secondary')+'</article>').join('')+'</div></section>'
      if (result.products.length) {
        const filter=$('input[name=productQuery]')
        const sort=$('select[name=productSort]')
        const inStock=$('#only-stock')
        const grid=$('#product-grid')
        const cards=[...grid.children]
        const update=()=>{
          const query=filter.value.trim().toLowerCase()
          const order=[...cards].sort((left,right)=>{
            const a=result.products[Number(left.dataset.listing)], b=result.products[Number(right.dataset.listing)]
            return sort.value==='low'?a.price-b.price:sort.value==='high'?b.price-a.price:a.name.localeCompare(b.name)
          })
          for (const card of order) {
            const item=result.products[Number(card.dataset.listing)]
            card.hidden=!([item.name,item.description].some(value=>value.toLowerCase().includes(query))&&(!inStock.checked||item.stock>0))
            grid.append(card)
          }
        }
        filter.oninput=sort.onchange=inStock.onchange=update
      }
      if (hasOperationsAccess(user)) $('#add-product').onclick=()=>productForm()
      for (const control of main.querySelectorAll('[data-product]')) control.onclick=()=>{
        const product=result.products[Number(control.dataset.product)]
        if (hasOperationsAccess(user)) productForm(product)
        else if (user) quantityForm(product)
        else auth('login',()=>quantityForm(product))
      }
    } else if (page==='cart') {
      const total=result.items.reduce((sum,row)=>sum+row.price*row.quantity,0)
      const ready=result.items.length>0&&result.items.every(row=>row.active&&row.stock>=row.quantity)
      if (subpage==='checkout') {
        main.innerHTML=breadcrumbs([['Store','store'],['Cart','cart'],['Checkout']])+heading('AVANTIKA STORE','Checkout','Review your cart and provide an Indian delivery address.')+
          '<section class="card info detail-body"><ul>'+result.items.map(item=>'<li>'+escape(item.name)+' × '+item.quantity+'</li>').join('')+'</ul>'+
          (ready?'<div id="checkout-form"></div>':'<p>Update your cart before submitting an order.</p>'+link('Back to cart','cart','secondary'))+'</section>'
        if (ready) checkout(total,$('#checkout-form'))
        return
      }
      panel.outerHTML='<div class="grid">'+result.items.map((item,i)=>
        '<article class="info card"><h3>'+escape(item.name)+'</h3><p>'+item.quantity+' × '+money(item.price)+'</p>'+
        (!item.active||item.stock<item.quantity?'<p>Requested quantity unavailable.</p>':'')+
        button('Edit quantity','data-cart-item="'+i+'"','secondary')+'</article>').join('')+'</div>'+
        (!result.items.length?'<p>Your cart is empty.</p>':'<p>Items total '+money(total)+'</p>')+
        (ready?link('Checkout','cart/checkout'):link('Browse store','store','secondary'))
      for (const control of main.querySelectorAll('[data-cart-item]')) control.onclick=()=>quantityForm(result.items[Number(control.dataset.cartItem)])
    } else {
      const orders=subpage?result.orders.filter(order=>order.id===subpage):result.orders
      if (subpage&&!orders.length) return missingPage('orders','All store orders')
      panel.outerHTML=(subpage?breadcrumbs([['Store','store'],['Orders','orders'],[short(subpage)]]):'')+
        '<div class="grid section">'+orders.map((order,i)=>{
        const cancel=['Submitted','Confirmed'].includes(order.status)
        const advance=hasOperationsAccess(user)&&['Submitted','Confirmed','Dispatched'].includes(order.status)
        return '<article class="info card"><h3>'+short(order.id)+' · '+escape(order.status)+'</h3><p>'+escape(order.name)+' · '+money(order.total)+'</p><p>'+escape(order.address)+' · '+escape(order.pin)+'</p><ul>'+
          order.items.map(item=>'<li>'+escape(item.name)+' × '+item.quantity+'</li>').join('')+'</ul><div class="actions">'+
          (subpage?'':link('Open order','orders/'+order.id,'secondary'))+(advance?button({Submitted:'Confirm order',Confirmed:'Record dispatch',Dispatched:'Mark delivered'}[order.status],'data-order="'+i+'" data-action="advance"'):'')+
          (cancel?button('Cancel order','data-order="'+i+'" data-action="cancel"','secondary'):'')+
          (order.tracking?'<a class="secondary" href="'+escape(order.tracking)+'" target="_blank" rel="noopener noreferrer">Track delivery</a>':'')+'</div></article>'
      }).join('')+'</div>'+(result.orders.length?'':'<p>No store orders yet.</p>')
      for (const control of main.querySelectorAll('[data-order]')) control.onclick=()=>orderAction(orders[Number(control.dataset.order)],control.dataset.action)
    }
  } catch(error) {
    if (version===renderNumber) $('#shop-panel').textContent=error.message
  }
}

function publishEvent() {
  const choices=kind=>kind==='pooja'?catalog.rituals:devotion.chadhava
  const options=kind=>select('service','Ritual',choices(kind).map(x=>[x.id,x.name]))
  let saved
  open('Publish a temple event',formBody(input('title','Event name')+area('description','Description')+
    select('kind','Service',[['pooja','Pooja'],['chadhava','Chadhava']])+'<div id="ritual-option">'+options('pooja')+'</div>'+
    select('temple','Temple',devotion.temples.map(x=>[x.id,x.name]))+input('day','Event date',{type:'date',value:today(),min:today()})+entryPhotoFields('events'),'Publish'),()=>{
      $('select[name=kind]',modal).onchange=event=>{$('#ritual-option',modal).innerHTML=options(event.target.value)}
      wirePhotoFields()
      submitForm(async values=>{
        const {photoData,fields}=await preparePhotoFields(values)
        saved=saved?await api('events/'+saved.id,'PATCH',fields):await api('events','POST',fields)
        if(photoData!==undefined)await api('photos/events/'+saved.id,'PATCH',{data:photoData})
      },()=>{dialog.close();render()})
    })
}
async function ritualEvents(version,subpage,step) {
  main.innerHTML=heading('TEMPLE SERVICES','Upcoming temple events','Find dated pujas and Chadhava published by operations.')+'<p id="events-panel">Loading…</p>'
  if (!subpage) {
    main.insertAdjacentHTML('beforeend','<section class="section" id="event-observances"><p role="status">Loading Panchang observances…</p></section>')
    const target=$('#event-observances')
    import('./panchang.js').then(({renderUpcomingObservances})=>{
      if (target.isConnected) renderUpcomingObservances(target)
    }).catch(()=>{
      if (target.isConnected) target.textContent='Panchang observances could not be loaded.'
    })
  }
  try {
    const [data,details]=await Promise.all([api('events'),api('devotional')])
    if (version!==renderNumber) return
    devotion=details
    if (subpage) return eventDetail(data.events.find(event=>event.id===subpage),step)
    $('#events-panel').outerHTML=(hasOperationsAccess(user)?button('Publish event','id="publish-event"'):'')+
      '<div class="grid section">'+data.events.map((event,i)=>{
        const temple=devotion.temples.find(x=>x.id===event.temple)
        return '<article class="info card">'+entryImage(event)+'<h3>'+escape(event.title)+'</h3><p class="eyebrow">'+escape(event.day+' · '+(temple?.name||''))+'</p>'+
          '<p>'+escape(event.description)+'</p>'+
          (hasOperationsAccess(user)?button(event.active?'Unpublish':'Republish','data-event="'+i+'"','secondary'):
            link('View event','events/'+event.id,'secondary'))+'</article>'
      }).join('')+'</div>'+(data.events.length?'':'<p>No temple events are scheduled yet.</p>')
    if (hasOperationsAccess(user)) $('#publish-event').onclick=publishEvent
    for (const control of main.querySelectorAll('[data-event]')) control.onclick=async()=>{
      const event=data.events[Number(control.dataset.event)]
      if (!hasOperationsAccess(user)) return requestForm(event.kind,event.service,event)
      control.disabled=true
      try {await api('events/'+event.id,'PATCH',{active:!event.active});render()}
      catch(error){inform(error.message);control.disabled=false}
    }
  } catch(error) {
    if (version===renderNumber) $('#events-panel').textContent=error.message
  }
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}
function breadcrumbs(items) {
  return '<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>'+items.map(([label,path])=>
    '<li>'+(path?link(escape(label),path,'breadcrumb-link'):'<span aria-current="page">'+escape(label)+'</span>')+'</li>').join('')+'</ol></nav>'
}
function missingPage(path,label) {
  main.innerHTML=heading('AVANTIKA','Page unavailable','This item may have moved or been taken off the listing.')+link(label,path,'secondary')
}
function bookingPage(crumbs,title,summary,kind,service,event,venue) {
  main.innerHTML=breadcrumbs([...crumbs,['Request']])+heading('SERVICE REQUEST',escape(title),escape(summary))+
    '<section id="booking-form" class="card info detail-body"></section>'
  requestForm(kind,service,event,true,venue)
}
function stayPackages() {
  main.innerHTML=breadcrumbs([['Poojas','poojas'],['Ujjain stay packages']])+heading('PILGRIMAGE & HERITAGE','Tour packages','Compare itineraries and request a quote for your group.')+
    '<div class="grid">'+tourCards()+'</div><h2 class="section">Ujjain pooja and stay packages</h2>'+
    '<section class="card info detail-body"><h2>Included in every package</h2><p>Pooja in Ujjain, a good 3-star or equivalent room, breakfast and dinner, plus darshan in Ujjain and Omkareshwar.</p><h3>Suggested itinerary</h3><ol class="steps"><li>Arrive in Ujjain, check in, and visit Mahakaleshwar and Mahakal Lok.</li><li>Continue to Harsiddhi Mata and Kaal Bhairav. Stop at Ram Ghat for the evening Kshipra aarti if time permits.</li><li>After breakfast on the next day, travel to Omkareshwar for Jyotirlinga darshan and discuss an optional Mamleshwar stop.</li></ol><p>Breakfast and dinner, room category, temple timing, transport and final pricing are confirmed by the team before booking.</p></section>'+ 
    '<div class="grid section">'+catalog.rituals.filter(item=>item.stayPackage).map(item=>
      '<article class="card info">'+entryImage(item)+'<h3>'+escape(item.stayPackage.tier)+'</h3><p>'+escape(item.description)+'</p><ul class="tour-highlights"><li>'+escape(item.stayPackage.room)+'</li><li>'+escape(item.stayPackage.meals)+'</li><li>'+escape(item.stayPackage.service)+'</li></ul>'+ 
      link('Request '+escape(item.stayPackage.tier),'poojas/'+item.id+'/book','primary')+'</article>').join('')+'</div>'
    +'<div class="section package-temples-cta"><a class="secondary" href="#temples?city=Ujjain">'+icon('pin')+' Explore Ujjain temples</a><a class="primary" href="#guide">'+icon('pin')+' Free travel guide & support</a></div>'+
    '<section class="card info guide-package-callout"><p class="eyebrow">PLAN BEFORE YOU BOOK</p><h2>Choose your travel style</h2><p>Use our free guide to decide the best first stop, last stop, traffic buffer, food breaks and route between Ujjain and Omkareshwar.</p><div class="guide-package-modes"><span>Free self-plan</span><span>Budget-friendly</span><span>Comfortable</span></div></section>'
}
function ritualDetail(id,step) {
  if(id==='packages'&&!step)return stayPackages()
  const ritual=catalog.rituals.find(item=>item.id===id)
  if (!ritual||(step&&step!=='book')) return missingPage('poojas','All poojas')
  const route='poojas/'+ritual.id
  if(ritual.tour){
    const chain=[['Poojas','poojas'],['Tour packages','poojas/packages'],[ritual.name,step?route:null]]
    const summary=ritual.tour.duration+' · '+ritual.place
    if(step)return bookingPage(chain,'Request '+ritual.name,summary,'pooja',ritual.id)
    main.innerHTML=breadcrumbs(chain)+heading(escape(ritual.tour.category),escape(ritual.name),escape(summary))+
      '<section class="card info detail-body">'+tourImage(tourPhoto(ritual))+'<p>'+escape(ritual.description)+'</p><h2>Suggested itinerary</h2><ol class="steps">'+
      ritual.tour.itinerary.map(step=>'<li><strong>'+escape(step.title)+'</strong><p>'+escape(step.description)+'</p></li>').join('')+'</ol>'+tourInclusions(ritual)+'<h2>Quote on request</h2>'+ 
      '<p>Tell us your travel dates, group size and preferences. The team confirms availability, transport, room and meal inclusions, and price before you book.</p>'+
      '<div class="actions">'+link('Request tour',route+'/book','primary')+(ritual.place.includes('Ujjain')?'<a class="secondary" href="#temples?city=Ujjain">'+icon('pin')+' Explore Ujjain temples</a>':'')+'</div></section>'
    return
  }
  if(ritual.stayPackage){
    const chain=[['Poojas','poojas'],['Ujjain stay packages','poojas/packages'],[ritual.name,step?route:null]]
    const summary='Pooja, room for one night, two meals per guest, Ujjain darshan and Omkareshwar darshan. Quote on request.'
    if(step)return bookingPage(chain,'Request '+ritual.name,summary,'pooja',ritual.id)
    main.innerHTML=breadcrumbs(chain)+heading('UJJAIN STAY PACKAGE',escape(ritual.name),summary)+
      '<section class="card info detail-body">'+entryImage(ritual)+'<p>'+escape(ritual.description)+'</p>'+link('Request package',route+'/book')+'</section>'
    return
  }
  const chain=[['Poojas','poojas'],[ritual.name,step?route:null]]
  if (step) return bookingPage(chain,'Request '+ritual.name,'Choose a preferred date and tell the Pandit Ji whose name and intention to include.','pooja',ritual.id)
  const fee=ritual.fee===null?'Quote on request':money(ritual.fee)+' estimated ritual fee'
  main.innerHTML=breadcrumbs(chain)+heading(escape(ritual.category),escape(ritual.name),escape(ritual.description||'Discuss preparations for this ritual with an Avantika Pandit Ji.'))+
    '<section class="card info detail-body">'+entryImage(ritual)+'<h2>Temple or venue</h2><p>'+escape(ritual.place)+'</p>'+
    (ritual.confirmAvailability?'<p>Send a request so Avantika can confirm temple availability, date and price.</p>':'')+'<p><strong>'+escape(fee)+'</strong></p>'+
    '<h2>What you can request</h2><p>Choose an in-person visit or ask for a ritual on your behalf. For a remote request, operations can share a ritual video and arrange optional Prasad delivery within India.</p>'+
    '<div class="actions">'+link('Request pooja',route+'/book')+link('See dated events','events','secondary')+'</div></section>'+
    '<section class="section detail-body"><h2>Before you submit</h2><ul><li>Have the devotee name and Sankalp ready. Add Gotra or family names where applicable.</li>'+
    '<li>Operations confirms the date, location and any delivery charges. Follow updates in My Requests.</li></ul>'+link('Get help','support','secondary')+'</section>'
}
function offeringDetail(id,step) {
  const offering=devotion.chadhava.find(item=>item.id===id)
  if (!offering||(step&&step!=='book')) return missingPage('chadhava','All offerings')
  const route='chadhava/'+offering.id
  const chain=[['Chadhava','chadhava'],[offering.name,step?route:null]]
  if (step) return bookingPage(chain,'Request '+offering.name,'Choose a temple and share the name, Gotra if applicable, and Sankalp.','chadhava',offering.id)
  main.innerHTML=breadcrumbs(chain)+heading('TEMPLE OFFERING',escape(offering.name),escape(offering.description))+
    '<section class="card info detail-body"><h2>How it works</h2><ol class="steps"><li>Select a temple and submit your intention.</li><li>Operations reviews availability with the Pandit Ji.</li>'+
    '<li>Check My Requests for fulfillment updates and any evidence shared by staff.</li></ol>'+
    '<div class="actions">'+link('Request offering',route+'/book')+link('Explore temples','temples','secondary')+'</div></section>'
}
function eventDetail(event,step) {
  if (!event||(step&&step!=='book')) return missingPage('events','All events')
  const route='events/'+event.id
  const temple=devotion.temples.find(item=>item.id===event.temple)
  const chain=[['Temple events','events'],[event.title,step?route:null]]
  const summary=event.day+(temple?' · '+temple.name:'')
  if (step) {
    if (!event.active||event.day<today()) return missingPage('events','All events')
    return bookingPage(chain,event.title,summary,event.kind,event.service,event)
  }
  main.innerHTML=breadcrumbs(chain)+heading(escape(summary),escape(event.title),escape(event.description))+
    '<section class="card info detail-body">'+entryImage(event)+'<h2>Participation</h2><p>The event fixes the temple and date for your request. Operations reviews participation and records updates in your account.</p><div class="actions">'+
    (event.active&&event.day>=today()?link('Request participation',route+'/book'):'<p>Participation has closed.</p>')+
    (temple?link('Visit temple profile','temples/'+temple.id,'secondary'):'')+'</div></section>'
}
function productDetail(item) {
  if (!item) return missingPage('store','Back to store')
  main.innerHTML=breadcrumbs([['Store','store'],[item.name]])+heading('DEVOTIONAL STORE',escape(item.name),escape(item.description))+
    '<section class="card info detail-body"><h2>'+money(item.price)+'</h2><p>'+
    (item.active&&item.stock>0?item.stock+' in stock':'Unavailable')+'</p><p>Operations confirms delivery and any charges after you submit your order.</p><div class="actions">'+
    (hasOperationsAccess(user)?button('Edit product','id="product-action"'):item.active&&item.stock>0?button('Add to cart','id="product-action"'):'')+
    link('View cart','cart','secondary')+'</div></section>'
  const action=$('#product-action')
  if (action) action.onclick=()=>hasOperationsAccess(user)?productForm(item):user?quantityForm(item):auth('login',()=>quantityForm(item))
}

const adminTabs=[['pandits','Pandits'],['poojas','Poojas'],['events','Events'],['tours','Tour packages'],['stays','Stay packages'],['temples','Temples'],['library','Library'],['videos','Videos'],['blogs','Blogs'],['lost-found','Lost & Found'],['site','Site photos'],['users','Users']]
adminTabs.splice(0,0,['home','Manage home'])
async function photoData(file){
  if(!file?.size)throw new Error('Choose a photo to upload.')
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose a JPEG, PNG or WebP photo.')
  let image=file
  if(image.size>524288){
    const bitmap=await createImageBitmap(file)
    try{
      const canvas=document.createElement('canvas')
      const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height))
      canvas.width=Math.max(1,Math.round(bitmap.width*scale))
      canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
      image=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.78))
    }finally{bitmap.close()}
  }
  if(!image||image.size>524288)throw new Error('Choose a smaller photo (up to 512 KB after resizing).')
  const bytes=new Uint8Array(await image.arrayBuffer())
  let binary=''
  for(let offset=0;offset<bytes.length;offset+=16384)binary+=String.fromCharCode(...bytes.subarray(offset,offset+16384))
  return btoa(binary)
}
function entryPhotoFields(section,row={}){
  const fallback=section==='temples'?row.photo?.url:
    section==='pandits'&&row.photo?'/'+row.photo+'.jpg':
    section==='tours'&&row.tour?tourPhoto(row)?.url:section==='site'?'/hero.webp':''
  const current=entryPhoto(row,fallback)
  return '<fieldset class="entry-photo-fields"><legend>Photo</legend>'+entryImage(row,current)+
    '<label>'+ (current?'Replace photo':'Upload photo')+'<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>'+
    '<small>JPEG, PNG or WebP. Large photos are resized when possible.</small>'+
    (current?'<label class="tick"><input type="checkbox" name="removePhoto"> Remove current photo</label>':'')+'</fieldset>'
}
function wirePhotoFields(){
  const file=$('[name=photo]',modal)
  const remove=$('[name=removePhoto]',modal)
  if(remove)remove.onchange=()=>{file.disabled=remove.checked}
}
async function preparePhotoFields({photo,removePhoto,...fields}){
  return {fields,photoData:removePhoto?null:photo?.size?await photoData(photo):undefined}
}
function editEntryPhoto(section,row,refresh){
  open('Photo for '+(row.name||row.title),formBody(entryPhotoFields(section,row),'Save photo'),()=>{
    wirePhotoFields()
    submitForm(async values=>{
      const {photoData}=await preparePhotoFields(values)
      if(photoData===undefined)throw new Error('Choose a photo or select Remove current photo.')
      await api('photos/'+section+'/'+row.id,'PATCH',{data:photoData})
      catalog=await api('catalog')
    },()=>{dialog.close();inform('Photo saved.');refresh()})
  })
}
async function blogsPage(version,id){
  const title='Blogs'
  main.innerHTML=heading('AVANTIKA',title,'Newspaper and media coverage, articles, and reviews.')+'<p id="blog-content" role="status">Loading…</p>'
  try{
    const {categories,posts}=await api('blogs')
    if(version!==renderNumber)return
    if(id){
      const post=posts.find(entry=>entry.id===id)
      if(!post)return missingPage('blogs','All posts')
      main.innerHTML=breadcrumbs([[title,'blogs'],[post.title]])+heading(escape(categories[post.category]),escape(post.title),escape(post.credit))+
        '<article class="card info detail-body">'+entryImage(post)+post.body.split(/\r?\n\s*\r?\n/).map(paragraph=>'<p class="blog-text">'+escape(paragraph)+'</p>').join('')+
        (post.source?externalTempleLink('View original source',post.source):'')+'</article>'
      return
    }
    $('#blog-content').outerHTML=select('blogCategory','Category',[['','All categories'],...Object.entries(categories)])+
      '<div id="blog-list" class="grid section"></div>'
    const filter=$('[name=blogCategory]',main)
    const draw=()=>{
      $('#blog-list').innerHTML=posts.filter(post=>!filter.value||post.category===filter.value).map(post=>
        '<article class="card info">'+entryImage(post)+'<p class="eyebrow">'+escape(categories[post.category])+'</p><h2>'+escape(post.title)+'</h2>'+
        '<p>'+escape(post.credit)+'</p><p>'+escape(post.body.length>180?post.body.slice(0,177).trimEnd()+'…':post.body)+'</p>'+
        link('Read more','blogs/'+post.id,'secondary')+'</article>').join('')||'<p>No published posts in this category.</p>'
    }
    filter.onchange=draw
    draw()
  }catch(error){if(version===renderNumber)$('#blog-content').textContent=error.message}
}
function adminFieldValue(row,key){
  if(key==='visible'&&typeof row.visible==='boolean')return String(row.visible)
  if(row.stayPackage&&Object.hasOwn(row.stayPackage,key))return row.stayPackage[key]
  if(key==='duration')return row.tour?.duration
  if(key==='tourCategory')return row.tour?.category
  if(key==='itinerary')return row.tour?.itinerary.map(part=>part.title+' | '+part.description).join('\n')
  if(key==='highlights')return row.tour?.highlights.join('\n')
  if(Array.isArray(row[key]))return row[key].join(key==='verses'?'\n\n':'\n')
  return row[key]
}
async function adminPage(version,section='pandits'){
  if(!hasOperationsAccess(user)){
    main.innerHTML=heading('OPERATIONS','Admin panel','Sign in with an operations account to continue.')
    if(!user)main.insertAdjacentHTML('beforeend',button('Sign in','data-auth'))
    return
  }
  if(!adminTabs.some(([id])=>id===section))return missingPage('admin','Admin panel')
  const label=adminTabs.find(([id])=>id===section)[1]
  main.innerHTML=heading('OPERATIONS','Admin panel','Manage the public catalog and user accounts.')+
    '<nav class="tabs" aria-label="Admin sections">'+adminTabs.map(([id,name])=>link(name,'admin/'+id,id===section?'selected':'')).join('')+'</nav>'+
    '<p>'+link('Requests dashboard','requests','secondary')+' '+link('Manage store','store','secondary')+' '+link('Manage devotional posts','devotional','secondary')+'</p>'+
    '<section id="admin-content" class="card info"><p role="status">Loading '+escape(label)+'…</p></section>'
  const target=$('#admin-content')
  const events=section==='events', users=section==='users', blogs=section==='blogs', site=section==='site', home=section==='home', lostFound=section==='lost-found'
  const endpoint=events?'events':'admin/'+section
  const eventFields=[['title','Title'],['description','Description','textarea'],['day','Event date','date']]
  let search='',offset=0
  const show=async()=>{
    try {
      const data=await api(endpoint+(users?'?'+new URLSearchParams({q:search,offset}):''))
      if(version!==renderNumber||!target.isConnected)return
      const rows=events?data.events:users?data.users:data.rows
      if(lostFound){
        target.innerHTML='<div class="section-top"><h2>Lost & Found moderation</h2></div>'+(rows.length?rows.map(row=>'<article class="festival-entry"><h3>'+escape(row.title)+'</h3><p>'+escape(row.type)+' · '+escape(row.place)+' · '+escape(row.contactName||'')+'</p><p>'+escape(row.description)+'</p><p>Status: <strong>'+escape(row.status)+'</strong></p>'+button('Approve','data-lost-status="approved" data-lost-id="'+escape(row.id)+'"','secondary')+' '+button('Reject','data-lost-status="rejected" data-lost-id="'+escape(row.id)+'"','secondary')+'</article>').join(''):'<p>No reports have been submitted.</p>')
        for(const control of target.querySelectorAll('[data-lost-status]'))control.onclick=async()=>{control.disabled=true;try{await api('admin/lost-found','PATCH',{id:control.dataset.lostId,status:control.dataset.lostStatus});show()}catch(error){inform(error.message);control.disabled=false}}
        return
      }
      const fields=events?eventFields:users?[['name','Name']]:data.fields
      target.innerHTML='<div class="section-top"><h2>'+escape(label)+'</h2>'+(site||home?'':button('Add entry','id="admin-add"'))+'</div>'+ 
        (users?'<form id="admin-search">'+input('q','Search users',{required:false,value:search})+button('Search','type="submit"','secondary')+'</form>':
          '<label>Filter entries<input id="admin-filter" type="search"></label>')+
        '<div id="admin-rows"></div>'+
        (users?'<div class="actions">'+(offset?button('Previous 50','id="admin-prev"','secondary'):'')+
          (data.more?button('Next 50','id="admin-next"','secondary'):'')+'</div>':'')
      const draw=(query='')=>{
        $('#admin-rows').innerHTML=rows.map((row,i)=>({row,i})).filter(({row})=>[row.name,row.title,row.id].some(value=>String(value||'').toLowerCase().includes(query))).map(({row,i})=>
          '<article class="festival-entry"><h3>'+escape(row.name||row.title)+'</h3>'+
          (site?'':'<p>'+escape(users?row.email+' · '+row.role:events?row.day+' · '+(row.active?'Published':'Unpublished'):blogs?(row.status==='published'?'Published':'Draft'):home?(row.visible?'Shown':'Hidden'):row.id)+'</p>')+
          button('Edit','data-admin-edit="'+i+'"','secondary')+
          (blogs?button('Delete','data-admin-delete="'+i+'"','secondary'):'')+
          (events?button(row.active?'Unpublish':'Publish','data-admin-active="'+i+'"','secondary'):'')+'</article>').join('')||'<p>No matching entries.</p>'
        for(const control of target.querySelectorAll('[data-admin-edit]'))control.onclick=()=>edit(rows[Number(control.dataset.adminEdit)])
        for(const control of target.querySelectorAll('[data-admin-delete]'))control.onclick=()=>{
          const row=rows[Number(control.dataset.adminDelete)]
          open('Delete '+row.title,formBody('<p>This permanently removes the post and its photo.</p>','Delete post'),()=>submitForm(
            ()=>api(endpoint,'DELETE',{id:row.id}),()=>{dialog.close();inform('Post deleted.');show()}))
        }
        for(const control of target.querySelectorAll('[data-admin-active]'))control.onclick=async()=>{
          const row=rows[Number(control.dataset.adminActive)]
          try{await api('events/'+row.id,'PATCH',{active:!row.active});await show()}catch(error){inform(error.message)}
        }
      }
      const edit=async row=>{
        if(site)return editEntryPhoto(section,row,show)
        if(events&&!row){
          try{devotion=await api('devotional');if(version===renderNumber)publishEvent()}catch(error){inform(error.message)}
          return
        }
        const specs=users&&!row?[...fields,['email','Email','email'],['password','Initial password','password'],['role','Role',user.role==='superadmin'?'devotee,pandit,admin':'devotee,pandit']]:fields
        const body=specs.map(([key,title,type])=>{
          const value=adminFieldValue(row||{},key)??''
          if(type==='textarea')return '<label>'+escape(title)+'<textarea name="'+key+'" rows="5">'+escape(value)+'</textarea></label>'
          const options=Array.isArray(type)?type:type?.includes(',')?type.split(',').map(option=>[option,option]):null
          if(options)return '<label>'+escape(title)+'<select name="'+key+'">'+options.map(([option,label])=>
            '<option value="'+escape(option)+'" '+(value===option?'selected':'')+'>'+escape(label)+'</option>').join('')+'</select></label>'
          return input(key,title,{value,type,required:!['fee','hindi','source'].includes(key)})
        }).join('')
        let savedId=row?.id
        open((row?'Edit ':'Add ')+label.toLowerCase(),formBody(body+(users||home?'':entryPhotoFields(section,row)),'Save'),()=>{
          wirePhotoFields()
          submitForm(
          async values=>{
            const {fields,photoData}=await preparePhotoFields(values)
            const {id}=await api(events?'events/'+row.id:endpoint,savedId?'PATCH':'POST',{...fields,id:savedId,...(events?{}:{photoData})})
            savedId=id
            if(events&&photoData!==undefined)await api('photos/events/'+id,'PATCH',{data:photoData})
            if(!users&&!events&&!blogs)catalog=await api('catalog')
          },()=>{dialog.close();inform('Saved.');show()})
        })
      }
      if(!site&&!home)$('#admin-add').onclick=()=>edit()
      if(users){
        $('#admin-search').onsubmit=event=>{event.preventDefault();search=event.currentTarget.elements.q.value;offset=0;show()}
        if($('#admin-prev'))$('#admin-prev').onclick=()=>{offset-=50;show()}
        if($('#admin-next'))$('#admin-next').onclick=()=>{offset+=50;show()}
      }else $('#admin-filter').oninput=event=>draw(event.target.value.toLowerCase().trim())
      draw()
    }catch(error){if(target.isConnected)target.textContent=error.message}
  }
  await show()
}
function companionText(item, key, hindi) {
  return escape(hindi && item?.['hi'+key[0].toUpperCase()+key.slice(1)] ? item['hi'+key[0].toUpperCase()+key.slice(1)] : item?.[key] || '')
}
function companionShell(label, title, description, body) {
  return breadcrumbs([['Home','home'],[title]])+heading(label,escape(title),escape(description))+body+
    '<nav class="tabs" aria-label="Explore the yatra guide">'+[['simhasth','Calendar'],['guides','Guides'],['planner','Planner'],['map','Places'],['checklist','Checklist'],['history','History'],['gallery','Gallery'],['news','Updates'],['weather','Weather'],['safety','Lost & Found']].map(([route,name])=>link(name,route,'secondary')).join('')+'</nav>'
}
function emergencyPanel() {
  const numbers=catalog.companion?.emergency||[]
  return '<section class="card emergency-panel"><p class="eyebrow">SAFETY</p><h2>Emergency numbers</h2><div class="emergency-grid">'+numbers.map(item=>'<a class="emergency-call" href="tel:'+escape(item.number)+'"><strong>'+escape(item.label)+'</strong><span>'+escape(item.number)+'</span></a>').join('')+'</div><p class="muted">For immediate danger, call the appropriate local emergency service first.</p></section>'
}
function simhasthPage() {
  const data=catalog.companion||{}, event=data.simhasth||{}, snan=data.snan||[]
  const next=new Date(event.nextSnan+'T00:00:00+05:30'), todayDate=new Date(today()+'T00:00:00+05:30')
  const days=Math.max(0,Math.ceil((next-todayDate)/86400000))
  const snanCards=snan.map(item=>'<article class="card info companion-event"><p class="eyebrow">'+escape(item.type)+' · '+formatDate(item.date)+'</p><h3>'+escape(item.title)+'</h3><p>'+escape(item.tithi)+'</p><p>'+escape(item.importance)+'</p><small>Ghat: '+escape(item.ghat)+' · Confirm official timings before travel.</small></article>').join('')
  main.innerHTML=companionShell('SIMHASTH 2028','Simhasth 2028 Ujjain Yatra','A public planning companion for sacred bathing dates, temple routes, safety and practical travel information.',
    '<section class="companion-hero card"><div><p class="eyebrow">UJJAIN · SHIPRA · MAHAKAL</p><h2>'+escape(event.title)+'</h2><p>'+escape(event.notice)+'</p><div class="countdown-card"><strong>'+days+'</strong><span>days until the next announced Amrit Snan</span></div><div class="actions">'+link('Plan my trip','planner','primary')+link('Open temple map','map','secondary')+'</div></div></section>'+
    '<section class="section"><div class="section-top"><div><p class="eyebrow">SACRED BATHING DATES</p><h2>Snan calendar</h2></div>'+link('Panchang','panchang','secondary')+'</div><div class="grid companion-grid">'+snanCards+'</div></section>'+
    '<section class="section"><div class="grid companion-links"><a class="card info" href="#planner"><h3>Trip planner</h3><p>Ready-made and custom Ujjain and Omkareshwar day plans.</p></a><a class="card info" href="#guides"><h3>Travel guides</h3><p>Reach Ujjain, prepare for Bhasma Aarti and pack for the heat.</p></a><a class="card info" href="#safety"><h3>Safety & help</h3><p>Emergency numbers, help points and a moderated lost-and-found report.</p></a></div></section>'+emergencyPanel())
}
function companionGuidesPage() {
  const guides=catalog.companion?.guides||[]
  const article=location.hash.split('/')[1]
  if(article){
    const item=guides.find(entry=>entry.id===article)
    if(!item)return missingPage('guides','Travel guides')
    main.innerHTML=companionShell('TRAVEL GUIDE',item.title,item.summary,'<article class="card info detail-body"><h2>'+escape(item.title)+'</h2><p>'+escape(item.body)+'</p><p class="source-note">Practical guidance only. Verify current temple and transport notices before travel.</p>'+link('Back to guides','guides','secondary')+'</article>')
    return
  }
  main.innerHTML=companionShell('TRAVEL GUIDES','Ujjain travel guides','Reach Ujjain, prepare for darshan, manage the heat and plan a safer family pilgrimage.','<div class="grid companion-grid">'+guides.map(item=>'<article class="card info"><p class="eyebrow">GUIDE</p><h2>'+escape(item.title)+'</h2><p>'+escape(item.summary)+'</p>'+link('Read guide','guides/'+item.id,'secondary')+'</article>').join('')+'</div>')
}
function plannerPage() {
  const plans=catalog.companion?.itineraries||[]
  const selected=location.hash.split('/')[1]||plans[0]?.id
  const plan=plans.find(item=>item.id===selected)
  if (!plan) return missingPage('planner','Available itineraries')
  const custom='<section class="card planner-form"><h2>Build a custom day plan</h2><p>Start with your available days and pace. This creates a shareable local plan; paid hotel/cab packages remain in Packages.</p><form id="companion-planner-form"><div class="pair">'+select('days','Days',[['1','1 day'],['2','2 days'],['3','3 days']])+select('pace','Pace',[['easy','Easy pace'],['balanced','Balanced'],['full','Full day']])+'</div>'+input('startingPoint','Starting point',{value:'Ujjain Junction'})+button('Make my plan','type="submit"')+'</form><div id="custom-plan-result"></div></section>'
  const days=plan?.days||[]
  main.innerHTML=companionShell('TRIP PLANNER','Plan your Ujjain yatra','Use a free itinerary for planning, or open Packages for a complete hotel, cab, pooja and stay arrangement.','<div class="planner-tabs">'+plans.map(item=>link(item.title,item.id==='one-day'?'planner/one-day':item.id==='two-day'?'planner/two-day':'planner/three-day',item.id===selected?'selected':'secondary')).join('')+'</div><section class="card info"><h2>'+escape(plan?.title||'Trip plan')+'</h2><p>'+escape(plan?.summary||'')+'</p>'+days.map((day,i)=>'<section class="planner-day"><p class="eyebrow">DAY '+(i+1)+'</p><h3>'+escape(day.title)+'</h3><ul>'+day.stops.map(stop=>'<li>'+escape(stop)+'</li>').join('')+'</ul></section>').join('')+'<div class="actions">'+link('Compare complete packages','poojas/packages','primary')+link('Open temple map','map','secondary')+'</div></section>'+custom+emergencyPanel())
  $('#companion-planner-form').onsubmit=event=>{event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget));const count=Number(values.days);const chosen=plans[Math.max(0,Math.min(plans.length-1,count-1))]||plan;$('#custom-plan-result').innerHTML='<article class="planner-result"><h3>'+escape(chosen.title)+' · '+escape(values.pace)+' pace</h3><p>Start from '+escape(values.startingPoint||'Ujjain')+' and keep a flexible buffer for queues, meals and traffic.</p>'+chosen.days.slice(0,count).map((day,i)=>'<p><strong>Day '+(i+1)+': '+escape(day.title)+'</strong><br>'+day.stops.map(escape).join(' · ')+'</p>').join('')+'</article>'}
}
function mapPage() {
  const places=catalog.companion?.helpPoints||[]
  const temples=(catalog.temples||[]).slice(0,12)
  const cards=[...places.map(item=>({name:item.name,type:item.type,note:item.note,lat:item.lat,lng:item.lng})),...temples.map(item=>({name:item.name,type:'Temple',note:item.description,lat:item.lat,lng:item.lng}))]
  main.innerHTML=companionShell('MAP & SAFETY','Ujjain map and help points','Use the list for directions, emergency context and practical planning. Map tiles can be added when the hosted deployment provides a map key or OpenStreetMap policy-compliant setup.','<section class="card map-notice"><p class="eyebrow">ON THE GROUND</p><h2>Places to keep handy</h2><p>Tap Directions for a walking or driving route. Do not rely on a map alone during a crowd-control diversion.</p></section><div class="grid companion-grid">'+cards.map(item=>'<article class="card info"><p class="eyebrow">'+escape(item.type)+'</p><h3>'+escape(item.name)+'</h3><p>'+escape(item.note||'')+'</p>'+((item.lat&&item.lng)?'<a class="secondary" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/?mlat='+encodeURIComponent(item.lat)+'&mlon='+encodeURIComponent(item.lng)+'#map=18/'+encodeURIComponent(item.lat)+'/'+encodeURIComponent(item.lng)+'">Directions</a>':'')+'</article>').join('')+'</div>'+emergencyPanel())
}
function safetyPage() {
  main.innerHTML=companionShell('HELP & SAFETY','Lost & Found','Report a lost person or item privately. Reports stay pending until staff moderation; for an immediate missing-person emergency call 112.','<section class="card info"><h2>Report lost or found</h2><form id="lost-found-form"><div class="pair">'+select('type','Report type',[['lost-person','Lost person'],['found-person','Found person'],['lost-item','Lost item'],['found-item','Found item']])+input('title','Short title')+'</div>'+area('description','Description')+input('place','Last seen/found at')+'<div class="pair">'+input('contactName','Your name')+input('contactPhone','Phone number',{type:'tel'})+'</div>'+button('Submit private report','type="submit"')+'</form><p id="lost-found-status" role="status"></p></section><section class="card info"><h2>Emergency first</h2><p>If someone is in immediate danger or a person is missing, call Police 112 now. Do not wait for an online form.</p></section>'+emergencyPanel())
  const list=document.createElement('section')
  list.className='card info'
  list.innerHTML='<h2>Reviewed reports</h2><p role="status">Loading reports…</p>'
  main.append(list)
  api('companion/lost-found').then(({reports})=>{
    list.querySelector('p').textContent=reports.length?'':'No public reports yet.'
    for(const report of reports){
      const article=document.createElement('article')
      article.innerHTML='<h3>'+escape(report.title)+'</h3><p>'+escape(report.place)+' · '+escape(report.type)+'</p>'
      list.append(article)
    }
  }).catch(()=>{list.querySelector('p').textContent='Reconnect to view reviewed reports.'})
  const form=$('#lost-found-form'), status=$('#lost-found-status')
  form.onsubmit=async event=>{
    event.preventDefault()
    const submit=form.querySelector('[type=submit]')
    submit.disabled=true
    try {
      const saved=await api('companion/lost-found','POST',Object.fromEntries(new FormData(form)))
      form.reset()
      status.textContent='Report received as '+short(saved.id)+'. It is pending staff review.'
    } catch(error) {
      status.textContent=error.message||'The report could not be submitted.'
    } finally { submit.disabled=false }
  }
}
async function weatherPage() {
  main.innerHTML=companionShell('WEATHER','Ujjain weather','A seven-day planning view with the provider and update time shown.','<section class="card info" id="weather-panel"><p role="status">Loading live weather…</p></section>'+link('Plan around the weather','planner','secondary'))
  const panel=$('#weather-panel')
  try {const data=await api('weather');if(!panel.isConnected)return;panel.innerHTML='<div class="section-top"><div><p class="eyebrow">UJJAIN · '+escape(data.source||'Weather provider')+'</p><h2>Next seven days</h2></div><small>Updated '+escape(data.updatedAt?formatDate(data.updatedAt):'now')+'</small></div>'+(data.days?.length?'<div class="weather-grid">'+data.days.map(day=>'<article><strong>'+escape(formatDate(day.date))+'</strong><span>'+escape(day.temperature==null?'—':day.temperature+'°C')+'</span><small>'+escape(day.summary||'Forecast available')+'</small></article>').join('')+'</div>':'<p>'+escape(data.message||'Live weather is unavailable. Check again before travelling.')+'</p>')}catch(error){panel.textContent='Live weather is temporarily unavailable. Check again before travelling.'}
}
function historyPage() {
  const entries=catalog.companion?.history||[], article=location.hash.split('/')[1]
  if(article){const item=entries.find(entry=>entry.id===article);if(!item)return missingPage('history','History');main.innerHTML=companionShell('HISTORY',item.title,item.summary,'<article class="card info detail-body"><p>'+escape(item.body)+'</p>'+link('Back to Ujjain history','history','secondary')+'</article>');return}
  main.innerHTML=companionShell('HISTORY','Stories of Ujjain','Original editorial summaries of the city, its temples and Simhasth traditions.','<div class="grid companion-grid">'+entries.map(item=>'<article class="card info"><p class="eyebrow">STORY</p><h2>'+escape(item.title)+'</h2><p>'+escape(item.summary)+'</p>'+link('Read story','history/'+item.id,'secondary')+'</article>').join('')+'</div>')
}
function newsPage() {
  const entries=catalog.companion?.news||[]
  main.innerHTML=companionShell('UPDATES','Ujjain news and updates','Practical notices and editorial updates. Verify time-sensitive information before travelling.','<div class="filters"><label>Category<select id="news-filter"><option value="all">All updates</option><option value="Ujjain update">Ujjain updates</option><option value="Guide">Guides</option></select></label></div><div id="news-list" class="grid companion-grid"></div>')
  const draw=()=>{$('#news-list').innerHTML=entries.filter(item=>$('#news-filter').value==='all'||item.category===$('#news-filter').value).map(item=>'<article class="card info"><p class="eyebrow">'+escape(item.category)+' · '+escape(item.date)+'</p><h2>'+escape(item.title)+'</h2><p>'+escape(item.summary)+'</p><small>Source: '+escape(item.source)+'</small></article>').join('')||'<p>No updates in this category.</p>'}
  $('#news-filter').onchange=draw;draw()
}
function galleryPage() {
  const entries=catalog.companion?.gallery||[]
  main.innerHTML=companionShell('GALLERY','Ujjain visual guide','Project images are labelled with their source and licence information.','<div class="gallery-grid">'+entries.map(item=>'<figure class="card gallery-card"><img src="'+escape(item.src)+'" alt="'+escape(item.alt)+'"><figcaption>'+escape(item.alt)+'<br><small>'+escape(item.credit)+' · '+escape(item.license)+'</small></figcaption></figure>').join('')+'</div>')
}
function travelChecklist() {
  const groups=catalog.companion?.checklist||[], saved=localRead('travel-checklist',[])
  main.innerHTML=companionShell('YATRA CHECKLIST','What to carry for Ujjain','Tick items on this device before you leave.','<section class="card info"><p id="travel-progress" role="status"></p><div class="travel-checklist">'+groups.map(group=>'<fieldset><legend>'+escape(group.group)+'</legend>'+group.items.map((item,i)=>{const id=group.group+'-'+i;return '<label><input type="checkbox" data-check="'+escape(id)+'" '+(saved.includes(id)?'checked':'')+'>'+escape(item)+'</label>'}).join('')+'</fieldset>').join('')+'</div>'+button('Clear all ticks','id="clear-travel-checklist"','secondary')+'</section>')
  const update=()=>{const checked=[...main.querySelectorAll('[data-check]:checked')].map(input=>input.dataset.check);localWrite('travel-checklist',checked);$('#travel-progress').textContent=checked.length+' items ready';};main.querySelectorAll('[data-check]').forEach(input=>input.onchange=update);$('#clear-travel-checklist').onclick=()=>{localWrite('travel-checklist',[]);main.querySelectorAll('[data-check]').forEach(input=>{input.checked=false});update()};update()
}
function render() {
  disposeVideoPlayer?.()
  disposeVideoPlayer=null
  const version=++renderNumber
  helpAgent.hidden=Boolean(user?.passwordChangeNeeded)
  if(user?.passwordChangeNeeded){
    navigation.innerHTML=drawerLinks.innerHTML=''
    navToggle.hidden=true
    $('#account').textContent='Account'
    main.innerHTML=heading('ACCOUNT SETUP','Change your initial password','Choose a new password of at least 12 characters before opening the admin panel.')+
      '<section class="card info detail-body" id="change-initial-password">'+formBody(input('password','New password',{type:'password',minlength:12}),'Set password')+'</section>'
    submitForm(async values=>{({user}=await api('change-initial-password','POST',values))},()=>{location.hash='admin';render()},$('#change-initial-password'))
    return
  }
  const [hashPath,hashQuery='']=(location.hash.slice(1)||'home').split('?')
  const routeParams=new URLSearchParams(hashQuery)
  let [page,subpage,step,extra]=hashPath.split('/')
  if (page==='daan'&&!extra) {
    subpage=subpage?'daan-'+subpage:undefined
    page='chadhava'
    history.replaceState(history.state,'','#'+[page,subpage,step].filter(Boolean).join('/'))
  }
  if(page==='astrology'&&subpage==='daily-panchang'&&!extra){
    page='panchang'
    subpage=step=undefined
    history.replaceState(history.state,'','#panchang')
  }
  if (extra&&!(page==='library'&&subpage==='scriptures')) return missingPage('home','Home')
  const items=hasOperationsAccess(user)?[...nav,['requests','Dashboard','list'],['admin','Admin','people']]:user?.role==='pandit'?[...nav,['requests','Dashboard','list']]:nav
  navToggle.hidden=false
  const active=page==='poojas'&&(subpage==='packages'||catalog.rituals.some(item=>item.id===subpage&&(item.tour||item.stayPackage)))?'poojas/packages':page
  const menu=withIcons=>items.map(([path,label,glyph])=>'<a href="#'+path+'" '+(active===path?'aria-current="page"':'')+'>'+
    (withIcons?icon(glyph):'')+label+'</a>').join('')
  navigation.innerHTML=menu(false)
  drawerLinks.innerHTML=menu(true)
  $('#account').textContent=user?'Account':'Sign in'
  if (!page||page==='home') home()
  else if (page==='poojas') subpage?ritualDetail(subpage,step):poojas()
  else if (page==='panchang') panchang(version,subpage,step)
  else if (['astrology','consult'].includes(page)) servicePage(page,subpage,step)
  else if (page==='live-darshan'){main.innerHTML=videoPlayerSection();setupVideoPlayer()}
  else if (page==='library') library(subpage,step,extra)
  else if (page==='blogs') step?missingPage('blogs','All posts'):blogsPage(version,subpage)
  else if (page==='jaap') jaap()
  else if (page==='requests') requests(version,subpage)
  else if (page==='admin') adminPage(version,subpage)
  else if (page==='support') support()
  else if (page==='events') ritualEvents(version,subpage,step)
  else if (page==='guide') travelGuide()
  else if (page==='simhasth') simhasthPage()
  else if (page==='planner') plannerPage()
  else if (page==='map') mapPage()
  else if (page==='guides') companionGuidesPage()
  else if (page==='safety') safetyPage()
  else if (page==='history') historyPage()
  else if (page==='news') newsPage()
  else if (page==='gallery') galleryPage()
  else if (page==='checklist') travelChecklist()
  else if (page==='weather') weatherPage()
  else if (['store','cart','orders'].includes(page)) shop(page,version,subpage)
  else if (['mandir','temples','chadhava','devotional','community'].includes(page)) devotionalPage(page,version,subpage,step,routeParams)
  else main.innerHTML=heading('AVANTIKA','Page unavailable','Return home to find available services.')+link('Home','home')
}
main.addEventListener('click',event=>{
  const target=event.target.closest('button')
  if (!target) return
  const data=target.dataset
  if (data.pooja) requestForm('pooja',data.pooja)
  else if (data.daan) requestForm('daan',data.daan)
  else if (data.consult) requestForm('consultation',data.consult)
  else if (data.astrology) requestForm('astrology',data.astrology)
  else if ('support' in data) requestForm('support')
  else if ('auth' in data) auth()
  else if (data.chadhava || data.store) requestForm(data.chadhava?'chadhava':'store',data.chadhava||data.store)
  else if ('publishContent' in data) publishContent()
  else if ('communityPost' in data) submitCommunity()
  else if (data.moderate) moderate(data.moderate,data.state,target)
  else if (data.transition||data.cancel) changeRequest(data.transition||data.cancel,Boolean(data.cancel))
})
$('#account').onclick = account
helpAgent.innerHTML=icon('chat')+'<span>Ask for help</span>'
helpAgent.onclick=askForHelp
const drawerClose=$('#drawer-close')
const phoneNavigation=matchMedia('(max-width:520px)')
navToggle.innerHTML=icon('menu')
drawerClose.innerHTML=icon('close')
navToggle.onclick=()=>{
  navDrawer.showModal()
  navToggle.setAttribute('aria-expanded','true')
}
drawerClose.onclick=()=>navDrawer.close()
navDrawer.addEventListener('close',()=>{if(!navDrawer.open)navToggle.setAttribute('aria-expanded','false')})
navDrawer.addEventListener('click',event=>{
  if(event.target.closest('a'))navDrawer.close()
  if(event.target===navDrawer&&event.clientX>navDrawer.getBoundingClientRect().right)navDrawer.close()
})
phoneNavigation.addEventListener('change',event=>{if(!event.matches&&navDrawer.open)navDrawer.close()})
addEventListener('hashchange',()=>{ if (dialog.open) dialog.close(); if(navDrawer.open)navDrawer.close();render(); window.scrollTo(0,0) })
try {
  const [data,session]=await Promise.all([api('catalog').catch(()=>fetch('/catalog.json').then(response=>response.json())),api('session').catch(()=>({user:null,offline:true}))])
  catalog=data
  if(!catalog.companion){try{catalog.companion=await fetch('/ujjain-companion.json').then(response=>response.json())}catch{catalog.companion={}}}
  user=session.user
  if(session.offline) inform('Connection unavailable. Browsing as a guest. Refresh to reconnect.')
  googleSignIn=session.googleSignIn
  const authError = new URLSearchParams(location.search).get('auth')
  if (authError) {
    history.replaceState(null,'','/'+location.hash)
    inform(authError === 'existing' ? 'An account already uses this email. Sign in with its password.' : 'Google sign-in could not be completed. Try again.')
  }
  render()
} catch (error) {
  main.textContent='The app could not load. Refresh to try again.'
  console.error(error)
}
