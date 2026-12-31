const KEY='overlays-live-v1';let data=load(),editing=null;
const $=id=>document.getElementById(id);
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{items:[],fadeIn:800,fadeOut:800}}catch{return{items:[],fadeIn:800,fadeOut:800}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render();$('activeCount').textContent=data.items.filter(x=>x.enabled).length+' activos';}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1900)}
function safeUrl(s){try{let u=new URL(s);return ['http:','https:'].includes(u.protocol)}catch{return false}}
function render(){
 const list=$('overlayList');list.innerHTML='';
 if(!data.items.length){list.innerHTML='<div class="empty-state">Todavía no tienes overlays.<br>Selecciona <b>Agregar URL</b> para incorporar tu primera fuente.</div>'}
 data.items.forEach((it,i)=>{
  const el=document.createElement('article');el.className='overlay-card';
  const toggle=document.createElement('button');toggle.className='toggle '+(it.enabled?'on':'');toggle.setAttribute('aria-label',it.enabled?'Desactivar '+it.name:'Activar '+it.name);toggle.onclick=()=>{it.enabled=!it.enabled;save()};
  const info=document.createElement('div');info.className='card-info';const b=document.createElement('b');b.textContent=it.name;const sm=document.createElement('small');sm.textContent=it.url;info.append(b,sm);
  const actions=document.createElement('div');actions.className='card-actions';
  [['↑','Subir',()=>move(i,-1)],['↓','Bajar',()=>move(i,1)],['✎','Editar',()=>openEdit(i)],['×','Eliminar',()=>removeItem(i)]].forEach(([t,label,fn])=>{let x=document.createElement('button');x.className='icon-btn'+(t==='×'?' danger':'');x.textContent=t;x.title=label;x.onclick=fn;actions.append(x)});
  el.append(toggle,info,actions);list.append(el);
 });
 $('fadeIn').value=data.fadeIn;$('fadeOut').value=data.fadeOut;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';
 $('outputUrl').value=new URL('overlay.html',location.href).href;
 $('activeCount').textContent=data.items.filter(x=>x.enabled).length+' activos';
}
function move(i,d){let j=i+d;if(j<0||j>=data.items.length)return;[data.items[i],data.items[j]]=[data.items[j],data.items[i]];save()}
function removeItem(i){if(confirm('¿Eliminar "'+data.items[i].name+'"?')){data.items.splice(i,1);save()}}
function openEdit(i=null){editing=i;$('dialogTitle').textContent=i===null?'Agregar overlay':'Editar overlay';$('nameInput').value=i===null?'':data.items[i].name;$('urlInput').value=i===null?'':data.items[i].url;$('editDialog').showModal()}
$('addBtn').onclick=()=>openEdit();
$('overlayForm').addEventListener('submit',e=>{if(e.submitter?.value==='cancel')return;e.preventDefault();let name=$('nameInput').value.trim(),url=$('urlInput').value.trim();if(!name||!safeUrl(url)){toast('Ingresa un nombre y una URL http(s) válida.');return}if(editing===null)data.items.push({id:crypto.randomUUID?.()||String(Date.now()),name,url,enabled:false});else Object.assign(data.items[editing],{name,url});$('editDialog').close();save();toast('Overlay guardado')});
$('fadeIn').oninput=e=>{data.fadeIn=+e.target.value;$('inValue').textContent=(data.fadeIn/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data))};
$('fadeOut').oninput=e=>{data.fadeOut=+e.target.value;$('outValue').textContent=(data.fadeOut/1000).toFixed(1)+' s';localStorage.setItem(KEY,JSON.stringify(data))};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('outputUrl').value);toast('URL copiada')}catch{$('outputUrl').select();document.execCommand('copy');toast('URL copiada')}};
window.addEventListener('storage',e=>{if(e.key===KEY){data=load();render()}});
render();