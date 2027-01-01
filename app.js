const KEY='overlays-live-v1';let data=load(),editing=null,selectedId=null,editorClockTimer=null;
const firebaseConfig={apiKey:"AIzaSyDRnoUhasBMbXtnnnLXGFlJIkRgceR04JI",authDomain:"overlays-6f06c.firebaseapp.com",databaseURL:"https://overlays-6f06c-default-rtdb.firebaseio.com",projectId:"overlays-6f06c",storageBucket:"overlays-6f06c.firebasestorage.app",messagingSenderId:"871671807954",appId:"1:871671807954:web:b34882e46a93666ed4120b"};
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),db=firebase.database(),ADMIN_UID="Ky6HNz5wDXXA4gheCNjaZoe59dj2";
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
  const info=document.createElement('div');info.className='card-info';const b=document.createElement('b');b.textContent=it.name;const sm=document.createElement('small');sm.textContent=it.type==='clock'?'Reloj local · HH:MM:SS':it.type==='image'?'Imagen externa · '+it.url:it.type==='lowerthird'?'Lower Third · '+(it.subtitle||'Sin descripción'):it.url;info.append(b,sm);
  const actions=document.createElement('div');actions.className='card-actions';
  [['↑','Subir',()=>move(i,-1)],['↓','Bajar',()=>move(i,1)],...(it.type==='clock'?[]:[['✎','Editar',()=>it.type==='image'?openImageEdit(i):it.type==='lowerthird'?openLowerThirdEdit(i):openEdit(i)]]),['×','Eliminar',()=>removeItem(i)]].forEach(([t,label,fn])=>{let x=document.createElement('button');x.className='icon-btn'+(t==='×'?' danger':'');x.textContent=t;x.title=label;x.onclick=fn;actions.append(x)});
  el.append(toggle,info,actions);list.append(el);
 });
 $('fadeIn').value=data.fadeIn;$('fadeOut').value=data.fadeOut;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';
 $('outputUrl').value=new URL('overlay.html',location.href).href;
 $('activeCount').textContent=data.items.filter(x=>x.enabled).length+' activos';
 renderEditor();
}
function move(i,d){let j=i+d;if(j<0||j>=data.items.length)return;[data.items[i],data.items[j]]=[data.items[j],data.items[i]];save()}
function removeItem(i){if(confirm('¿Eliminar \"'+data.items[i].name+'\"?')){const removed=data.items[i];data.items.splice(i,1);if(selectedId===removed.id)selectedId=null;save()}}
function openEdit(i=null){editing=i;$('dialogTitle').textContent=i===null?'Agregar overlay':'Editar overlay';$('nameInput').value=i===null?'':data.items[i].name;$('urlInput').value=i===null?'':data.items[i].url;$('editDialog').showModal()}
$('addBtn').onclick=()=>openEdit();
let editingImageId=null;
function openImageEdit(i=null){editingImageId=i===null?null:data.items[i].id;const item=i===null?null:data.items[i];$('imageDialogTitle').textContent=item?'Editar imagen':'Agregar imagen';$('imageName').value=item?.name||'';$('imageUrl').value=item?.url||'';$('imageDialog').showModal();}
$('addImageBtn').onclick=()=>openImageEdit();
const lowerThirdDefaults={
 informativo:{primaryBg:'#17243b',secondaryBg:'#e23d45',accentColor:'#e23d45',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Montserrat',align:'left',titleSize:42,subtitleSize:22,radius:0,logoWidth:18,layout:'classic',animation:'slide-left',backgroundAnimation:'none',backgroundSpeed:'normal'},
 elegante:{primaryBg:'#171717',secondaryBg:'#c6a15b',accentColor:'#c6a15b',primaryText:'#ffffff',secondaryText:'#171717',fontFamily:'Poppins',align:'left',titleSize:40,subtitleSize:20,radius:8,logoWidth:18,layout:'split',animation:'fade'},
 streaming:{primaryBg:'#17112b',secondaryBg:'#7c3aed',accentColor:'#22d3ee',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Oswald',align:'left',titleSize:44,subtitleSize:21,radius:12,logoWidth:18,layout:'glass',animation:'zoom'},
 minimalista:{primaryBg:'#f3f4f6',secondaryBg:'#ffffff',accentColor:'#111827',primaryText:'#111827',secondaryText:'#374151',fontFamily:'Roboto',align:'left',titleSize:38,subtitleSize:18,radius:0,logoWidth:16,layout:'classic',animation:'reveal'},
 noticiero:{primaryBg:'#101d35',secondaryBg:'#d71920',accentColor:'#f4c542',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Oswald',align:'left',titleSize:46,subtitleSize:21,radius:0,logoWidth:16,layout:'ticker',animation:'slide-left'},
 breaking:{primaryBg:'#a90f1a',secondaryBg:'#171717',accentColor:'#ffd43b',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Bebas Neue',align:'left',titleSize:50,subtitleSize:20,radius:0,logoWidth:14,layout:'ticker',animation:'reveal'},
 entrevista:{primaryBg:'#17202b',secondaryBg:'#d6a84f',accentColor:'#d6a84f',primaryText:'#ffffff',secondaryText:'#151515',fontFamily:'Poppins',align:'left',titleSize:40,subtitleSize:19,radius:10,logoWidth:20,layout:'split',animation:'slide-up'},
 deportivo:{primaryBg:'#092b43',secondaryBg:'#00a6a6',accentColor:'#ffcf33',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Bebas Neue',align:'left',titleSize:48,subtitleSize:22,radius:2,logoWidth:15,layout:'stacked',animation:'zoom'},
 corporativo:{primaryBg:'#102b46',secondaryBg:'#e8eef4',accentColor:'#37a7c7',primaryText:'#ffffff',secondaryText:'#17324d',fontFamily:'Montserrat',align:'left',titleSize:38,subtitleSize:18,radius:6,logoWidth:18,layout:'split',animation:'fade'},
 glass:{primaryBg:'#17243bcc',secondaryBg:'#ffffff20',accentColor:'#50d9e8',primaryText:'#ffffff',secondaryText:'#ffffff',fontFamily:'Space Grotesk',align:'left',titleSize:42,subtitleSize:20,radius:16,logoWidth:18,layout:'glass',animation:'zoom'},
 ticker:{primaryBg:'#101820',secondaryBg:'#e7b62c',accentColor:'#e7b62c',primaryText:'#ffffff',secondaryText:'#111820',fontFamily:'Roboto',align:'left',titleSize:38,subtitleSize:19,radius:0,logoWidth:14,layout:'ticker',animation:'slide-left'}
};
const lowerThirdFields={layout:'lowerThirdLayout',animation:'lowerThirdAnimation',backgroundAnimation:'lowerThirdBackgroundAnimation',backgroundSpeed:'lowerThirdBackgroundSpeed',fontFamily:'lowerThirdFont',align:'lowerThirdAlign',primaryBg:'lowerThirdPrimaryBg',secondaryBg:'lowerThirdSecondaryBg',accentColor:'lowerThirdAccent',primaryText:'lowerThirdPrimaryText',secondaryText:'lowerThirdSecondaryText',titleSize:'lowerThirdTitleSize',subtitleSize:'lowerThirdSubtitleSize',radius:'lowerThirdRadius',logoWidth:'lowerThirdLogoWidth'};
let editingLowerThirdId=null;
function lowerThirdStyleFromForm(){const v={};Object.entries(lowerThirdFields).forEach(([key,id])=>{const el=$(id);v[key]=['titleSize','subtitleSize','radius','logoWidth'].includes(key)?Number(el.value):el.value});return v}
function setLowerThirdForm(item={}){const style={...lowerThirdDefaults.informativo,...item};Object.entries(lowerThirdFields).forEach(([key,id])=>{if(style[key]!==undefined)$(id).value=style[key]});$('lowerThirdPreset').value=item.preset||'informativo'}
function applyLowerThirdPreset(name){const p=lowerThirdDefaults[name]||data.lowerThirdPresets?.[name];if(!p)return;setLowerThirdForm({...p,preset:name})}
function openLowerThirdEdit(i=null){editingLowerThirdId=i===null?null:data.items[i].id;const item=i===null?null:data.items[i];$('lowerThirdDialogTitle').textContent=item?'Editar Lower Third':'Agregar Lower Third';$('lowerThirdName').value=item?.name||'';$('lowerThirdSubtitle').value=item?.subtitle||'';$('lowerThirdLogo').value=item?.logoUrl||'';const presetSelect=$('lowerThirdPreset');presetSelect.querySelectorAll('option[data-custom]').forEach(o=>o.remove());Object.keys(data.lowerThirdPresets||{}).forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent='Personalizado: '+name;o.dataset.custom='1';presetSelect.append(o)});setLowerThirdForm(item||{});$('lowerThirdDialog').showModal();renderLowerThirdLivePreview()}
$('addLowerThirdBtn').onclick=()=>openLowerThirdEdit();
$('lowerThirdPreset').onchange=e=>{applyLowerThirdPreset(e.target.value);renderLowerThirdLivePreview()};
$('lowerThirdForm').addEventListener('input',renderLowerThirdLivePreview);
$('lowerThirdForm').addEventListener('change',renderLowerThirdLivePreview);
$('lowerThirdReplayPreview').onclick=()=>{renderLowerThirdLivePreview();const graphic=$('lowerThirdLivePreview').firstElementChild;if(graphic){graphic.style.animation='none';void graphic.offsetWidth;graphic.style.animation=''}};
function renderLowerThirdLivePreview(){const target=$('lowerThirdLivePreview');if(!target)return;target.replaceChildren();const item={name:$('lowerThirdName').value||'Nombre de ejemplo',subtitle:$('lowerThirdSubtitle').value||'Cargo o descripción',logoUrl:$('lowerThirdLogo').value.trim(),...lowerThirdStyleFromForm()};const graphic=document.createElement('div');graphic.className='lowerthird-graphic lt-layout-'+(item.layout||'classic')+' lt-anim-'+(item.animation||'slide-left');applyLowerThirdStyle(graphic,item);if(item.logoUrl&&safeUrl(item.logoUrl)){const logo=document.createElement('img');logo.src=item.logoUrl;logo.alt='';graphic.append(logo)}const copy=document.createElement('div');copy.className='lowerthird-copy';const main=document.createElement('strong');main.textContent=item.name;const sub=document.createElement('span');sub.textContent=item.subtitle;copy.append(main,sub);graphic.append(copy);target.append(graphic)}
$('saveLowerThirdPreset').onclick=()=>{const name=prompt('Nombre para guardar este diseño:');if(!name||!name.trim())return;data.lowerThirdPresets=data.lowerThirdPresets||{};data.lowerThirdPresets[name.trim()]={...lowerThirdStyleFromForm(),preset:name.trim()};const o=document.createElement('option');o.value=name.trim();o.textContent='Personalizado: '+name.trim();o.dataset.custom='1';$('lowerThirdPreset').append(o);$('lowerThirdPreset').value=name.trim();save();toast('Diseño guardado')};
$('lowerThirdForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('lowerThirdName').value.trim(),subtitle=$('lowerThirdSubtitle').value.trim(),logoUrl=$('lowerThirdLogo').value.trim();if(!name||(logoUrl&&!safeUrl(logoUrl))){toast('Ingresa un nombre y una URL de logo válida.');return}const style=lowerThirdStyleFromForm(),preset=$('lowerThirdPreset').value;let item=editingLowerThirdId?data.items.find(x=>x.id===editingLowerThirdId):null;if(item){Object.assign(item,{name,subtitle,logoUrl,type:'lowerthird',...style,preset})}else{item={id:crypto.randomUUID?.()||String(Date.now()),name,subtitle,logoUrl,type:'lowerthird',...style,preset,enabled:false,x:0,y:75,w:48,h:16};data.items.push(item)}selectedId=item.id;$('lowerThirdDialog').close();save();toast('Lower Third guardado')});
$('imageForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('imageName').value.trim(),url=$('imageUrl').value.trim();let item=editingImageId?data.items.find(x=>x.id===editingImageId):null;if(!name||!safeUrl(url)){toast('Ingresa un nombre y una URL http(s) válida.');return}if(item){Object.assign(item,{name,type:'image',url});delete item.storagePath}else{data.items.push({id:crypto.randomUUID?.()||String(Date.now()),name,type:'image',url,enabled:false,x:0,y:0,w:30,h:30})}selectedId=item?.id||data.items[data.items.length-1].id;$('imageDialog').close();save();toast('Imagen guardada')});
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
function applyLowerThirdStyle(el,item){const s={...lowerThirdDefaults.informativo,...item};el.classList.add('lt-layout-'+(s.layout||'classic'));el.style.setProperty('--lt-primary-bg',s.primaryBg);el.style.setProperty('--lt-secondary-bg',s.secondaryBg);el.style.setProperty('--lt-accent',s.accentColor);el.style.setProperty('--lt-primary-text',s.primaryText);el.style.setProperty('--lt-secondary-text',s.secondaryText);el.style.setProperty('--lt-font',"'"+String(s.fontFamily||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");el.style.setProperty('--lt-title-size',(Number(s.titleSize)||42)+'px');el.style.setProperty('--lt-subtitle-size',(Number(s.subtitleSize)||22)+'px');el.style.setProperty('--lt-radius',(Number(s.radius)||0)+'px');el.style.setProperty('--lt-logo-width',(Number(s.logoWidth)||18)+'%');el.style.setProperty('--lt-align',s.align||'left');el.style.setProperty('--lt-bg-speed',({slow:'18s',normal:'10s',fast:'5s'})[s.backgroundSpeed]||'10s');el.classList.remove('lt-bg-none','lt-bg-shine','lt-bg-lines','lt-bg-gradient','lt-bg-particles');el.classList.add('lt-bg-'+(s.backgroundAnimation||'none'))}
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
 if(it.type==='image'){frame.classList.add('editor-frame-image');const image=document.createElement('img');image.src=it.url;image.alt=it.name||'Imagen';image.draggable=false;frame.append(image)}else if(it.type==='lowerthird'){frame.classList.add('editor-frame-lowerthird');const graphic=document.createElement('div');graphic.className='lowerthird-graphic';applyLowerThirdStyle(graphic,it);if(it.logoUrl){const logo=document.createElement('img');logo.src=it.logoUrl;logo.alt='';graphic.append(logo)}const copy=document.createElement('div');copy.className='lowerthird-copy';const main=document.createElement('strong');main.textContent=it.name;const sub=document.createElement('span');sub.textContent=it.subtitle||'';copy.append(main,sub);graphic.append(copy);frame.append(graphic)}else if(it.type==='clock'){const clock=document.createElement('div');clock.className='editor-clock-preview';const clockText=document.createElement('span');clock.append(clockText);frame.append(clock);const update=()=>{const value=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());clockText.textContent=value;const width=clock.clientWidth,height=clock.clientHeight,measure=document.createElement('canvas').getContext('2d');measure.font='700 72px Arial';const textWidth=measure.measureText(value).width;clockText.style.fontSize=Math.max(1,Math.min(72,height*.72,width*72/textWidth))+'px'};update();const clockObserver=new ResizeObserver(update);clockObserver.observe(clock);editorClockTimer=setInterval(update,250)}else{const preview=document.createElement('iframe');preview.src=it.url;preview.title=it.name;preview.tabIndex=-1;preview.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');frame.append(preview)}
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
