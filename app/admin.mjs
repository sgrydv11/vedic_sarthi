export const hasOperationsAccess=user=>['admin','superadmin'].includes(user?.role)
export const blogCategories={
  blog:'Blog posts',newspaper:'Newspaper ads & coverage',media:'Media ads & coverage',
  'user-review':'User reviews','celebrity-review':'Celebrity reviews'
}
export const sitePhotoEntries=[{id:'home-hero',title:'Home banner'}]
export const homeEntries=[
  {id:'tours',label:'Tour packages',visible:true},{id:'videos',label:'Video carousel',visible:true},
  {id:'poojas',label:'Featured poojas',visible:true},{id:'pandits',label:'Pandit profiles',visible:true},
  {id:'quick-services',label:'Explore services',visible:true},{id:'blogs',label:'Blogs',visible:true},
  {id:'events',label:'Events',visible:true},{id:'temples',label:'Temple directory',visible:true},
  {id:'panchang',label:'Panchang',visible:true},{id:'astrology',label:'Astrology',visible:true},
  {id:'library',label:'Library',visible:true},{id:'consult',label:'Consultation',visible:true},{id:'chadhava',label:'Chadhava',visible:true}
]
export const staffCatalogFields={
  home:[['label','Module'],['visible','Visibility',[['true','Shown'],['false','Hidden']]]],
  pandits:[['name','Name'],['topics','Specialties'],['intro','Introduction','textarea']],
  poojas:[['name','Name'],['category','Category'],['place','Venue'],['description','Description','textarea'],['fee','Fee in INR (blank for quote)','number']],
  tours:[['name','Name'],['place','Destinations'],['description','Description','textarea'],['duration','Duration'],['tourCategory','Tour category'],['itinerary','Itinerary (one heading | description per line)','textarea'],['highlights','Highlights (one per line)','textarea']],
  stays:[['name','Name'],['place','Destinations'],['description','Description','textarea'],['tier','Tier'],['room','Room type'],['service','Pooja and transport']],
  temples:[['name','Name'],['city','City'],['state','State'],['deity','Deity'],['description','Description','textarea'],['practices','Traditions (one per line)','textarea'],['rituals','Pooja IDs (one per line)','textarea']],
  library:[['title','Title'],['hindi','Hindi title'],['category','Category','mantra,aarti,chalisa'],['summary','Description','textarea'],['verses','Verses (separate stanzas with a blank line)','textarea']],
  videos:[['title','Title'],['mode','Source mode','video,embed'],['url','Video or embed URL','url'],['kind','Type','youtube,vimeo,hls,file'],['description','Description','textarea']],
  blogs:[['title','Title'],['category','Category',Object.entries(blogCategories)],['credit','Author, reviewer or publication'],['body','Article or review','textarea'],['source','Source link (optional)','url'],['status','Visibility',[['draft','Draft'],['published','Published']]]]
}
export async function managedCatalog(db,base,baseTopics){
  const records=await db.prepare("SELECT section,id,CASE WHEN section LIKE 'photo:%' AND payload<>'{}' THEN 'true' ELSE payload END AS payload FROM managed_catalog WHERE section <> 'lost-found'").all()
  const photos=new Map(records.filter(row=>row.section.startsWith('photo:')).map(row=>[row.section.slice(6)+'/'+row.id,row.payload==='true']))
  const withPhoto=(section,item)=>{
    const key=section+'/'+item.id
    return photos.has(key)?{...item,managedPhoto:photos.get(key)?'/api/photos/'+key:null}:item
  }
  const items=(section,initial)=>{
    const index=new Map(initial.map(item=>[item.id,item]))
    for(const row of records)if(row.section===section)index.set(row.id,JSON.parse(row.payload))
    return [...index.values()].map(item=>withPhoto(section,item))
  }
  const prayers=items('library',base.prayers).map(item=>{
    if(item.category!=='aarti'||item.composition!=='original')return item
    const {composition,verses,...guide}=item
    return guide
  })
  const rituals=items('poojas',items('tours',items('stays',base.rituals)))
  return {catalog:{...base,rituals,pandits:items('pandits',base.pandits||[]),prayers,videos:items('videos',base.videos||[]),homeSettings:items('home',homeEntries),sitePhotos:items('site',sitePhotoEntries)},
    topics:{...baseTopics,temples:items('temples',baseTopics.temples)},withPhoto,
    blogs:items('blogs',base.blogs||[]).filter(post=>post.status!=='deleted').sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''))}
}
export function staffContent(section,input,old,id,field,fail){
  const value=(key,max=180,required=true)=>field(input,key,max,required)
  const lines=key=>value(key,6000,false).split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
  const record={...old,id}
  delete record.managedPhoto
  if(section==='home'){
    const visible=value('visible')
    if(!['true','false'].includes(visible))fail(400,'Choose Shown or Hidden.')
    return {...record,label:value('label'),visible:visible==='true'}
  }
  if(section==='blogs'){
    const category=value('category'),status=value('status')
    if(!Object.hasOwn(blogCategories,category)||!['draft','published'].includes(status))fail(400,'Choose a valid category and visibility.')
    const source=value('source',1800,false)
    if(source){
      let link
      try{link=new URL(source)}catch{}
      if(link?.protocol!=='https:'||link.username||link.password)fail(400,'Enter an HTTPS source link.')
    }
    return {...record,title:value('title'),category,status,source,credit:value('credit'),body:value('body',9000),updatedAt:new Date().toISOString()}
  }
  if(section==='videos'){
    const mode=value('mode'),kind=value('kind'),url=value('url',1800)
    if(!['video','embed'].includes(mode))fail(400,'Choose Video URL or Embed URL.')
    if(!['youtube','vimeo','hls','file'].includes(kind))fail(400,'Choose a valid video type.')
    let link
    try{link=new URL(url)}catch{}
    if(link?.protocol!=='https:'||link.username||link.password)fail(400,'Enter an HTTPS video URL.')
    if(mode==='embed'&&!['www.youtube.com','youtube.com','www.youtube-nocookie.com','youtube-nocookie.com','player.vimeo.com'].includes(link.hostname.toLowerCase()))fail(400,'Embed URLs are allowed only from YouTube or Vimeo.')
    return {...record,title:value('title'),mode,url,kind,description:value('description',2000,false)}
  }
  if(section==='library'){
    const category=value('category')
    if(!['mantra','aarti','chalisa'].includes(category))fail(400,'Choose a library category.')
    return {...record,title:value('title'),hindi:value('hindi',180,false),category,summary:value('summary',2000),
      verses:value('verses',9000,false).split(/\r?\n\s*\r?\n/).filter(Boolean)}
  }
  record.name=value('name')
  if(section==='pandits')return {...record,topics:value('topics'),intro:value('intro',2000)}
  record.description=value('description',3000)
  if(section==='temples')return {...record,city:value('city'),state:value('state'),deity:value('deity'),practices:lines('practices'),rituals:lines('rituals')}
  record.place=value('place',350)
  if(section==='stays')return {...record,category:'Ujjain stay packages',fee:null,stayPackage:{tier:value('tier'),room:value('room'),service:value('service')}}
  if(section==='tours'){
    const itinerary=lines('itinerary').map(line=>{
      const [title,...rest]=line.split('|')
      const description=rest.join('|').trim()
      if(!title.trim()||!description)fail(400,'Use heading | description for each itinerary line.')
      return {title:title.trim(),description}
    })
    if(!itinerary.length)fail(400,'Enter at least one itinerary stop.')
    return {...record,fee:null,category:'Tour packages',tour:{...record.tour,duration:value('duration'),category:value('tourCategory'),itinerary,highlights:lines('highlights')}}
  }
  const raw=value('fee',9,false)
  if(raw&&!/^\d+$/.test(raw))fail(400,'Enter a whole-rupee fee or leave it blank.')
  return {...record,category:value('category'),fee:raw?Number(raw):null}
}
