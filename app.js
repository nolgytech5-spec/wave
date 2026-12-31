const HEADERS={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(self), microphone=()','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...HEADERS,'Content-Type':'application/json;charset=utf-8'}});
const html=s=>new Response(s,{headers:{...HEADERS,'Content-Type':'text/html;charset=utf-8'}});
const idOK=s=>typeof s==='string'&&/^[a-f0-9]{48}$/.test(s);
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const MAX_AGE=7*86400000;
function facebookLink(value){
 if(typeof value!=='string'||value.length>400)return '';
 try{
  const raw=value.trim(),u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  if(u.protocol!=='https:'||!['facebook.com','www.facebook.com','m.facebook.com','web.facebook.com','fb.com','www.fb.com'].includes(u.hostname)||u.username||u.password||u.port)return '';
  const path=u.pathname.replace(/\/+$/,'');
  if(path==='/profile.php'){const id=u.searchParams.get('id');return /^\d{3,30}$/.test(id||'')?'https://www.facebook.com/profile.php?id='+id:''}
  if(!/^\/[A-Za-z0-9._-]+$/.test(path)&&!/^\/people\/[A-Za-z0-9._%-]+\/\d+$/.test(path)&&!/^\/share\/[A-Za-z0-9_-]+$/.test(path))return '';
  if(['/','/login','/login.php','/help','/settings','/watch','/reels','/marketplace','/share','/home.php'].includes(path.toLowerCase()))return '';
  return 'https://www.facebook.com'+path;
 }catch{return ''}
}
const eq=async(a,b)=>{if(!a||!b)return false;const enc=new TextEncoder();const [x,y]=await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',enc.encode(v))));let n=0;for(let i=0;i<32;i++)n|=new Uint8Array(x)[i]^new Uint8Array(y)[i];return n===0};
const validPhoto=v=>typeof v==='string'&&v.length<=280000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(v);
async function remove(env,r){await env.REQUESTS.delete('request/'+r.id);if(r.visitorToken)await env.REQUESTS.delete('visitor/'+r.visitorToken)}
async function get(env,id){const o=await env.REQUESTS.get('request/'+id);if(!o)return null;const r=await o.json();if(Date.now()-r.created>MAX_AGE){await remove(env,r);return null}return {...r,_etag:o.etag}}
async function getVisitor(env,token){const link=await env.REQUESTS.get('visitor/'+token);if(link){const id=await link.text();const r=await get(env,id);return r?.visitorToken===token?r:null}const old=await get(env,token);return old&&!old.visitorToken?old:null}
async function put(env,r){const {_etag,...record}=r;const result=await env.REQUESTS.put('request/'+r.id,JSON.stringify(record),_etag?{onlyIf:{etagMatches:_etag}}:undefined);return result!==null}
function reject(r){r.status='rejected';delete r.photo;delete r.ownerPhoto;delete r.phone;delete r.facebook;r.name='Declined request'}
function ownerView(r){return {id:r.id,name:r.name,created:r.created,status:r.visitorToken?r.status:'restart',...(r.visitorToken&&r.status==='pending'?{photo:r.photo}:{}),...(r.visitorToken&&r.status==='approved'?{phone:r.phone}:{}),...(r.visitorToken&&r.facebook?{facebook:r.facebook}:{})}}
const css=`
:root{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#142b2a;background:#edf3f0;line-height:1.55;font-size:16px}*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:24px 15px}main{max-width:490px;margin:auto}.brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:700;margin:2px 0 24px}.mark{height:36px;width:36px;border-radius:12px;background:#164940;color:white;display:grid;place-items:center}.panel{background:white;border:1px solid #d6e3dd;border-radius:24px;padding:26px;box-shadow:0 15px 45px #173e3020}h1{font-size:30px;line-height:1.12;letter-spacing:-.04em;margin:0 0 10px}h2{font-size:22px;line-height:1.2;margin-top:0}p{margin:.5em 0 1em;color:#536764}small{font-size:13px;color:#536764;display:block}.number{background:#e9f5ec;border:1px solid #d2e6d6;border-radius:18px;padding:18px;letter-spacing:.08em;text-align:center;font-size:24px;font-weight:750;color:#164940;margin:20px 0}.number small{letter-spacing:0;font-weight:500;margin-bottom:5px}label{font-weight:650;font-size:14px;display:block;margin:15px 0 6px}input:not([type=checkbox]):not([type=radio]){width:100%;font:inherit;padding:12px 13px;background:#fafffc;color:#142b2a;border:1px solid #b8ccc3;border-radius:11px}button,a.action{font:inherit;font-weight:700;padding:12px 16px;border:0;border-radius:12px;background:#164940;color:white;cursor:pointer;text-align:center;text-decoration:none;display:block;width:100%;margin-top:12px}button.secondary{background:#e7f0eb;color:#164940}button.danger{background:#fff0ec;color:#a13b25}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #69bfa1;outline-offset:2px}.camera{border:1px dashed #9bb7ac;border-radius:16px;background:#f7faf8;padding:13px;text-align:center;margin-top:8px}.camera video,.camera img{width:100%;display:block;border-radius:10px;max-height:300px;object-fit:contain;background:#152f29}.camera [hidden],[hidden]{display:none!important}.consent{display:flex;align-items:flex-start;gap:10px;font-weight:400;margin:18px 0;color:#475e58}.consent input{width:18px;height:18px;flex-shrink:0;margin-top:3px;accent-color:#164940}fieldset{border:0;padding:0;margin:18px 0 0}legend{font-size:14px;font-weight:650;margin-bottom:8px}.choices{display:flex;gap:8px;flex-wrap:wrap}.choice{flex:1;display:flex;align-items:center;gap:8px;padding:12px;border:1px solid #b8ccc3;border-radius:12px;margin:0;cursor:pointer;min-width:135px}.choice:has(input:checked){background:#e9f5ec;border-color:#164940;color:#164940}.choice input{accent-color:#164940;margin:0;width:16px;height:16px;flex-shrink:0}.privacy{background:#e9f5ec;border-radius:13px;padding:13px;font-size:14px;color:#164940;margin:12px 0}.review a{display:block;overflow-wrap:anywhere}.message{margin-top:12px;color:#a13b25;font-size:14px}.review{border:1px solid #d6e3dd;border-radius:14px;padding:16px;margin-top:14px;overflow-wrap:anywhere}.review img{width:100%;max-height:280px;object-fit:contain;background:#eef3ef;border-radius:10px}.review p{margin:5px 0}.row{display:flex;gap:8px;flex-wrap:wrap}.row button{flex:1;min-width:95px}.status{font-weight:700;color:#164940}footer{text-align:center;color:#6b8179;font-size:13px;margin-top:16px}a{color:#164940}@media(max-width:390px){.panel{padding:20px}.number{font-size:21px}h1{font-size:27px}}
`;
const shell=body=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact Exchange</title><style>'+css+'</style></head><body><main><div class="brand"><span class="mark" aria-hidden="true">✓</span> Contact Exchange</div>'+body+'<footer>Private contact request • No Facebook password needed</footer></main></body></html>';
const visitor=()=>shell(`
<section class="panel" id="formPanel"><h1>Let’s exchange numbers.</h1><p>A safe, two-way contact exchange. Both you and the owner capture a selfie and approve each other before either number is revealed.</p><div class="number"><small>Contact number · locked</small>+••• •• ••• ••61</div>
<form id="requestForm"><label for="name">Your Facebook profile name</label><input id="name" autocomplete="name" maxlength="100" required placeholder="Full name as shown on Facebook"><label for="phone">Your phone number (required)</label><input id="phone" autocomplete="tel" type="tel" inputmode="tel" maxlength="24" required placeholder="+264 81 234 5678"><div class="privacy">Your full phone number stays hidden from the owner until you review and approve their selfie. Their number is also hidden until both of you approve.</div><label for="facebook">Facebook profile link (optional)</label><input id="facebook" type="text" inputmode="url" maxlength="400" placeholder="https://www.facebook.com/your.name"><small>Only share a profile link if you want the owner to review it.</small>
<label>Live selfie</label><div class="camera"><div id="hint"><p>Use your front camera in good lighting.</p></div><video id="video" playsinline autoplay muted hidden></video><img id="photo" alt="Your captured selfie" hidden><button type="button" class="secondary" id="start">Open camera</button><button type="button" id="capture" hidden>Capture photo</button><button type="button" class="secondary" id="retake" hidden>Retake photo</button><small>No gallery upload. If Facebook blocks the camera, open this link in your regular browser.</small></div>
<label class="consent"><input type="checkbox" id="consent" required><span>I agree to share my name, optional Facebook link and selfie with the owner for manual review. My phone number will be released only if I approve the owner’s selfie and they approve mine. Selfies are removed after review; requests expire after seven days and are deleted when checked.</span></label><button id="submit" disabled>Request number</button><div class="message" id="error" role="alert"></div></form></section>
<section class="panel" id="statusPanel" hidden><h1 id="statusTitle">Request sent</h1><p id="statusText">The owner will review your details. Keep your private request link so you can check its status.</p><div class="number" id="shown">+••• •• ••• ••61</div><div id="ownerReview" class="review" hidden><h2>Review the owner’s selfie</h2><img id="ownerPhoto" alt="Owner’s submitted selfie"><p>Do you want to share your number with this person? Approving unlocks both numbers.</p><button id="approveOwner">Approve &amp; exchange numbers</button><button class="danger" id="declineOwner">Decline exchange</button></div><a class="action" id="whatsapp" hidden target="_blank" rel="noopener noreferrer">Message on WhatsApp</a><button class="secondary" id="refresh">Check status</button><button class="secondary" id="withdraw">Withdraw request</button><div class="message" id="statusError" role="alert"></div></section>
<script>
const $=x=>document.getElementById(x);let stream=null,photoData='',requestId='',pending=false,checking=false;
function stop(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
function err(s){$('error').textContent=s}
function ready(){$('submit').disabled=!photoData||!$('consent').checked}
$('consent').onchange=ready;
$('start').onclick=async()=>{err('');try{stop();if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Open this link in your normal browser.');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});$('video').srcObject=stream;$('video').hidden=false;$('photo').hidden=true;$('hint').hidden=true;$('start').hidden=true;$('capture').hidden=false;$('retake').hidden=true;photoData='';ready()}catch(e){stop();err('Camera access is unavailable. Allow camera permission or open the link in Chrome or Safari.')}};
$('capture').onclick=()=>{const v=$('video');if(!stream?.active||v.srcObject!==stream||v.videoWidth<160||v.videoHeight<160){err('Wait for your camera to focus and try again.');return}const c=document.createElement('canvas');const scale=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*scale);c.height=Math.round(v.videoHeight*scale);c.getContext('2d').drawImage(v,0,0,c.width,c.height);photoData=c.toDataURL('image/jpeg',.72);stop();v.hidden=true;$('capture').hidden=true;$('photo').src=photoData;$('photo').hidden=false;$('retake').hidden=false;err('');ready()};
$('retake').onclick=()=>{$('start').click()};window.addEventListener('pagehide',stop);
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
$('requestForm').onsubmit=async e=>{e.preventDefault();if(!photoData||!$('consent').checked)return;$('submit').disabled=true;err('');try{const d=await api('/api/request','POST',{name:$('name').value,phone:$('phone').value,facebook:$('facebook').value,photo:photoData,consent:true,mutual:true});requestId=d.id;location.hash=requestId;photoData='';$('photo').removeAttribute('src');$('requestForm').reset();await show()}catch(e){err(e.message);ready()}};
async function show(){if(!requestId||checking)return;checking=true;$('formPanel').hidden=true;$('statusPanel').hidden=false;$('statusError').textContent='';try{const d=await api('/api/status/'+requestId);pending=d.status==='pending';$('whatsapp').hidden=true;$('whatsapp').removeAttribute('href');$('shown').textContent='+••• •• ••• ••61';$('ownerReview').hidden=true;$('ownerPhoto').removeAttribute('src');
if(d.status==='approved'){$('statusTitle').textContent='Both numbers unlocked';$('statusText').textContent='You both approved the exchange. You can now contact each other.';$('shown').textContent='+'+d.phone;$('whatsapp').href='https://wa.me/'+d.phone;$('whatsapp').hidden=false}
else if(d.status==='awaiting_visitor'){$('statusTitle').textContent='Your turn to verify';$('statusText').textContent='The owner approved your selfie and sent their own. Your number is still protected.';$('ownerPhoto').src=d.ownerPhoto;$('ownerReview').hidden=false}
else if(d.status==='rejected'){$('statusTitle').textContent='Exchange declined';$('statusText').textContent='The exchange was declined. Neither number was released.'}
else if(d.status==='restart'){$('statusTitle').textContent='New verification required';$('statusText').textContent='This request was made before two-way verification. Withdraw it and submit a new request.'}
else{$('statusTitle').textContent='Awaiting owner review';$('statusText').textContent='Keep this page or bookmark it privately. We’ll show the owner’s selfie here once they approve yours.'}
}catch(e){$('statusError').textContent=e.message;$('statusTitle').textContent='Request unavailable';$('statusText').textContent='It may have expired or been deleted.';$('shown').textContent='+••• •• ••• ••61';$('whatsapp').hidden=true;$('ownerReview').hidden=true;$('ownerPhoto').removeAttribute('src')}finally{checking=false}}
setInterval(()=>{if(pending&&!document.hidden)show()},10000);
async function visitorDecision(action){if(!confirm(action==='approve'?'Approve this selfie and share your phone number with the owner?':'Decline this exchange?'))return;$('approveOwner').disabled=true;$('declineOwner').disabled=true;try{await api('/api/status/'+requestId,'POST',{action});await show()}catch(e){$('statusError').textContent=e.message}finally{$('approveOwner').disabled=false;$('declineOwner').disabled=false}}
$('approveOwner').onclick=()=>visitorDecision('approve');$('declineOwner').onclick=()=>visitorDecision('reject');
$('refresh').onclick=show;$('withdraw').onclick=async()=>{try{await api('/api/status/'+requestId,'DELETE');location.hash='';location.reload()}catch(e){$('statusError').textContent=e.message}};
if(/^[a-f0-9]{48}$/.test(location.hash.slice(1))){requestId=location.hash.slice(1);show()}
</script>`);
const admin=()=>shell(`
<section class="panel"><h1>Owner review</h1><p>Sign in to review visitor selfies. You must capture and share your own selfie before the visitor can approve. Both phone numbers stay locked until mutual approval.</p><form id="login"><label for="key">Owner key</label><input id="key" type="password" autocomplete="current-password" required><button>Unlock review</button></form><div id="adminControls" hidden><div class="row"><button id="reload" class="secondary">Refresh</button><button id="logout" class="secondary">Lock</button></div><div id="requests"></div></div><div class="message" id="error" role="alert"></div></section>
<script>
const $=x=>document.getElementById(x);let key='',ownerStream=null;
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
function elt(tag,text){const node=document.createElement(tag);if(text)node.textContent=text;return node}
function btn(label,cls,action){const b=elt('button',label);b.className=cls;b.onclick=action;return b}
function stopOwner(){if(ownerStream){ownerStream.getTracks().forEach(t=>t.stop());ownerStream=null}}
window.addEventListener('pagehide',stopOwner);
async function decision(id,action,extra={}){try{await api('/api/admin/'+id,'POST',{action,...extra});stopOwner();await load()}catch(e){$('error').textContent=e.message}}
function cameraFor(id,card){const area=elt('div');area.className='camera';const title=elt('p','Capture your selfie for this visitor.');const video=elt('video');video.autoplay=true;video.playsInline=true;video.muted=true;video.hidden=true;const preview=elt('img');preview.alt='Your captured selfie';preview.hidden=true;let photo='';const open=btn('Open my camera','secondary',async()=>{try{stopOwner();photo='';send.disabled=true;preview.hidden=true;ownerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});video.srcObject=ownerStream;video.hidden=false;capture.hidden=false;$('error').textContent=''}catch(e){stopOwner();$('error').textContent='Camera access unavailable. Allow camera permission or use Chrome or Safari.'}});
const capture=btn('Capture selfie','',()=>{if(!ownerStream?.active||video.srcObject!==ownerStream||video.videoWidth<160||video.videoHeight<160){$('error').textContent='Wait for your camera to focus, then try again.';return}const c=document.createElement('canvas'),scale=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight));c.width=Math.round(video.videoWidth*scale);c.height=Math.round(video.videoHeight*scale);c.getContext('2d').drawImage(video,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.72);stopOwner();video.hidden=true;capture.hidden=true;preview.src=photo;preview.hidden=false;open.textContent='Retake selfie';send.disabled=!photo});
capture.hidden=true;
const send=btn('Approve & send my selfie','',()=>{if(!photo||!confirm('Share this selfie with the visitor? Your number will unlock only after they approve.'))return;send.disabled=true;decision(id,'approve',{ownerPhoto:photo,consent:true}).finally(()=>send.disabled=false)});send.disabled=true;
area.append(title,video,preview,open,capture,send);card.append(area)}
async function load(){stopOwner();const d=await api('/api/admin');$('requests').replaceChildren();if(!d.requests.length)$('requests').append(elt('p','No active requests.'));for(const r of d.requests){const card=elt('article');card.className='review';card.append(elt('h2',r.name));if(r.facebook){const link=elt('a','Open Facebook profile');link.href=r.facebook;link.target='_blank';link.rel='noopener noreferrer';card.append(elt('p','Facebook profile (optional)'),link,elt('small',r.facebook))}if(r.status==='approved'&&r.phone){card.append(elt('p','Phone: '+r.phone))}else if(['pending','awaiting_visitor'].includes(r.status)){card.append(elt('p','Phone number: locked until visitor approval'))}const labels={pending:'Awaiting your review',awaiting_visitor:'Waiting for visitor to approve your selfie',approved:'Mutual approval complete',rejected:'Declined',restart:'Previous request – new verification required'};card.append(elt('p',new Date(r.created).toLocaleString()),elt('p',labels[r.status]||r.status));if(r.photo){const img=elt('img');img.src=r.photo;img.alt='Visitor’s submitted selfie';card.append(img)}if(r.status==='pending')cameraFor(r.id,card);const row=elt('div');row.className='row';if(['pending','awaiting_visitor'].includes(r.status)){row.append(btn('Decline','secondary',()=>decision(r.id,'reject')))}row.append(btn('Delete','danger',()=>{if(confirm('Permanently delete this request?'))decision(r.id,'delete')}));card.append(row);$('requests').append(card)}$('error').textContent=''}
$('login').onsubmit=async e=>{e.preventDefault();key=$('key').value.trim();$('key').value='';try{await load();$('login').hidden=true;$('adminControls').hidden=false}catch(e){key='';$('error').textContent=e.message}};
$('reload').onclick=()=>load().catch(e=>$('error').textContent=e.message);$('logout').onclick=()=>{stopOwner();key='';$('requests').replaceChildren();$('adminControls').hidden=true;$('login').hidden=false;$('error').textContent=''};
</script>`);
export default {async fetch(req,env){try{
 const url=new URL(req.url),p=url.pathname,method=req.method;
 if(p==='/'&&method==='GET')return html(visitor());
 if(p==='/owner'&&method==='GET')return html(admin());
 if(!env.REQUESTS||!env.OWNER_PHONE||!env.ADMIN_KEY)return json({error:'Service not configured'},503);
 if(method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({error:'Invalid origin'},403);
 if(p==='/api/request'&&method==='POST'){
  if(Number(req.headers.get('Content-Length'))>300000)return json({error:'Photo too large'},413);
  const raw=await req.text();if(raw.length>300000)return json({error:'Photo too large'},413);
  const d=JSON.parse(raw),name=typeof d.name==='string'?d.name.trim():'',phone=typeof d.phone==='string'?d.phone.trim().replace(/[\s()-]/g,''):'',facebook=facebookLink(d.facebook);
  if(!name||name.length>100||d.consent!==true||d.mutual!==true||!validPhoto(d.photo))return json({error:'Enter your name, accept mutual verification and capture a selfie.'},400);
  if(!/^\+?\d{7,15}$/.test(phone))return json({error:'Enter a valid phone number.'},400);
  if(d.facebook&&!facebook)return json({error:'Paste a valid Facebook profile link or leave it blank.'},400);
  const id=random(),visitorToken=random();
  await put(env,{id,visitorToken,name,phone,...(facebook?{facebook}:{}),photo:d.photo,status:'pending',created:Date.now()});
  try{await env.REQUESTS.put('visitor/'+visitorToken,id)}catch(e){await env.REQUESTS.delete('request/'+id);throw e}
  return json({id:visitorToken},201);
 }
 const status=p.match(/^\/api\/status\/([a-f0-9]{48})$/);
 if(status&&['GET','DELETE','POST'].includes(method)){
  const r=await getVisitor(env,status[1]);if(!r)return json({error:'Request not found or expired.'},404);
  if(method==='DELETE'){await remove(env,r);return json({ok:true})}
  if(method==='GET'){
   if(!r.visitorToken)return json({status:'restart'});
   return json({status:r.status,...(r.status==='approved'?{phone:env.OWNER_PHONE}:{}),...(r.status==='awaiting_visitor'?{ownerPhoto:r.ownerPhoto}:{})})
  }
  if(!r.visitorToken||r.status!=='awaiting_visitor'||!r.ownerPhoto)return json({error:'The owner must approve and send a selfie first.'},409);
  const {action}=await req.json();if(action==='approve'){r.status='approved';delete r.ownerPhoto;delete r.photo}else if(action==='reject'){reject(r)}else return json({error:'Invalid decision'},400);
  if(!await put(env,r))return json({error:'Request changed. Refresh and try again.'},409);return json({ok:true});
 }
 if(p==='/api/admin'||p.startsWith('/api/admin/')){
  if(!await eq(req.headers.get('Authorization'), 'Bearer '+env.ADMIN_KEY))return json({error:'Invalid owner key'},401);
  if(p==='/api/admin'&&method==='GET'){let cursor;const requests=[];do{const listing=await env.REQUESTS.list({prefix:'request/',limit:100,cursor});for(const item of listing.objects){const id=item.key.slice(8);if(idOK(id)){const r=await get(env,id);if(r)requests.push(ownerView(r))}}cursor=listing.truncated?listing.cursor:undefined}while(cursor&&requests.length<200);return json({requests:requests.sort((a,b)=>b.created-a.created)})}
  const id=p.split('/').pop();if(method==='POST'&&idOK(id)){
   const r=await get(env,id);if(!r)return json({error:'Request not found'},404);
   if(Number(req.headers.get('Content-Length'))>300000)return json({error:'Photo too large'},413);
   const raw=await req.text();if(raw.length>300000)return json({error:'Photo too large'},413);
   const {action,ownerPhoto,consent}=JSON.parse(raw);
   if(action==='delete'){await remove(env,r);return json({ok:true})}
   if(!r.visitorToken)return json({error:'This request requires new mutual verification.'},409);
   if(action==='approve'&&r.status==='pending'){
    if(!validPhoto(ownerPhoto)||consent!==true)return json({error:'Capture and consent to share your selfie first.'},400);
    r.status='awaiting_visitor';r.ownerPhoto=ownerPhoto;delete r.photo;
   }else if(action==='reject'&&['pending','awaiting_visitor'].includes(r.status)){reject(r)}else return json({error:'Invalid decision'},400);
   if(!await put(env,r))return json({error:'Request changed. Refresh and try again.'},409);return json({ok:true});
  }
 }
 return json({error:'Not found'},404);
 }catch(e){return json({error:'Unable to complete request. Please try again.'},500)}}};
