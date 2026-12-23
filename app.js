'use strict';
const {documents,points,width,height}=window.FURNITURE;
const $=id=>document.getElementById(id);
const viewport=$('viewport'),canvas=$('canvas'),markerLayer=$('markers'),dialog=$('detail');
let zoom=1,baseWidth=0,query='',missing=false,selected=null;
const markerNodes=new Map();
function title(p){return p.documents.map(k=>documents[k].title).join(' / ')||'Чертёж не найден в комплекте';}
function matches(p){return (!query||(`${p.label} ${title(p)}`).toLowerCase().replaceAll('_',' ').includes(query.replaceAll('_',' ')))&&(missing||p.documents.length);}
function resize(){baseWidth=Math.max(280,Math.min(viewport.clientWidth-24,(viewport.clientHeight-24)*width/height));renderScale();}
function renderScale(){canvas.style.width=`${baseWidth*zoom}px`;canvas.style.height=`${baseWidth*zoom*height/width}px`;$('scale').textContent=Math.round(zoom*100)+'%';}
function changeZoom(value,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2){const old=zoom;zoom=Math.min(8,Math.max(1,value));const x=(viewport.scrollLeft+cx)/old,y=(viewport.scrollTop+cy)/old;renderScale();viewport.scrollLeft=x*zoom-cx;viewport.scrollTop=y*zoom-cy;}
function select(p){selected=p.id;for(const [id,n] of markerNodes)n.classList.toggle('active',id===p.id);}
function focusPoint(p){select(p);if(zoom<2.5){zoom=2.5;renderScale();}viewport.scrollTo({left:baseWidth*zoom*p.x/100-viewport.clientWidth/2,top:baseWidth*zoom*height/width*p.y/100-viewport.clientHeight/2,behavior:'smooth'});$('catalog').classList.remove('open');$('listToggle').setAttribute('aria-expanded','false');}
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
function show(p,fromList=false){
 select(p);$('detailNumber').textContent=p.label;$('detailTitle').textContent=title(p);$('detailBody').replaceChildren();
 if(fromList){const locate=node('button','locate','Показать на плане');locate.onclick=()=>{dialog.close();focusPoint(p);};$('detailBody').append(locate);}
 if(!p.documents.length)$('detailBody').append(node('p','empty','Для этой позиции в доступных файлах нет чертежа конструктора. Номер сохранён по плану мебели.'));
 for(const key of p.documents){const d=documents[key],article=node('article','document');article.append(node('h3','',d.title));const preview=node('a','preview');preview.href=d.file;preview.target='_blank';preview.rel='noopener';preview.setAttribute('aria-label',`Открыть PDF: ${d.title}`);const img=node('img');img.src=d.preview;img.alt=`Чертёж: ${d.title}`;img.loading='lazy';img.onerror=()=>img.remove();preview.append(img,node('span','','Нажмите на изображение, чтобы открыть PDF'));article.append(preview,node('div','source',`${d.source} · ${d.pages} стр.`));const link=node('a','open-pdf','Открыть чертёж PDF');link.href=d.file;link.target='_blank';link.rel='noopener';article.append(link);$('detailBody').append(article);}
 if(!dialog.open)dialog.showModal();history.replaceState(null,'',`#${p.id}`);
}
function renderList(){
 $('items').replaceChildren();const grouped=new Map();
 for(const p of points){const n=markerNodes.get(p.id);n.classList.toggle('dim',!matches(p));if(matches(p)&&!grouped.has(p.label))grouped.set(p.label,p);}
 const sorted=[...grouped.values()].sort((a,b)=>Number(a.number)-Number(b.number)||a.label.localeCompare(b.label));
 for(const p of sorted){const b=node('button',`item ${p.documents.length?'':'missing'}`);b.append(node('span','badge',p.label.replace('П_','')));const t=node('span');t.append(node('b','',title(p)));const count=points.filter(q=>q.label===p.label).length;t.append(node('small','',`${p.label} · ${count} ${count===1?'отметка':'отметок'}`));b.append(t);b.onclick=()=>show(p,true);$('items').append(b);}
 if(!sorted.length)$('items').append(node('p','empty','Ничего не найдено. Попробуйте другой номер или название.'));
 $('count').textContent=`${sorted.length} позиций · ${points.filter(matches).length} точек на плане`;
}
for(const p of points){const b=node('button',`marker ${p.documents.length?'':'missing'}`);b.style.left=p.x+'%';b.style.top=p.y+'%';b.title=`${p.label} — ${title(p)}`;b.setAttribute('aria-label',b.title);b.append(node('span','',p.label));b.onclick=()=>show(p);markerLayer.append(b);markerNodes.set(p.id,b);}
$('search').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();renderList();});
$('showMissing').onchange=e=>{missing=e.target.checked;renderList();};
$('plus').onclick=()=>changeZoom(zoom*1.4);$('minus').onclick=()=>changeZoom(zoom/1.4);$('fit').onclick=()=>{zoom=1;renderScale();viewport.scrollTo(0,0);};
$('listToggle').onclick=()=>{$('listToggle').setAttribute('aria-expanded',String($('catalog').classList.toggle('open')));};
$('closeDetail').onclick=()=>dialog.close();dialog.addEventListener('close',()=>history.replaceState(null,'',location.pathname+location.search));dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
$('plan').onerror=()=>{$('loadError').hidden=false;};
viewport.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const r=viewport.getBoundingClientRect();changeZoom(zoom*Math.exp(-e.deltaY*.006),e.clientX-r.left,e.clientY-r.top);}},{passive:false});
let pinch=null;
viewport.addEventListener('touchstart',e=>{if(e.touches.length===2){const [a,b]=e.touches;pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom};}},{passive:true});
viewport.addEventListener('touchmove',e=>{if(e.touches.length===2&&pinch){e.preventDefault();const [a,b]=e.touches,r=viewport.getBoundingClientRect();changeZoom(pinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch.distance,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);}},{passive:false});
viewport.addEventListener('touchend',()=>{pinch=null;},{passive:true});
new ResizeObserver(resize).observe(viewport);renderList();resize();
const initial=points.find(p=>'#'+p.id===location.hash);if(initial)show(initial);
