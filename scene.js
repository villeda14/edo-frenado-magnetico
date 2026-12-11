import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const sec=document.getElementById('descenso'),stage=sec.querySelector('.stage3d'),cv=document.getElementById('three');
const hudT=document.getElementById('h-t'),hudV=document.getElementById('h-v'),hudX=document.getElementById('h-x'),vbar=document.getElementById('vbar');
const {accel,MU,bFor,model,M0}=window.EDO;
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}
catch(e){stage.insertAdjacentHTML('beforeend','<p style="position:absolute;inset:0;display:grid;place-items:center;color:#66615B;text-align:center;padding:24px">Tu navegador no soporta WebGL. Usa el simulador.</p>');throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(2.6,1.7,5.4);
const controls=new OrbitControls(camera,cv);
controls.enableDamping=true;controls.enablePan=false;controls.enableZoom=false;controls.maxPolarAngle=Math.PI*.52;controls.target.set(0,.1,0);
cv.style.touchAction='pan-y';

const sun=new THREE.DirectionalLight(0xfff1e0,2.4);sun.position.set(3,6,4);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff,.5));
const floor=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.ShadowMaterial({opacity:.5}));
floor.rotation.x=-Math.PI/2;floor.position.y=-1.2;floor.receiveShadow=true;scene.add(floor);

const grid=new THREE.GridHelper(16,32,0xF36F0B,0x3a3a3a);grid.position.y=-1.19;grid.material.transparent=true;grid.material.opacity=.45;scene.add(grid);
const rim=new THREE.PointLight(0xF36F0B,40,14);rim.position.set(-3,1,-2);scene.add(rim);
const L=3.6,ramp=new THREE.Group();scene.add(ramp);
const rail=new THREE.Mesh(new THREE.BoxGeometry(L,.09,1.05),new THREE.MeshStandardMaterial({color:0x9a9791,metalness:.9,roughness:.32}));
rail.position.y=-.045;rail.castShadow=rail.receiveShadow=true;ramp.add(rail);
const edge=new THREE.Mesh(new THREE.BoxGeometry(L,.012,.05),new THREE.MeshStandardMaterial({color:0xF36F0B,emissive:0x5a2000}));edge.position.set(0,.004,.5);ramp.add(edge);
const edge2=edge.clone();edge2.position.z=-.5;ramp.add(edge2);
for(let i=0;i<=4;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.018,.006,1.0),new THREE.MeshBasicMaterial({color:i%4?0x8a847b:0xF36F0B}));t.position.set(-L/2+.2+i*(L-.4)/4,.004,0);ramp.add(t);}

const magnet=new THREE.Group();ramp.add(magnet);
const steel=new THREE.MeshStandardMaterial({color:0xc9c6c0,metalness:.95,roughness:.22});
const cu=new THREE.MeshStandardMaterial({color:0xF36F0B,metalness:.8,roughness:.25,emissive:0x7a2c00,emissiveIntensity:.2});
const body=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.22,64),steel);body.castShadow=true;magnet.add(body);
const cap=new THREE.Mesh(new THREE.CylinderGeometry(.172,.172,.04,64),cu);cap.position.y=.11;magnet.add(cap);
const rings=[];
[[.3,.014],[.38,.01]].forEach(([r,t],i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,16,100),cu);m.rotation.x=Math.PI/2+(i?.35:-.25);m.position.y=.03;magnet.add(m);rings.push(m);});
magnet.position.set(-L/2+.2,.12,0);
// remolinos sobre el riel (corrientes de Foucault)
const eddies=[];
for(let i=0;i<3;i++){const e=new THREE.Mesh(new THREE.TorusGeometry(.28+i*.2,.012,8,80),new THREE.MeshBasicMaterial({color:0xF36F0B,transparent:true,opacity:.6}));e.rotation.x=Math.PI/2;e.position.y=.012;ramp.add(e);eddies.push(e);}
const arrow=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,.4,0),.01,0x171717,.12,.08);magnet.add(arrow);

const state={a:45,t:0,auto:false};
let md,tEnd;
function setAngle(a){state.a=a;const th=a*Math.PI/180;ramp.rotation.z=-th;ramp.position.set(-.1,-1.2+(L/2)*Math.sin(th)+.04,0);
  md=model(M0,bFor(a),accel(a,MU));let lo=0,hi=20;for(let i=0;i<50;i++){const mid=(lo+hi)/2;md.x(mid)<1?lo=mid:hi=mid;}tEnd=hi;state.t=0;}
setAngle(45);
document.querySelectorAll('.d-copy .tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.d-copy .tab').forEach(x=>x.classList.toggle('on',x===b));setAngle(+b.dataset.a);}));
const ap=document.getElementById('autoplay');
ap.addEventListener('click',()=>{state.auto=!state.auto;if(state.auto)state.t=0;ap.textContent=state.auto?'■ Detener':'▶ Reproducir solo';});

function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
let vis=false;new IntersectionObserver(e=>{vis=e[0].isIntersecting;}).observe(stage);
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05),T=clock.elapsedTime;
  if(!vis)return;
  if(state.auto){state.t+=dt*.8;if(state.t>tEnd+.8){state.t=0;}}
  else{const r=sec.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/(sec.offsetHeight-innerHeight)));state.t=Math.min(tEnd,p*tEnd*1.04);}
  const t=Math.min(state.t,tEnd),x=md.x(t),v=md.v(t),f=v/md.vT;
  magnet.position.x=-L/2+.2+Math.min(x,1)*(L-.4);
  rings.forEach((r,i)=>{r.rotation.z+=dt*(1.5+f*9)*(i?-1:1);});cu.emissiveIntensity=.15+f*1.1;
  magnet.rotation.y+=dt*f*2;
  eddies.forEach((e,i)=>{e.position.x=magnet.position.x-(i*.12)*f;const s=1+(.1+f*.5)*Math.sin(T*6-i*1.2)*.2+i*.08*f;e.scale.set(s,s,s);e.material.opacity=(.65-i*.18)*(.25+.75*f);});
  arrow.setLength(Math.max(.01,f*.7),.12,.08);
  hudT.textContent=t.toFixed(2)+' s';hudV.textContent=v.toFixed(3)+' m/s';hudX.textContent=Math.min(x,1).toFixed(3)+' m';vbar.style.height=(f*100).toFixed(1)+'%';
  controls.update();renderer.render(scene,camera);
});
