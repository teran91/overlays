const KEY='overlays-live-v1',stage=document.getElementById('stage'),empty=document.getElementById('empty');let current=new Map(),settings={fadeIn:800,fadeOut:800};
function read(){try{return JSON.parse(localStorage.getItem(KEY))||{items:[]}}catch{return{items:[]}}}
function sync(remoteData){
 const data=remoteData||read();settings={fadeIn:Number(data.fadeIn??800),fadeOut:Number(data.fadeOut??800)};
 const wanted=(data.items||[]).filter(x=>x.enabled);
 wanted.forEach((item,index)=>{
  let frame=current.get(item.id);
  if(!frame){if(item.type==='clock'){frame=document.createElement('div');frame.className='layer layer-clock';frame.setAttribute('aria-label','Reloj local');const clockText=document.createElement('span');const fitClock=()=>{const value=clockText.textContent||'00:00:00',width=frame.clientWidth,height=frame.clientHeight,measure=document.createElement('canvas').getContext('2d');measure.font='700 72px Arial';const textWidth=measure.measureText(value).width;clockText.style.fontSize=Math.max(1,Math.min(72,height*.72,width*72/textWidth))+'px'};const tick=()=>{clockText.textContent=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());fitClock()};tick();frame._clockObserver=new ResizeObserver(fitClock);frame._clockObserver.observe(frame);frame.append(clockText);frame._clockTimer=setInterval(tick,200)}else{frame=document.createElement('iframe');frame.className='layer';frame.src=item.url;frame.title=item.name||'Overlay';frame.allow='autoplay; fullscreen'}frame.style.zIndex=String(index+1);frame.style.left=(item.x??0)+'%';frame.style.top=(item.y??0)+'%';frame.style.width=(item.w??100)+'%';frame.style.height=(item.h??100)+'%';frame.style.setProperty('--fade-in',settings.fadeIn+'ms');frame.style.setProperty('--fade-out',settings.fadeOut+'ms');stage.append(frame);current.set(item.id,frame);requestAnimationFrame(()=>requestAnimationFrame(()=>frame.classList.add('visible')))}
  else{frame.style.zIndex=String(index+1);frame.style.left=(item.x??0)+'%';frame.style.top=(item.y??0)+'%';frame.style.width=(item.w??100)+'%';frame.style.height=(item.h??100)+'%';frame.style.setProperty('--fade-in',settings.fadeIn+'ms');frame.style.setProperty('--fade-out',settings.fadeOut+'ms');if(!frame.classList.contains('visible')&&!frame.classList.contains('leaving'))requestAnimationFrame(()=>frame.classList.add('visible'))}
 });
 for(const [id,frame] of current){if(!wanted.some(x=>x.id===id)&&!frame.classList.contains('leaving')){frame.classList.remove('visible');frame.classList.add('leaving');setTimeout(()=>{if(current.get(id)===frame){if(frame._clockTimer)clearInterval(frame._clockTimer);if(frame._clockObserver)frame._clockObserver.disconnect();frame.remove();current.delete(id);updateEmpty()}},settings.fadeOut+50)}}
 updateEmpty();
}
function updateEmpty(){empty.classList.toggle('show',current.size===0)}
window.addEventListener('storage',e=>{if(e.key===KEY)sync()});
sync();
const firebaseConfig={apiKey:"AIzaSyDRnoUhasBMbXtnnnLXGFlJIkRgceR04JI",authDomain:"overlays-6f06c.firebaseapp.com",databaseURL:"https://overlays-6f06c-default-rtdb.firebaseio.com",projectId:"overlays-6f06c",storageBucket:"overlays-6f06c.firebasestorage.app",messagingSenderId:"871671807954",appId:"1:871671807954:web:b34882e46a93666ed4120b"};
firebase.initializeApp(firebaseConfig);
firebase.database().ref('overlays').on('value',snapshot=>{if(snapshot.exists()){const remote=snapshot.val();if(remote&&Array.isArray(remote.items))sync(remote)}},error=>console.error('Error de sincronización Firebase:',error));