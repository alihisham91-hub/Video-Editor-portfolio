const preview='studio-thumbnails-12'
const origin='https://studio-thumbnails-12.muzzainyfilms.pages.dev'
const editor='/Muzzainy-Editor-1.2.html', editor13='/Muzzainy-Editor-1.3.html'
const callback=origin+'/api/studio'
const repo='repos/alihisham91-hub/Video-Editor-portfolio/'
const owner=356239391
const enc=new TextEncoder(), dec=new TextDecoder()
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)))
const digest=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)))
function fail(status,message){throw Object.assign(new Error(message),{status})}
const now=()=>Math.floor(Date.now()/1000)
const days=90*86400

export async function onRequest({request,env}){
 const url=new URL(request.url), action=url.searchParams.get('action')
 const headers=new Headers({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"})
 const reply=(value,status=200)=>Response.json(value,{headers,status})
 const redirect=to=>{headers.set('Location',to);return new Response(null,{status:303,headers})}
 const cookie=(name,val,ttl)=>headers.append('Set-Cookie','__Host-mf-'+name+'='+val+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttl)
 const read=name=>(request.headers.get('Cookie')||'').split(/; */).find(v=>v.startsWith('__Host-mf-'+name+'='))?.split('=')[1]
 try{
  if(url.origin!==origin)fail(403,'Open the editor on the studio-thumbnails-12 preview hostname.')
  const {STUDIO_CLIENT_ID:client_id,STUDIO_CLIENT_SECRET:client_secret,STUDIO_SESSION_KEY:secret}=env
  if(!client_id||!client_secret||!secret||secret.length<32)fail(503,'GitHub sign-in needs the three Cloudflare Preview settings. See STUDIO-OAUTH.md.')
  const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(secret)),'AES-GCM',false,['encrypt','decrypt'])
  async function seal(type,value,ttl){
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const body=enc.encode(JSON.stringify({...value,exp:now()+ttl}))
   return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(type)},key,body))
  }
  async function open(type,text){
   try{
    const [iv,cipher]=text.split('.')
    const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(type)},key,bytes(cipher))
    const v=JSON.parse(dec.decode(raw))
    if(v.exp>now())return v
   }catch{}
   return null
  }
  async function exchange(fields){
   const res=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'error',
    headers:{Accept:'application/json','Content-Type':'application/json','User-Agent':'Muzzainy-Studio'},
    body:JSON.stringify({client_id,client_secret,...fields})})
   const t=await res.json()
   if(!res.ok||!t.access_token)fail(401,'GitHub authorization expired or was denied. Sign in again.')
   return {access:t.access_token,refresh:t.refresh_token,until:now()+(t.expires_in||days)}
  }
  let session=await open('session',read('session'))
  async function github(path,body,method='POST'){
   const res=await fetch('https://api.github.com/'+path,{method:body?method:'GET',redirect:'error',cache:'no-store',
    headers:{Authorization:'Bearer '+session.access,Accept:'application/vnd.github+json','User-Agent':'Muzzainy-Studio','Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined})
   if(!res.ok){
    if(res.status===401)cookie('session','',0)
    fail(res.status,'GitHub '+res.status+' • '+({401:'Sign in again.',403:'Check the app installation, Contents write permission and branch rules.',404:'Check repository access and branch names.',422:'Review the branch again. A change or branch rule may block the update.'}[res.status]||'Check the repository and retry.'))
   }
   return res.json()
  }
  if(!action&&request.method==='GET'){
   const flow=await open('login',read('login'))
   cookie('login','',0)
   const page=flow?.page==='1.3'?editor13:editor
   if(!flow||flow.state!==url.searchParams.get('state')||!url.searchParams.get('code'))return redirect(page+'?auth=cancelled')
   session={...await exchange({code:url.searchParams.get('code'),redirect_uri:callback,code_verifier:flow.verifier,repository_id:1509071799}),sid:random()}
   if((await github('user')).id!==owner)fail(403,'Only the portfolio owner can sign in.')
   if(!(await github(repo.slice(0,-1))).permissions?.push)fail(403,'Install the GitHub App on Video-Editor-portfolio with Contents read and write.')
   cookie('session',await seal('session',session,days),days)
   return redirect(page+'?auth=connected')
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==origin||request.headers.get('X-Studio')!=='1'||!request.headers.get('Content-Type')?.startsWith('application/json'))fail(403,'Invalid studio request.')
  if(action==='login'){
   const state=random(),verifier=random(),page=(await request.json().catch(()=>({}))).editor==='1.3'?'1.3':'1.2'
   cookie('login',await seal('login',{state,verifier,page},600),600)
   return reply({url:'https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id,state,redirect_uri:callback,code_challenge:await digest(verifier),code_challenge_method:'S256',allow_signup:'false'})})
  }
  if(action==='logout'){cookie('session','',0);cookie('login','',0);return reply({connected:false})}
  if(!session){
   if(action==='status')return reply({connected:false})
   fail(401,'Sign in with GitHub first.')
  }
  if(session.until<now()+120){
   if(!session.refresh)fail(401,'Sign in again.')
   session={...await exchange({grant_type:'refresh_token',refresh_token:session.refresh}),sid:session.sid}
   cookie('session',await seal('session',session,days),days)
  }
  if(action==='status')return reply({connected:true})
  if(!['review','publish'].includes(action))fail(404,'Unknown request.')
  if(Number(request.headers.get('Content-Length'))>24000000)fail(413,'Use smaller covers or export a ZIP.')
  const {branch,json,assets,ticket,confirmation}=await request.json()
  if(![preview,'main'].includes(branch)||typeof json!=='string'||json.length>500000||!Array.isArray(assets)||assets.length>30)fail(400,'Invalid destination, gallery or cover count.')
  const fingerprint=await digest(JSON.stringify([branch,json,assets]))
  const proof=await open('review',ticket)
  if(action==='publish'){
   if(!proof||proof.sid!==session.sid||proof.fingerprint!==fingerprint)fail(409,'Review this exact draft again.')
   if(branch==='main'&&confirmation!=='LIVE')fail(403,'Type LIVE to confirm this update.')
  }
  const gallery=JSON.parse(json)
  if(!Array.isArray(gallery.projects)||!gallery.projects.length||!Array.isArray(gallery.sections)||gallery.sections.some(k=>!['hero','work','about','contact'].includes(k)))fail(400,'Invalid project list or section order.')
  if(gallery.site!==undefined){
   const parts=gallery.site
   if(!parts||typeof parts!=='object'||Object.keys(parts).some(k=>!['en','ar','contact'].includes(k))||Object.values(parts).some(part=>!part||typeof part!=='object'||Object.values(part).some(v=>typeof v!=='string'||/[<>]/.test(v))))fail(400,'Check the website text.')
   if(Object.entries(parts.contact||{}).some(([k,v])=>k==='email'?!/^[^\s@"]+@[^\s@"]+$/.test(v):k==='whatsapp'?!/^\d*$/.test(v):!/^(https:\/\/[^"\s]+)?$/.test(v)))fail(400,'Check the contact links.')
  }
  const covers=new Set()
  for(const p of gallery.projects){
   if(!/^[a-zA-Z0-9_-]+$/.test(p.id)||Object.values(p).some(v=>typeof v==='object'||/[<>]/.test(v)))fail(400,'Check project fields.')
   if(p.embedUrl&&!/^https?:\/\/[^"<>\s]+$/i.test(p.embedUrl))fail(400,'Check playback URL.')
   if(p.thumbnailUrl&&!/^https?:\/\/[^"<>\s]+$/i.test(p.thumbnailUrl)){
    if(!/^\.\/thumbnails\/[\w.-]+$/i.test(p.thumbnailUrl))fail(400,'Invalid cover path.')
    covers.add(p.thumbnailUrl.slice(2))
   }
   for(const part of String(p.reels||'').split(/[|\n]/))if(/^\s*\.\/thumbnails\/[\w.-]+\s*$/.test(part))covers.add(part.trim().slice(2))
  }
  const git=(path,...args)=>github(repo+'git/'+path,...args)
  async function snapshot(name){
   const head=(await git('ref/heads/'+name)).object.sha
   const tree=(await git('commits/'+head)).tree.sha
   const files=await git('trees/'+tree+'?recursive=1')
   if(files.truncated)fail(409,'Incomplete gallery listing.')
   return {head,tree,files:new Map(files.tree.filter(v=>v.type==='blob').map(v=>[v.path,v.sha]))}
  }
  const base=await snapshot(branch)
  if(action==='publish'&&base.head!==proof.head)fail(409,'Branch changed. Review again.')
  const old=JSON.parse(dec.decode(bytes((await git('blobs/'+base.files.get('projects.json'))).content)))
  const warnings=[],items=[],seen=new Set()
  if(old.site&&!gallery.site)warnings.push('This draft has no website text. Publishing it puts the original headline, About, contact and Arabic text back. Use editor 1.3 to keep your changes.')
  for(const {path,content} of assets){
   if(!covers.has(path)||seen.has(path)||!/^thumbnails\/[\w-]+-[a-f0-9]{24}\.webp$/.test(path)||typeof content!=='string'||!/^UklGR[A-Za-z0-9+/]+=*$/.test(content)||atob(content.slice(0,16)).slice(8,12)!=='WEBP')fail(400,'Invalid WebP cover.')
   seen.add(path)
   if(!base.files.has(path))items.push({path,content})
  }
  let other
  for(const path of covers){
   if(base.files.has(path)||seen.has(path))continue
   other??=await snapshot(branch==='main'?preview:'main')
   const sha=other.files.get(path)
   if(!sha&&gallery.projects.filter(p=>p.thumbnailUrl==='./'+path).every(p=>old.projects.some(q=>q.id===p.id&&q.thumbnailUrl===p.thumbnailUrl))){
    warnings.push('Existing cover missing • '+path+' • choose a new image in the editor.')
    continue
   }
   if(!sha)fail(400,'Choose a replacement for missing cover '+path)
   items.push({path,sha})
  }
  const manifest=await digest(JSON.stringify(items.map(({path,sha})=>[path,sha])))
  if(action==='review')return reply({old,warnings,head:base.head,assets:items.map(({path})=>({path})),ticket:await seal('review',{sid:session.sid,fingerprint,head:base.head,manifest},600)})
  if(manifest!==proof.manifest)fail(409,'A cover changed. Review again.')
  const tree=[{path:'projects.json',type:'blob',mode:'100644',content:json}]
  for(const item of items){
   const sha=item.sha||(await git('blobs',{encoding:'base64',content:item.content})).sha
   tree.push({path:item.path,type:'blob',mode:'100644',sha})
  }
  const next=await git('trees',{base_tree:base.tree,tree})
  if(next.sha===base.tree)return reply({sha:null})
  const commit=await git('commits',{message:'Update portfolio gallery and covers ('+branch+')',parents:[base.head],tree:next.sha})
  const updated=await git('refs/heads/'+branch,{sha:commit.sha,force:false},'PATCH')
  return reply({sha:updated.object.sha})
 }catch(e){return reply({error:e.status?e.message:'Studio request failed. Check GitHub before retrying.'},e.status||502)}
}
