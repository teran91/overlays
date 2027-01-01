const KEY='overlays-live-v1';let data=load(),editing=null,selectedId=null,editorClockTimer=null;
const firebaseConfig={apiKey:"AIzaSyDRnoUhasBMbXtnnnLXGFlJIkRgceR04JI",authDomain:"overlays-6f06c.firebaseapp.com",databaseURL:"https://overlays-6f06c-default-rtdb.firebaseio.com",projectId:"overlays-6f06c",storageBucket:"overlays-6f06c.firebasestorage.app",messagingSenderId:"871671807954",appId:"1:871671807954:web:b34882e46a93666ed4120b"};
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),db=firebase.database(),storage=firebase.storage(),ADMIN_UID="Ky6HNz5wDXXA4gheCNjaZoe59dj2";
let firebaseReady=false,applyingRemote=false,remoteListener=null;
const $=id=>document.getElementById(id);
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{items:[],fadeIn:800,fadeOut:800}}catch{return{items:[],fadeIn:800,fadeOut:800}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render();$('activeCount').textContent=data.items.filter(x=>x.enabled).length+' activos';if(firebaseReady&&!applyingRemote)db.ref('overlays').set(data).catch(e=>{console.error(e);toast('Error al sincronizar con Firebase')})}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1900)}
function safeUrl(s){try{let u=new URL(s);return ['http:','https:'].includes(u.protocol)}catch{return false}}
function render(){
 const list=$('overlayList');list.innerHTML='';
 if(!data.items.length){list.innerHTML='<div class="empty-state">Todavía no tienes overlays.<br>Selecciona <b>Agregar URL</b> para incorporar tu primera fuente.</div>'}
 data.items.forEach((it,i)=>{
  const el=document.createElement('article');el.className='overlay-card';
  const toggle=document.createElement('button');toggle.className='toggle '+(it.enabled?'on':'');toggle.setAttribute('aria-label',it.enabled?'Desactivar '+it.name:'Activar '+it.name);toggle.onclick=()=>{it.enabled=!it.enabled;save()};
  const info=document.createElement('div');info.className='card-info';const b=document.createElement('b');b.textContent=it.name;const sm=document.createElement('small');sm.textContent=it.type==='clock'?'Reloj local · HH:MM:SS':it.type==='image'?(it.storagePath?'Imagen subida a Firebase Storage':'Imagen externa · '+it.url):it.url;info.append(b,sm);
  const actions=document.createElement('div');actions.className='card-actions';
  [['↑','Subir',()=>move(i,-1)],['↓','Bajar',()=>move(i,1)],...(it.type==='clock'?[]:[['✎','Editar',()=>it.type==='image'?openImageEdit(i):openEdit(i)]]),['×','Eliminar',()=>removeItem(i)]].forEach(([t,label,fn])=>{let x=document.createElement('button');x.className='icon-btn'+(t==='×'?' danger':'');x.textContent=t;x.title=label;x.onclick=fn;actions.append(x)});
  el.append(toggle,info,actions);list.append(el);
 });
 $('fadeIn').value=data.fadeIn;$('fadeOut').value=data.fadeOut;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';
 $('outputUrl').value=new URL('overlay.html',location.href).href;
 $('activeCount').textContent=data.items.filter(x=>x.enabled).length+' activos';
 renderEditor();
}
function move(i,d){let j=i+d;if(j<0||j>=data.items.length)return;[data.items[i],data.items[j]]=[data.items[j],data.items[i]];save()}
function removeItem(i){if(confirm('¿Eliminar \"'+data.items[i].name+'\"?')){const removed=data.items[i];data.items.splice(i,1);if(selectedId===removed.id)selectedId=null;save();if(removed.storagePath)storage.ref(removed.storagePath).delete().catch(e=>console.warn('No se pudo borrar el archivo de Storage:',e))}}
function openEdit(i=null){editing=i;$('dialogTitle').textContent=i===null?'Agregar overlay':'Editar overlay';$('nameInput').value=i===null?'':data.items[i].name;$('urlInput').value=i===null?'':data.items[i].url;$('editDialog').showModal()}
$('addBtn').onclick=()=>openEdit();
let editingImageId=null;
function syncImageSourceFields(){const source=$('imageSource').value;$('imageUploadFields').hidden=source!=='upload';$('imageUrlFields').hidden=source!=='url';}
function openImageEdit(i=null){editingImageId=i===null?null:data.items[i].id;const item=i===null?null:data.items[i];$('imageDialogTitle').textContent=item?'Editar imagen':'Agregar imagen';$('imageName').value=item?.name||'';$('imageSource').value=item?.storagePath?'upload':'url';$('imageUrl').value=item?.storagePath?'':(item?.url||'');$('imageFile').value='';$('imageHint').textContent=item?.storagePath?'Selecciona otro archivo solo si deseas reemplazar la imagen actual.':'Las imágenes subidas se guardarán en Firebase Storage y estarán disponibles en OBS.';syncImageSourceFields();$('imageDialog').showModal();}
$('addImageBtn').onclick=()=>openImageEdit();
$('imageSource').onchange=syncImageSourceFields;
$('imageForm').addEventListener('submit',async e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('imageName').value.trim(),source=$('imageSource').value,file=$('imageFile').files[0],url=$('imageUrl').value.trim();let item=editingImageId?data.items.find(x=>x.id===editingImageId):null;if(!name){toast('Ingresa un nombre para la imagen.');return}if(source==='url'&&!safeUrl(url)){toast('Ingresa una URL http(s) válida.');return}if(source==='upload'&&file&&(!/^image\\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>10*1024*1024)){toast('Usa PNG, JPG, WebP o GIF de máximo 10 MB.');return}if(source==='upload'&&!file&&!(item?.storagePath)){toast('Selecciona un archivo de imagen.');return}const btn=$('saveImageBtn');btn.disabled=true;btn.textContent='Guardando...';try{const id=item?.id||crypto.randomUUID?.()||String(Date.now());let imageUrl=url,storagePath=null;if(source==='upload'){if(file){const path='overlays/'+auth.currentUser.uid+'/'+id+'/'+Date.now()+'_'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const task=storage.ref(path).put(file,{contentType:file.type});await task;imageUrl=await storage.ref(path).getDownloadURL();storagePath=path;if(item?.storagePath)storage.ref(item.storagePath).delete().catch(console.warn)}else{imageUrl=item.url;storagePath=item.storagePath}}else if(item?.storagePath){storage.ref(item.storagePath).delete().catch(console.warn)}if(item){Object.assign(item,{name,type:'image',url:imageUrl,storagePath:storagePath||null})}else{data.items.push({id,name,type:'image',url:imageUrl,storagePath:storagePath||null,enabled:false,x:0,y:0,w:30,h:30})}selectedId=id;$('imageDialog').close();save();toast('Imagen guardada')}catch(err){console.error('Error al guardar imagen:',err);toast(err.code==='storage/unauthorized'?'Firebase Storage no permite la subida. Revisa sus reglas.':'No se pudo guardar la imagen. Revisa Firebase Storage.')}finally{btn.disabled=false;btn.textContent='Guardar imagen';}});
$('addClockBtn').onclick=()=>{const id=crypto.randomUUID?.()||String(Date.now());data.items.push({id,name:'Reloj local',type:'clock',enabled:false,x:0,y:0,w:35,h:12,clockAspectRatio:35/12});selectedId=id;save();toast('Reloj agregado')};
$('overlayForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();let name=$('nameInput').value.trim(),url=$('urlInput').value.trim();if(!name||!safeUrl(url)){toast('Ingresa un nombre y una URL http(s) válida.');return}if(editing===null)data.items.push({id:crypto.randomUUID?.()||String(Date.now()),name,url,enabled:false,x:0,y:0,w:100,h:100});else Object.assign(data.items[editing],{name,url});$('editDialog').close();save();toast('Overlay guardado')});
$('fadeIn').oninput=e=>{data.fadeIn=+e.target.value;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data));if(firebaseReady)db.ref('overlays').set(data).catch(console.error)};
$('fadeOut').oninput=e=>{data.fadeOut=+e.target.value;$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data));if(firebaseReady)db.ref('overlays').set(data).catch(console.error)};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('outputUrl').value);toast('URL copiada')}catch{$('outputUrl').select();document.execCommand('copy');toast('URL copiada')}};
window.addEventListener('storage',e=>{if(e.key===KEY){data=load();render()}});
render();
const loginForm=$('loginForm'),loginError=$('loginError');
loginForm.addEventListener('submit',async e=>{e.preventDefault();loginError.textContent='';try{await auth.signInWithEmailAndPassword($('loginEmail').value.trim(),$('loginPassword').value)}catch(err){console.error('Error de inicio de sesión:',err);loginError.textContent='Error: '+(err.code||'desconocido')+' — '+(err.message||'No se pudo iniciar sesión.')}});
$('logoutBtn').onclick=()=>auth.signOut();
auth.onAuthStateChanged(async user=>{
 if(!user){$('loginPanel').hidden=false;$('appContent').hidden=true;$('logoutBtn').hidden=true;firebaseReady=false;if(remoteListener)db.ref('overlays').off('value',remoteListener);return}
 if(user.uid!==ADMIN_UID){await auth.signOut();loginError.textContent='Esta cuenta no tiene permisos de administración.';return}
 $('loginPanel').hidden=true;$('appContent').hidden=false;$('logoutBtn').hidden=false;
 remoteListener=snapshot=>{const remote=snapshot.val();if(remote&&Array.isArray(remote.items)){applyingRemote=true;data=remote;localStorage.setItem(KEY,JSON.stringify(data));render();applyingRemote=false}else if(remote===null){db.ref('overlays').set(data).catch(console.error)}firebaseReady=true};
 db.ref('overlays').on('value',remoteListener);
});
function selectOverlay(id){selectedId=id;renderEditor();document.getElementById('editorCanvas').scrollIntoView({behavior:'smooth',block:'center'})}
function renderEditor(){
 const canvas=$('editorCanvas'),picker=$('overlaySelect');
 if(!canvas||!picker)return;
 if(editorClockTimer){clearInterval(editorClockTimer);editorClockTimer=null;}
 picker.innerHTML='<option value="">Selecciona un overlay</option>';
 data.items.forEach(item=>{const option=document.createElement('option');option.value=item.id;option.textContent=item.name;picker.append(option)});
 picker.value=data.items.some(item=>item.id===selectedId)?selectedId:'';
 const it=data.items.find(x=>x.id===selectedId);
 picker.onchange=()=>{selectedId=picker.value||null;renderEditor()};
 canvas.innerHTML='';
 if(!it){canvas.innerHTML='<div class="canvas-empty">Selecciona un overlay en el menú para modificarlo.</div>';return}
 const geom=()=>({x:Number(it.x??0),y:Number(it.y??0),w:Number(it.w??100),h:Number(it.h??100)});
 const g=geom();
 const clockRatio=it.type==='clock'?(Number(it.clockAspectRatio)||g.w/g.h):null;
 if(it.type==='clock'&&!it.clockAspectRatio)it.clockAspectRatio=clockRatio;
 const frame=document.createElement('div');frame.className='editor-frame'+(it.type==='clock'?' editor-frame-clock':'');if(it.type==='clock')frame.style.containerType='size';frame.style.left=g.x+'%';frame.style.top=g.y+'%';frame.style.width=g.w+'%';frame.style.height=g.h+'%';
 if(it.type==='image'){frame.classList.add('editor-frame-image');const image=document.createElement('img');image.src=it.url;image.alt=it.name||'Imagen';image.draggable=false;frame.append(image)}else if(it.type==='clock'){const clock=document.createElement('div');clock.className='editor-clock-preview';const clockText=document.createElement('span');clock.append(clockText);frame.append(clock);const update=()=>{const value=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());clockText.textContent=value;const width=clock.clientWidth,height=clock.clientHeight,measure=document.createElement('canvas').getContext('2d');measure.font='700 72px Arial';const textWidth=measure.measureText(value).width;clockText.style.fontSize=Math.max(1,Math.min(72,height*.72,width*72/textWidth))+'px'};update();const clockObserver=new ResizeObserver(update);clockObserver.observe(clock);editorClockTimer=setInterval(update,250)}else{const preview=document.createElement('iframe');preview.src=it.url;preview.title=it.name;preview.tabIndex=-1;preview.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');frame.append(preview)}
 const label=document.createElement('span');label.className='frame-label';label.textContent=it.name;frame.append(label);
 const handle=document.createElement('button');handle.type='button';handle.className='resize-handle';handle.setAttribute('aria-label','Cambiar tamaño');frame.append(handle);canvas.append(frame);
 const fields=[['posX','x'],['posY','y'],['sizeW','w'],['sizeH','h']];
 fields.forEach(([id,key])=>{$(id).value=geom()[key];if(it.type==='clock'&&(key==='w'||key==='h'))$(id).min='0.1';$(id).onchange=e=>{const value=Number(e.target.value);if(it.type==='clock'&&(key==='w'||key==='h')){if(key==='w'){const maxW=Math.min(100-it.x,(100-it.y)*clockRatio);it.w=Math.max(.1,Math.min(maxW,Number.isFinite(value)?value:.1));it.h=it.w/clockRatio}else{const maxH=Math.min(100-it.y,(100-it.x)/clockRatio);it.h=Math.max(.1,Math.min(maxH,Number.isFinite(value)?value:.1));it.w=it.h*clockRatio}}else{const min=(key==='w'||key==='h')?1:-100;it[key]=Math.max(min,Math.min(100,Number.isFinite(value)?value:min))}save()}});
 $('resetGeometry').onclick=()=>{if(it.type==='clock'){it.x=0;it.y=0;it.w=Math.min(100,100*clockRatio/(1+clockRatio));it.h=it.w/clockRatio}else Object.assign(it,{x:0,y:0,w:100,h:100});save()};
 let drag=null;
 function begin(e,mode){if(e.button!==0)return;e.preventDefault();const r=canvas.getBoundingClientRect();drag={mode,sx:e.clientX,sy:e.clientY,cw:r.width,ch:r.height,start:geom()};window.addEventListener('pointermove',moving);window.addEventListener('pointerup',ending,{once:true})}
 function moving(e){if(!drag)return;const dx=(e.clientX-drag.sx)/drag.cw*100,dy=(e.clientY-drag.sy)/drag.ch*100,a=drag.start;
  if(drag.mode==='move'){it.x=Math.max(-100,Math.min(100,a.x+dx));it.y=Math.max(-100,Math.min(100,a.y+dy))}
  else if(it.type==='clock'){const useWidth=Math.abs(dx/Math.max(a.w,.1))>=Math.abs(dy/Math.max(a.h,.1));const proposedW=useWidth?a.w+dx:(a.h+dy)*clockRatio;const maxW=Math.min(100-a.x,(100-a.y)*clockRatio);it.w=Math.max(.1,Math.min(maxW,proposedW));it.h=it.w/clockRatio}
  else{it.w=Math.max(1,Math.min(100-a.x,a.w+dx));it.h=Math.max(1,Math.min(100-a.y,a.h+dy))}
  frame.style.left=it.x+'%';frame.style.top=it.y+'%';frame.style.width=it.w+'%';frame.style.height=it.h+'%';
  $('posX').value=it.x.toFixed(1);$('posY').value=it.y.toFixed(1);$('sizeW').value=it.w.toFixed(1);$('sizeH').value=it.h.toFixed(1);
 }
 function ending(){if(!drag)return;drag=null;window.removeEventListener('pointermove',moving);['x','y','w'].forEach(k=>it[k]=Math.round(Number(it[k])*10)/10);if(it.type==='clock')it.h=it.w/clockRatio;else it.h=Math.round(Number(it.h)*10)/10;localStorage.setItem(KEY,JSON.stringify(data));if(firebaseReady)db.ref('overlays').set(data).catch(console.error)}
 frame.addEventListener('pointerdown',e=>{if(e.target!==handle)begin(e,'move')});handle.addEventListener('pointerdown',e=>begin(e,'resize'));
}
