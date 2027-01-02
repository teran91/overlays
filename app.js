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
 renderSchedules();
 renderScenes();
 renderStudioElements();
 renderPreviewProgram();
 renderRundown();
 const list=$('overlayList');list.innerHTML='';
 if(!data.items.length){list.innerHTML='<div class="empty-state">Todavía no tienes overlays.<br>Selecciona <b>Agregar URL</b> para incorporar tu primera fuente.</div>'}
 const scheduledIds=new Set((data.scheduleGroups||[]).flatMap(g=>g.itemIds||[]));
  const visibleItems=data.items.map((it,i)=>({it,i})).filter(({it})=>it.type!=='lowerthird'||!scheduledIds.has(it.id));
  if(!visibleItems.length){list.innerHTML='<div class="empty-state">No hay overlays manuales disponibles. Los Lower Thirds programados se administran desde Programación de Lower Thirds.</div>'}
  visibleItems.forEach(({it,i})=>{
  const el=document.createElement('article');el.className='overlay-card';
  const toggle=document.createElement('button');toggle.className='toggle '+(it.enabled?'on':'');toggle.setAttribute('aria-label',it.enabled?'Desactivar '+it.name:'Activar '+it.name);toggle.onclick=()=>{it.enabled=!it.enabled;save()};
  const info=document.createElement('div');info.className='card-info';const b=document.createElement('b');b.textContent=it.name;const sm=document.createElement('small');sm.textContent=it.type==='clock'?'Reloj local · HH:MM:SS':it.type==='image'?'Imagen externa · '+it.url:it.type==='banner'?'Publicidad banner · '+(it.mode==='full-image'?'Imagen completa':'Diseño personalizado'):it.type==='tvgraphic'?'Gráfico televisivo · '+(it.kind||''):it.type==='lowerthird'?'Lower Third · '+(it.subtitle||'Sin descripción'):it.url;info.append(b,sm);
  const actions=document.createElement('div');actions.className='card-actions';
  [['↑','Subir',()=>move(i,-1)],['↓','Bajar',()=>move(i,1)],...(it.type==='clock'?[]:[['✎','Editar',()=>it.type==='image'?openImageEdit(i):it.type==='banner'?openBannerEdit(it.id):it.type==='tvgraphic'?openTvGraphicEdit(it.id):it.type==='lowerthird'?openLowerThirdEdit(i):openEdit(i)]]),...(it.type==='lowerthird'?[['⧉','Clonar',()=>cloneLowerThird(it.id)]]:[]),['×','Eliminar',()=>removeItem(i)]].forEach(([t,label,fn])=>{let x=document.createElement('button');x.className='icon-btn'+(t==='×'?' danger':'');x.textContent=t;x.title=label;x.onclick=fn;actions.append(x)});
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
let editingImageId=null,editingBannerId=null;
function openImageEdit(i=null){editingImageId=i===null?null:data.items[i].id;const item=i===null?null:data.items[i];$('imageDialogTitle').textContent=item?'Editar imagen':'Agregar imagen';$('imageName').value=item?.name||'';$('imageUrl').value=item?.url||'';$('imageDialog').showModal();}
$('addImageBtn').onclick=()=>openImageEdit();

function bannerFormValues(){return {name:$('bannerName').value.trim(),mode:$('bannerMode').value,imageUrl:$('bannerImage').value.trim(),title:$('bannerTitle').value.trim(),subtitle:$('bannerSubtitle').value.trim(),cta:$('bannerCta').value.trim(),font:$('bannerFont').value,bg:$('bannerBg').value,accent:$('bannerAccent').value,textColor:$('bannerTextColor').value,style:$('bannerStyle').value}}
function updateBannerPreview(){const v=bannerFormValues(),p=$('bannerPreview');p.className='banner-preview banner-mode-'+v.mode+' banner-style-'+v.style;p.replaceChildren();if(v.mode==='full-image'){if(v.imageUrl&&safeUrl(v.imageUrl)){const im=document.createElement('img');im.src=v.imageUrl;im.alt='Publicidad';p.append(im)}else p.textContent='Agrega la URL de la imagen publicitaria'}else{p.style.setProperty('--banner-bg',v.bg);p.style.setProperty('--banner-accent',v.accent);p.style.setProperty('--banner-text',v.textColor);p.style.setProperty('--banner-font',"'"+v.font.replace(/[^a-zA-Z0-9 ]/g,'')+"'");if(v.imageUrl&&safeUrl(v.imageUrl)){const im=document.createElement('img');im.src=v.imageUrl;im.alt='';p.append(im)}const copy=document.createElement('div');copy.className='banner-preview-copy';const title=document.createElement('strong');title.textContent=v.title||'TÍTULO DE TU PUBLICIDAD';const sub=document.createElement('span');sub.textContent=v.subtitle||'Descripción o promoción';copy.append(title,sub);if(v.cta){const b=document.createElement('b');b.textContent=v.cta;copy.append(b)}p.append(copy)}}
function openBannerEdit(id=null){editingBannerId=id;const item=id?data.items.find(x=>x.id===id&&x.type==='banner'):null;$('bannerDialogTitle').textContent=item?'Editar publicidad':'Crear banner publicitario';const v={mode:'designed',font:'Montserrat',bg:'#17243b',accent:'#e23d45',textColor:'#ffffff',style:'modern',...item};$('bannerName').value=item?.name||'';$('bannerMode').value=v.mode;$('bannerImage').value=v.imageUrl||'';$('bannerTitle').value=v.title||'';$('bannerSubtitle').value=v.subtitle||'';$('bannerCta').value=v.cta||'';$('bannerFont').value=v.font;$('bannerBg').value=v.bg;$('bannerAccent').value=v.accent;$('bannerTextColor').value=v.textColor;$('bannerStyle').value=v.style;updateBannerPreview();$('bannerDialog').showModal()}
$('addBannerBtn').onclick=()=>openBannerEdit();$('bannerForm').addEventListener('input',updateBannerPreview);$('bannerForm').addEventListener('change',updateBannerPreview);
$('bannerForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const v=bannerFormValues();if(!v.name){toast('Ingresa un nombre para la publicidad.');return}if(v.imageUrl&&!safeUrl(v.imageUrl)){toast('La URL de la imagen debe comenzar con http:// o https://.');return}if(v.mode==='full-image'&&!v.imageUrl){toast('Agrega la imagen publicitaria completa.');return}if(v.mode==='designed'&&!v.title&&!v.subtitle&&!v.imageUrl){toast('Agrega una imagen o al menos un texto al banner.');return}let item=editingBannerId?data.items.find(x=>x.id===editingBannerId):null;if(item)Object.assign(item,{...v,type:'banner'});else{item={id:crypto.randomUUID?.()||String(Date.now()),...v,type:'banner',enabled:false,x:0,y:78,w:42,h:18};data.items.push(item)}selectedId=item.id;$('bannerDialog').close();save();toast('Publicidad guardada')});


let editingTvGraphicId=null;
function tvGraphicValues(){return {name:$('tvGraphicName').value.trim(),design:$('tvGraphicDesign').value,kind:$('tvGraphicKind').value,title:$('tvGraphicTitle').value.trim(),subtitle:$('tvGraphicSubtitle').value.trim(),extra:$('tvGraphicExtra').value.trim(),imageUrl:$('tvGraphicImage').value.trim(),font:$('tvGraphicFont').value,bg:$('tvGraphicBg').value,accent:$('tvGraphicAccent').value,textColor:$('tvGraphicText').value,animIn:$('tvGraphicIn').value,animOut:$('tvGraphicOut').value,animInMs:Math.max(100,Math.min(5000,Number($('tvGraphicInMs').value)||650)),animOutMs:Math.max(100,Math.min(5000,Number($('tvGraphicOutMs').value)||450))}}
function buildTvGraphic(el,v,preview=false){el.replaceChildren();el.className='tv-graphic tv-kind-'+v.kind+' tv-design-'+(v.design||'breaking')+(preview?' tv-preview':'');el.style.setProperty('--tv-bg',v.bg||'#17243b');el.style.setProperty('--tv-accent',v.accent||'#e23d45');el.style.setProperty('--tv-text',v.textColor||'#fff');el.style.setProperty('--tv-font',(v.font||'Montserrat')+', sans-serif');if(v.imageUrl&&safeUrl(v.imageUrl)){const im=document.createElement('img');im.src=v.imageUrl;im.alt='';el.append(im)}const copy=document.createElement('div');copy.className='tv-copy';const tag=document.createElement('b');tag.className='tv-tag';tag.textContent=({breaking:'ÚLTIMA HORA',live:'EN VIVO',identity:'IDENTIFICACIÓN',ticker:'INFORMACIÓN',remote:'EN DIRECTO',social:'SÍGUENOS',sports:'MARCADOR',special:'COBERTURA ESPECIAL'})[v.kind]||'EN VIVO';copy.append(tag);const title=document.createElement('strong');title.textContent=v.title||'TÍTULO PRINCIPAL';copy.append(title);if(v.subtitle){const sub=document.createElement('span');sub.textContent=v.subtitle;copy.append(sub)}if(v.extra){const extra=document.createElement('em');extra.textContent=v.extra;copy.append(extra)}el.append(copy);if(v.kind==='live'){const dot=document.createElement('i');dot.className='tv-live-dot';el.append(dot)}}
function updateTvGraphicPreview(){buildTvGraphic($('tvGraphicPreview'),tvGraphicValues(),true)}
function openTvGraphicEdit(id=null){editingTvGraphicId=id;const item=id?data.items.find(x=>x.id===id&&x.type==='tvgraphic'):null;const v={kind:'breaking',design:'breaking',font:'Montserrat',bg:'#17243b',accent:'#e23d45',textColor:'#ffffff',animIn:'left',animOut:'left',animInMs:650,animOutMs:450,...item};$('tvGraphicDialogTitle').textContent=item?'Editar gráfico televisivo':'Crear gráfico televisivo';$('tvGraphicName').value=item?.name||'';$('tvGraphicDesign').value=v.design||'breaking';$('tvGraphicKind').value=v.kind;$('tvGraphicTitle').value=v.title||'';$('tvGraphicSubtitle').value=v.subtitle||'';$('tvGraphicExtra').value=v.extra||'';$('tvGraphicImage').value=v.imageUrl||'';$('tvGraphicFont').value=v.font;$('tvGraphicBg').value=v.bg;$('tvGraphicAccent').value=v.accent;$('tvGraphicText').value=v.textColor;$('tvGraphicIn').value=v.animIn;$('tvGraphicOut').value=v.animOut;$('tvGraphicInMs').value=v.animInMs;$('tvGraphicOutMs').value=v.animOutMs;updateTvGraphicPreview();$('tvGraphicDialog').showModal()}
$('addTvGraphicBtn').onclick=()=>openTvGraphicEdit();$('tvGraphicForm').addEventListener('input',updateTvGraphicPreview);$('tvGraphicForm').addEventListener('change',updateTvGraphicPreview);
$('tvGraphicForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const v=tvGraphicValues();if(!v.name||(!v.title&&!v.subtitle&&!v.extra)){toast('Completa el nombre y al menos un texto.');return}if(v.imageUrl&&!safeUrl(v.imageUrl)){toast('La URL de imagen debe comenzar con http:// o https://.');return}let item=editingTvGraphicId?data.items.find(x=>x.id===editingTvGraphicId):null;if(item)Object.assign(item,v,{type:'tvgraphic'});else{item={id:crypto.randomUUID?.()||String(Date.now()),...v,type:'tvgraphic',enabled:false,x:0,y:78,w:52,h:17};data.items.push(item)}selectedId=item.id;$('tvGraphicDialog').close();save();toast('Gráfico televisivo guardado')});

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
const lowerThirdFields={layout:'lowerThirdLayout',animation:'lowerThirdAnimation',backgroundAnimation:'lowerThirdBackgroundAnimation',backgroundSpeed:'lowerThirdBackgroundSpeed',fontFamily:'lowerThirdFont',titleFont:'lowerThirdTitleFont',subtitleFont:'lowerThirdSubtitleFont',extraFont:'lowerThirdExtraFont',textEffect:'lowerThirdTextEffect',textShadowColor:'lowerThirdTextShadowColor',textShadowBlur:'lowerThirdTextShadowBlur',text3DDepth:'lowerThirdText3DDepth',extraSize:'lowerThirdExtraSize',extraColor:'lowerThirdExtraColor',align:'lowerThirdAlign',primaryBg:'lowerThirdPrimaryBg',secondaryBg:'lowerThirdSecondaryBg',accentColor:'lowerThirdAccent',primaryText:'lowerThirdPrimaryText',secondaryText:'lowerThirdSecondaryText',titleSize:'lowerThirdTitleSize',subtitleSize:'lowerThirdSubtitleSize',radius:'lowerThirdRadius',logoWidth:'lowerThirdLogoWidth'};
let editingLowerThirdId=null;
function lowerThirdStyleFromForm(){const v={};Object.entries(lowerThirdFields).forEach(([key,id])=>{const el=$(id);v[key]=['titleSize','subtitleSize','radius','logoWidth','textShadowBlur','text3DDepth','extraSize'].includes(key)?Number(el.value):el.value});return v}
function setLowerThirdForm(item={}){const style={...lowerThirdDefaults.informativo,...item};Object.entries(lowerThirdFields).forEach(([key,id])=>{if(style[key]!==undefined)$(id).value=style[key]});$('lowerThirdPreset').value=item.preset||'informativo'}
function applyLowerThirdPreset(name){const p=lowerThirdDefaults[name]||data.lowerThirdPresets?.[name];if(!p)return;setLowerThirdForm({...p,preset:name})}
function openLowerThirdEdit(i=null){editingLowerThirdId=i===null?null:data.items[i].id;const item=i===null?null:data.items[i];$('lowerThirdDialogTitle').textContent=item?'Editar Lower Third':'Agregar Lower Third';$('lowerThirdName').value=item?.name||'';$('lowerThirdSubtitle').value=item?.subtitle||'';$('lowerThirdExtraText').value=item?.extraText||'';$('lowerThirdLogo').value=item?.logoUrl||'';const presetSelect=$('lowerThirdPreset');presetSelect.querySelectorAll('option[data-custom]').forEach(o=>o.remove());Object.keys(data.lowerThirdPresets||{}).forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent='Personalizado: '+name;o.dataset.custom='1';presetSelect.append(o)});setLowerThirdForm(item||{});$('lowerThirdDialog').showModal();renderLowerThirdLivePreview()}
let editingScheduleId=null;
function renderSchedules(){const root=$('scheduleList');if(!root)return;root.replaceChildren();const groups=data.scheduleGroups||[];if(!groups.length){root.innerHTML='<p class="hint">Todavía no hay programaciones creadas.</p>';return}groups.forEach(g=>{const row=document.createElement('article');row.className='schedule-row';const info=document.createElement('div');const title=document.createElement('b');title.textContent=g.name;const detail=document.createElement('small');detail.textContent=g.start+' – '+g.end+' · '+(g.itemIds||[]).length+' Lower Third(s)';info.append(title,detail);const actions=document.createElement('div');actions.className='card-actions';const edit=document.createElement('button');edit.className='icon-btn';edit.textContent='✎';edit.title='Editar programación';edit.onclick=()=>openScheduleEdit(g.id);const del=document.createElement('button');del.className='icon-btn danger';del.textContent='×';del.title='Eliminar programación';del.onclick=()=>{if(confirm('¿Eliminar esta programación?')){data.scheduleGroups=data.scheduleGroups.filter(x=>x.id!==g.id);save()}};actions.append(edit,del);row.append(info,actions);root.append(row);const members=document.createElement('div');members.className='schedule-members';(g.itemIds||[]).forEach(id=>{const item=data.items.find(x=>x.id===id&&x.type==='lowerthird');if(!item)return;const member=document.createElement('div');member.className='schedule-member';const name=document.createElement('span');name.textContent=item.name;const clone=document.createElement('button');clone.className='icon-btn';clone.textContent='⧉';clone.title='Clonar Lower Third';clone.onclick=()=>cloneLowerThird(item.id,g.id);member.append(name,clone);members.append(member)});if(members.childElementCount)root.append(members)})}
function cloneLowerThird(sourceId,targetGroupId=null){const source=data.items.find(x=>x.id===sourceId&&x.type==='lowerthird');if(!source)return;const copy=JSON.parse(JSON.stringify(source));copy.id=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2,8);copy.name=(source.name||'Lower Third')+' (copia)';copy.enabled=false;data.items.push(copy);if(targetGroupId){const group=data.scheduleGroups?.find(g=>g.id===targetGroupId);if(group){group.itemIds=group.itemIds||[];group.itemIds.push(copy.id)}}selectedId=copy.id;save();toast(targetGroupId?'Lower Third clonado dentro del grupo':'Lower Third clonado')}
function openScheduleEdit(id=null){editingScheduleId=id;const group=(data.scheduleGroups||[]).find(x=>x.id===id);$('scheduleDialogTitle').textContent=group?'Editar programación':'Crear programación';$('scheduleName').value=group?.name||'';$('scheduleStart').value=group?.start||'08:00';$('scheduleEnd').value=group?.end||'10:00';const root=$('scheduleItems');root.replaceChildren();const items=data.items.filter(x=>x.type==='lowerthird');if(!items.length){root.textContent='Primero crea al menos un Lower Third.'}else items.forEach(item=>{const label=document.createElement('label');label.className='schedule-check';const cb=document.createElement('input');cb.type='checkbox';cb.value=item.id;cb.checked=!!group?.itemIds?.includes(item.id);const span=document.createElement('span');span.textContent=item.name;label.append(cb,span);root.append(label)});$('scheduleDialog').showModal()}
$('addScheduleBtn').onclick=()=>openScheduleEdit();
$('scheduleForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('scheduleName').value.trim(),start=$('scheduleStart').value,end=$('scheduleEnd').value,itemIds=[...$('scheduleItems').querySelectorAll('input:checked')].map(x=>x.value);if(!name||!start||!end||start===end||!itemIds.length){toast('Completa el nombre, horario y selecciona al menos un Lower Third.');return}data.scheduleGroups=data.scheduleGroups||[];const group=data.scheduleGroups.find(x=>x.id===editingScheduleId);if(group)Object.assign(group,{name,start,end,itemIds});else data.scheduleGroups.push({id:crypto.randomUUID?.()||String(Date.now()),name,start,end,itemIds,enabled:true});$('scheduleDialog').close();save();toast('Programación guardada')});
$('addLowerThirdBtn').onclick=()=>openLowerThirdEdit();
$('lowerThirdPreset').onchange=e=>{applyLowerThirdPreset(e.target.value);renderLowerThirdLivePreview()};
$('lowerThirdForm').addEventListener('input',renderLowerThirdLivePreview);
$('lowerThirdForm').addEventListener('change',renderLowerThirdLivePreview);
$('lowerThirdReplayPreview').onclick=()=>{renderLowerThirdLivePreview();const graphic=$('lowerThirdLivePreview').firstElementChild;if(graphic){graphic.style.animation='none';void graphic.offsetWidth;graphic.style.animation=''}};
function renderLowerThirdLivePreview(){const target=$('lowerThirdLivePreview');if(!target)return;target.replaceChildren();const item={name:$('lowerThirdName').value||'Nombre de ejemplo',subtitle:$('lowerThirdSubtitle').value||'Cargo o descripción',extraText:$('lowerThirdExtraText').value.trim(),logoUrl:$('lowerThirdLogo').value.trim(),...lowerThirdStyleFromForm()};const graphic=document.createElement('div');graphic.className='lowerthird-graphic lt-layout-'+(item.layout||'classic')+' lt-anim-'+(item.animation||'slide-left');applyLowerThirdStyle(graphic,item);if(item.logoUrl&&safeUrl(item.logoUrl)){const logo=document.createElement('img');logo.src=item.logoUrl;logo.alt='';graphic.append(logo)}const copy=document.createElement('div');copy.className='lowerthird-copy';const main=document.createElement('strong');main.textContent=item.name;const sub=document.createElement('span');sub.textContent=item.subtitle;copy.append(main,sub);if(item.extraText){const extra=document.createElement('em');extra.className='lowerthird-extra';extra.textContent=item.extraText;copy.append(extra)}graphic.append(copy);target.append(graphic)}
$('saveLowerThirdPreset').onclick=()=>{const name=prompt('Nombre para guardar este diseño:');if(!name||!name.trim())return;data.lowerThirdPresets=data.lowerThirdPresets||{};data.lowerThirdPresets[name.trim()]={...lowerThirdStyleFromForm(),preset:name.trim()};const o=document.createElement('option');o.value=name.trim();o.textContent='Personalizado: '+name.trim();o.dataset.custom='1';$('lowerThirdPreset').append(o);$('lowerThirdPreset').value=name.trim();save();toast('Diseño guardado')};
$('lowerThirdForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('lowerThirdName').value.trim(),subtitle=$('lowerThirdSubtitle').value.trim(),extraText=$('lowerThirdExtraText').value.trim(),logoUrl=$('lowerThirdLogo').value.trim();if(!name||(logoUrl&&!safeUrl(logoUrl))){toast('Ingresa un nombre y una URL de logo válida.');return}const style=lowerThirdStyleFromForm(),preset=$('lowerThirdPreset').value;let item=editingLowerThirdId?data.items.find(x=>x.id===editingLowerThirdId):null;if(item){Object.assign(item,{name,subtitle,extraText,logoUrl,type:'lowerthird',...style,preset})}else{item={id:crypto.randomUUID?.()||String(Date.now()),name,subtitle,extraText,logoUrl,type:'lowerthird',...style,preset,enabled:false,x:0,y:75,w:48,h:16};data.items.push(item)}selectedId=item.id;$('lowerThirdDialog').close();save();toast('Lower Third guardado')});
$('imageForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();const name=$('imageName').value.trim(),url=$('imageUrl').value.trim();let item=editingImageId?data.items.find(x=>x.id===editingImageId):null;if(!name||!safeUrl(url)){toast('Ingresa un nombre y una URL http(s) válida.');return}if(item){Object.assign(item,{name,type:'image',url});delete item.storagePath}else{data.items.push({id:crypto.randomUUID?.()||String(Date.now()),name,type:'image',url,enabled:false,x:0,y:0,w:30,h:30})}selectedId=item?.id||data.items[data.items.length-1].id;$('imageDialog').close();save();toast('Imagen guardada')});
$('addClockBtn').onclick=()=>{const id=crypto.randomUUID?.()||String(Date.now());data.items.push({id,name:'Reloj local',type:'clock',enabled:false,x:0,y:0,w:35,h:12,clockAspectRatio:35/12});selectedId=id;save();toast('Reloj agregado')};
$('overlayForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();let name=$('nameInput').value.trim(),url=$('urlInput').value.trim();if(!name||!safeUrl(url)){toast('Ingresa un nombre y una URL http(s) válida.');return}if(editing===null)data.items.push({id:crypto.randomUUID?.()||String(Date.now()),name,url,enabled:false,x:0,y:0,w:100,h:100});else Object.assign(data.items[editing],{name,url});$('editDialog').close();save();toast('Overlay guardado')});
$('fadeIn').oninput=e=>{data.fadeIn=+e.target.value;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data));if(firebaseReady)db.ref('overlays').set(data).catch(console.error)};
$('fadeOut').oninput=e=>{data.fadeOut=+e.target.value;$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data));if(firebaseReady)db.ref('overlays').set(data).catch(console.error)};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('outputUrl').value);toast('URL copiada')}catch{$('outputUrl').select();document.execCommand('copy');toast('URL copiada')}};
window.addEventListener('storage',e=>{if(e.key===KEY){data=load();render()}});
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
render();
function applyLowerThirdStyle(el,item){const s={...lowerThirdDefaults.informativo,...item};el.classList.add('lt-layout-'+(s.layout||'classic'));el.style.setProperty('--lt-primary-bg',s.primaryBg);el.style.setProperty('--lt-secondary-bg',s.secondaryBg);el.style.setProperty('--lt-accent',s.accentColor);el.style.setProperty('--lt-primary-text',s.primaryText);el.style.setProperty('--lt-secondary-text',s.secondaryText);el.style.setProperty('--lt-font',"'"+String(s.fontFamily||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");el.style.setProperty('--lt-title-size',(Number(s.titleSize)||42)+'px');el.style.setProperty('--lt-subtitle-size',(Number(s.subtitleSize)||22)+'px');el.style.setProperty('--lt-radius',(Number(s.radius)||0)+'px');el.style.setProperty('--lt-logo-width',(Number(s.logoWidth)||18)+'%');el.style.setProperty('--lt-align',s.align||'left');el.style.setProperty('--lt-title-font',"'"+String(s.titleFont&&s.titleFont!=='inherit'?s.titleFont:s.fontFamily||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");el.style.setProperty('--lt-subtitle-font',"'"+String(s.subtitleFont&&s.subtitleFont!=='inherit'?s.subtitleFont:s.fontFamily||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");el.style.setProperty('--lt-extra-font',"'"+String(s.extraFont&&s.extraFont!=='inherit'?s.extraFont:s.fontFamily||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");el.style.setProperty('--lt-extra-size',(Number(s.extraSize)||16)+'px');el.style.setProperty('--lt-extra-color',s.extraColor||'#ffffff');el.style.setProperty('--lt-shadow-color',s.textShadowColor||'#000000');el.style.setProperty('--lt-shadow-blur',(Number(s.textShadowBlur)||0)+'px');el.style.setProperty('--lt-3d-depth',(Number(s.text3DDepth)||4)+'px');el.classList.remove('lt-text-none','lt-text-shadow','lt-text-3d','lt-text-outline');el.classList.add('lt-text-'+(s.textEffect||'none'));el.style.setProperty('--lt-bg-speed',({slow:'18s',normal:'10s',fast:'5s'})[s.backgroundSpeed]||'10s');el.classList.remove('lt-bg-none','lt-bg-shine','lt-bg-lines','lt-bg-gradient','lt-bg-particles');el.classList.add('lt-bg-'+(s.backgroundAnimation||'none'))}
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
 if(it.type==='tvgraphic'){frame.classList.add('editor-frame-tvgraphic');const preview=document.createElement('div');buildTvGraphic(preview,it,true);frame.append(preview)}else if(it.type==='banner'){frame.classList.add('editor-frame-banner');const preview=document.createElement('div');preview.className='banner-output banner-mode-'+(it.mode||'designed')+' banner-style-'+(it.style||'modern');preview.style.setProperty('--banner-bg',it.bg||'#17243b');preview.style.setProperty('--banner-accent',it.accent||'#e23d45');preview.style.setProperty('--banner-text',it.textColor||'#ffffff');preview.style.setProperty('--banner-font',"'"+String(it.font||'Montserrat').replace(/[^a-zA-Z0-9 ]/g,'')+"'");if(it.mode==='full-image'){const im=document.createElement('img');im.src=it.imageUrl;im.alt='';preview.append(im)}else{if(it.imageUrl){const im=document.createElement('img');im.src=it.imageUrl;im.alt='';preview.append(im)}const copy=document.createElement('div');copy.className='banner-output-copy';const title=document.createElement('strong');title.textContent=it.title||'';const sub=document.createElement('span');sub.textContent=it.subtitle||'';copy.append(title,sub);if(it.cta){const b=document.createElement('b');b.textContent=it.cta;copy.append(b)}preview.append(copy)}frame.append(preview)}else if(it.type==='image'){frame.classList.add('editor-frame-image');const image=document.createElement('img');image.src=it.url;image.alt=it.name||'Imagen';image.draggable=false;frame.append(image)}else if(it.type==='lowerthird'){frame.classList.add('editor-frame-lowerthird');const graphic=document.createElement('div');graphic.className='lowerthird-graphic';applyLowerThirdStyle(graphic,it);if(it.logoUrl){const logo=document.createElement('img');logo.src=it.logoUrl;logo.alt='';graphic.append(logo)}const copy=document.createElement('div');copy.className='lowerthird-copy';const main=document.createElement('strong');main.textContent=it.name;const sub=document.createElement('span');sub.textContent=it.subtitle||'';copy.append(main,sub);if(it.extraText){const extra=document.createElement('em');extra.className='lowerthird-extra';extra.textContent=it.extraText;copy.append(extra)}graphic.append(copy);frame.append(graphic)}else if(it.type==='clock'){const clock=document.createElement('div');clock.className='editor-clock-preview';const clockText=document.createElement('span');clock.append(clockText);frame.append(clock);const update=()=>{const value=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());clockText.textContent=value;const width=clock.clientWidth,height=clock.clientHeight,measure=document.createElement('canvas').getContext('2d');measure.font='700 72px Arial';const textWidth=measure.measureText(value).width;clockText.style.fontSize=Math.max(1,Math.min(72,height*.72,width*72/textWidth))+'px'};update();const clockObserver=new ResizeObserver(update);clockObserver.observe(clock);editorClockTimer=setInterval(update,250)}else{const preview=document.createElement('iframe');preview.src=it.url;preview.title=it.name;preview.tabIndex=-1;preview.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');frame.append(preview)}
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


// Escenas: guardan conjuntos de fuentes activas sin alterar sus diseños ni geometrías.
function renderScenes(){
 const root=$('sceneList');if(!root)return;root.replaceChildren();
 const scenes=Array.isArray(data.scenes)?data.scenes:[];
 if(!scenes.length){const empty=document.createElement('p');empty.className='hint';empty.textContent='Todavía no tienes escenas guardadas. Activa los gráficos que quieras y guarda tu primera composición.';root.append(empty);return}
 scenes.forEach(scene=>{const card=document.createElement('article');card.className='scene-card';const info=document.createElement('div');info.className='scene-info';const title=document.createElement('strong');title.textContent=scene.name;const detail=document.createElement('small');const names=[...(scene.itemIds||[]).map(id=>data.items.find(item=>item.id===id)?.name),...(scene.elementIds||[]).map(id=>(data.studioElements||[]).find(item=>item.id===id)?.name)].filter(Boolean);detail.textContent=names.length?names.join(' · '):'Escena vacía';info.append(title,detail);const actions=document.createElement('div');actions.className='scene-actions';const apply=document.createElement('button');apply.type='button';apply.className='primary';apply.textContent='Llevar al aire';apply.onclick=()=>applyScene(scene.id);const rename=document.createElement('button');rename.type='button';rename.className='secondary';rename.textContent='Renombrar';rename.onclick=()=>renameScene(scene.id);const remove=document.createElement('button');remove.type='button';remove.className='icon-btn danger';remove.textContent='×';remove.title='Eliminar escena';remove.onclick=()=>deleteScene(scene.id);actions.append(apply,rename,remove);card.append(info,actions);root.append(card)});
}
function saveCurrentScene(){const name=prompt('Nombre para esta escena:');if(!name||!name.trim())return;const scheduled=new Set((data.scheduleGroups||[]).flatMap(g=>g.itemIds||[]));const itemIds=data.items.filter(item=>item.enabled&&!scheduled.has(item.id)).map(item=>item.id);const elementIds=(data.studioElements||[]).filter(item=>item.enabled!==false).map(item=>item.id);if(!itemIds.length&&!elementIds.length&&!confirm('No hay gráficos manuales ni capas activas. ¿Guardar igualmente una escena vacía?'))return;data.scenes=Array.isArray(data.scenes)?data.scenes:[];data.scenes.push({id:crypto.randomUUID?.()||String(Date.now()),name:name.trim().slice(0,60),itemIds,elementIds,updatedAt:Date.now()});save();toast('Escena guardada');}
function applyScene(id){const scene=(data.scenes||[]).find(x=>x.id===id);if(!scene)return;const scheduled=new Set((data.scheduleGroups||[]).flatMap(g=>g.itemIds||[]));const selected=new Set((scene.itemIds||[]));data.items.forEach(item=>{if(!scheduled.has(item.id))item.enabled=selected.has(item.id)});const selectedElements=new Set(scene.elementIds||[]);(data.studioElements||[]).forEach(item=>item.enabled=selectedElements.has(item.id));save();toast('Escena "'+scene.name+'" activada');}
function renameScene(id){const scene=(data.scenes||[]).find(x=>x.id===id);if(!scene)return;const name=prompt('Nuevo nombre de la escena:',scene.name);if(!name||!name.trim())return;scene.name=name.trim().slice(0,60);scene.updatedAt=Date.now();save();}
function deleteScene(id){const scene=(data.scenes||[]).find(x=>x.id===id);if(!scene||!confirm('¿Eliminar la escena "'+scene.name+'"?'))return;data.scenes=data.scenes.filter(x=>x.id!==id);save();}
$('saveSceneBtn')?.addEventListener('click',saveCurrentScene);


// Compositor multicapa independiente: no modifica los módulos gráficos existentes.
let selectedStudioElementId=null;
function renderStudioElements(){const root=$('studioElementList');if(!root)return;root.replaceChildren();const items=Array.isArray(data.studioElements)?data.studioElements:[];if(!items.length){const p=document.createElement('p');p.className='hint';p.textContent='Crea tu primera capa con los botones de arriba.';root.append(p)}items.forEach((item,index)=>{const row=document.createElement('div');row.className='studio-element-row'+(item.id===selectedStudioElementId?' selected':'');const toggle=document.createElement('button');toggle.type='button';toggle.className='toggle '+(item.enabled!==false?'on':'');toggle.title='Mostrar u ocultar capa';toggle.onclick=()=>{item.enabled=item.enabled===false;save()};const pick=document.createElement('button');pick.type='button';pick.className='element-pick';pick.textContent=(index+1)+'. '+item.name+' · '+({studioText:'Texto',studioImage:'Imagen',studioShape:'Forma'}[item.type]||'Capa');pick.onclick=()=>selectStudioElement(item.id);const up=document.createElement('button');up.type='button';up.className='icon-btn';up.textContent='↑';up.title='Subir capa';up.onclick=()=>moveStudioElement(index,1);const down=document.createElement('button');down.type='button';down.className='icon-btn';down.textContent='↓';down.title='Bajar capa';down.onclick=()=>moveStudioElement(index,-1);row.append(toggle,pick,up,down);root.append(row)});}
function createStudioElement(type){data.studioElements=Array.isArray(data.studioElements)?data.studioElements:[];const defaults={studioText:{name:'Nuevo texto',text:'ESCRIBE TU TITULAR',color:'#ffffff',bg:'#17243b',fontSize:42,x:5,y:5,w:45,h:12},studioImage:{name:'Nueva imagen',url:'',color:'#ffffff',bg:'#17243b',fontSize:42,x:5,y:5,w:25,h:25},studioShape:{name:'Nueva forma',text:'',color:'#ffffff',bg:'#e23d45',fontSize:42,x:5,y:5,w:30,h:10}};const item={id:'studio-'+(crypto.randomUUID?.()||String(Date.now())),type,enabled:true,opacity:100,...defaults[type]};data.studioElements.push(item);selectedStudioElementId=item.id;save();selectStudioElement(item.id);toast('Capa creada');}
function selectStudioElement(id){const item=(data.studioElements||[]).find(x=>x.id===id);if(!item)return;selectedStudioElementId=id;const fields={elementName:'name',elementText:'text',elementUrl:'url',elementColor:'color',elementBg:'bg',elementFontSize:'fontSize',elementOpacity:'opacity',elementX:'x',elementY:'y',elementW:'w',elementH:'h'};Object.entries(fields).forEach(([field,key])=>{const el=$(field);if(el)el.value=item[key]??({color:'#ffffff',bg:'#17243b',fontSize:42,opacity:100,x:0,y:0,w:30,h:10}[key]??'')});$('elementText').disabled=item.type!=='studioText'&&item.type!=='studioShape';$('elementUrl').disabled=item.type!=='studioImage';$('elementFontSize').disabled=item.type!=='studioText';renderStudioElements();}
function saveStudioElement(){const item=(data.studioElements||[]).find(x=>x.id===selectedStudioElementId);if(!item){toast('Selecciona una capa');return}const name=$('elementName').value.trim();if(!name){toast('Escribe un nombre para la capa');return}const url=$('elementUrl').value.trim();if(item.type==='studioImage'&&!safeUrl(url)){toast('Ingresa una URL de imagen válida');return}Object.assign(item,{name,text:$('elementText').value,url,color:$('elementColor').value,bg:$('elementBg').value,fontSize:Math.max(8,Math.min(160,Number($('elementFontSize').value)||42)),opacity:Math.max(0,Math.min(100,Number($('elementOpacity').value)||0)),x:Number($('elementX').value)||0,y:Number($('elementY').value)||0,w:Math.max(1,Math.min(100,Number($('elementW').value)||1)),h:Math.max(1,Math.min(100,Number($('elementH').value)||1))});save();toast('Capa guardada');}
function deleteStudioElement(){if(!selectedStudioElementId)return;const item=(data.studioElements||[]).find(x=>x.id===selectedStudioElementId);if(!item||!confirm('¿Eliminar la capa '+item.name+'?'))return;data.studioElements=data.studioElements.filter(x=>x.id!==selectedStudioElementId);selectedStudioElementId=null;save();}
function moveStudioElement(index,delta){const list=data.studioElements||[],next=index+delta;if(next<0||next>=list.length)return;[list[index],list[next]]=[list[next],list[index]];save();}
$('addTextElement')?.addEventListener('click',()=>createStudioElement('studioText'));$('addImageElement')?.addEventListener('click',()=>createStudioElement('studioImage'));$('addShapeElement')?.addEventListener('click',()=>createStudioElement('studioShape'));$('saveElementBtn')?.addEventListener('click',saveStudioElement);$('deleteElementBtn')?.addEventListener('click',deleteStudioElement);



// Vista previa / Programa: la selección preparada no afecta OBS hasta "Llevar al aire".
function getCurrentSelection(){
 const scheduled=new Set((data.scheduleGroups||[]).flatMap(g=>g.itemIds||[]));
 return {
  itemIds:(data.items||[]).filter(item=>item.enabled&&!scheduled.has(item.id)).map(item=>item.id),
  elementIds:(data.studioElements||[]).filter(item=>item.enabled!==false).map(item=>item.id)
 };
}
function selectionNames(snapshot){
 const names=[...(snapshot?.itemIds||[]).map(id=>data.items.find(x=>x.id===id)?.name),...(snapshot?.elementIds||[]).map(id=>(data.studioElements||[]).find(x=>x.id===id)?.name)].filter(Boolean);
 return names;
}
function renderPreviewProgram(){
 const preview=data.previewSnapshot||null,program=data.programEnabled&&data.programSnapshot;
 const previewNames=selectionNames(preview),programNames=selectionNames(data.programSnapshot);
 const previewStatus=$('previewStatus'),previewDetails=$('previewDetails'),programStatus=$('programStatus'),programDetails=$('programDetails'),take=$('takeLiveBtn');
 if(!previewStatus||!programStatus)return;
 previewStatus.textContent=preview?'Lista preparada':'Sin preparar';
 previewDetails.textContent=preview?(previewNames.length?previewNames.join(' · '):'La vista previa está vacía.'):'Activa los gráficos y capas que quieras preparar.';
 programStatus.textContent=program?'Programa en emisión':'Control directo';
 programDetails.textContent=program?(programNames.length?programNames.join(' · '):'Programa sin gráficos manuales.'):'La salida sigue los interruptores actuales.';
 take.disabled=!preview;
 sendPreviewData();
 const liveBadge=document.querySelector('.program-live-indicator');
 if(liveBadge)liveBadge.innerHTML=program?'<i></i> PROGRAMA ACTIVO':'<i></i> CONTROL DIRECTO';
}
function preparePreview(){data.previewSnapshot=getCurrentSelection();save();toast('Vista previa preparada');}
function takePreviewLive(){if(!data.previewSnapshot){toast('Primero prepara una vista previa');return}data.programSnapshot=JSON.parse(JSON.stringify(data.previewSnapshot));data.programEnabled=true;save();toast('Composición enviada al aire');}
function returnToDirectControl(){if(!data.programEnabled)return;data.programEnabled=false;save();toast('Control directo restaurado');}
$('preparePreviewBtn')?.addEventListener('click',preparePreview);
$('takeLiveBtn')?.addEventListener('click',takePreviewLive);
$('returnDirectBtn')?.addEventListener('click',returnToDirectControl);

function sendPreviewData(){const frame=$('previewMonitor');if(frame?.contentWindow)frame.contentWindow.postMessage({type:'overlays-preview-data',data},location.origin)}
$('previewMonitor')?.addEventListener('load',sendPreviewData);
window.addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==$('previewMonitor')?.contentWindow||event.data?.type!=='overlays-preview-ready')return;sendPreviewData()});

/* Rundown: cola de emisión independiente de los controles originales. */
let rundownTimer=null,rundownSecondsLeft=0,rundownCurrentIndex=-1,rundownRunning=false;
function rundownSourceOptions(){
 const select=$('rundownSource');if(!select)return;const previous=select.value;select.replaceChildren();
 const first=document.createElement('option');first.value='';first.textContent='Selecciona un gráfico, capa o escena';select.append(first);
 const groups=[
  {label:'Gráficos y fuentes',items:(data.items||[]).map(item=>({value:'item:'+item.id,label:(item.name||'Gráfico')+(item.type==='lowerthird'&&(data.scheduleGroups||[]).some(g=>(g.itemIds||[]).includes(item.id))?' · Lower Third programado':'' )}))},
  {label:'Capas',items:(data.studioElements||[]).map(item=>({value:'element:'+item.id,label:item.name||'Capa'}))},
  {label:'Escenas',items:(data.scenes||[]).map(item=>({value:'scene:'+item.id,label:item.name||'Escena'}))}
 ];
 groups.forEach(group=>{if(!group.items.length)return;const optgroup=document.createElement('optgroup');optgroup.label=group.label;group.items.forEach(item=>{const option=document.createElement('option');option.value=item.value;option.textContent=item.label;optgroup.append(option)});select.append(optgroup)});
 if([...select.options].some(option=>option.value===previous))select.value=previous;
}
function rundownSnapshot(entry){
 if(entry.kind==='item')return {itemIds:[entry.refId],elementIds:[]};
 if(entry.kind==='element')return {itemIds:[],elementIds:[entry.refId]};
 const scene=(data.scenes||[]).find(item=>item.id===entry.refId);
 return scene?{itemIds:[...(scene.itemIds||[])],elementIds:[...(scene.elementIds||[])]}:{itemIds:[],elementIds:[]};
}
function rundownEntryName(entry){
 if(entry.kind==='item')return data.items.find(item=>item.id===entry.refId)?.name||'Gráfico eliminado';
 if(entry.kind==='element')return (data.studioElements||[]).find(item=>item.id===entry.refId)?.name||'Capa eliminada';
 return (data.scenes||[]).find(item=>item.id===entry.refId)?.name||'Escena eliminada';
}
function renderRundown(){
 const root=$('rundownList');if(!root)return;rundownSourceOptions();root.replaceChildren();
 const entries=Array.isArray(data.rundown)?data.rundown:[];
 if(!entries.length){const empty=document.createElement('p');empty.className='hint';empty.textContent='Todavía no hay elementos. Agrega gráficos, capas o escenas desde el selector.';root.append(empty)}
 entries.forEach((entry,index)=>{
  const row=document.createElement('article');row.className='rundown-entry'+(index===rundownCurrentIndex?' is-current':'');
  const number=document.createElement('span');number.className='rundown-number';number.textContent=String(index+1).padStart(2,'0');
  const info=document.createElement('div');info.className='rundown-entry-info';const title=document.createElement('strong');title.textContent=rundownEntryName(entry);const meta=document.createElement('small');meta.textContent=(entry.kind==='item'?'GRÁFICO':entry.kind==='element'?'CAPA':'ESCENA')+' · '+Math.max(1,Number(entry.duration)||10)+' s';info.append(title,meta);
  const actions=document.createElement('div');actions.className='rundown-entry-actions';
  const prepare=document.createElement('button');prepare.type='button';prepare.className='secondary';prepare.textContent='Preparar';prepare.onclick=()=>{data.previewSnapshot=rundownSnapshot(entry);save();toast('Elemento preparado en PREVIEW')};
  const live=document.createElement('button');live.type='button';live.className='primary';live.textContent='Al aire';live.onclick=()=>{if(rundownRunning){rundownCurrentIndex=index;rundownSecondsLeft=Math.max(1,Number(entry.duration)||10)}launchRundownEntry(index)};
  const up=document.createElement('button');up.type='button';up.className='icon-btn';up.textContent='↑';up.title='Subir';up.disabled=index===0;up.onclick=()=>moveRundownEntry(index,-1);
  const down=document.createElement('button');down.type='button';down.className='icon-btn';down.textContent='↓';down.title='Bajar';down.disabled=index===entries.length-1;down.onclick=()=>moveRundownEntry(index,1);
  const remove=document.createElement('button');remove.type='button';remove.className='icon-btn danger';remove.textContent='×';remove.title='Quitar de la lista';remove.onclick=()=>removeRundownEntry(index);
  actions.append(prepare,live,up,down,remove);row.append(number,info,actions);root.append(row);
 });
 const state=$('rundownState'),countdown=$('rundownCountdown'),start=$('rundownStartBtn'),pause=$('rundownPauseBtn'),stop=$('rundownStopBtn');
 if(state)state.textContent=rundownRunning?'REPRODUCCIÓN AUTOMÁTICA ACTIVA':'LISTA DETENIDA';
 if(countdown)countdown.textContent=rundownRunning?'Siguiente gráfico en '+rundownSecondsLeft+' s':rundownCurrentIndex>=0?'En pausa · '+rundownEntryName(entries[rundownCurrentIndex]||{}):'Sin reproducción automática';
 if(start)start.disabled=!entries.length||rundownRunning;if(pause)pause.disabled=!rundownRunning;if(stop)stop.disabled=!rundownRunning&&rundownCurrentIndex<0;
}
function addRundownEntry(){
 const value=$('rundownSource')?.value;if(!value){toast('Selecciona un elemento para agregar');return}
 const split=value.indexOf(':'),kind=value.slice(0,split),refId=value.slice(split+1),duration=Math.max(1,Math.min(3600,Number($('rundownDuration').value)||10));
 data.rundown=Array.isArray(data.rundown)?data.rundown:[];data.rundown.push({id:'rundown-'+(crypto.randomUUID?.()||String(Date.now())),kind,refId,duration});save();toast('Agregado al Rundown');
}
function moveRundownEntry(index,delta){const list=data.rundown||[],next=index+delta;if(next<0||next>=list.length)return;[list[index],list[next]]=[list[next],list[index]];if(rundownCurrentIndex===index)rundownCurrentIndex=next;else if(rundownCurrentIndex===next)rundownCurrentIndex=index;save()}
function removeRundownEntry(index){if(rundownRunning&&index===rundownCurrentIndex)pauseRundown();(data.rundown||[]).splice(index,1);if(rundownCurrentIndex===index)rundownCurrentIndex=-1;else if(index<rundownCurrentIndex)rundownCurrentIndex--;save()}
function launchRundownEntry(index){
 const entry=(data.rundown||[])[index];if(!entry)return;const snapshot=rundownSnapshot(entry);
 data.previewSnapshot=JSON.parse(JSON.stringify(snapshot));data.programSnapshot=JSON.parse(JSON.stringify(snapshot));data.programEnabled=true;rundownCurrentIndex=index;
 if(rundownRunning)rundownSecondsLeft=Math.max(1,Number(entry.duration)||10);
 save();toast('Al aire: '+rundownEntryName(entry));
}
function startRundown(){
 const entries=data.rundown||[];if(!entries.length)return;
 if(rundownCurrentIndex<0||rundownCurrentIndex>=entries.length){rundownCurrentIndex=0;rundownSecondsLeft=Math.max(1,Number(entries[0].duration)||10);launchRundownEntry(0)}
 else if(rundownSecondsLeft<=0)rundownSecondsLeft=Math.max(1,Number(entries[rundownCurrentIndex].duration)||10);
 rundownRunning=true;clearInterval(rundownTimer);rundownTimer=setInterval(()=>{
  if(!rundownRunning)return;rundownSecondsLeft--;
  if(rundownSecondsLeft<=0){const next=rundownCurrentIndex+1;if(next>=(data.rundown||[]).length){pauseRundown();rundownCurrentIndex=-1;renderRundown();toast('Rundown finalizado');return}rundownSecondsLeft=Math.max(1,Number(data.rundown[next].duration)||10);launchRundownEntry(next)}
  else renderRundown();
 },1000);renderRundown();toast('Reproducción automática iniciada');
}
function pauseRundown(){rundownRunning=false;clearInterval(rundownTimer);rundownTimer=null;renderRundown();toast('Rundown pausado')}
function stopRundown(){rundownRunning=false;clearInterval(rundownTimer);rundownTimer=null;rundownCurrentIndex=-1;rundownSecondsLeft=0;renderRundown();toast('Secuencia detenida; el gráfico al aire se mantiene')}
$('rundownAddBtn')?.addEventListener('click',addRundownEntry);
$('rundownStartBtn')?.addEventListener('click',startRundown);
$('rundownPauseBtn')?.addEventListener('click',pauseRundown);
$('rundownStopBtn')?.addEventListener('click',stopRundown);
