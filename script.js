'use strict';
const $ = id => document.getElementById(id);
const cover = $('cover'), card = $('card'), music = $('music'), musicToggle = $('music-toggle');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rotations = {3:'rot270',9:'rot90',12:'rot90',15:'rot90'};
const filepath = n => 'images/photo-' + String(n).padStart(2,'0') + '.webp';
let index = 1, auto = !reduceMotion, interval, started=false, sourceMissing=false, localUrl=null;
function updateCount() {
  const now = new Date();
  const date = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const parts = Object.fromEntries(date.map(p => [p.type,p.value]));
  const today = Date.UTC(+parts.year,+parts.month-1,+parts.day);
  const start = Date.UTC(2026,6,21);
  $('days').textContent = Math.max(0,Math.floor((today-start)/86400000));
  $('count-date').textContent = 'tính đến hôm nay';
}
updateCount(); setInterval(updateCount,60000);
function setMusicUI() {
  musicToggle.classList.toggle('playing',!music.paused);
  musicToggle.setAttribute('aria-pressed',String(!music.paused));
  musicToggle.setAttribute('aria-label',music.paused?'Phát nhạc':'Tạm dừng nhạc');
  $('music-icon').textContent=music.paused?'▶':'Ⅱ';
}
function musicMessage() {
  const note=$('music-note'); note.hidden=false; note.replaceChildren();
  note.append(document.createTextNode('Chưa có file nhạc. Có thể chọn file trên thiết bị để nghe thử.'));
  const pick=document.createElement('button'); pick.textContent='Chọn file nhạc';
  pick.addEventListener('click',()=> $('local-music').click());
  note.append(document.createElement('br'),pick);
}
async function playMusic(showNote=true) {
  if(sourceMissing && !localUrl) {if(showNote)musicMessage(); return;}
  try {await music.play(); $('music-note').hidden=true;}
  catch (e) {if(music.error || e.name === 'NotSupportedError'){sourceMissing=true; if(showNote)musicMessage();}}
  setMusicUI();
}
music.addEventListener('play',setMusicUI);
music.addEventListener('pause',setMusicUI);
music.addEventListener('error',()=>{if(!localUrl)sourceMissing=true; setMusicUI();});
musicToggle.addEventListener('click',()=> {
 if(!music.paused){music.pause();return;}
 if(sourceMissing && !localUrl){musicMessage();return;}
 playMusic();
});
$('local-music').addEventListener('change',e=>{
 const file=e.target.files[0]; if(!file)return;
 if(localUrl)URL.revokeObjectURL(localUrl);
 localUrl=URL.createObjectURL(file); music.src=localUrl; sourceMissing=false;
 playMusic();
});
function revealAll() {
 const elems=document.querySelectorAll('.reveal');
 if(!('IntersectionObserver' in window) || reduceMotion){elems.forEach(el=>el.classList.add('visible'));return;}
 document.body.classList.add('js-ready');
 const observer = new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}}), {threshold:.08});
 elems.forEach(e=>observer.observe(e));
 // Safely expose any content on deep links and when CSS viewport changes.
}
function setPhoto(n,scroll=false){
 index=(n-1+15)%15+1;
 const img=$('slide'); img.src=filepath(index); img.className=rotations[index]||''; img.alt='Kỷ niệm '+index+' của Nhân và Tú Anh';
 $('photo-num').textContent=String(index).padStart(2,'0')+' / 15';
 document.querySelectorAll('.thumb').forEach((b,i)=>b.setAttribute('aria-current',String(i+1===index)));
 if(scroll){const selected=$('thumbs').children[index-1]; const strip=$('thumbs');
 strip.scrollTo({left:selected.offsetLeft-strip.offsetLeft-strip.clientWidth/2+selected.clientWidth/2,behavior:reduceMotion?'instant':'smooth'});}
 if($('photo-dialog').open){$('big-photo').src=filepath(index);$('big-photo').className=rotations[index]||'';$('dialog-count').textContent=index+' / 15';}
}
function restartAuto(){
 clearInterval(interval);
 $('slideshow').textContent=auto?'Tạm dừng tự chuyển':'Tự động chuyển ảnh';
 $('slideshow').setAttribute('aria-pressed',String(auto));
 if(auto && started)interval=setInterval(()=>{
   const album=$('album').getBoundingClientRect();
   if(!document.hidden && !$('photo-dialog').open && album.top<innerHeight && album.bottom>0)setPhoto(index+1);
 },4500);
}
for(let i=1;i<=15;i++){
 const b=document.createElement('button');b.type='button';b.className='thumb';b.setAttribute('aria-label','Xem ảnh '+i);
 const img=document.createElement('img');img.src=filepath(i);img.loading='lazy';img.alt='';img.className=rotations[i]||'';b.append(img);
 b.addEventListener('click',()=>{setPhoto(i,true);restartAuto();});$('thumbs').append(b);
}
$('prev').addEventListener('click',()=>{setPhoto(index-1,true);restartAuto();});
$('next').addEventListener('click',()=>{setPhoto(index+1,true);restartAuto();});
$('slideshow').addEventListener('click',()=>{auto=!auto;restartAuto();});
let touchX=0;
$('photo-card').addEventListener('touchstart',e=>{touchX=e.changedTouches[0].screenX;},{passive:true});
$('photo-card').addEventListener('touchend',e=>{const dx=e.changedTouches[0].screenX-touchX;if(Math.abs(dx)>35){setPhoto(index+(dx<0?1:-1),true);restartAuto();}},{passive:true});
$('enlarge').addEventListener('click',()=>{const dlg=$('photo-dialog');dlg.showModal();setPhoto(index);});
$('dialog-prev').addEventListener('click',()=>setPhoto(index-1));
$('dialog-next').addEventListener('click',()=>setPhoto(index+1));
$('close-dialog').addEventListener('click',()=> $('photo-dialog').close());
$('photo-dialog').addEventListener('click',e=>{if(e.target===$('photo-dialog'))$('photo-dialog').close();});
document.addEventListener('keydown',e=>{if($('photo-dialog').open){if(e.key==='ArrowLeft')setPhoto(index-1);if(e.key==='ArrowRight')setPhoto(index+1);}});
setPhoto(1);
$('open-letter').addEventListener('click',()=>{
 if(started)return; started=true;
 $('open-letter').disabled=true;
 playMusic(false);
 cover.classList.add('opening'); card.hidden=false;
 $('music-ui').hidden=false;
 setTimeout(()=>{
  cover.classList.add('dismissed');document.body.classList.remove('sealed');
  window.scrollTo(0,0); revealAll(); restartAuto(); burst(1100);
  setTimeout(()=>cover.hidden=true,650);
 },reduceMotion?0:850);
});
$('reopen').addEventListener('click',()=>{
 clearInterval(interval);music.pause();started=false;card.hidden=true;cover.hidden=false;cover.classList.remove('dismissed','opening');$('open-letter').disabled=false;$('music-ui').hidden=true;$('music-note').hidden=true;
 document.body.classList.add('sealed');window.scrollTo(0,0);setPhoto(1);$('open-letter').focus();
});
const canvas=$('fireworks'), ctx=canvas.getContext('2d');
let animation=0, particles=[], fireworkEnd=0,lastPop=0;
function resize(){canvas.width=innerWidth*Math.min(devicePixelRatio,2);canvas.height=innerHeight*Math.min(devicePixelRatio,2);}
resize();window.addEventListener('resize',resize);
function explode(x,y){
 const palette=['#d7ae75','#f2dcc0','#ad6557','#fff6df','#758f79'];
 for(let i=0;i<65;i++){let angle=Math.random()*Math.PI*2,speed=1+Math.random()*4.1;particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:75+Math.random()*30,color:palette[Math.floor(Math.random()*palette.length)]});}
}
function draw(t){
 const scale=Math.min(devicePixelRatio,2);
 ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
 if(t<fireworkEnd && t-lastPop>370){explode(innerWidth*(.17+Math.random()*.66),innerHeight*(.14+Math.random()*.45));lastPop=t;}
 particles=particles.filter(p=>p.life>0);
 for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.045;p.vx*=.985;p.life-=1.6;ctx.globalAlpha=Math.min(1,p.life/38);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.8,0,Math.PI*2);ctx.fill();}
 ctx.globalAlpha=1;
 if(t<fireworkEnd||particles.length)animation=requestAnimationFrame(draw);else animation=0;
}
function burst(duration){if(reduceMotion||!ctx)return;fireworkEnd=performance.now()+duration;lastPop=0;if(!animation)animation=requestAnimationFrame(draw);}
$('celebrate').addEventListener('click',()=>burst(3200));
