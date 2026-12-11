(function(){
'use strict';
const g=9.81, TH_C=21, MU=Math.tan(TH_C*Math.PI/180), M0=0.002;
// Velocidades terminales usadas en las curvas teóricas de los CSV
const VT={31:0.155039,45:0.299252,60:0.408295};
const accel=(deg,mu)=>{const t=deg*Math.PI/180;return g*(Math.sin(t)-mu*Math.cos(t));};
const bFor=a=>M0*accel(a,MU)/VT[a];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fmt=(x,d=3)=>Number(x).toFixed(d);

/* ---------- KaTeX, nav, reveal ---------- */
function renderMath(){
  if(!window.katex){return;}
  $$('.m').forEach(el=>{try{katex.render(el.textContent,el,{throwOnError:false});el.classList.remove('m');}catch(e){}});
}
if(window.katex) renderMath(); else addEventListener('load',renderMath);
const mb=$('.menu-btn'), links=$('#links');
mb.addEventListener('click',()=>{const o=links.classList.toggle('open');mb.setAttribute('aria-expanded',o);});
links.addEventListener('click',e=>{if(e.target.tagName==='A'){links.classList.remove('open');mb.setAttribute('aria-expanded',false);}});
$$('.section .card, .section .acc, .timeline').forEach(el=>el.classList.add('reveal'));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.08});
$$('.reveal').forEach(el=>io.observe(el));
$('#mu-val').textContent='μk = '+fmt(MU,3);

/* ---------- modelo ---------- */
function model(m,b,A){const k=b/m,vT=A/k;return{k,vT,tau:1/k,v:t=>vT*(1-Math.exp(-k*t)),x:t=>vT*t-vT/k*(1-Math.exp(-k*t))};}

/* ---------- gráficas ---------- */
function plot(cv,o){
  const dpr=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;
  if(!W||!H) return;
  cv.width=W*dpr;cv.height=H*dpr;
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const pad={l:52,r:12,t:12,b:38}, iw=W-pad.l-pad.r, ih=H-pad.t-pad.b;
  let xmax=o.xmax,ymin=o.ymin??0,ymax=o.ymax;
  const nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v)));const f=v/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p;};
  const X=x=>pad.l+x/xmax*iw, Y=y=>pad.t+ih-(y-ymin)/(ymax-ymin)*ih;
  const css=getComputedStyle(document.documentElement);
  const col=n=>css.getPropertyValue(n).trim();
  c.clearRect(0,0,W,H);c.font='12px Inter, system-ui, sans-serif';c.fillStyle=col('--muted');c.strokeStyle=col('--border');c.lineWidth=1;
  const xs=nice(xmax/5), ys=nice((ymax-ymin)/5);
  c.textAlign='right';c.textBaseline='middle';
  for(let y=Math.ceil(ymin/ys)*ys;y<=ymax+1e-9;y+=ys){c.beginPath();c.moveTo(pad.l,Y(y));c.lineTo(W-pad.r,Y(y));c.stroke();c.fillText(+y.toFixed(4),pad.l-8,Y(y));}
  c.textAlign='center';c.textBaseline='top';
  for(let x=0;x<=xmax+1e-9;x+=xs){c.beginPath();c.moveTo(X(x),pad.t);c.lineTo(X(x),pad.t+ih);c.stroke();c.fillText(+x.toFixed(3),X(x),pad.t+ih+6);}
  c.fillText('t (s)',pad.l+iw/2,H-16);
  c.save();c.translate(12,pad.t+ih/2);c.rotate(-Math.PI/2);c.fillText(o.ylabel,0,-2);c.restore();
  c.save();c.beginPath();c.rect(pad.l,pad.t,iw,ih);c.clip();
  o.series.forEach(s=>{
    c.strokeStyle=c.fillStyle=col(s.color);c.lineWidth=s.w||2;c.setLineDash(s.dash||[]);
    if(s.pts){s.xs.forEach((x,i)=>{c.globalAlpha=.75;c.beginPath();c.arc(X(x),Y(s.ys[i]),2.4,0,6.3);c.fill();});c.globalAlpha=1;}
    else{c.beginPath();s.xs.forEach((x,i)=>{i?c.lineTo(X(x),Y(s.ys[i])):c.moveTo(X(x),Y(s.ys[i]));});c.stroke();}
  });
  c.restore();c.setLineDash([]);
  // leyenda
  let lx=pad.l+8;c.textAlign='left';c.textBaseline='middle';
  o.series.forEach(s=>{if(!s.label)return;c.fillStyle=c.strokeStyle=col(s.color);
    if(s.pts){c.beginPath();c.arc(lx+5,pad.t+12,3.5,0,6.3);c.fill();}else{c.lineWidth=2;c.setLineDash(s.dash||[]);c.beginPath();c.moveTo(lx,pad.t+12);c.lineTo(lx+14,pad.t+12);c.stroke();c.setLineDash([]);}
    c.fillStyle=col('--text');c.fillText(s.label,lx+20,pad.t+12);lx+=24+c.measureText(s.label).width+14;});
  // hover
  cv._o=o;cv._geo={pad,iw,ih,xmax,X,Y};
  if(!cv._hv){cv._hv=true;
    const mv=e=>{const r=cv.getBoundingClientRect();const px=(e.clientX-r.left);const o=cv._o,gm=cv._geo;
      const t=Math.max(0,Math.min(gm.xmax,(px-gm.pad.l)/gm.iw*gm.xmax));
      plot(cv,o);const c=cv.getContext('2d');const x=gm.X(t);
      c.strokeStyle='#ffffff55';c.beginPath();c.moveTo(x,gm.pad.t);c.lineTo(x,gm.pad.t+gm.ih);c.stroke();
      const ms=o.series.filter(s=>!s.pts&&s.label);
      const txt=['t = '+t.toFixed(3)+' s'].concat(ms.map(s=>{let i=0;while(i<s.xs.length-1&&s.xs[i+1]<t)i++;return s.label+': '+s.ys[i].toFixed(4);}));
      c.font='12px Inter, system-ui, sans-serif';const w=Math.max(...txt.map(s=>c.measureText(s).width))+16,h=txt.length*16+10;
      const bx=Math.min(x+10,cv.clientWidth-w-4),by=gm.pad.t+30;
      c.fillStyle='rgba(11,14,19,.9)';c.strokeStyle='#262e3b';c.beginPath();c.roundRect(bx,by,w,h,6);c.fill();c.stroke();
      c.fillStyle='#eef0f3';c.textAlign='left';c.textBaseline='top';txt.forEach((s,i)=>c.fillText(s,bx+8,by+7+i*16));};
    cv.addEventListener('pointermove',mv);cv.addEventListener('pointerleave',()=>plot(cv,cv._o));
  }
}
const lin=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));

/* ---------- simulador ---------- */
const S={ang:45,b:0.0286,mu:MU,m:2,preset:null};
const el={ang:$('#s-ang'),b:$('#s-b'),mu:$('#s-mu'),m:$('#s-m'),exp:$('#s-exp'),parts:$('#s-parts')};
function sim(){
  const m=S.m/1000,A=accel(S.ang,S.mu);
  $('#so-ang').textContent=fmt(S.ang,1)+'°';$('#so-b').textContent=fmt(S.b,4)+' kg/s';
  $('#so-mu').textContent=fmt(S.mu,3);$('#so-m').textContent=fmt(S.m,1)+' g';
  const warn=$('#r-warn');
  if(A<=0){warn.hidden=false;['#r-vt','#r-tau','#r-a','#r-t95'].forEach(s=>$(s).textContent='—');
    const z=lin(0,2,50);plot($('#c-v'),{xmax:2,ymax:1,ylabel:'v (m/s)',series:[{xs:z,ys:z.map(()=>0),color:'--c1',label:'v(t)'}]});
    plot($('#c-x'),{xmax:2,ymax:1,ylabel:'x (m)',series:[{xs:z,ys:z.map(()=>0),color:'--c1',label:'x(t)'}]});return;}
  warn.hidden=true;
  const md=model(m,S.b,A);
  $('#r-vt').textContent=fmt(md.vT,3)+' m/s';$('#r-tau').textContent=fmt(md.tau*1000,0)+' ms';
  $('#r-a').textContent=fmt(A,2)+' m/s²';$('#r-t95').textContent=fmt(3*md.tau,2)+' s';
  const D=S.preset&&el.exp.checked?DATA[S.preset]:null;
  const tmax=D?D.t_s[D.t_s.length-1]:Math.max(1.2,8*md.tau);
  const ts=lin(0,tmax,240);
  const sv=[{xs:ts,ys:ts.map(md.v),color:'--c1',label:'v(t) modelo',w:2.5}];
  if(el.parts.checked){sv.push({xs:ts,ys:ts.map(()=>md.vT),color:'--c3',label:'v_p (estacionario)',dash:[6,5]});
    sv.push({xs:ts,ys:ts.map(t=>-md.vT*Math.exp(-md.k*t)),color:'--c4',label:'v_h (transitorio)',dash:[2,4]});}
  const sx=[{xs:ts,ys:ts.map(md.x),color:'--c1',label:'x(t) modelo',w:2.5}];
  let vmax=md.vT*1.15,xm=md.x(tmax)*1.1;
  if(D){sv.unshift({pts:1,xs:D.t_s,ys:D.v_exp_ms,color:'--c2',label:'Tracker'});sx.unshift({pts:1,xs:D.t_s,ys:D.x_exp_m,color:'--c2',label:'Tracker'});
    vmax=Math.max(vmax,...D.v_exp_ms)*1.05;xm=Math.max(xm,...D.x_exp_m)*1.05;}
  plot($('#c-v'),{xmax:tmax,ymin:el.parts.checked?-md.vT*1.05:0,ymax:vmax,ylabel:'v (m/s)',series:sv});
  plot($('#c-x'),{xmax:tmax,ymax:xm,ylabel:'x (m)',series:sx});
}
function sync(){el.ang.value=S.ang;el.b.value=S.b;el.mu.value=S.mu;el.m.value=S.m;}
['ang','b','mu','m'].forEach(k=>el[k].addEventListener('input',()=>{S[k]=+el[k].value;if(k!=='ang'||true){S.preset=null;$$('[data-preset]').forEach(b=>b.classList.remove('on'));}sim();}));
el.exp.addEventListener('change',sim);el.parts.addEventListener('change',sim);
$$('[data-preset]').forEach(b=>b.addEventListener('click',()=>{
  const p=b.dataset.preset;$$('[data-preset]').forEach(x=>x.classList.toggle('on',x===b));
  if(p==='free'){Object.assign(S,{preset:null,ang:45,b:0.0286,mu:MU,m:2});}
  else{Object.assign(S,{preset:p,ang:+p,b:+bFor(+p).toFixed(4),mu:MU,m:2});}
  sync();sim();}));

/* ---------- resultados ---------- */
function stats(a){
  const D=DATA[a],A=accel(a,MU),md=model(M0,bFor(a),A),t=D.t_s;
  const xm=t.map(md.x),vm=t.map(md.v);
  const mean=D.x_exp_m.reduce((s,v)=>s+v)/t.length;
  const ssr=D.x_exp_m.reduce((s,v,i)=>s+(v-xm[i])**2,0),sst=D.x_exp_m.reduce((s,v)=>s+(v-mean)**2,0);
  const rm=D.v_exp_ms.reduce((s,v,i)=>s+(v-vm[i])**2,0)/t.length;
  const dts=t.slice(1).map((v,i)=>v-t[i]).sort((p,q)=>p-q),dt=dts[dts.length>>1];
  return{a,A,md,b:bFor(a),r2:1-ssr/sst,rmse:Math.sqrt(rm),fps:1/dt};
}
const ST={31:stats(31),45:stats(45),60:stats(60)};
$('#tbl tbody').innerHTML=[31,45,60].map(a=>{const s=ST[a];return `<tr><td>${a}°</td><td>${fmt(s.A,2)}</td><td>${fmt(s.md.vT,3)}</td><td>${fmt(s.b,4)}</td><td>${fmt(s.md.tau*1000,0)}</td><td>${fmt(s.r2,3)}</td><td>${fmt(s.rmse,3)}</td><td>${fmt(s.fps,0)}</td></tr>`;}).join('');
let cur=45;
function results(){
  const s=ST[cur],D=DATA[cur],ts=lin(0,D.t_s[D.t_s.length-1],240);
  plot($('#r-cv'),{xmax:ts[ts.length-1],ymax:Math.max(...D.v_exp_ms,s.md.vT)*1.08,ylabel:'v (m/s)',series:[
    {pts:1,xs:D.t_s,ys:D.v_exp_ms,color:'--c2',label:'Tracker'},
    {xs:ts,ys:ts.map(s.md.v),color:'--c1',label:'modelo',w:2.5},
    {xs:ts,ys:ts.map(()=>s.md.vT),color:'--c3',label:'v_T',dash:[6,5]}]});
  plot($('#r-cx'),{xmax:ts[ts.length-1],ymax:Math.max(...D.x_exp_m)*1.08,ylabel:'x (m)',series:[
    {pts:1,xs:D.t_s,ys:D.x_exp_m,color:'--c2',label:'Tracker'},
    {xs:ts,ys:ts.map(s.md.x),color:'--c1',label:'modelo',w:2.5}]});
}
$$('.tab').forEach(t=>t.addEventListener('click',()=>{cur=+t.dataset.a;$$('.tab').forEach(x=>x.setAttribute('aria-selected',x===t));results();}));

/* ---------- b vs ángulo ---------- */
function barB(){
  const cv=$('#c-b');const dpr=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;
  cv.width=W*dpr;cv.height=H*dpr;const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const css=getComputedStyle(document.documentElement),col=n=>css.getPropertyValue(n).trim();
  const bs=[31,45,60].map(a=>ST[a].b),mean=bs.reduce((p,q)=>p+q)/3,top=Math.max(...bs)*1.25;
  const l=52,bt=H-36,ht=bt-24,bw=Math.min(70,(W-l-20)/5);
  c.font='12px Inter, system-ui, sans-serif';c.fillStyle=col('--muted');c.textAlign='right';c.textBaseline='middle';c.strokeStyle=col('--border');
  for(let i=0;i<=4;i++){const v=top*i/4,y=bt-ht*i/4;c.beginPath();c.moveTo(l,y);c.lineTo(W-8,y);c.stroke();c.fillText(v.toFixed(3),l-8,y);}
  bs.forEach((b,i)=>{const x=l+20+(i+.5)*(W-l-40)/3-bw/2,h=b/top*ht;c.fillStyle=col('--c1');c.beginPath();c.roundRect(x,bt-h,bw,h,6);c.fill();
    c.fillStyle=col('--text');c.textAlign='center';c.textBaseline='bottom';c.fillText(b.toFixed(4),x+bw/2,bt-h-4);c.fillStyle=col('--muted');c.textBaseline='top';c.fillText([31,45,60][i]+'°',x+bw/2,bt+8);});
  c.setLineDash([6,5]);c.strokeStyle=col('--c4');c.lineWidth=2;const ym=bt-mean/top*ht;c.beginPath();c.moveTo(l,ym);c.lineTo(W-8,ym);c.stroke();c.setLineDash([]);
  c.fillStyle=col('--c4');c.textAlign='left';c.textBaseline='bottom';c.fillText('promedio '+mean.toFixed(4),l+6,ym-4);
  const sd=Math.sqrt(bs.reduce((s,b)=>s+(b-mean)**2,0)/2);
  // b(v)=b0 + c v  a partir de los puntos extremos
  const v1=ST[31].md.vT,v3=ST[60].md.vT,cq=(bs[2]-bs[0])/(v3-v1),b0=bs[0]-cq*v1,chk=b0+cq*ST[45].md.vT;
  $('#b-text').innerHTML=`<h3>No, b no es constante</h3>
  <p>Con v<sub>T</sub> de cada ángulo salen b = ${bs.map(b=>b.toFixed(4)).join(', ')} kg/s. Promedio ${mean.toFixed(4)}, desviación ${sd.toFixed(4)} (${(100*sd/mean).toFixed(0)} %). De 31° a 60° sube ${(100*(bs[2]/bs[0]-1)).toFixed(0)} %.</p>
  <p>Una posible explicación: la fuerza de frenado no es solo lineal en v. Si F = b₀v + c v², con b efectivo b₀ + c·v<sub>T</sub>, los puntos extremos dan b₀ ≈ ${b0.toFixed(4)} y c ≈ ${cq.toFixed(4)}. Esa recta predice b(45°) = ${chk.toFixed(4)} y medimos ${bs[1].toFixed(4)}.</p>
  <p class="muted">Ojo: son 3 puntos y 2 parámetros, así que es una pista y no una prueba. Además el error de v<sub>T</sub> por el ruido de Tracker también mueve b.</p>`;
}
function all(){sim();results();barB();}
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(all,120);});
const io2=new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){all();o.disconnect();}},{rootMargin:'400px'});
io2.observe($('#simulador'));
$$('[data-preset="45"]')[0].click();
window.EDO={accel,MU,VT,bFor,model,M0};
})();
