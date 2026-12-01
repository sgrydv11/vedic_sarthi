export const hasOperationsAccess=user=>['admin','superadmin'].includes(user?.role)
export const staffCatalogFields={
  pandits:[['name','Name'],['topics','Specialties'],['intro','Introduction','textarea']],
  poojas:[['name','Name'],['category','Category'],['place','Venue'],['description','Description','textarea'],['fee','Fee in INR (blank for quote)','number']],
  tours:[['name','Name'],['place','Destinations'],['description','Description','textarea'],['duration','Duration'],['tourCategory','Tour category'],['itinerary','Itinerary (one heading | description per line)','textarea'],['highlights','Highlights (one per line)','textarea']],
  stays:[['name','Name'],['place','Destinations'],['description','Description','textarea'],['tier','Tier'],['room','Room type'],['service','Pooja and transport']],
  temples:[['name','Name'],['city','City'],['state','State'],['deity','Deity'],['description','Description','textarea'],['practices','Traditions (one per line)','textarea'],['rituals','Pooja IDs (one per line)','textarea']],
  library:[['title','Title'],['hindi','Hindi title'],['category','Category','mantra,aarti,chalisa'],['summary','Description','textarea'],['verses','Verses (separate stanzas with a blank line)','textarea']]
}
export async function managedCatalog(db,base,baseTopics){
  const records=await db.prepare("SELECT section,id,CASE WHEN section LIKE 'photo:%' AND payload<>'{}' THEN 'true' ELSE payload END AS payload FROM managed_catalog").all()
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
  const rituals=items('poojas',items('tours',items('stays',base.rituals)))
  return {catalog:{...base,rituals,pandits:items('pandits',base.pandits||[]),prayers:items('library',base.prayers)},
    topics:{...baseTopics,temples:items('temples',baseTopics.temples)},withPhoto}
}
export function staffContent(section,input,old,id,field,fail){
  const value=(key,max=180,required=true)=>field(input,key,max,required)
  const lines=key=>value(key,6000,false).split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
  const record={...old,id}
  delete record.managedPhoto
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
