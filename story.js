(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const E=window.EDO,R=window.RESULTS;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- progreso + cursor ---------- */
const bar=$('.progress i'),cur=$('.cursor');
let ticking=false;
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;
  const h=document.documentElement;bar.style.width=(100*h.scrollTop/(h.scrollHeight-innerHeight))+'%';
  stepsUpdate();heroParallax();});}
addEventListener('scroll',onScroll,{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;cur.classList.add('on');cur.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
  cur.classList.toggle('big',!!e.target.closest('a,button,summary,.pill,.tab,input'));});

/* ---------- nav activa + teclas ---------- */
const scenes=$$('[data-scene]'),links=$$('.nav-link');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+e.target.id));}),{rootMargin:'-45% 0px -45% 0px'});
scenes.forEach(s=>io.observe(s));
addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,summary'))return;
  if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
  const y=scrollY+innerHeight*.3;let i=0;scenes.forEach((s,k)=>{if(s.offsetTop<=y)i=k;});
  const j=clamp(i+(e.key==='ArrowRight'?1:-1),0,scenes.length-1);
  scenes[j].scrollIntoView({behavior:reduce?'auto':'smooth'});e.preventDefault();});

/* ---------- KaTeX tardío ---------- */
function math(){if(!window.katex)return;$$('.m').forEach(el=>{try{katex.render(el.textContent,el,{throwOnError:false});el.classList.remove('m');}catch(e){}});}
math();addEventListener('load',math);

/* ---------- contadores y entrada del hero ---------- */
if(window.gsap&&!reduce){
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('h1 .line',{yPercent:110,duration:1,stagger:.12,ease:'power4.out',delay:.1});
  gsap.from(['.eyebrow','.hero-sub','.hero-desc','.button','.hero-keys'],{y:26,opacity:0,duration:.9,stagger:.1,delay:.5,ease:'power3.out'});
  gsap.from('.hero-art img',{scale:.88,opacity:0,duration:1.4,ease:'power3.out',delay:.2});
  gsap.from('.hero-bottom>div',{y:30,opacity:0,stagger:.1,delay:.9,duration:.8});
  gsap.from('.sticker',{scale:0,rotate:-90,delay:1.3,duration:.8,ease:'back.out(2)'});
  $$('[data-count]').forEach(el=>{const o={v:0},n=+el.dataset.count,suf=el.dataset.suffix||'';gsap.to(o,{v:n,duration:1.6,delay:.9,ease:'power2.out',onUpdate(){el.textContent=Math.round(o.v)+suf;}});});
  gsap.utils.toArray('.card,.rev,.person,.timeline li,.bignums>div,details').forEach(el=>
    gsap.from(el,{y:40,opacity:0,duration:.8,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 90%',once:true}}));
  /* scroll horizontal de "La idea" */
  const hp=$('.hpin'),tr=$('.htrack');
  ScrollTrigger.matchMedia({'(min-width: 901px)':()=>{
    const dist=()=>tr.scrollWidth-hp.clientWidth;
    gsap.to(tr,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:hp,pin:true,scrub:.6,start:'top top',end:()=>'+='+dist(),invalidateOnRefresh:true}});
    gsap.utils.toArray('.himg>img').forEach(im=>gsap.fromTo(im,{xPercent:-8},{xPercent:8,ease:'none',scrollTrigger:{trigger:hp,start:'top top',end:()=>'+='+dist(),scrub:true}}));
  }});
  addEventListener('load',()=>ScrollTrigger.refresh());
}

/* ---------- tilt ---------- */
$$('.tilt').forEach(el=>{
  el.addEventListener('pointermove',e=>{if(reduce)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    el.style.transform=`perspective(700px) rotateY(${x*12}deg) rotateX(${-y*12}deg) translateZ(6px)`;});
  el.addEventListener('pointerleave',()=>{el.style.transform='';});
});

/* ---------- hero: agujas magnéticas ---------- */
const fc=$('#field'),fx=fc.getContext('2d');let fw,fh,fvis=true,mouse={x:null,y:null},ang=[];
const GAP=46;
function fsize(){const d=Math.min(devicePixelRatio||1,2);fw=fc.clientWidth;fh=fc.clientHeight;fc.width=fw*d;fc.height=fh*d;fx.setTransform(d,0,0,d,0,0);ang=[];}
fsize();addEventListener('resize',fsize);
fc.parentNode.addEventListener('pointermove',e=>{const r=fc.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;});
new IntersectionObserver(e=>{fvis=e[0].isIntersecting;}).observe(fc);
function field(tm){requestAnimationFrame(field);if(!fvis)return;
  fx.clearRect(0,0,fw,fh);
  const mx=mouse.x??fw*.72+Math.sin(tm/1500)*fw*.08,my=mouse.y??fh*.45+Math.cos(tm/1900)*fh*.08;
  let k=0;
  for(let y=GAP/2;y<fh;y+=GAP)for(let x=GAP/2;x<fw;x+=GAP,k++){
    const dx=x-mx,dy=y-my,d=Math.hypot(dx,dy)+1;
    // dipolo magnético horizontal: B ∝ (3(m·r̂)r̂ − m)
    const rx=dx/d,ry=dy/d,m=1,bx=3*m*rx*rx-m,by=3*m*rx*ry;
    const t=Math.atan2(by,bx);
    ang[k]=ang[k]===undefined?t:ang[k]+Math.atan2(Math.sin(t-ang[k]),Math.cos(t-ang[k]))*.12;
    const near=clamp(1-d/420,0,1),len=7+near*14;
    fx.strokeStyle=near>.12?`rgba(243,111,11,${.25+near*.7})`:'rgba(23,23,23,.14)';
    fx.lineWidth=near>.12?2:1.4;fx.lineCap='round';
    fx.beginPath();fx.moveTo(x-Math.cos(ang[k])*len/2,y-Math.sin(ang[k])*len/2);fx.lineTo(x+Math.cos(ang[k])*len/2,y+Math.sin(ang[k])*len/2);fx.stroke();}
}
if(!reduce)requestAnimationFrame(field);
const art=$('.hero-art img');
function heroParallax(){if(reduce||!art)return;const y=scrollY;if(y<innerHeight*1.2)art.style.transform=`translateY(${y*.12}px) rotate(${y*.01}deg)`;}
$('#inicio').addEventListener('pointermove',e=>{if(reduce)return;const x=(e.clientX/innerWidth-.5)*14,y=(e.clientY/innerHeight-.5)*10;art.style.translate=`${x}px ${y}px`;});

/* ---------- diagrama de fuerzas ---------- */
const fa=$('#fbd-a');fa.addEventListener('input',()=>{$('#fbd-g').setAttribute('transform',`translate(200 170) rotate(${-fa.value})`);$('#fbd-o').textContent=fa.value+'°';});
fa.dispatchEvent(new Event('input'));

/* ---------- corrientes de Foucault (canvas) ---------- */
const ec=$('#eddy'),ex=ec.getContext('2d');let ew,eh,evis=false,em={x:null,y:null,vx:0,vy:0};
function esize(){const d=Math.min(devicePixelRatio||1,2);ew=ec.clientWidth;eh=ec.clientHeight;ec.width=ew*d;ec.height=eh*d;ex.setTransform(d,0,0,d,0,0);}
esize();addEventListener('resize',esize);new ResizeObserver(esize).observe(ec);
new IntersectionObserver(e=>{evis=e[0].isIntersecting;}).observe(ec);
let ep={x:.3,y:.5},trail=[];
ec.addEventListener('pointermove',e=>{const r=ec.getBoundingClientRect();em.x=(e.clientX-r.left)/r.width;em.y=(e.clientY-r.top)/r.height;});
ec.addEventListener('pointerleave',()=>{em.x=null;});
function eddy(tm){requestAnimationFrame(eddy);if(!evis||!ew)return;
  let tx=em.x??(.5+.32*Math.sin(tm/1400)),ty=em.y??(.5+.12*Math.sin(tm/900));
  const px=ep.x,py=ep.y;ep.x+=(tx-ep.x)*.1;ep.y+=(ty-ep.y)*.1;
  const vx=(ep.x-px)*ew,vy=(ep.y-py)*eh,sp=Math.hypot(vx,vy);
  ex.clearRect(0,0,ew,eh);
  // placa de aluminio
  const g=ex.createLinearGradient(0,0,ew,eh);g.addColorStop(0,'#2a2a2a');g.addColorStop(.5,'#3b3a38');g.addColorStop(1,'#222');ex.fillStyle=g;ex.fillRect(0,0,ew,eh);
  ex.strokeStyle='#ffffff10';ex.lineWidth=1;for(let x=0;x<ew;x+=24){ex.beginPath();ex.moveTo(x,0);ex.lineTo(x,eh);ex.stroke();}
  const cx=ep.x*ew,cy=ep.y*eh;
  trail.unshift({x:cx,y:cy});if(trail.length>26)trail.pop();
  // remolinos: más intensos con la velocidad, dejan estela
  trail.forEach((p,i)=>{const a=(1-i/trail.length),str=clamp(sp/6,.15,1)*a;
    for(let r=1;r<=3;r++){ex.strokeStyle=`rgba(243,111,11,${.55*str/r})`;ex.lineWidth=2.2;ex.beginPath();
      ex.ellipse(p.x,p.y,r*26*(1+i*.02),r*26*(1+i*.02),0,tm/(500/r)%6.28,tm/(500/r)%6.28+4.2);ex.stroke();}});
  // imán
  const mg=ex.createRadialGradient(cx-6,cy-6,2,cx,cy,22);mg.addColorStop(0,'#f4f2ed');mg.addColorStop(.6,'#9a9a98');mg.addColorStop(1,'#444');
  ex.fillStyle=mg;ex.beginPath();ex.arc(cx,cy,20,0,6.3);ex.fill();ex.strokeStyle='#F36F0B';ex.lineWidth=3;ex.beginPath();ex.arc(cx,cy,20,0,6.3);ex.stroke();
  // flecha de freno (opuesta a la velocidad)
  if(sp>1.2){const n=clamp(sp*3,10,70),ux=-vx/sp,uy=-vy/sp;ex.strokeStyle='#F4F2ED';ex.fillStyle='#F4F2ED';ex.lineWidth=3;
    ex.beginPath();ex.moveTo(cx,cy);ex.lineTo(cx+ux*n,cy+uy*n);ex.stroke();
    const a=Math.atan2(uy,ux);ex.beginPath();ex.moveTo(cx+ux*n,cy+uy*n);ex.lineTo(cx+ux*n-Math.cos(a-.5)*10,cy+uy*n-Math.sin(a-.5)*10);ex.lineTo(cx+ux*n-Math.cos(a+.5)*10,cy+uy*n-Math.sin(a+.5)*10);ex.fill();
    ex.font='11px IBM Plex Mono, monospace';ex.fillText('F = −b·v',cx+ux*n+8,cy+uy*n-8);}
  ex.fillStyle='#ffffff99';ex.font='11px IBM Plex Mono, monospace';ex.fillText('PLACA DE ALUMINIO · CORRIENTES INDUCIDAS',16,eh-16);
}
if(!reduce)requestAnimationFrame(eddy);else{evis=true;eddy(0);}

/* ---------- La EDO: pasos con scroll ---------- */
const sec=$('#modelo'),items=$$('.ps-item'),dots=$$('#ps-dots i'),cap=$('#ps-cap'),cv=$('#c-steps');
const caps=['Fuerzas en función de v (45°)','vₕ: el transitorio se apaga','vₕ + vₚ: transitorio y estacionario','v(t) = vₚ + vₕ','x(t): la posición'];
let lastStep=-1,lastQ=-1;
function stepsUpdate(){
  const r=sec.getBoundingClientRect(),p=clamp(-r.top/(sec.offsetHeight-innerHeight),0,.9999);
  if(r.bottom<0||r.top>innerHeight)return;
  const idx=Math.floor(p*5),q=p*5-idx;
  if(idx!==lastStep){items.forEach((e,i)=>e.classList.toggle('on',i===idx));dots.forEach((e,i)=>e.classList.toggle('on',i<=idx));$('#ps-n').textContent=idx+1;cap.textContent=caps[idx];}
  if(idx!==lastStep||Math.abs(q-lastQ)>.01){lastStep=idx;lastQ=q;drawStep(idx,q);}
}
function drawStep(i,q){
  const a=45,A=R[a].A,m=E.M0,b=R[a].b,md=E.model(m,b,A),vT=md.vT,tm=.45,N=120,frac=clamp(.15+q*1.1,.05,1);
  const upto=n=>Math.max(2,Math.ceil(n*frac));
  if(i===0){const vs=E.lin(0,vT*1.25,N).slice(0,upto(N)),F=v=>1000*m;
    const peso=1000*m*g_sin(a),fric=1000*m*9.81*Math.cos(a*Math.PI/180)*E.MU;
    E.plot(cv,{xlabel:'v (m/s)',xmax:vT*1.25,ymin:0,ymax:peso*1.1,ylabel:'fuerza (mN)',series:[
      {xs:vs,ys:vs.map(()=>peso),color:'--c3',label:'mg·sinθ',dash:[6,5]},
      {xs:vs,ys:vs.map(()=>fric),color:'--c4',label:'μ·mg·cosθ',dash:[2,4]},
      {xs:vs,ys:vs.map(v=>1000*b*v),color:'--c2',label:'b·v (freno)'},
      {xs:vs,ys:vs.map(v=>Math.max(0,peso-fric-1000*b*v)),color:'--c1',label:'fuerza neta',w:3}]});return;}
  const ts=E.lin(0,tm,N),k=md.k;const T=ts.slice(0,upto(N));
  const base={xmax:tm,ymin:-vT*1.1,ymax:vT*1.15,ylabel:'v (m/s)'};
  const vh=t=>-vT*Math.exp(-k*t),vp=()=>vT;
  if(i===1)E.plot(cv,{...base,series:[{xs:T,ys:T.map(vh),color:'--c4',label:'vₕ = −vT·e^(−t/τ)',w:3}]});
  else if(i===2)E.plot(cv,{...base,series:[{xs:ts,ys:ts.map(vh),color:'--c4',label:'vₕ (transitorio)',w:2},{xs:T,ys:T.map(vp),color:'--c3',label:'vₚ = vT (estacionario)',w:3,dash:[6,5]}]});
  else if(i===3)E.plot(cv,{...base,series:[{xs:ts,ys:ts.map(vh),color:'--c4',label:'vₕ',dash:[2,4]},{xs:ts,ys:ts.map(vp),color:'--c3',label:'vₚ',dash:[6,5]},{xs:T,ys:T.map(md.v),color:'--c1',label:'v(t) = vₚ + vₕ',w:3.5}]});
  else{const tt=E.lin(0,1.2,N),Tx=tt.slice(0,upto(N));E.plot(cv,{xmax:1.2,ymin:0,ymax:md.x(1.2)*1.1,ylabel:'x (m)',series:[
    {xs:tt,ys:tt.map(t=>vT*(t-md.tau)),color:'--c3',label:'asíntota vT(t−τ)',dash:[6,5]},{xs:Tx,ys:Tx.map(md.x),color:'--c1',label:'x(t)',w:3.5}]});}
}
function g_sin(a){return 9.81*Math.sin(a*Math.PI/180);}
addEventListener('resize',()=>{lastStep=-1;stepsUpdate();});
addEventListener('load',()=>{lastStep=-1;stepsUpdate();onScroll();});
stepsUpdate();onScroll();
})();
